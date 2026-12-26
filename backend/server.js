const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

// ⚠️ MUST be called FIRST before any module that reads process.env
dotenv.config();

const connectDB = require('./config/db');

// Models
const User = require('./models/User');

// Routes (loaded AFTER dotenv.config so env vars are available at module init)
const authRoutes = require('./routes/auth');
const spaceRoutes = require('./routes/spaces');
const bookingRoutes = require('./routes/bookings');
const analyticsRoutes = require('./routes/analytics');
const reviewRoutes = require('./routes/reviews');
const complaintRoutes = require('./routes/complaints');
const notificationRoutes = require('./routes/notifications');
const { router: walletRoutes } = require('./routes/wallet');

// Connect to Database
connectDB();

const app = express();

// Middlewares
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Serve local uploads directory directly from local AWS server disk (both /uploads and /api/uploads)
app.use('/api/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/spaces', spaceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/wallet', walletRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/complaints', complaintRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/terms', require('./routes/terms'));
app.use('/api/faqs', require('./routes/faqs'));
app.use('/api/settings', require('./routes/settings'));

// Root health check
app.get('/', (req, res) => {
  res.json({
    status: 'PlanToPark API is running',
    storage: '✅ Local AWS Server Disk (/uploads)',
    database: '✅ Self-Hosted MongoDB (AWS Server)',
    smtp: process.env.SMTP_HOST ? '✅ Configured' : '⚠️ Console OTP mode',
  });
});

// Seed default Admin account if none exists
const seedAdmin = async () => {
  try {
    const adminEmail = 'plantopark@gmail.com';
    const adminExists = await User.findOne({ email: adminEmail });
    if (!adminExists) {
      await User.create({
        name: 'System Admin',
        email: adminEmail,
        password: 'Plan2park@12',
        role: 'admin',
        contact: '8919360467',
        status: 'verified',
        isEmailVerified: true,
      });
      console.log('✅ Default Admin seeded → plantopark@gmail.com / Plan2park@12');
    }
  } catch (error) {
    console.error('Error seeding admin:', error.message);
  }
};

// Auto-complete expired bookings & dispatch tier-based pre-expiry reminders every 30 seconds
// - 1-Day / Long Bookings (daily/weekly/monthly or >= 24h): 2 hours before & 1 hour before expiry
// - 1-Hour / Short Bookings (< 24h): 10 minutes before expiry
const autoCompleteExpiredBookings = async () => {
  try {
    const Booking = require('./models/Booking');
    const ParkingSpace = require('./models/ParkingSpace');
    const Notification = require('./models/Notification');
    const User = require('./models/User');
    const { sendPushNotification } = require('./utils/pushNotifier');

    const now = new Date();
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);

    const formatDurationLabel = (b) => {
      if (b.bookingType === 'daily') return '1-Day';
      if (b.bookingType === 'weekly') return '1-Week';
      if (b.bookingType === 'monthly') return '1-Month';
      const hrs = Number(b.hours) || 1;
      return hrs >= 24 && hrs % 24 === 0 ? `${hrs / 24}-Day` : `${hrs}-hour`;
    };

    const dispatchSeekerReminder = async (booking, space, title, message) => {
      if (!booking.seekerId) return;
      const spaceTitle = space?.title || space?.address || 'your parking spot';
      await Notification.create({
        userId: booking.seekerId,
        targetRole: 'seeker',
        type: 'booking_expiry',
        title,
        message,
        data: {
          bookingId: booking._id,
          spaceId: booking.spaceId,
          spaceTitle,
          slot: booking.slotId || '',
          expiresAt: booking.endTime,
        },
      });

      const seeker = await User.findById(booking.seekerId);
      if (seeker && seeker.pushToken) {
        sendPushNotification(seeker.pushToken, title, message, {
          screen: 'Bookings',
          bookingId: booking._id,
        });
      }
    };

    // 1. Pre-Expiry Reminders for active bookings ending within the next 2 hours
    const upcomingExpiryBookings = await Booking.find({
      status: { $in: ['paid', 'checked_in'] },
      endTime: { $gt: now, $lte: twoHoursLater },
    });

    for (const booking of upcomingExpiryBookings) {
      try {
        const remainingMs = new Date(booking.endTime).getTime() - now.getTime();
        const remainingMins = remainingMs / (60 * 1000);
        const totalHrs = Number(booking.hours) || 1;
        const isLongBooking =
          ['daily', 'weekly', 'monthly'].includes(booking.bookingType) || totalHrs >= 24;

        const space = await ParkingSpace.findById(booking.spaceId);
        const spaceTitle = space?.title || space?.address || 'your parking spot';
        const endFormatted = new Date(booking.endTime).toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
        });

        let bookingModified = false;

        if (isLongBooking) {
          // 1-Day / Long Booking -> 2 Hours before AND 1 Hour before expiry
          if (remainingMins <= 120 && remainingMins > 60 && !booking.twoHourReminderSent) {
            await dispatchSeekerReminder(
              booking,
              space,
              '⏳ 2 Hours Left — Parking Expiring Soon',
              `Your ${formatDurationLabel(booking)} parking at ${spaceTitle} (Slot ${booking.slotId || 'Reserved'}) ends in 2 hours at ${endFormatted}. Plan your departure or extend your pass in the app.`
            );
            booking.twoHourReminderSent = true;
            bookingModified = true;
          }

          if (remainingMins <= 60 && !booking.oneHourReminderSent) {
            await dispatchSeekerReminder(
              booking,
              space,
              '⚠️ 1 Hour Left — Parking Expiring Soon',
              `Reminder: Your ${formatDurationLabel(booking)} parking at ${spaceTitle} (Slot ${booking.slotId || 'Reserved'}) expires in 1 hour at ${endFormatted}. Check out on time or extend now.`
            );
            booking.oneHourReminderSent = true;
            booking.twoHourReminderSent = true;
            bookingModified = true;
          }
        } else {
          // Hourly / Short Booking (< 24h) -> 10 Minutes before expiry (plus optional 1h alert if >= 3h booking)
          if (totalHrs >= 3 && remainingMins <= 60 && remainingMins > 15 && !booking.oneHourReminderSent) {
            await dispatchSeekerReminder(
              booking,
              space,
              '⏳ 1 Hour Left — Parking Expiring Soon',
              `Your ${formatDurationLabel(booking)} parking at ${spaceTitle} (Slot ${booking.slotId || 'Reserved'}) ends in 1 hour at ${endFormatted}.`
            );
            booking.oneHourReminderSent = true;
            bookingModified = true;
          }

          if (remainingMins <= 10 && !booking.tenMinReminderSent && !booking.expiryReminderSent) {
            await dispatchSeekerReminder(
              booking,
              space,
              '⚠️ 10 Minutes Left — Parking Expiring Soon!',
              `Hurry! Your ${formatDurationLabel(booking)} parking at ${spaceTitle} (Slot ${booking.slotId || 'Reserved'}) expires in 10 minutes at ${endFormatted}. Please move your vehicle or extend time.`
            );
            booking.tenMinReminderSent = true;
            booking.expiryReminderSent = true;
            bookingModified = true;
          }
        }

        if (bookingModified) {
          await booking.save();
        }
      } catch (remErr) {
        console.warn('[Pre-Expiry Reminder] Error:', remErr.message);
      }
    }

    // 2. Find all active/checked-in/paid bookings that reached or exceeded their booked endTime
    const expiredBookings = await Booking.find({
      status: { $in: ['paid', 'checked_in'] },
      endTime: { $lte: now },
    });

    if (expiredBookings.length > 0) {
      for (const booking of expiredBookings) {
        booking.status = 'completed';
        if (!booking.checkOutTime) {
          booking.checkOutTime = booking.endTime || now;
        }
        await booking.save();

        // Release the slot in the parking space so it becomes available for new drivers
        let space = null;
        if (booking.spaceId) {
          try {
            space = await ParkingSpace.findById(booking.spaceId);
            if (space && space.slots && booking.slotId) {
              const slot = space.slots.find((s) => s.slotId === booking.slotId);
              if (slot) {
                slot.isAvailable = true;
                await space.save();
              }
            }
          } catch (spaceErr) {
            console.error(`[Auto-Complete] Error releasing slot ${booking.slotId}:`, spaceErr.message);
          }
        }

        const spaceTitle = space?.title || space?.address || 'your parking spot';
        const durationLabel = formatDurationLabel(booking);

        // Notify Seeker & Space Owner (Both In-App DB Notification + External Status Bar FCM Push)
        try {
          if (booking.seekerId) {
            const seekerTitle = '⏱️ Parking Session Completed';
            const seekerMsg = `Your ${durationLabel} booking at ${spaceTitle} (Slot ${booking.slotId || 'Reserved'}) has ended. Thank you for parking with PlanToPark!`;

            await Notification.create({
              userId: booking.seekerId,
              targetRole: 'seeker',
              type: 'booking_expiry',
              title: seekerTitle,
              message: seekerMsg,
              data: {
                bookingId: booking._id,
                spaceId: booking.spaceId,
                spaceTitle,
                slot: booking.slotId || '',
                expiresAt: booking.endTime,
              },
            });

            const seeker = await User.findById(booking.seekerId);
            if (seeker && seeker.pushToken) {
              sendPushNotification(seeker.pushToken, seekerTitle, seekerMsg, {
                screen: 'Notifications',
                bookingId: booking._id,
              });
            }
          }

          if (space && space.ownerId) {
            const ownerTitle = '🅿️ Slot Released';
            const ownerMsg = `${durationLabel} booking for slot ${booking.slotId || ''} at ${spaceTitle} has ended. Slot is now available for new bookings.`;

            await Notification.create({
              userId: space.ownerId,
              targetRole: 'owner',
              type: 'booking_completed',
              title: ownerTitle,
              message: ownerMsg,
              data: {
                bookingId: booking._id,
                spaceId: booking.spaceId,
                spaceTitle,
                slot: booking.slotId || '',
                expiresAt: booking.endTime,
              },
            });

            const owner = await User.findById(space.ownerId);
            if (owner && owner.pushToken) {
              sendPushNotification(owner.pushToken, ownerTitle, ownerMsg, {
                screen: 'Notifications',
                bookingId: booking._id,
              });
            }
          }
        } catch (notifErr) {
          console.warn('[Auto-Complete Notification Error]:', notifErr.message);
        }
      }

      console.log(`[Auto-Complete] Automatically completed ${expiredBookings.length} expired parking sessions and released their slots.`);
    }
  } catch (err) {
    console.error('[Auto-Complete Error]:', err.message);
  }
};

setTimeout(seedAdmin, 3000);
setTimeout(autoCompleteExpiredBookings, 5000);
setInterval(autoCompleteExpiredBookings, 30000);


// Global error handler
app.use((err, req, res, next) => {
  if (err && err.name === 'MulterError') {
    console.error('Multer upload error:', err.message, err.field);
    return res.status(400).json({
      message: `Upload error: ${err.message}${err.field ? ` (${err.field})` : ''}`,
    });
  }
  const statusCode = res.statusCode === 200 ? 500 : res.statusCode;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? null : err.stack,
  });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📂 Image Storage: Local AWS Server Disk (/uploads)`);
  console.log(`🗄️  Database: Self-Hosted MongoDB on AWS Server`);
  console.log(`📧 SMTP: ${process.env.SMTP_HOST ? `${process.env.SMTP_HOST}:${process.env.SMTP_PORT}` : 'Not configured — OTP printed to console'}`);
});
