const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      enum: ['seeker', 'owner', 'admin'],
      default: 'seeker',
    },
    accountCategory: {
      type: String,
      enum: ['standard', 'vehicle_storage_owner', 'bank_finance_seeker'],
      default: 'standard',
    },
    organizationName: {
      type: String,
      default: '',
    },
    landAcres: {
      type: Number,
      default: 0,
    },
    fencingType: {
      type: String,
      default: '',
    },
    hasSecurityGuards: {
      type: Boolean,
      default: false,
    },
    uniqueId: {
      type: String,
      sparse: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'verified',
    },
    profileImage: {
      type: String,
      default: '',
    },
    driverLicenseNumber: {
      type: String,
      default: '',
    },
    driverLicenseImage: {
      type: String,
      default: '',
    },
    bankAccountDetails: {
      accountName: { type: String, default: '' },
      accountNumber: { type: String, default: '' },
      ifscCode: { type: String, default: '' },
      bankName: { type: String, default: '' },
      upiId: { type: String, default: '' },
    },
    contact: {
      type: String,
      default: '',
      trim: true,
    },
    address: {
      type: String,
      default: '',
      trim: true,
    },
    registrationMethod: {
      type: String,
      default: 'email',
      trim: true,
    },
    favorites: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'ParkingSpace',
      }
    ],
    vehicles: [
      {
        plateNumber: { type: String, required: true },
        vehicleType: { type: String, required: true },
        model: { type: String },
      }
    ],
    ownerPaidRevenue: {
      type: Number,
      default: 0, // Track how much the admin has paid to this host/owner
    },
    walletBalance: {
      type: Number,
      default: 0,
    },
    pushToken: {
      type: String,
      default: '',
    },
    walletTransactions: [
      {
        type: { type: String, enum: ['credit', 'debit'], default: 'credit' },
        status: { type: String, enum: ['pending', 'completed', 'rejected'], default: 'completed' },
        amount: { type: Number, required: true },
        description: { type: String, default: 'Refund' },
        date: { type: Date, default: Date.now },
        bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking' },
        payoutRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'PayoutRequest' },
      }
    ],
    resetPasswordOtp: {
      type: String,
      default: null,
    },
    resetPasswordToken: {
      type: String,
      default: null,
    },
    resetPasswordExpire: {
      type: Date,
      default: null,
    },
    previousPassword: {
      type: String,
      default: null,
    },
    passwordChangedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) {
    return next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password
userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Compound unique index so an email can have separate accounts per role (seeker, owner, admin)
userSchema.index({ email: 1, role: 1 }, { unique: true });

const User = mongoose.model('User', userSchema);
module.exports = User;
