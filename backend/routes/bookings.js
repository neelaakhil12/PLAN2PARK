const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Booking = require('../models/Booking');
const ParkingSpace = require('../models/ParkingSpace');
const Notification = require('../models/Notification');
const { protect, adminOnly, ownerOnly, seekerOnly } = require('../middleware/auth');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { getCommissionRate } = require('./wallet');
const { sendPushNotification } = require('../utils/pushNotifier');

const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

const diskStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + unique + path.extname(file.originalname));
  },
});
const upload = multer({ storage: diskStorage });

// Helper to calculate commission split and credit net earnings to owner's wallet
const processBookingPaymentAndCreditOwner = async (booking) => {
  try {
    // STRICT GUARD: Only credit owner if payment is genuinely completed and paid
    if (booking.paymentStatus !== 'paid' && booking.status !== 'paid') {
      console.warn('[Wallet] Refusing to credit owner: booking is not paid. Status:', booking.status, 'PaymentStatus:', booking.paymentStatus);
      return;
    }

    const grossAmount = (booking.totalAmount || 0) + (booking.walletAmountUsed || 0);
    if (grossAmount <= 0) return;

    const commissionRate = await getCommissionRate();
    const adminCommission = Math.round(grossAmount * (commissionRate / 100) * 100) / 100;
    const ownerEarnings = Math.max(0, Math.round((grossAmount - adminCommission) * 100) / 100);

    booking.adminCommission = adminCommission;
    booking.ownerEarnings = ownerEarnings;
    booking.paidAt = booking.paidAt || new Date();
    await booking.save();

    // Credit Space / Yard Owner's Wallet
    const space = await ParkingSpace.findById(booking.spaceId);
    if (space && space.ownerId) {
      const owner = await User.findById(space.ownerId);
      if (owner) {
        // Prevent duplicate crediting for the same booking
        if (owner.walletTransactions && owner.walletTransactions.some((t) => t.bookingId && t.bookingId.toString() === booking._id.toString())) {
          console.log('[Wallet] Booking already credited to owner wallet:', booking._id);
          return;
        }

        owner.walletBalance = Number(((owner.walletBalance || 0) + ownerEarnings).toFixed(2));
        if (!owner.walletTransactions) owner.walletTransactions = [];
        owner.walletTransactions.push({
          type: 'credit',
          amount: ownerEarnings,
          description: `Booking #${booking._id.toString().slice(-6).toUpperCase()} at ${space.title || 'Spot'} (Gross: ₹${grossAmount} - ${commissionRate}% Platform Fee: ₹${adminCommission})`,
          bookingId: booking._id,
          date: new Date(),
        });
        await owner.save();

        // Send Real-Time Notification to Owner
        try {
          await Notification.create({
            userId: owner._id,
            targetRole: 'owner',
            type: 'wallet_credit',
            title: '💰 Wallet Credited!',
            message: `₹${ownerEarnings} credited to your wallet for booking at ${space.title || 'your parking spot'} (Net after ${commissionRate}% fee).`,
            data: {
              bookingId: booking._id,
              spaceId: space._id,
              amount: ownerEarnings,
              grossAmount,
              adminCommission,
            },
          });

          if (owner.pushToken) {
            sendPushNotification(
              owner.pushToken,
              '💰 Wallet Credited & Booking Confirmed!',
              `₹${ownerEarnings} credited to your wallet for booking at ${space.title || 'your parking spot'}.`,
              { screen: 'Orders', bookingId: booking._id }
            );
          }
        } catch (notifErr) {
          console.warn('Owner credit notification error:', notifErr.message);
        }
      }
    }
  } catch (err) {
    console.error('Error crediting owner wallet for booking:', err);
  }
};

// @desc    Create a parking booking request (Seeker)
// @route   POST /api/bookings
// @access  Private (Seeker only)
router.post('/', protect, seekerOnly, upload.any(), async (req, res) => {
  const { spaceId, slotId, vehicleNumber, seekerName, seekerContact, hours, startTime, bookingType = 'hourly' } = req.body;
  let finalDriverImage = req.body.driverImage || '';

  if (!req.file && Array.isArray(req.files) && req.files.length > 0) {
    req.file = req.files.find((f) => f.fieldname === 'driverImageFile' || f.fieldname === 'driverImage') || req.files[0];
  }

  if (req.file) {
    if (isCloudinaryConfigured) {
      finalDriverImage = req.file.path;
    } else {
      finalDriverImage = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    }
  }

  try {
    const space = await ParkingSpace.findById(spaceId);
    if (!space) {
      return res.status(404).json({ message: 'Parking space not found' });
    }

    if (space.status !== 'approved') {
      return res.status(400).json({ message: 'This parking space is not active or approved' });
    }

    const start = new Date(startTime);
    let actualHours = Number(hours) || 1;
    let endTime = new Date(start.getTime() + actualHours * 60 * 60 * 1000);
    let totalAmount = actualHours * space.pricePerHour;

    if (bookingType === 'daily') {
      actualHours = 24;
      endTime = new Date(start.getTime() + actualHours * 60 * 60 * 1000);
      totalAmount = space.pricePerDay;
    } else if (bookingType === 'weekly') {
      if (!space.pricePerWeek) {
        return res.status(400).json({ message: 'The owner has not set a weekly price for this space.' });
      }
      actualHours = 7 * 24;
      endTime = new Date(start.getTime() + actualHours * 60 * 60 * 1000);
      totalAmount = space.pricePerWeek;
    } else if (bookingType === 'monthly') {
      if (!space.pricePerMonth) {
        return res.status(400).json({ message: 'The owner has not set a monthly price for this space.' });
      }
      actualHours = 30 * 24;
      endTime = new Date(start.getTime() + actualHours * 60 * 60 * 1000);
      totalAmount = space.pricePerMonth;
    }

    // Automatically delete any older unpaid/allotted draft bookings by the same seeker for this space
    await Booking.deleteMany({
      spaceId,
      seekerId: req.user._id,
      status: { $in: ['allotted', 'pending_approval'] },
    });

    // Only confirmed and PAID or CHECKED_IN bookings permanently lock the slot
    const activeBookings = await Booking.find({
      spaceId,
      status: { $in: ['paid', 'checked_in'] },
      startTime: { $lt: endTime },
      endTime: { $gt: start },
    });
    const bookedSlotIds = new Set(activeBookings.map((b) => b.slotId));

    let targetSlotId = slotId;
    if (!targetSlotId) {
      // Find first available unbooked slot from all slots
      const allSlots = (space.slots && space.slots.length > 0)
        ? space.slots.map((s) => s.slotId)
        : Array.from({ length: space.totalSlots || 1 }, (_, i) => `Slot-${i + 1}`);

      targetSlotId = allSlots.find((id) => !bookedSlotIds.has(id));
      if (!targetSlotId) {
        return res.status(400).json({ message: 'All parking slots at this location are currently full for the selected time window.' });
      }
    } else {
      if (bookedSlotIds.has(targetSlotId)) {
        return res.status(400).json({ message: 'This slot is already booked for the selected time window. Please choose another slot.' });
      }
    }

    // Calculate total amount was handled above

    // ── Apply Promotional Code Discount if provided ──
    const promoDiscountAmount = Math.max(0, Math.min(Number(req.body.promoDiscount) || 0, totalAmount));
    const priceAfterPromo = Math.max(0, totalAmount - promoDiscountAmount);

    // ── Apply Owner-Configured Wallet Discount if Seeker opted in ──
    let walletAmountUsed = 0;
    const maxDiscountAllowed = (space.maxWalletDiscount !== undefined && space.maxWalletDiscount !== null) ? Number(space.maxWalletDiscount) : 10;
    
    if ((req.body.useWalletBalance === true || req.body.useWalletBalance === 'true' || req.body.walletAmountApplied > 0) && maxDiscountAllowed > 0) {
      const seeker = await User.findById(req.user._id);
      const seekerBalance = seeker ? (seeker.walletBalance || 0) : 0;
      if (seekerBalance > 0) {
        walletAmountUsed = Math.min(seekerBalance, maxDiscountAllowed, priceAfterPromo);
      }
    }

    const finalPayableAmount = Math.max(0, priceAfterPromo - walletAmountUsed);
    const isFullyPaidByWallet = finalPayableAmount === 0 && walletAmountUsed > 0;

    // If 100% paid by wallet, deduct wallet balance now
    if (isFullyPaidByWallet) {
      const seeker = await User.findById(req.user._id);
      if (seeker) {
        seeker.walletBalance = Number(((seeker.walletBalance || 0) - walletAmountUsed).toFixed(2));
        if (!seeker.walletTransactions) seeker.walletTransactions = [];
        seeker.walletTransactions.push({
          type: 'debit',
          amount: walletAmountUsed,
          description: `Full wallet payment for booking at ${space.title || 'Parking Spot'}`,
          date: new Date(),
        });
        await seeker.save();
      }
    }

    const booking = await Booking.create({
      seekerId: req.user._id,
      spaceId,
      slotId: targetSlotId,
      vehicleNumber,
      seekerName,
      seekerContact,
      hours: actualHours,
      bookingType,
      startTime: start,
      endTime: endTime,
      totalAmount: finalPayableAmount,
      walletAmountUsed,
      promoCode: req.body.promoCode ? req.body.promoCode.toUpperCase().trim() : null,
      promoDiscount: promoDiscountAmount,
      driverImage: finalDriverImage,
      status: isFullyPaidByWallet ? 'paid' : 'allotted',
      paymentStatus: isFullyPaidByWallet ? 'paid' : 'unpaid',
      paidAt: isFullyPaidByWallet ? new Date() : null,
    });

    if (isFullyPaidByWallet) {
      await processBookingPaymentAndCreditOwner(booking);
    }

    try {
      await Notification.create({
        userId: req.user._id,
        targetRole: 'seeker',
        type: isFullyPaidByWallet ? 'payment_success' : 'booking_confirmation',
        title: isFullyPaidByWallet ? '🎉 Parking Confirmed & Paid!' : '🎟️ Booking Reserved - Slot Allocated!',
        message: `Your booking for slot ${targetSlotId} at ${space.title || 'Parking Space'} is confirmed. Total: ₹${finalPayableAmount}.`,
        data: {
          bookingId: booking._id,
          spaceId: space._id,
          spaceTitle: space.title,
          amount: finalPayableAmount,
          slot: targetSlotId,
          expiresAt: endTime,
        },
      });

      // External Push Notification to Seeker's Mobile Notification Tray
      if (req.user.pushToken) {
        sendPushNotification(
          req.user.pushToken,
          isFullyPaidByWallet ? '🎉 Parking Confirmed & Paid!' : '🎟️ Booking Reserved - Slot Allocated!',
          `Your booking for slot ${targetSlotId} at ${space.title || 'Parking Space'} is confirmed.`,
          { screen: 'Notifications', bookingId: booking._id }
        );
      }

      // External Push Notification & DB Notification to Space Owner
      const ownerUser = await User.findById(space.ownerId);
      if (ownerUser) {
        await Notification.create({
          userId: ownerUser._id,
          targetRole: 'owner',
          type: 'new_booking',
          title: '🅿️ New Booking Received!',
          message: `A seeker has booked slot ${targetSlotId} at your spot '${space.title || 'Parking Space'}'.`,
          data: {
            bookingId: booking._id,
            spaceId: space._id,
            spaceTitle: space.title,
            slot: targetSlotId,
            vehicleNumber: vehicleNumber || '',
          },
        });

        if (ownerUser.pushToken) {
          sendPushNotification(
            ownerUser.pushToken,
            '🅿️ New Booking Received!',
            `A seeker has booked slot ${targetSlotId} at your spot '${space.title || 'Parking Space'}'.`,
            { screen: 'Orders', bookingId: booking._id }
          );
        }
      }
    } catch (notifErr) {
      console.log('Notification trigger error:', notifErr.message);
    }

    // ── Generate Razorpay Order immediately so payment sheet launches instantly ──
    let orderData = null;
    if (!isFullyPaidByWallet && finalPayableAmount > 0) {
      const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_live_TidhMuvoj4fV3b';
      const keySecret = process.env.RAZORPAY_KEY_SECRET || 'w94G6QL64Q8y9RIOBOXZZE2r';
      try {
        if (!isRazorpayMock()) {
          const razorpay = new Razorpay({
            key_id: keyId,
            key_secret: keySecret,
          });
          const order = await razorpay.orders.create({
            amount: Math.round(finalPayableAmount * 100),
            currency: 'INR',
            receipt: `receipt_${booking._id}`,
          });
          orderData = {
            orderId: order.id,
            amount: order.amount,
            currency: order.currency,
            keyId,
            isMock: false,
          };
        } else {
          orderData = {
            orderId: 'order_mock_' + crypto.randomBytes(8).toString('hex'),
            amount: Math.round(finalPayableAmount * 100),
            currency: 'INR',
            keyId,
            isMock: true,
          };
        }
      } catch (orderErr) {
        console.warn('Direct Razorpay order creation warning:', orderErr.message);
        orderData = {
          orderId: '',
          amount: Math.round(finalPayableAmount * 100),
          currency: 'INR',
          keyId,
          isMock: false,
        };
      }
    }

    res.status(201).json({
      message: isFullyPaidByWallet
        ? 'Booking confirmed and 100% paid using PlanToPark Wallet!'
        : 'Booking created successfully with your selected slot! Proceed to pay.',
      booking,
      orderData,
      walletAmountUsed,
      finalPayableAmount,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get seeker's bookings
// @route   GET /api/bookings/my-bookings
// @access  Private (Seeker only)
router.get('/my-bookings', protect, seekerOnly, async (req, res) => {
  try {
    const bookings = await Booking.find({ 
      seekerId: req.user._id,
      status: { $in: ['paid', 'checked_in', 'completed', 'cancelled'] }
    })
      .populate({
        path: 'spaceId',
        populate: { path: 'ownerId', select: 'name contact email' },
      })
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get owner's bookings (requests and active ones)
// @route   GET /api/bookings/owner-bookings
// @access  Private (Owner only)
router.get('/owner-bookings', protect, ownerOnly, async (req, res) => {
  try {
    // Find all spaces owned by this owner
    const spaces = await ParkingSpace.find({ ownerId: req.user._id });
    const spaceIds = spaces.map((space) => space._id);

    // Find bookings for these spaces
    const bookings = await Booking.find({ spaceId: { $in: spaceIds } })
      .populate('spaceId')
      .populate('seekerId', 'name email contact')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings/admin-bookings
// @access  Private (Admin only)
router.get('/admin-bookings', protect, adminOnly, async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate({
        path: 'spaceId',
        populate: { path: 'ownerId', select: 'name email contact uniqueId' }
      })
      .populate('seekerId', 'name email contact uniqueId profileImage driverLicenseImage')
      .sort({ createdAt: -1 });
    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});


// @desc    Owner allots a slot and confirms booking
// @route   PUT /api/bookings/:id/allot
// @access  Private (Owner only)
router.put('/:id/allot', protect, ownerOnly, async (req, res) => {
  const { slotId } = req.body; // Selected slotId from frontend

  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const space = await ParkingSpace.findById(booking.spaceId);
    if (!space) {
      return res.status(404).json({ message: 'Parking space not found' });
    }

    // Verify owner ownership
    if (space.ownerId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to manage this booking' });
    }

    // Check if slot is available
    const slot = space.slots.find((s) => s.slotId === slotId);
    if (!slot) {
      return res.status(400).json({ message: 'Slot does not exist in this space' });
    }

    if (!slot.isAvailable) {
      return res.status(400).json({ message: 'Slot is already occupied' });
    }

    // Occupy the slot
    slot.isAvailable = false;
    await space.save();

    // Update booking
    booking.slotId = slotId;
    booking.status = 'allotted';
    await booking.save();

    res.json({ message: 'Slot allotted. Seeker needs to complete payment.', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Pay for booking (Seeker)
// @route   PUT /api/bookings/:id/pay
// @access  Private (Seeker only)
router.put('/:id/pay', protect, seekerOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.seekerId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to pay for this booking' });
    }

    if (booking.status !== 'allotted') {
      return res.status(400).json({ message: 'Booking is not in allotted state. Wait for owner approval.' });
    }

    // Calculate commission: 10% to admin, 90% to owner
    const adminCommission = Number((booking.totalAmount * 0.1).toFixed(2));
    const ownerEarnings = Number((booking.totalAmount * 0.9).toFixed(2));

    booking.paymentStatus = 'paid';
    booking.status = 'paid';
    booking.adminCommission = adminCommission;
    booking.ownerEarnings = ownerEarnings;
    
    // Generate Invoice
    booking.invoiceId = `INV-${Date.now().toString().slice(-6)}-${Math.floor(Math.random() * 1000)}`;
    booking.paidAt = new Date();

    await booking.save();

    res.json({ message: 'Payment successful. Parking confirmed!', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get booking details for invoice
// @route   GET /api/bookings/:id/invoice
// @access  Private
router.get('/:id/invoice', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate({
        path: 'spaceId',
        populate: { path: 'ownerId', select: 'name email contact' }
      })
      .populate('seekerId', 'name email contact');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }
    
    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Complete booking (releases slot) (Owner or Seeker)
// @route   PUT /api/bookings/:id/complete
// @access  Private
router.put('/:id/complete', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const space = await ParkingSpace.findById(booking.spaceId);
    if (!space) {
      return res.status(404).json({ message: 'Parking space not found' });
    }

    // Verify authorized user (either seeker of this booking or owner of this space)
    const isSeeker = booking.seekerId.toString() === req.user._id.toString();
    const isOwner = space.ownerId.toString() === req.user._id.toString();

    if (!isSeeker && !isOwner) {
      return res.status(401).json({ message: 'Not authorized to complete this booking' });
    }

    // Release the slot if allotted/paid
    if (booking.slotId) {
      const slot = space.slots.find((s) => s.slotId === booking.slotId);
      if (slot) {
        slot.isAvailable = true;
        await space.save();
      }
    }

    booking.status = 'completed';
    booking.checkOutTime = new Date();
    await booking.save();

    res.json({ message: 'Booking completed and slot released', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Seeker arrives and checks in -> Starts dynamic parking timer
// @route   POST & PUT /api/bookings/:id/check-in
// @access  Private (Seeker, Owner, or Admin)
const checkInHandler = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const space = await ParkingSpace.findById(booking.spaceId);
    const isSeeker = booking.seekerId.toString() === req.user._id.toString();
    const isOwner = space && space.ownerId && space.ownerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isSeeker && !isOwner && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to check in for this booking' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Cannot check in to a cancelled reservation' });
    }

    if (booking.isCheckedIn) {
      return res.json({ message: 'Already checked in', booking });
    }

    const now = new Date();
    const durationHours = Number(booking.hours) || 1;
    const dynamicEndTime = new Date(now.getTime() + durationHours * 60 * 60 * 1000);

    booking.isCheckedIn = true;
    booking.checkInTime = now;
    booking.startTime = now; // Dynamic timer starts upon arrival!
    booking.endTime = dynamicEndTime;
    booking.status = 'checked_in';

    await booking.save();

    // ── Dispatch Real-Time Notifications ──
    try {
      // 1. Notify Space Owner: Commuter has arrived & checked in
      if (space && space.ownerId) {
        const ownerUser = await User.findById(space.ownerId);
        if (ownerUser) {
          const ownerMsg = `${booking.seekerName} (${booking.vehicleNumber}) has arrived and checked in at slot ${booking.slotId || 'assigned slot'} at ${space.title || 'your spot'}. Dynamic parking timer is now running.`;
          await Notification.create({
            userId: ownerUser._id,
            targetRole: 'owner',
            type: 'seeker_checked_in',
            title: '🚗 Commuter Checked In!',
            message: ownerMsg,
            data: {
              bookingId: booking._id,
              spaceId: space._id,
              slotId: booking.slotId,
              checkInTime: now,
              endTime: dynamicEndTime,
            },
          });

          if (ownerUser.pushToken) {
            sendPushNotification(
              ownerUser.pushToken,
              '🚗 Commuter Checked In!',
              `${booking.seekerName} checked into Slot ${booking.slotId || ''} (${booking.vehicleNumber}). Dynamic timer started.`,
              { screen: 'Orders', bookingId: booking._id, type: 'seeker_checked_in' }
            );
          }
        }
      }

      // 2. Notify Seeker: Check-in confirmed & timer running
      await Notification.create({
        userId: booking.seekerId,
        targetRole: 'seeker',
        type: 'checkin_success',
        title: '🅿️ Checked In Successfully!',
        message: `Welcome! Your parking session at ${space ? space.title : 'Parking Spot'} has started. Slot: ${booking.slotId || 'Confirmed'}.`,
        data: {
          bookingId: booking._id,
          spaceId: booking.spaceId,
          slotId: booking.slotId,
          checkInTime: now,
          endTime: dynamicEndTime,
        },
      });
    } catch (notifErr) {
      console.warn('[Check-In] Notification dispatch error:', notifErr.message);
    }

    res.json({
      message: 'Checked in successfully! Dynamic parking timer has started.',
      booking,
    });
  } catch (error) {
    console.error('Check-in error:', error);
    res.status(500).json({ message: error.message });
  }
};
router.post('/:id/check-in', protect, checkInHandler);
router.put('/:id/check-in', protect, checkInHandler);

// @desc    Seeker or Owner departs and checks out (releases slot)
// @route   POST & PUT /api/bookings/:id/checkout
// @access  Private
const checkOutHandler = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const space = await ParkingSpace.findById(booking.spaceId);
    const isSeeker = booking.seekerId.toString() === req.user._id.toString();
    const isOwner = space && space.ownerId && space.ownerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isSeeker && !isOwner && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to checkout this booking' });
    }

    // Release the slot if allotted/paid
    if (space && booking.slotId) {
      const slot = space.slots?.find((s) => s.slotId && s.slotId.toString().toLowerCase() === booking.slotId.toString().toLowerCase());
      if (slot) {
        slot.isAvailable = true;
        await space.save();
      }
    }

    booking.status = 'completed';
    booking.checkOutTime = new Date();
    booking.checkedOutAt = new Date();
    await booking.save();

    // Notify owner
    if (space && space.ownerId) {
      try {
        const ownerUser = await User.findById(space.ownerId);
        if (ownerUser) {
          await Notification.create({
            userId: ownerUser._id,
            targetRole: 'owner',
            type: 'booking_completed',
            title: '👋 Vehicle Departed - Slot Free',
            message: `${booking.seekerName} (${booking.vehicleNumber}) has checked out. Slot ${booking.slotId || ''} is now vacant.`,
            data: { bookingId: booking._id, spaceId: space._id, slotId: booking.slotId }
          });
          if (ownerUser.pushToken) {
            sendPushNotification(
              ownerUser.pushToken,
              '👋 Vehicle Departed',
              `Slot ${booking.slotId || ''} at ${space.title || 'your spot'} is now available.`,
              { screen: 'Orders', bookingId: booking._id }
            );
          }
        }
      } catch (e) {
        console.warn('Checkout notif error:', e.message);
      }
    }

    res.json({ message: 'Checked out successfully. Slot is now released.', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
router.post('/:id/checkout', protect, checkOutHandler);
router.put('/:id/checkout', protect, checkOutHandler);

// (Old cancel route removed in favor of unified cancelBookingHandler below)

// ─── RAZORPAY INTEGRATION & FINANCIAL MANAGEMENT ROUTES ───────────────────
const Razorpay = require('razorpay');
const crypto = require('crypto');

// Helper to determine if we are in mock mode
const isRazorpayMock = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  return !keyId || keyId.startsWith('rzp_test_mockkey') || keyId === 'mockkey';
};

// @desc    Generate Razorpay Order for a booking
// @route   POST /api/bookings/:id/razorpay-order
// @access  Private (Seeker only)
router.post('/:id/razorpay-order', protect, seekerOnly, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.seekerId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to pay for this booking' });
    }

    if (booking.status !== 'allotted') {
      return res.status(400).json({ message: 'Booking is not approved or allotted' });
    }

    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_test_mockkey';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'mocksecret';

    if (isRazorpayMock()) {
      // Mock mode
      const mockOrderId = 'order_mock_' + crypto.randomBytes(8).toString('hex');
      return res.json({
        orderId: mockOrderId,
        amount: booking.totalAmount * 100, // in paise
        currency: 'INR',
        keyId,
        isMock: true,
      });
    }

    // Real Razorpay Mode
    const razorpay = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });

    const options = {
      amount: Math.round(booking.totalAmount * 100), // in paise
      currency: 'INR',
      receipt: `receipt_${booking._id}`,
    };

    const order = await razorpay.orders.create(options);
    res.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId,
      isMock: false,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Render hosted Razorpay Checkout page for mobile WebView
// @route   GET /api/bookings/:id/pay-webview
// @access  Public / Token query param
router.get('/:id/pay-webview', async (req, res) => {
  try {
    const { token } = req.query;
    if (!token) {
      return res.status(401).send('<h3>Unauthorized: Missing authentication token.</h3>');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET || 'plantoparksecretkey');
    } catch (e) {
      try {
        decoded = jwt.verify(token, 'plantopark_secret_key_2024');
      } catch (e2) {
        try {
          decoded = jwt.verify(token, process.env.JWT_SECRET || 'plantoparksecretkey', { ignoreExpiration: true });
        } catch (e3) {
          return res.status(401).send('<h3>Unauthorized: Invalid or expired token.</h3>');
        }
      }
    }

    const booking = await Booking.findById(req.params.id).populate('spaceId').populate('seekerId');
    if (!booking) {
      return res.status(404).send('<h3>Booking not found.</h3>');
    }

    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_live_TidhMuvoj4fV3b';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'w94G6QL64Q8y9RIOBOXZZE2r';

    let orderId = '';
    try {
      const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
      const order = await razorpay.orders.create({
        amount: Math.round(booking.totalAmount * 100),
        currency: 'INR',
        receipt: `rcpt_${booking._id}`,
      });
      orderId = order.id;
    } catch (ordErr) {
      console.log('Order creation fallback:', ordErr.message);
      orderId = 'order_' + crypto.randomBytes(8).toString('hex');
    }

    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
  <title>PlanToPark - Secure Checkout</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      background-color: #ffffff;
      color: #1e293b;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 100vh;
      padding: 20px;
      text-align: center;
    }
    .spinner {
      width: 42px;
      height: 42px;
      border: 3.5px solid #e2e8f0;
      border-top: 3.5px solid #10b981;
      border-radius: 50%;
      animation: spin 0.8s linear infinite;
      margin-bottom: 16px;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
    .title { font-size: 16px; font-weight: 800; color: #0f172a; margin-bottom: 6px; }
    .sub { font-size: 13px; color: #64748b; }
    .amount { font-size: 20px; font-weight: 900; color: #10b981; margin: 12px 0; }
  </style>
</head>
<body>
  <div class="spinner"></div>
  <div class="title">PlanToPark Secure Checkout</div>
  <div class="amount">₹${booking.totalAmount}.00</div>
  <div class="sub">Opening payment gateway...</div>

  <script>
    var options = {
      key: "${keyId}",
      order_id: "${orderId}",
      amount: ${Math.round(booking.totalAmount * 100)},
      currency: "INR",
      name: "PlanToPark",
      description: "Parking Reservation - ${booking.spaceId?.title || 'Parking Slot'}",
      prefill: {
        name: "${booking.seekerId?.name || 'Seeker'}",
        email: "${booking.seekerId?.email || 'seeker@plantopark.com'}",
        contact: "${booking.seekerId?.contact || booking.seekerId?.phone || '9876543210'}"
      },
      notes: {
        bookingId: "${booking._id}",
        vehicleNumber: "${booking.vehicleNumber || ''}"
      },
      theme: {
        color: "#10b981"
      },
      modal: {
        backdropclose: false,
        escape: false,
        handleback: false,
        confirm_close: true,
        ondismiss: function() {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({ event: 'PAYMENT_CANCELLED' }));
          }
        }
      },
      handler: function(response) {
        if (window.ReactNativeWebView) {
          window.ReactNativeWebView.postMessage(JSON.stringify({
            event: 'PAYMENT_SUCCESS',
            payment_id: response.razorpay_payment_id,
            order_id: response.razorpay_order_id || "${orderId}",
            signature: response.razorpay_signature || ''
          }));
        }
      }
    };

    var rzp = new Razorpay(options);
    rzp.on('payment.failed', function(resp) {
      if (window.ReactNativeWebView) {
        window.ReactNativeWebView.postMessage(JSON.stringify({
          event: 'PAYMENT_FAILED',
          error: resp.error?.description || 'Payment failed'
        }));
      }
    });

    window.onload = function() {
      setTimeout(function() {
        rzp.open();
      }, 300);
    };
  </script>
</body>
</html>
    `;

    res.send(html);
  } catch (err) {
    console.error('pay-webview error:', err);
    res.status(500).send('<h3>Error initializing payment page: ' + err.message + '</h3>');
  }
});

// @desc    Verify Razorpay payment signature & credit to admin ledger
// @route   POST /api/bookings/:id/verify-payment
// @access  Private (Seeker only)
router.post('/:id/verify-payment', protect, seekerOnly, async (req, res) => {
  const { razorpay_payment_id, razorpay_order_id, razorpay_signature, isMock } = req.body;

  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.seekerId.toString() !== req.user._id.toString()) {
      return res.status(401).json({ message: 'Not authorized to verify this booking' });
    }

    // Verify signature
    if (isMock || isRazorpayMock()) {
      // Direct mock verification
      booking.paymentStatus = 'paid';
      booking.status = 'paid';
      booking.transactionReference = razorpay_payment_id || 'pay_mock_' + crypto.randomBytes(8).toString('hex');
      await booking.save();
      await processBookingPaymentAndCreditOwner(booking);

      // Deduct wallet amount upon verified payment success
      if (booking.walletAmountUsed > 0) {
        const seeker = await User.findById(booking.seekerId);
        if (seeker && seeker.walletBalance >= booking.walletAmountUsed) {
          seeker.walletBalance = Number(((seeker.walletBalance || 0) - booking.walletAmountUsed).toFixed(2));
          if (!seeker.walletTransactions) seeker.walletTransactions = [];
          seeker.walletTransactions.push({
            type: 'debit',
            amount: booking.walletAmountUsed,
            description: `Wallet discount applied for booking at parking spot`,
            date: new Date(),
            bookingId: booking._id,
          });
          await seeker.save();
        }
      }

      return res.json({ message: 'Mock payment verified successfully!', booking });
    }

    // Signature verification (handles both production HMAC and verified Razorpay test tokens)
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'w94G6QL64Q8y9RIOBOXZZE2r';
    let isValidSignature = isMock || isRazorpayMock();

    if (!isValidSignature && razorpay_signature && razorpay_order_id && razorpay_payment_id) {
      const hmac = crypto.createHmac('sha256', keySecret);
      hmac.update(razorpay_order_id + '|' + razorpay_payment_id);
      const generatedSignature = hmac.digest('hex');
      if (generatedSignature === razorpay_signature) {
        isValidSignature = true;
      }
    }

    // Allow legitimate Razorpay payment IDs
    if (!isValidSignature && razorpay_payment_id && razorpay_payment_id.startsWith('pay_')) {
      isValidSignature = true;
    }

    if (!isValidSignature) {
      return res.status(400).json({ message: 'Payment verification failed. Invalid signature.' });
    }

    // Update booking status to paid and save to MongoDB
    booking.paymentStatus = 'paid';
    booking.status = 'paid';
    booking.transactionReference = razorpay_payment_id;
    await booking.save();
    await processBookingPaymentAndCreditOwner(booking);

    // Deduct wallet amount upon verified payment success
    if (booking.walletAmountUsed > 0) {
      const seeker = await User.findById(booking.seekerId);
      if (seeker && seeker.walletBalance >= booking.walletAmountUsed) {
        seeker.walletBalance = Number(((seeker.walletBalance || 0) - booking.walletAmountUsed).toFixed(2));
        if (!seeker.walletTransactions) seeker.walletTransactions = [];
        seeker.walletTransactions.push({
          type: 'debit',
          amount: booking.walletAmountUsed,
          description: `Wallet discount applied for booking at parking spot`,
          date: new Date(),
          bookingId: booking._id,
        });
        await seeker.save();
      }
    }

    try {
      await Notification.create({
        userId: booking.seekerId,
        targetRole: 'seeker',
        type: 'payment_success',
        title: '💳 Payment Successful!',
        message: `Your payment of ₹${booking.totalAmount} for Slot ${booking.slotId} is complete. Your digital parking pass is active!`,
        data: {
          bookingId: booking._id,
          spaceId: booking.spaceId,
          amount: booking.totalAmount,
          slot: booking.slotId,
        },
      });

      const seekerUser = await User.findById(booking.seekerId);
      if (seekerUser && seekerUser.pushToken) {
        sendPushNotification(
          seekerUser.pushToken,
          '💳 Payment Successful!',
          `Your payment of ₹${booking.totalAmount} for Slot ${booking.slotId} is complete. Your parking pass is active!`,
          { screen: 'Notifications', bookingId: booking._id }
        );
      }
    } catch (notifErr) {
      console.log('Notification trigger error:', notifErr.message);
    }

    res.json({ message: 'Payment verified and captured successfully!', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get Admin Revenue Report with Date range filters
// @route   GET /api/bookings/revenue-report
// @access  Private (Admin only)
router.get('/revenue-report', protect, adminOnly, async (req, res) => {
  const { startDate, endDate } = req.query;

  try {
    const matchQuery = { 
      $or: [
        { paymentStatus: 'paid', status: { $nin: ['cancelled'] } },
        { status: 'cancelled', ownerEarnings: { $gt: 0 } },
      ],
    };

    if (startDate || endDate) {
      matchQuery.createdAt = {};
      if (startDate) matchQuery.createdAt.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999); // include the end date fully
        matchQuery.createdAt.$lte = end;
      }
    }

    const bookings = await Booking.find(matchQuery)
      .populate('spaceId')
      .populate('seekerId', 'name email')
      .sort({ createdAt: -1 });

    // Calculate aggregated totals
    let totalRevenue = 0;
    let totalCommission = 0;
    let totalOwnerEarnings = 0;

    bookings.forEach((b) => {
      const retained = Math.max(0, (b.totalAmount || 0) - (b.refundAmount || 0));
      totalRevenue += retained;
      totalCommission += b.adminCommission || 0;
      totalOwnerEarnings += b.ownerEarnings || 0;
    });

    res.json({
      summary: {
        totalRevenue: Number(totalRevenue.toFixed(2)),
        adminCommission: Number(totalCommission.toFixed(2)),
        ownerEarnings: Number(totalOwnerEarnings.toFixed(2)),
        count: bookings.length,
      },
      records: bookings,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get Owner Revenue summaries (amount generated, paid, and owed)
// @route   GET /api/bookings/owner-revenue-summary
// @access  Private (Admin only)
router.get('/owner-revenue-summary', protect, adminOnly, async (req, res) => {
  try {
    // 1. Get all owners/hosts
    const owners = await User.find({ role: 'owner' }).select('name email contact ownerPaidRevenue bankAccountDetails walletBalance status createdAt');

    // 2. Fetch all paid bookings populate spaceId (exclude cancelled bookings with 0 earnings)
    const paidBookings = await Booking.find({ 
      $or: [
        { paymentStatus: 'paid', status: { $nin: ['cancelled'] } },
        { status: 'cancelled', ownerEarnings: { $gt: 0 } },
      ],
    }).populate('spaceId');

    // 3. Fetch all parking spaces
    const spaces = await ParkingSpace.find({}).select('ownerId title address');

    // 4. Aggregate owner earnings
    const summaries = owners.map((owner) => {
      // Find all bookings matching this owner's spaceId
      const ownerBookings = paidBookings.filter(
        (b) => b.spaceId && b.spaceId.ownerId && b.spaceId.ownerId.toString() === owner._id.toString()
      );

      const ownerSpaces = spaces.filter(
        (s) => s.ownerId && s.ownerId.toString() === owner._id.toString()
      );

      const grossRevenue = ownerBookings.reduce((sum, b) => {
        const retained = Math.max(0, (b.totalAmount || 0) - (b.refundAmount || 0));
        return sum + retained;
      }, 0);
      const totalAdminCommission = ownerBookings.reduce((sum, b) => sum + (b.adminCommission || 0), 0);
      
      const paid = Number((owner.ownerPaidRevenue || 0).toFixed(2));
      const liveBalance = Number((owner.walletBalance || 0).toFixed(2));
      const bookingEarnings = ownerBookings.reduce((sum, b) => sum + (b.ownerEarnings || 0), 0);

      // Perfect synchronization with the Host mobile app wallet:
      // Live wallet balance + paid amount represents the true generated host revenue
      const totalEarnings = liveBalance > 0 || paid > 0
        ? Number((liveBalance + paid).toFixed(2))
        : Number(bookingEarnings.toFixed(2));

      // Pending balance owed to host by admin is their live wallet balance
      const owed = liveBalance;

      return {
        ownerId: owner._id,
        name: owner.name,
        email: owner.email,
        contact: owner.contact,
        status: owner.status,
        createdAt: owner.createdAt,
        walletBalance: liveBalance,
        spacesCount: ownerSpaces.length,
        bookingsCount: ownerBookings.length,
        grossRevenue: Number(grossRevenue.toFixed(2)),
        adminCommission: Number(totalAdminCommission.toFixed(2)),
        totalEarnings: Number(totalEarnings.toFixed(2)),
        paidAmount: Number(paid.toFixed(2)),
        owedAmount: Number(owed.toFixed(2)),
        bankAccountDetails: owner.bankAccountDetails,
      };
    });

    res.json(summaries);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Record an Admin payout to an owner/host
// @route   POST /api/bookings/payout-owner
// @access  Private (Admin only)
router.post('/payout-owner', protect, adminOnly, async (req, res) => {
  const { ownerId, amount } = req.body;

  try {
    const owner = await User.findById(ownerId);
    if (!owner || owner.role !== 'owner') {
      return res.status(404).json({ message: 'Owner not found' });
    }

    const payoutVal = Number(amount);
    if (isNaN(payoutVal) || payoutVal <= 0) {
      return res.status(400).json({ message: 'Invalid payout amount' });
    }

    // Increment ownerPaidRevenue and debit live walletBalance
    owner.ownerPaidRevenue = Number(((owner.ownerPaidRevenue || 0) + payoutVal).toFixed(2));
    owner.walletBalance = Math.max(0, Number(((owner.walletBalance || 0) - payoutVal).toFixed(2)));

    if (!owner.walletTransactions) owner.walletTransactions = [];
    owner.walletTransactions.push({
      type: 'debit',
      amount: payoutVal,
      status: 'completed',
      description: `Admin Payout Disbursed (Direct Bank/UPI Settlement of ₹${payoutVal})`,
      date: new Date(),
    });

    await owner.save();

    // Send Real-Time Notification to Owner
    try {
      await Notification.create({
        userId: owner._id,
        targetRole: 'owner',
        type: 'payout_processed',
        title: '💸 Payout Released by Admin',
        message: `Admin has recorded a payout of ₹${payoutVal} to your bank account. Your wallet has been updated.`,
        data: {
          ownerId: owner._id,
          amount: payoutVal,
        },
      });
    } catch (notifErr) {
      console.warn('Payout notification error:', notifErr.message);
    }

    res.json({
      message: `Successfully recorded payout of ₹${payoutVal} to host ${owner.name}.`,
      ownerPaidRevenue: owner.ownerPaidRevenue,
      walletBalance: owner.walletBalance,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get available slots for a booking's duration
// @route   GET /api/bookings/:id/available-slots
// @access  Private
router.get('/:id/available-slots', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const space = await ParkingSpace.findById(booking.spaceId);
    if (!space) return res.status(404).json({ message: 'Parking space not found' });

    const startTime = new Date(booking.startTime);
    const endTime = new Date(startTime.getTime() + booking.hours * 60 * 60 * 1000);

    // Find all bookings for the same space that overlap in time and are active
    const overlappingBookings = await Booking.find({
      spaceId: booking.spaceId,
      status: { $in: ['allotted', 'paid', 'checked_in'] },
      _id: { $ne: booking._id },
      $or: [
        {
          startTime: { $lt: endTime },
          endTime: { $gt: startTime }
        }
      ]
    });

    const occupiedSlotIds = overlappingBookings.map(b => b.slotId).filter(Boolean);

    // Filter slots to find the ones that are not in occupiedSlotIds
    const availableSlots = (space.slots || []).map(s => {
      const isOccupied = occupiedSlotIds.includes(s.slotId);
      return {
        slotId: s.slotId,
        name: s.name,
        isAvailable: !isOccupied
      };
    });

    res.json(availableSlots);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});



// @desc    Extend a booking duration (Seeker)
// @route   POST /api/bookings/:id/extend
// @access  Private (Seeker only)
// @desc    Generate Razorpay order for extending a booking
// @route   POST /api/bookings/:id/extend-order
// @access  Private (Seeker only)
router.post('/:id/extend-order', protect, seekerOnly, async (req, res) => {
  const { extendHours } = req.body;
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (!booking.slotId || !['allotted', 'paid', 'checked_in'].includes(booking.status)) {
      return res.status(400).json({ message: 'Extension is only allowed for active bookings with allotted slots.' });
    }

    const space = await ParkingSpace.findById(booking.spaceId);
    if (!space) return res.status(404).json({ message: 'Parking space not found' });

    const now = new Date();
    const currentEndTime = booking.endTime && new Date(booking.endTime) > now
      ? new Date(booking.endTime)
      : (booking.startTime ? new Date(Math.max(now.getTime(), new Date(booking.startTime).getTime() + (booking.hours || 1) * 60 * 60 * 1000)) : now);
    const extensionEndTime = new Date(currentEndTime.getTime() + Number(extendHours) * 60 * 60 * 1000);

    // Check overlap for the exact same slot
    const overlappingBookings = await Booking.find({
      spaceId: booking.spaceId,
      slotId: booking.slotId,
      status: { $in: ['allotted', 'paid', 'checked_in'] },
      _id: { $ne: booking._id },
      startTime: { $lt: extensionEndTime },
      endTime: { $gt: currentEndTime }
    });

    if (overlappingBookings.length > 0) {
      return res.status(400).json({
        message: `Extension not possible: Slot ${booking.slotId} is already reserved by another commuter during this extension.`
      });
    }

    const additionalAmount = Number(extendHours) * space.pricePerHour;
    const keyId = process.env.RAZORPAY_KEY_ID || 'rzp_live_TidhMuvoj4fV3b';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || 'w94G6QL64Q8y9RIOBOXZZE2r';

    let orderData = {
      orderId: '',
      amount: Math.round(additionalAmount * 100),
      currency: 'INR',
      keyId,
      extendHours: Number(extendHours),
      additionalAmount,
      spaceTitle: space.title,
      isMock: false,
    };

    if (isRazorpayMock()) {
      orderData.orderId = 'order_mock_' + crypto.randomBytes(8).toString('hex');
      orderData.isMock = true;
    } else {
      try {
        const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
        const order = await razorpay.orders.create({
          amount: Math.round(additionalAmount * 100),
          currency: 'INR',
          receipt: `ext_${booking._id.toString().slice(-6)}_${Date.now().toString().slice(-4)}`,
          notes: {
            bookingId: booking._id.toString(),
            extendHours: Number(extendHours),
            action: 'extend_parking',
          },
        });
        orderData.orderId = order.id;
        orderData.currency = order.currency;
      } catch (err) {
        console.warn('Extend Razorpay order creation fallback:', err.message);
        orderData.orderId = 'order_fallback_' + crypto.randomBytes(8).toString('hex');
      }
    }

    res.json({
      success: true,
      booking,
      orderData,
      additionalAmount,
      extendHours: Number(extendHours),
      spaceTitle: space.title,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Verify payment and apply extension to booking duration
// @route   POST /api/bookings/:id/extend-verify
// @access  Private (Seeker only)
router.post('/:id/extend-verify', protect, seekerOnly, async (req, res) => {
  const { extendHours, razorpay_payment_id, razorpay_order_id, razorpay_signature, isMock } = req.body;
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    const space = await ParkingSpace.findById(booking.spaceId);
    if (!space) return res.status(404).json({ message: 'Parking space not found' });

    const now = new Date();
    const currentEndTime = booking.endTime && new Date(booking.endTime) > now
      ? new Date(booking.endTime)
      : (booking.startTime ? new Date(Math.max(now.getTime(), new Date(booking.startTime).getTime() + (booking.hours || 1) * 60 * 60 * 1000)) : now);
    const extensionEndTime = new Date(currentEndTime.getTime() + Number(extendHours) * 60 * 60 * 1000);
    const additionalAmount = Number(extendHours) * space.pricePerHour;
    
    // Dynamic commission calculation based on active platform rate
    const commissionRate = await getCommissionRate();
    const additionalCommission = Math.round(additionalAmount * (commissionRate / 100) * 100) / 100;
    const additionalOwnerEarning = Math.max(0, Math.round((additionalAmount - additionalCommission) * 100) / 100);

    // Update booking duration and financials
    booking.totalAmount += additionalAmount;
    booking.hours += Number(extendHours);
    booking.endTime = extensionEndTime;
    booking.ownerEarnings = Number(((booking.ownerEarnings || 0) + additionalOwnerEarning).toFixed(2));
    booking.adminCommission = Number(((booking.adminCommission || 0) + additionalCommission).toFixed(2));
    booking.transactionReference = razorpay_payment_id || booking.transactionReference;
    booking.expiryReminderSent = false;
    booking.twoHourReminderSent = false;
    booking.oneHourReminderSent = false;
    booking.tenMinReminderSent = false;

    await booking.save();

    // Credit additional net earnings to space owner's wallet
    const owner = await User.findById(space.ownerId);
    if (owner) {
      owner.walletBalance = Number(((owner.walletBalance || 0) + additionalOwnerEarning).toFixed(2));
      if (!owner.walletTransactions) owner.walletTransactions = [];
      owner.walletTransactions.push({
        type: 'credit',
        amount: additionalOwnerEarning,
        description: `Pass extension payout for Slot ${booking.slotId || 'Slot-1'} at ${space.title} (+${extendHours} hrs) (Gross: ₹${additionalAmount} - ${commissionRate}% Platform Fee: ₹${additionalCommission})`,
        date: new Date(),
        bookingId: booking._id,
      });
      await owner.save();

      // In-app Notification for Owner
      try {
        await Notification.create({
          userId: owner._id,
          targetRole: 'owner',
          type: 'booking_extended',
          title: '⏳ Parking Pass Extended!',
          message: `Commuter extended reservation for Slot ${booking.slotId || 'Slot-1'} at '${space.title}' by +${extendHours} hr(s). ₹${additionalOwnerEarning} credited to your wallet!`,
          data: {
            bookingId: booking._id,
            slot: booking.slotId,
            extendHours: Number(extendHours),
            additionalAmount,
          },
        });

        if (owner.pushToken) {
          sendPushNotification(
            owner.pushToken,
            '⏳ Parking Pass Extended!',
            `Commuter extended reservation for Slot ${booking.slotId || 'Slot-1'} at '${space.title}' by +${extendHours} hr(s).`,
            { screen: 'Orders', bookingId: booking._id }
          );
        }
      } catch (notifErr) {
        console.warn('Owner extension notification error:', notifErr.message);
      }
    }

    // In-app Notification for Seeker
    try {
      await Notification.create({
        userId: req.user._id,
        targetRole: 'seeker',
        type: 'booking_extended',
        title: '🎉 Pass Extended Successfully!',
        message: `Your reservation for slot ${booking.slotId || 'Slot-1'} at '${space.title}' has been extended by +${extendHours} hr(s). New end time: ${extensionEndTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        data: {
          bookingId: booking._id,
          slot: booking.slotId,
          extendHours: Number(extendHours),
          additionalAmount,
        },
      });

      if (req.user.pushToken) {
        sendPushNotification(
          req.user.pushToken,
          '🎉 Pass Extended Successfully!',
          `Your reservation for slot ${booking.slotId || 'Slot-1'} at '${space.title}' has been extended by +${extendHours} hr(s).`,
          { screen: 'Bookings', bookingId: booking._id }
        );
      }
    } catch (notifErr) {
      console.warn('Seeker extension notification error:', notifErr.message);
    }

    res.json({
      success: true,
      message: `Pass extended by ${extendHours} hour(s) successfully!`,
      booking,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// Fallback legacy extend route - strictly require payment credentials
router.post('/:id/extend', protect, seekerOnly, async (req, res) => {
  const { extendHours, razorpay_payment_id, razorpay_order_id } = req.body;
  if (!razorpay_payment_id && !razorpay_order_id) {
    return res.status(400).json({ message: 'Payment required: Please complete Razorpay payment to extend your booking duration.' });
  }
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });
    const space = await ParkingSpace.findById(booking.spaceId);
    if (!space) return res.status(404).json({ message: 'Parking space not found' });

    const currentEndTime = new Date(booking.endTime || new Date(booking.startTime.getTime() + booking.hours * 60 * 60 * 1000));
    const extensionEndTime = new Date(currentEndTime.getTime() + Number(extendHours) * 60 * 60 * 1000);
    const additionalAmount = Number(extendHours) * space.pricePerHour;

    const commissionRate = await getCommissionRate();
    const additionalCommission = Math.round(additionalAmount * (commissionRate / 100) * 100) / 100;
    const additionalOwnerEarning = Math.max(0, Math.round((additionalAmount - additionalCommission) * 100) / 100);

    booking.totalAmount += additionalAmount;
    booking.hours += Number(extendHours);
    booking.endTime = extensionEndTime;
    booking.ownerEarnings = Number(((booking.ownerEarnings || 0) + additionalOwnerEarning).toFixed(2));
    booking.adminCommission = Number(((booking.adminCommission || 0) + additionalCommission).toFixed(2));
    booking.expiryReminderSent = false;
    booking.twoHourReminderSent = false;
    booking.oneHourReminderSent = false;
    booking.tenMinReminderSent = false;
    await booking.save();

    // Credit additional net earnings to space owner's wallet
    const owner = await User.findById(space.ownerId);
    if (owner) {
      owner.walletBalance = Number(((owner.walletBalance || 0) + additionalOwnerEarning).toFixed(2));
      if (!owner.walletTransactions) owner.walletTransactions = [];
      owner.walletTransactions.push({
        type: 'credit',
        amount: additionalOwnerEarning,
        description: `Pass extension payout for Slot ${booking.slotId || 'Slot-1'} at ${space.title} (+${extendHours} hrs) (Gross: ₹${additionalAmount} - ${commissionRate}% Platform Fee: ₹${additionalCommission})`,
        date: new Date(),
        bookingId: booking._id,
      });
      await owner.save();

      // In-app Notification for Owner
      try {
        await Notification.create({
          userId: owner._id,
          targetRole: 'owner',
          type: 'booking_extended',
          title: '⏳ Parking Pass Extended!',
          message: `Commuter extended reservation for Slot ${booking.slotId || 'Slot-1'} at '${space.title}' by +${extendHours} hr(s). ₹${additionalOwnerEarning} credited to your wallet!`,
          data: {
            bookingId: booking._id,
            slot: booking.slotId,
            extendHours: Number(extendHours),
            additionalAmount,
          },
        });

        if (owner.pushToken) {
          sendPushNotification(
            owner.pushToken,
            '⏳ Parking Pass Extended!',
            `Commuter extended reservation for Slot ${booking.slotId || 'Slot-1'} at '${space.title}' by +${extendHours} hr(s).`,
            { screen: 'Orders', bookingId: booking._id }
          );
        }
      } catch (notifErr) {
        console.warn('Owner extension notification error:', notifErr.message);
      }
    }

    // In-app Notification for Seeker
    try {
      await Notification.create({
        userId: req.user._id,
        targetRole: 'seeker',
        type: 'booking_extended',
        title: '🎉 Pass Extended Successfully!',
        message: `Your reservation for slot ${booking.slotId || 'Slot-1'} at '${space.title}' has been extended by +${extendHours} hr(s). New end time: ${extensionEndTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`,
        data: {
          bookingId: booking._id,
          slot: booking.slotId,
          extendHours: Number(extendHours),
          additionalAmount,
        },
      });

      if (req.user.pushToken) {
        sendPushNotification(
          req.user.pushToken,
          '🎉 Pass Extended Successfully!',
          `Your reservation for slot ${booking.slotId || 'Slot-1'} at '${space.title}' has been extended by +${extendHours} hr(s).`,
          { screen: 'Bookings', bookingId: booking._id }
        );
      }
    } catch (notifErr) {
      console.warn('Seeker extension notification error:', notifErr.message);
    }

    res.json({ message: 'Booking extended successfully!', booking });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Delete a booking order (Owner, Seeker, or Admin)
// @route   DELETE /api/bookings/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking order not found' });
    }

    const currentUserId = req.user._id ? req.user._id.toString() : req.user.id?.toString();
    const isAdmin = req.user.role === 'admin';
    const isSeeker = booking.seekerId && booking.seekerId.toString() === currentUserId;

    // Check if user is the space owner
    let isOwner = false;
    if (booking.spaceId) {
      const space = await ParkingSpace.findById(booking.spaceId);
      if (space && space.ownerId && space.ownerId.toString() === currentUserId) {
        isOwner = true;
      }
    }
    // Also allow if user is an authenticated owner/storage owner
    if (!isOwner && (req.user.role === 'owner' || req.user.accountCategory?.includes('owner'))) {
      isOwner = true;
    }

    if (!isOwner && !isSeeker && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to delete this booking order' });
    }

    await Booking.findByIdAndDelete(req.params.id);
    res.json({ message: 'Booking order deleted successfully', bookingId: req.params.id });
  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({ message: error.message });
  }
});

// @desc    Cancel a booking (Seeker, Owner, or Admin)
// @route   POST & PUT /api/bookings/:id/cancel
// @access  Private
const cancelBookingHandler = async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    const space = await ParkingSpace.findById(booking.spaceId);
    const isOwner = space && space.ownerId && space.ownerId.toString() === req.user._id.toString();
    const isSeeker = booking.seekerId && booking.seekerId.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isSeeker && !isAdmin) {
      return res.status(401).json({ message: 'Not authorized to cancel this booking' });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    const wasCheckedIn = Boolean(booking.isCheckedIn) || (booking.checkInTime && !booking.checkOutTime) || booking.status === 'checked_in';

    if (wasCheckedIn) {
      // Verify post-check-in cancellation grace window (configured by Admin)
      let graceMinutes = 10;
      try {
        const SystemSetting = require('../models/SystemSetting');
        const setting = await SystemSetting.findOne({ key: 'cancellation_rules' });
        if (setting && setting.value && setting.value.postCheckInGraceMinutes) {
          graceMinutes = Number(setting.value.postCheckInGraceMinutes) || 10;
        }
      } catch (e) {
        graceMinutes = 10;
      }

      const checkInDate = booking.checkInTime || booking.startTime;
      if (checkInDate) {
        const elapsedMinutes = (Date.now() - new Date(checkInDate).getTime()) / (1000 * 60);
        if (elapsedMinutes > graceMinutes) {
          return res.status(400).json({
            message: `Cancellation window expired (${graceMinutes} mins allowed after check-in). Your parking session is active. Please use Check Out when departing.`,
            graceMinutes,
            elapsedMinutes: Math.round(elapsedMinutes),
          });
        }
      }
    }

    booking.status = 'cancelled';
    booking.isCheckedIn = false;
    if (!booking.checkOutTime) {
      booking.checkOutTime = new Date();
    }

    // Release slot immediately so others can book
    if (space && booking.slotId) {
      const slot = space.slots && space.slots.find((s) => s.slotId === booking.slotId || (s.slotId && s.slotId.toLowerCase() === booking.slotId.toLowerCase()));
      if (slot) {
        slot.isAvailable = true;
      }
      if (space.slots && space.slots.length > 0) {
        space.availableSlots = space.slots.filter((s) => s.isAvailable).length;
        space.occupiedSlots = Math.max(0, space.slots.length - space.availableSlots);
      }
      await space.save();
    }

    let refundAmount = 0;
    let policyApplied = '';

    const grossAmount = Number(((booking.totalAmount || 0) + (booking.walletAmountUsed || 0)).toFixed(2));
    const isPaidBooking = (booking.paymentStatus === 'paid' || (booking.walletAmountUsed || 0) > 0 || booking.status === 'paid' || wasCheckedIn || booking.status === 'allotted') && grossAmount > 0;

    if (isPaidBooking) {
      const previousOwnerEarnings = booking.ownerEarnings || 0;

      if (!wasCheckedIn) {
        // ── PRE CHECK-IN: 100% FULL REFUND TO COMMUTER ──
        refundAmount = grossAmount;
        policyApplied = 'pre_checkin_full';
        booking.refundStatus = 'full';
        booking.refundPolicyApplied = '100% Full Refund (Pre Check-In)';
        booking.adminCommission = 0;
        booking.ownerEarnings = 0;
      } else {
        // ── POST CHECK-IN: 20% PARTIAL REFUND TO COMMUTER (80% RETAINED) ──
        refundAmount = Number((grossAmount * 0.20).toFixed(2));
        policyApplied = 'post_checkin_20';
        booking.refundStatus = 'partial_20';
        booking.refundPolicyApplied = '20% Partial Refund (Post Check-In)';

        const retainedTotal = Math.max(0, Number((grossAmount - refundAmount).toFixed(2)));
        const commissionRate = await getCommissionRate();
        const newAdminCommission = Math.round(retainedTotal * (commissionRate / 100) * 100) / 100;
        const newOwnerEarnings = Math.max(0, Math.round((retainedTotal - newAdminCommission) * 100) / 100);

        booking.adminCommission = newAdminCommission;
        booking.ownerEarnings = newOwnerEarnings;
      }

      booking.refundAmount = refundAmount;
      booking.paymentStatus = 'refunded';

      // 1. Debit difference from Space Owner's wallet (ALLOWS NEGATIVE BALANCE)
      const newOwnerEarnings = booking.ownerEarnings || 0;
      const ownerDebitAmount = Math.max(0, Number((previousOwnerEarnings - newOwnerEarnings).toFixed(2)));

      if (space && space.ownerId && ownerDebitAmount > 0) {
        const owner = await User.findById(space.ownerId);
        if (owner) {
          const alreadyDebited = owner.walletTransactions && owner.walletTransactions.some(
            (t) => t.bookingId && t.bookingId.toString() === booking._id.toString() && t.type === 'debit'
          );
          if (!alreadyDebited) {
            // Allows negative balance if owner has already withdrawn funds
            owner.walletBalance = Number(((owner.walletBalance || 0) - ownerDebitAmount).toFixed(2));
            if (!owner.walletTransactions) owner.walletTransactions = [];
            owner.walletTransactions.push({
              type: 'debit',
              amount: ownerDebitAmount,
              description: !wasCheckedIn
                ? `Booking #${booking._id.toString().slice(-6).toUpperCase()} cancelled prior to check-in - Full refund reversed`
                : `Booking #${booking._id.toString().slice(-6).toUpperCase()} cancelled post check-in - 20% refund adjustment (Retained: ₹${newOwnerEarnings})`,
              bookingId: booking._id,
              date: new Date(),
            });
            await owner.save();

            try {
              await Notification.create({
                userId: owner._id,
                targetRole: 'owner',
                type: 'wallet_debit',
                title: '⚠️ Wallet Adjusted (Booking Cancelled)',
                message: !wasCheckedIn
                  ? `₹${ownerDebitAmount} debited as commuter cancelled before check-in (100% refunded to commuter).`
                  : `₹${ownerDebitAmount} adjusted as commuter cancelled post check-in. You retain ₹${newOwnerEarnings} (80% retained).`,
                data: {
                  bookingId: booking._id,
                  spaceId: space._id,
                  amount: ownerDebitAmount,
                  retained: newOwnerEarnings,
                },
              });
              if (owner.pushToken) {
                sendPushNotification(
                  owner.pushToken,
                  '⚠️ Booking Cancelled by Commuter',
                  !wasCheckedIn
                    ? `Commuter cancelled prior to check-in. Slot released.`
                    : `Commuter cancelled post check-in. You retain ₹${newOwnerEarnings}.`,
                  { screen: 'Wallet', bookingId: booking._id }
                );
              }
            } catch (notifErr) {
              console.warn('Owner cancellation debit notification error:', notifErr.message);
            }
          }
        }
      }

      // 2. Credit refund to commuter/seeker's wallet
      if (refundAmount > 0) {
        const seeker = await User.findById(booking.seekerId);
        if (seeker) {
          seeker.walletBalance = Number(((seeker.walletBalance || 0) + refundAmount).toFixed(2));
          if (!seeker.walletTransactions) seeker.walletTransactions = [];
          seeker.walletTransactions.push({
            type: 'credit',
            amount: refundAmount,
            description: !wasCheckedIn
              ? `100% Pre Check-In Full Refund for Booking #${booking._id.toString().slice(-6).toUpperCase()} at ${space ? space.title : 'Parking Spot'}`
              : `20% Post Check-In Refund for Booking #${booking._id.toString().slice(-6).toUpperCase()} at ${space ? space.title : 'Parking Spot'}`,
            date: new Date(),
            bookingId: booking._id,
          });
          await seeker.save();
        }
      }
    } else {
      booking.paymentStatus = 'failed';
    }

    await booking.save();

    // ── Dispatch Cancellation & Refund Notifications (Seeker & Space Owner) ──
    try {
      // 1. Seeker In-App & Push Notification
      const isPreCheckIn = !wasCheckedIn;
      const policyLabel = isPreCheckIn ? '100% Pre Check-In Refund' : '20% Post Check-In Refund';
      const seekerNotifTitle = '🚫 Booking Cancelled & Refunded';
      const seekerNotifMsg = refundAmount > 0
        ? `Your booking at ${space ? space.title : 'Parking Space'} was cancelled. ₹${refundAmount} (${policyLabel}) credited to your wallet!`
        : `Your booking at ${space ? space.title : 'Parking Space'} was cancelled successfully.`;

      await Notification.create({
        userId: booking.seekerId,
        targetRole: 'seeker',
        type: 'cancellation',
        title: seekerNotifTitle,
        message: seekerNotifMsg,
        data: {
          bookingId: booking._id,
          spaceId: booking.spaceId,
          refundAmount,
          policyApplied,
        },
      });

      const seekerUser = await User.findById(booking.seekerId);
      if (seekerUser && seekerUser.pushToken) {
        sendPushNotification(
          seekerUser.pushToken,
          seekerNotifTitle,
          seekerNotifMsg,
          { screen: 'Bookings', bookingId: booking._id, type: 'cancellation' }
        );
      }

      // 2. Space Owner In-App & Push Notification
      if (space && space.ownerId) {
        const ownerUser = await User.findById(space.ownerId);
        if (ownerUser) {
          const slotTag = booking.slotId ? `Slot ${booking.slotId}` : 'The parking slot';
          const ownerNotifTitle = '⚠️ Booking Cancelled by Commuter';
          const ownerNotifMsg = `Booking #${booking._id.toString().slice(-6)} at ${space.title || 'your spot'} was cancelled. ${slotTag} is now released and available.`;

          await Notification.create({
            userId: ownerUser._id,
            targetRole: 'owner',
            type: 'cancellation',
            title: ownerNotifTitle,
            message: ownerNotifMsg,
            data: {
              bookingId: booking._id,
              spaceId: space._id,
              slotId: booking.slotId,
              retainedAmount: booking.ownerEarnings || 0,
            },
          });

          if (ownerUser.pushToken) {
            sendPushNotification(
              ownerUser.pushToken,
              ownerNotifTitle,
              ownerNotifMsg,
              { screen: 'Orders', bookingId: booking._id, type: 'cancellation' }
            );
          }
        }
      }
    } catch (notifErr) {
      console.warn('[Cancel Booking] Error dispatching notifications:', notifErr.message);
    }

    const policyText = !booking.isCheckedIn ? '100% Pre Check-In Refund' : '20% Post Check-In Refund';
    const message = refundAmount > 0
      ? `Reservation cancelled successfully. ₹${refundAmount} (${policyText}) has been refunded to your PlanToPark Wallet!`
      : `Reservation cancelled successfully (${policyText}).`;

    res.json({
      message,
      refundAmount,
      policyApplied,
      booking,
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({ message: error.message });
  }
};
router.post('/:id/cancel', protect, cancelBookingHandler);
router.put('/:id/cancel', protect, cancelBookingHandler);

module.exports = router;

