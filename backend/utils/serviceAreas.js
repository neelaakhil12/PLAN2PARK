const SystemSetting = require('../models/SystemSetting');
const { googleForwardGeocode, googleReverseGeocode } = require('./googleGeocode');

const INDIAN_CITY_PRESETS = [
  { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385044, lng: 78.486671, radiusKm: 45 },
  { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', lat: 12.971599, lng: 77.594566, radiusKm: 40 },
  { id: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.506174, lng: 80.648015, radiusKm: 25 },
  { id: 'visakhapatnam', name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.686816, lng: 83.218482, radiusKm: 30 },
  { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.082680, lng: 80.270718, radiusKm: 40 },
  { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.075984, lng: 72.877656, radiusKm: 45 },
  { id: 'delhi_ncr', name: 'Delhi NCR', state: 'Delhi', lat: 28.613939, lng: 77.209021, radiusKm: 50 },
  { id: 'pune', name: 'Pune', state: 'Maharashtra', lat: 18.520430, lng: 73.856744, radiusKm: 35 },
  { id: 'warangal', name: 'Warangal', state: 'Telangana', lat: 17.968901, lng: 79.594054, radiusKm: 20 },
  { id: 'tirupati', name: 'Tirupati', state: 'Andhra Pradesh', lat: 13.628756, lng: 79.419179, radiusKm: 20 },
  { id: 'kolkata', name: 'Kolkata', state: 'West Bengal', lat: 22.572646, lng: 88.363895, radiusKm: 35 },
  { id: 'ahmedabad', name: 'Ahmedabad', state: 'Gujarat', lat: 23.022505, lng: 72.571362, radiusKm: 35 },
  { id: 'jaipur', name: 'Jaipur', state: 'Rajasthan', lat: 26.912434, lng: 75.787271, radiusKm: 30 },
  { id: 'kochi', name: 'Kochi', state: 'Kerala', lat: 9.931233, lng: 76.267304, radiusKm: 25 },
];

const DEFAULT_SERVICE_AREAS = {
  mode: 'selected_cities', // 'selected_cities' | 'all_india'
  strictPreLoginBlock: true,
  cities: [
    {
      id: 'hyderabad',
      name: 'Hyderabad',
      state: 'Telangana',
      lat: 17.385044,
      lng: 78.486671,
      radiusKm: 45,
      isActive: true,
    },
  ],
};

function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function normalizeCityPayload(cityObj = {}) {
  const name = String(cityObj.name || '').trim();
  const id = String(cityObj.id || name.toLowerCase().replace(/[^a-z0-9]+/g, '_')).replace(/^_|_$/g, '');
  return {
    id: id || `city_${Date.now()}`,
    name,
    state: String(cityObj.state || '').trim(),
    lat: Number(cityObj.lat),
    lng: Number(cityObj.lng),
    radiusKm: Math.max(1, Math.min(500, Number(cityObj.radiusKm) || 40)),
    isActive: cityObj.isActive !== false,
  };
}

async function getServiceAreasConfig() {
  let setting = await SystemSetting.findOne({ key: 'service_areas' });
  if (!setting) {
    setting = await SystemSetting.create({
      key: 'service_areas',
      value: DEFAULT_SERVICE_AREAS,
      description: 'Active launch cities, service radii, and All-Over-India mode toggle',
    });
  }
  const val = setting.value || {};
  const mode = val.mode === 'all_india' ? 'all_india' : 'selected_cities';
  const strictPreLoginBlock = val.strictPreLoginBlock !== false;
  const rawCities = Array.isArray(val.cities) ? val.cities : DEFAULT_SERVICE_AREAS.cities;
  const cities = rawCities
    .map(normalizeCityPayload)
    .filter((c) => c.name && !isNaN(c.lat) && !isNaN(c.lng));

  return {
    mode,
    strictPreLoginBlock,
    cities: cities.length > 0 ? cities : DEFAULT_SERVICE_AREAS.cities,
    presets: INDIAN_CITY_PRESETS,
  };
}

/**
 * Resolve any city name in India via local preset table first, then Google Forward Geocode
 */
async function resolveCityInfo(cityName) {
  const clean = String(cityName || '').trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();

  const preset = INDIAN_CITY_PRESETS.find(
    (p) => p.name.toLowerCase() === lower || lower.includes(p.name.toLowerCase()) || p.id === lower
  );
  if (preset) {
    return { ...preset, isActive: true };
  }

  const geo = await googleForwardGeocode(`${clean}, India`);
  if (geo && !isNaN(geo.lat) && !isNaN(geo.lng)) {
    return normalizeCityPayload({
      name: geo.city || clean,
      state: '',
      lat: geo.lat,
      lng: geo.lng,
      radiusKm: 35,
      isActive: true,
    });
  }
  return null;
}

/**
 * Evaluate whether coordinates or a city name fall inside active service areas
 */
async function evaluateLocationAccess({ lat, lng, city } = {}) {
  const config = await getServiceAreasConfig();
  const activeCities = config.cities.filter((c) => c.isActive);

  if (config.mode === 'all_india') {
    return {
      allowed: true,
      mode: 'all_india',
      strictPreLoginBlock: false,
      matchedCity: 'All Over India',
      activeCities,
      message: 'PlanToPark is live all over India!',
    };
  }

  const numLat = lat !== undefined && lat !== null && lat !== '' ? Number(lat) : null;
  const numLng = lng !== undefined && lng !== null && lng !== '' ? Number(lng) : null;

  // 1. Coordinate-based geofence check
  if (numLat !== null && numLng !== null && !isNaN(numLat) && !isNaN(numLng) && numLat !== 0 && numLng !== 0) {
    let bestMatch = null;
    let nearestCity = null;

    for (const c of activeCities) {
      const distKm = Math.round(haversineKm(numLat, numLng, c.lat, c.lng) * 10) / 10;
      if (!nearestCity || distKm < nearestCity.distanceKm) {
        nearestCity = { ...c, distanceKm: distKm };
      }
      if (distKm <= c.radiusKm) {
        if (!bestMatch || distKm < bestMatch.distanceKm) {
          bestMatch = { ...c, distanceKm: distKm };
        }
      }
    }

    if (bestMatch) {
      return {
        allowed: true,
        mode: 'selected_cities',
        strictPreLoginBlock: config.strictPreLoginBlock,
        matchedCity: bestMatch.name,
        distanceKm: bestMatch.distanceKm,
        radiusKm: bestMatch.radiusKm,
        activeCities,
        message: `Live in ${bestMatch.name}`,
      };
    }

    // Outside active radius — detect user's current city name for "Coming Soon to <City>"
    let detectedCity = '';
    const nearestPreset = INDIAN_CITY_PRESETS.find((p) => haversineKm(numLat, numLng, p.lat, p.lng) <= p.radiusKm + 15);
    if (nearestPreset) {
      detectedCity = nearestPreset.name;
    } else {
      try {
        const rev = await googleReverseGeocode(numLat, numLng);
        if (rev?.city) detectedCity = rev.city;
      } catch (e) {
        // Ignore reverse geocode failure
      }
    }

    return {
      allowed: false,
      mode: 'selected_cities',
      strictPreLoginBlock: config.strictPreLoginBlock,
      detectedCity: detectedCity || city || 'your city',
      nearestCity: nearestCity?.name || activeCities[0]?.name || 'Hyderabad',
      distanceToNearestKm: nearestCity?.distanceKm || null,
      activeCities,
      message: `Coming soon to ${detectedCity || 'your city'}`,
    };
  }

  // 2. Fallback: city-name check (e.g., manual selection when GPS is off)
  const cleanCity = String(city || '').trim().toLowerCase();
  if (cleanCity) {
    const matched = activeCities.find(
      (c) =>
        c.name.toLowerCase() === cleanCity ||
        cleanCity.includes(c.name.toLowerCase()) ||
        (c.name.toLowerCase() === 'hyderabad' &&
          ['secunderabad', 'cyberabad', 'meerpet', 'gachibowli', 'madhapur', 'kukatpally', 'lb nagar', 'shamshabad'].some((a) =>
            cleanCity.includes(a)
          ))
    );
    if (matched) {
      return {
        allowed: true,
        mode: 'selected_cities',
        strictPreLoginBlock: config.strictPreLoginBlock,
        matchedCity: matched.name,
        activeCities,
        message: `Live in ${matched.name}`,
      };
    }
    return {
      allowed: false,
      mode: 'selected_cities',
      strictPreLoginBlock: config.strictPreLoginBlock,
      detectedCity: city,
      nearestCity: activeCities[0]?.name || 'Hyderabad',
      activeCities,
      message: `Coming soon to ${city}`,
    };
  }

  // No location supplied
  return {
    allowed: activeCities.length === 0,
    needsLocation: true,
    mode: 'selected_cities',
    strictPreLoginBlock: config.strictPreLoginBlock,
    activeCities,
    message: 'Location check required',
  };
}

module.exports = {
  INDIAN_CITY_PRESETS,
  DEFAULT_SERVICE_AREAS,
  haversineKm,
  normalizeCityPayload,
  getServiceAreasConfig,
  resolveCityInfo,
  evaluateLocationAccess,
};
