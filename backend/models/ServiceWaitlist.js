const mongoose = require('mongoose');

const serviceWaitlistSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: true,
      trim: true,
    },
    contact: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      default: '',
      trim: true,
    },
    lat: {
      type: Number,
      default: null,
    },
    lng: {
      type: Number,
      default: null,
    },
    source: {
      type: String,
      enum: ['mobile', 'website'],
      default: 'mobile',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ServiceWaitlist', serviceWaitlistSchema);
