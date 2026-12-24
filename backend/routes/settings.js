const express = require('express');
const router = express.Router();
const SystemSetting = require('../models/SystemSetting');
const ServiceWaitlist = require('../models/ServiceWaitlist');
const { protect, adminOnly } = require('../middleware/auth');
const {
  getServiceAreasConfig,
  normalizeCityPayload,
  suggestIndianCities,
  resolveCityInfo,
  evaluateLocationAccess,
} = require('../utils/serviceAreas');

const DEFAULT_SUPPORT_SETTINGS = {
  supportEmail: 'plantopark@gmail.com',
  supportResponseNote: 'Contact us through email. If you have any query, response will be received within 24 to 48 hours.',
  supportPhone: '+91 8919360467',
  supportWhatsapp: '+91 8919360467',
  supportHours: '24/7 Dedicated Concierge & Emergency Desk',
  supportAddress: 'Plan To Park Tech Solutions, Hyderabad, Telangana, India',
  ownerSupportEmail: 'plantopark@gmail.com',
  ownerSupportPhone: '+91 8919360467',
  seekerSupportEmail: 'plantopark@gmail.com',
  seekerSupportPhone: '+91 8919360467',
  storageYardSupportEmail: 'plantopark@gmail.com',
  storageYardSupportPhone: '+91 8919360467',
  bankFinanceSupportEmail: 'plantopark@gmail.com',
  bankFinanceSupportPhone: '+91 8919360467',
};

// @desc    Get support contact info (public)
// @route   GET /api/settings/support
// @access  Public
router.get('/support', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    let setting = await SystemSetting.findOne({ key: 'support_contacts' });
    if (!setting) {
      setting = await SystemSetting.create({
        key: 'support_contacts',
        value: DEFAULT_SUPPORT_SETTINGS,
        description: '24/7 PlanToPark Help Desk and Contact Details for all roles',
      });
    }
    // Merge any missing keys with defaults
    const val = setting.value || {};
    const merged = { ...DEFAULT_SUPPORT_SETTINGS, ...val };

    // If supportEmail is configured, ensure it propagates to all role aliases
    if (merged.supportEmail) {
      merged.ownerSupportEmail = merged.supportEmail;
      merged.seekerSupportEmail = merged.supportEmail;
      merged.storageYardSupportEmail = merged.supportEmail;
      merged.bankFinanceSupportEmail = merged.supportEmail;
    }
    if (merged.supportPhone) {
      merged.ownerSupportPhone = merged.supportPhone;
      merged.seekerSupportPhone = merged.supportPhone;
      merged.storageYardSupportPhone = merged.supportPhone;
      merged.bankFinanceSupportPhone = merged.supportPhone;
    }

    res.json(merged);
  } catch (err) {
    res.status(500).json({ message: err.message, fallback: DEFAULT_SUPPORT_SETTINGS });
  }
});

// @desc    Update support contact info (admin only)
// @route   PUT /api/settings/support
// @access  Private (Admin)
router.put('/support', protect, adminOnly, async (req, res) => {
  try {
    let setting = await SystemSetting.findOne({ key: 'support_contacts' });
    const currentValue = setting?.value || DEFAULT_SUPPORT_SETTINGS;
    const updatedValue = {
      ...currentValue,
      ...req.body,
    };

    // If supportEmail was updated, keep all role email aliases in sync
    if (req.body.supportEmail) {
      updatedValue.supportEmail = req.body.supportEmail.trim();
      updatedValue.ownerSupportEmail = req.body.supportEmail.trim();
      updatedValue.seekerSupportEmail = req.body.supportEmail.trim();
      updatedValue.storageYardSupportEmail = req.body.supportEmail.trim();
      updatedValue.bankFinanceSupportEmail = req.body.supportEmail.trim();
    }
    // If supportPhone was updated, keep all role phone aliases in sync
    if (req.body.supportPhone) {
      updatedValue.supportPhone = req.body.supportPhone.trim();
      updatedValue.ownerSupportPhone = req.body.supportPhone.trim();
      updatedValue.seekerSupportPhone = req.body.supportPhone.trim();
      updatedValue.storageYardSupportPhone = req.body.supportPhone.trim();
      updatedValue.bankFinanceSupportPhone = req.body.supportPhone.trim();
    }

    setting = await SystemSetting.findOneAndUpdate(
      { key: 'support_contacts' },
      { value: updatedValue, description: '24/7 PlanToPark Help Desk and Contact Details for all roles' },
      { upsert: true, new: true }
    );

    res.json({ message: 'Support contact details updated successfully', data: setting.value });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @desc    Get post-check-in cancellation grace period (public/seeker)
// @route   GET /api/settings/cancellation-rules
// @access  Public
router.get('/cancellation-rules', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    let setting = await SystemSetting.findOne({ key: 'cancellation_rules' });
    if (!setting) {
      setting = await SystemSetting.create({
        key: 'cancellation_rules',
        value: { postCheckInGraceMinutes: 10 },
        description: 'Post-check-in cancellation grace window (minutes) before cancellation locks',
      });
    }
    const graceMinutes = Number(setting.value?.postCheckInGraceMinutes) || 10;
    res.json({ postCheckInGraceMinutes: graceMinutes });
  } catch (err) {
    res.status(500).json({ postCheckInGraceMinutes: 10, message: err.message });
  }
});

// @desc    Update post-check-in cancellation grace period (admin only)
// @route   PUT /api/settings/cancellation-rules
// @access  Private (Admin)
router.put('/cancellation-rules', protect, adminOnly, async (req, res) => {
  try {
    const minutes = Math.max(1, Number(req.body.postCheckInGraceMinutes) || 10);
    const setting = await SystemSetting.findOneAndUpdate(
      { key: 'cancellation_rules' },
      {
        value: { postCheckInGraceMinutes: minutes },
        description: 'Post-check-in cancellation grace window (minutes) before cancellation locks',
      },
      { upsert: true, new: true }
    );
    res.json({
      message: `Cancellation grace window updated to ${minutes} minutes.`,
      postCheckInGraceMinutes: minutes,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─── SERVICE AREAS & CITY GEOFENCING ──────────────────────────────────────────

// @desc    Get active launch cities, mode (selected_cities / all_india), and presets
// @route   GET /api/settings/service-areas
// @access  Public
router.get('/service-areas', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const config = await getServiceAreasConfig();
    res.json(config);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @desc    Check if a coordinate or city name is allowed under current service area rules
// @route   GET /api/settings/service-areas/check?lat=...&lng=...&city=...
// @access  Public
router.get('/service-areas/check', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
  try {
    const { lat, lng, city } = req.query;
    const result = await evaluateLocationAccess({ lat, lng, city });
    res.json(result);
  } catch (err) {
    res.status(500).json({ allowed: true, message: err.message });
  }
});

// @desc    Update launch cities, per-city radius, and All Over India toggle (Admin)
// @route   PUT /api/settings/service-areas
// @access  Private (Admin)
router.put('/service-areas', protect, adminOnly, async (req, res) => {
  try {
    const { mode, strictPreLoginBlock, cities } = req.body;
    const normalizedMode = mode === 'all_india' ? 'all_india' : 'selected_cities';
    const cleanCities = Array.isArray(cities)
      ? cities.map(normalizeCityPayload).filter((c) => c.name && !isNaN(c.lat) && !isNaN(c.lng))
      : [];

    if (normalizedMode === 'selected_cities' && cleanCities.length === 0) {
      return res.status(400).json({ message: 'Please keep at least one city in Selected Cities mode.' });
    }

    const updatedValue = {
      mode: normalizedMode,
      strictPreLoginBlock: strictPreLoginBlock !== false,
      cities: cleanCities,
    };

    await SystemSetting.findOneAndUpdate(
      { key: 'service_areas' },
      {
        value: updatedValue,
        description: 'Active launch cities, service radii, and All-Over-India mode toggle',
      },
      { upsert: true, new: true }
    );

    const fresh = await getServiceAreasConfig();
    res.json({
      message:
        normalizedMode === 'all_india'
          ? 'Platform opened All Over India!'
          : `Service areas updated (${cleanCities.filter((c) => c.isActive).length} active cities).`,
      ...fresh,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @desc    Autocomplete city suggestions across India (Rapido-style search dropdown)
// @route   GET /api/settings/service-areas/suggest?q=...
// @access  Private (Admin)
router.get('/service-areas/suggest', protect, adminOnly, async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    const suggestions = await suggestIndianCities(q);
    res.json({ suggestions });
  } catch (err) {
    res.status(500).json({ suggestions: [], message: err.message });
  }
});

// @desc    Resolve any Indian city name to center coordinates & recommended radius (Admin)
// @route   POST /api/settings/service-areas/resolve-city
// @access  Private (Admin)
router.post('/service-areas/resolve-city', protect, adminOnly, async (req, res) => {
  try {
    const { cityName } = req.body;
    if (!cityName || !String(cityName).trim()) {
      return res.status(400).json({ message: 'City name is required' });
    }
    const resolved = await resolveCityInfo(cityName);
    if (!resolved) {
      return res.status(404).json({ message: `Could not locate "${cityName}". Try entering exact city name.` });
    }
    res.json(resolved);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @desc    Submit a "Coming Soon - Notify Me" request from an unsupported city
// @route   POST /api/settings/service-waitlist
// @access  Public
router.post('/service-waitlist', async (req, res) => {
  try {
    const { city, contact, name, lat, lng, source } = req.body;
    if (!contact || !String(contact).trim()) {
      return res.status(400).json({ message: 'Phone number or email is required.' });
    }
    const entry = await ServiceWaitlist.create({
      city: String(city || 'Unknown City').trim(),
      contact: String(contact).trim(),
      name: String(name || '').trim(),
      lat: lat ? Number(lat) : null,
      lng: lng ? Number(lng) : null,
      source: source === 'website' ? 'website' : 'mobile',
    });
    res.status(201).json({ message: `We'll notify you as soon as PlanToPark launches in ${entry.city}!`, entry });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// @desc    Get Coming Soon waitlist demand grouped & listed for Admin
// @route   GET /api/settings/service-waitlist
// @access  Private (Admin)
router.get('/service-waitlist', protect, adminOnly, async (req, res) => {
  try {
    const entries = await ServiceWaitlist.find().sort({ createdAt: -1 }).limit(100);
    const cityCounts = {};
    entries.forEach((e) => {
      const c = e.city || 'Unknown';
      cityCounts[c] = (cityCounts[c] || 0) + 1;
    });
    res.json({ entries, cityCounts });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;

