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

// Comprehensive Pan-India Cities & Towns Directory for instant Rapido-style autocomplete suggestions
const INDIAN_CITIES_DIRECTORY = [
  ...INDIAN_CITY_PRESETS,
  // Andhra Pradesh
  { id: 'kurnool', name: 'Kurnool', state: 'Andhra Pradesh', lat: 15.828126, lng: 78.037279, radiusKm: 25 },
  { id: 'nandyal', name: 'Nandyal', state: 'Andhra Pradesh', lat: 15.477688, lng: 78.483606, radiusKm: 20 },
  { id: 'adoni', name: 'Adoni', state: 'Andhra Pradesh', lat: 15.627968, lng: 77.274954, radiusKm: 20 },
  { id: 'anantapur', name: 'Anantapur', state: 'Andhra Pradesh', lat: 14.681888, lng: 77.600591, radiusKm: 25 },
  { id: 'kadapa', name: 'Kadapa', state: 'Andhra Pradesh', lat: 14.467315, lng: 78.824134, radiusKm: 25 },
  { id: 'proddatur', name: 'Proddatur', state: 'Andhra Pradesh', lat: 14.750195, lng: 78.548136, radiusKm: 20 },
  { id: 'guntur', name: 'Guntur', state: 'Andhra Pradesh', lat: 16.306652, lng: 80.436540, radiusKm: 25 },
  { id: 'nellore', name: 'Nellore', state: 'Andhra Pradesh', lat: 14.442599, lng: 79.986456, radiusKm: 25 },
  { id: 'ongole', name: 'Ongole', state: 'Andhra Pradesh', lat: 15.505723, lng: 80.049922, radiusKm: 20 },
  { id: 'rajahmundry', name: 'Rajahmundry', state: 'Andhra Pradesh', lat: 17.000538, lng: 81.804034, radiusKm: 25 },
  { id: 'kakinada', name: 'Kakinada', state: 'Andhra Pradesh', lat: 16.989065, lng: 82.247465, radiusKm: 25 },
  { id: 'eluru', name: 'Eluru', state: 'Andhra Pradesh', lat: 16.710660, lng: 81.095243, radiusKm: 20 },
  { id: 'chittoor', name: 'Chittoor', state: 'Andhra Pradesh', lat: 13.217176, lng: 79.100329, radiusKm: 20 },
  { id: 'hindupur', name: 'Hindupur', state: 'Andhra Pradesh', lat: 13.822300, lng: 77.499200, radiusKm: 20 },
  { id: 'madanapalle', name: 'Madanapalle', state: 'Andhra Pradesh', lat: 13.550300, lng: 78.502900, radiusKm: 20 },
  { id: 'tenali', name: 'Tenali', state: 'Andhra Pradesh', lat: 16.242818, lng: 80.640014, radiusKm: 20 },
  { id: 'machilipatnam', name: 'Machilipatnam', state: 'Andhra Pradesh', lat: 16.180892, lng: 81.130272, radiusKm: 20 },
  { id: 'bhimavaram', name: 'Bhimavaram', state: 'Andhra Pradesh', lat: 16.544893, lng: 81.521241, radiusKm: 20 },
  { id: 'vizianagaram', name: 'Vizianagaram', state: 'Andhra Pradesh', lat: 18.106658, lng: 83.395551, radiusKm: 20 },
  { id: 'srikakulam', name: 'Srikakulam', state: 'Andhra Pradesh', lat: 18.294916, lng: 83.893881, radiusKm: 20 },
  { id: 'amaravati', name: 'Amaravati', state: 'Andhra Pradesh', lat: 16.513100, lng: 80.516500, radiusKm: 25 },
  // Telangana
  { id: 'karimnagar', name: 'Karimnagar', state: 'Telangana', lat: 18.438555, lng: 79.128841, radiusKm: 25 },
  { id: 'nizamabad', name: 'Nizamabad', state: 'Telangana', lat: 18.672505, lng: 78.094087, radiusKm: 25 },
  { id: 'khammam', name: 'Khammam', state: 'Telangana', lat: 17.247253, lng: 80.151445, radiusKm: 25 },
  { id: 'mahbubnagar', name: 'Mahbubnagar', state: 'Telangana', lat: 16.748800, lng: 78.003500, radiusKm: 20 },
  { id: 'nalgonda', name: 'Nalgonda', state: 'Telangana', lat: 17.057526, lng: 79.268356, radiusKm: 20 },
  { id: 'suryapet', name: 'Suryapet', state: 'Telangana', lat: 17.131400, lng: 79.633600, radiusKm: 20 },
  { id: 'siddipet', name: 'Siddipet', state: 'Telangana', lat: 18.101900, lng: 78.852100, radiusKm: 20 },
  { id: 'adilabad', name: 'Adilabad', state: 'Telangana', lat: 19.664062, lng: 78.532011, radiusKm: 20 },
  { id: 'mancherial', name: 'Mancherial', state: 'Telangana', lat: 18.871400, lng: 79.444300, radiusKm: 20 },
  { id: 'ramagundam', name: 'Ramagundam', state: 'Telangana', lat: 18.751900, lng: 79.513400, radiusKm: 20 },
  { id: 'miryalaguda', name: 'Miryalaguda', state: 'Telangana', lat: 16.872600, lng: 79.566500, radiusKm: 20 },
  { id: 'jagtial', name: 'Jagtial', state: 'Telangana', lat: 18.789500, lng: 78.912000, radiusKm: 20 },
  { id: 'secunderabad', name: 'Secunderabad', state: 'Telangana', lat: 17.439930, lng: 78.498274, radiusKm: 30 },
  // Karnataka
  { id: 'mysuru', name: 'Mysuru (Mysore)', state: 'Karnataka', lat: 12.295810, lng: 76.639381, radiusKm: 25 },
  { id: 'mangaluru', name: 'Mangaluru', state: 'Karnataka', lat: 12.914142, lng: 74.855957, radiusKm: 25 },
  { id: 'hubballi', name: 'Hubballi-Dharwad', state: 'Karnataka', lat: 15.364708, lng: 75.123955, radiusKm: 25 },
  { id: 'belagavi', name: 'Belagavi', state: 'Karnataka', lat: 15.849695, lng: 74.497674, radiusKm: 25 },
  { id: 'kalaburagi', name: 'Kalaburagi', state: 'Karnataka', lat: 17.329731, lng: 76.834296, radiusKm: 20 },
  { id: 'ballari', name: 'Ballari', state: 'Karnataka', lat: 15.139393, lng: 76.921443, radiusKm: 20 },
  { id: 'raichur', name: 'Raichur', state: 'Karnataka', lat: 16.216000, lng: 77.356600, radiusKm: 20 },
  { id: 'shivamogga', name: 'Shivamogga', state: 'Karnataka', lat: 13.929930, lng: 75.568101, radiusKm: 20 },
  { id: 'tumakuru', name: 'Tumakuru', state: 'Karnataka', lat: 13.337876, lng: 77.117325, radiusKm: 20 },
  // Tamil Nadu
  { id: 'coimbatore', name: 'Coimbatore', state: 'Tamil Nadu', lat: 11.016845, lng: 76.955832, radiusKm: 30 },
  { id: 'madurai', name: 'Madurai', state: 'Tamil Nadu', lat: 9.925201, lng: 78.119775, radiusKm: 25 },
  { id: 'tiruchirappalli', name: 'Tiruchirappalli (Trichy)', state: 'Tamil Nadu', lat: 10.790483, lng: 78.704673, radiusKm: 25 },
  { id: 'salem', name: 'Salem', state: 'Tamil Nadu', lat: 11.664325, lng: 78.146014, radiusKm: 25 },
  { id: 'vellore', name: 'Vellore', state: 'Tamil Nadu', lat: 12.916517, lng: 79.132499, radiusKm: 20 },
  { id: 'hosur', name: 'Hosur', state: 'Tamil Nadu', lat: 12.740913, lng: 77.825292, radiusKm: 20 },
  { id: 'tirunelveli', name: 'Tirunelveli', state: 'Tamil Nadu', lat: 8.713913, lng: 77.756652, radiusKm: 20 },
  { id: 'erode', name: 'Erode', state: 'Tamil Nadu', lat: 11.341036, lng: 77.717164, radiusKm: 20 },
  // Maharashtra, Delhi NCR, West, North, East
  { id: 'nagpur', name: 'Nagpur', state: 'Maharashtra', lat: 21.145800, lng: 79.088155, radiusKm: 30 },
  { id: 'nashik', name: 'Nashik', state: 'Maharashtra', lat: 19.997453, lng: 73.789802, radiusKm: 25 },
  { id: 'thane', name: 'Thane', state: 'Maharashtra', lat: 19.218331, lng: 72.978090, radiusKm: 25 },
  { id: 'navi_mumbai', name: 'Navi Mumbai', state: 'Maharashtra', lat: 19.033049, lng: 73.029662, radiusKm: 25 },
  { id: 'aurangabad', name: 'Chhatrapati Sambhajinagar (Aurangabad)', state: 'Maharashtra', lat: 19.876165, lng: 75.343314, radiusKm: 25 },
  { id: 'solapur', name: 'Solapur', state: 'Maharashtra', lat: 17.659919, lng: 75.906391, radiusKm: 20 },
  { id: 'kolhapur', name: 'Kolhapur', state: 'Maharashtra', lat: 16.704987, lng: 74.243253, radiusKm: 20 },
  { id: 'gurugram', name: 'Gurugram', state: 'Haryana', lat: 28.459497, lng: 77.026638, radiusKm: 30 },
  { id: 'noida', name: 'Noida', state: 'Uttar Pradesh', lat: 28.535516, lng: 77.391026, radiusKm: 30 },
  { id: 'faridabad', name: 'Faridabad', state: 'Haryana', lat: 28.408912, lng: 77.317789, radiusKm: 25 },
  { id: 'ghaziabad', name: 'Ghaziabad', state: 'Uttar Pradesh', lat: 28.669156, lng: 77.453758, radiusKm: 25 },
  { id: 'surat', name: 'Surat', state: 'Gujarat', lat: 21.170240, lng: 72.831061, radiusKm: 30 },
  { id: 'vadodara', name: 'Vadodara', state: 'Gujarat', lat: 22.307159, lng: 73.181219, radiusKm: 25 },
  { id: 'rajkot', name: 'Rajkot', state: 'Gujarat', lat: 22.303894, lng: 70.802160, radiusKm: 25 },
  { id: 'gandhinagar', name: 'Gandhinagar', state: 'Gujarat', lat: 23.215635, lng: 72.636941, radiusKm: 25 },
  { id: 'jodhpur', name: 'Jodhpur', state: 'Rajasthan', lat: 26.238947, lng: 73.024309, radiusKm: 25 },
  { id: 'udaipur', name: 'Udaipur', state: 'Rajasthan', lat: 24.585445, lng: 73.712479, radiusKm: 25 },
  { id: 'kota', name: 'Kota', state: 'Rajasthan', lat: 25.213816, lng: 75.864753, radiusKm: 25 },
  { id: 'thiruvananthapuram', name: 'Thiruvananthapuram', state: 'Kerala', lat: 8.524139, lng: 76.936638, radiusKm: 25 },
  { id: 'kozhikode', name: 'Kozhikode', state: 'Kerala', lat: 11.258753, lng: 75.780410, radiusKm: 25 },
  { id: 'thrissur', name: 'Thrissur', state: 'Kerala', lat: 10.527642, lng: 76.214435, radiusKm: 20 },
  { id: 'lucknow', name: 'Lucknow', state: 'Uttar Pradesh', lat: 26.846694, lng: 80.946166, radiusKm: 35 },
  { id: 'kanpur', name: 'Kanpur', state: 'Uttar Pradesh', lat: 26.449923, lng: 80.331874, radiusKm: 30 },
  { id: 'varanasi', name: 'Varanasi', state: 'Uttar Pradesh', lat: 25.317645, lng: 82.973914, radiusKm: 25 },
  { id: 'agra', name: 'Agra', state: 'Uttar Pradesh', lat: 27.176670, lng: 78.008075, radiusKm: 25 },
  { id: 'prayagraj', name: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.435801, lng: 81.846311, radiusKm: 25 },
  { id: 'indore', name: 'Indore', state: 'Madhya Pradesh', lat: 22.719569, lng: 75.857726, radiusKm: 30 },
  { id: 'bhopal', name: 'Bhopal', state: 'Madhya Pradesh', lat: 23.259933, lng: 77.412615, radiusKm: 30 },
  { id: 'jabalpur', name: 'Jabalpur', state: 'Madhya Pradesh', lat: 23.181467, lng: 79.986407, radiusKm: 25 },
  { id: 'gwalior', name: 'Gwalior', state: 'Madhya Pradesh', lat: 26.218287, lng: 78.182831, radiusKm: 25 },
  { id: 'patna', name: 'Patna', state: 'Bihar', lat: 25.594095, lng: 85.137565, radiusKm: 30 },
  { id: 'ranchi', name: 'Ranchi', state: 'Jharkhand', lat: 23.344100, lng: 85.309562, radiusKm: 25 },
  { id: 'jamshedpur', name: 'Jamshedpur', state: 'Jharkhand', lat: 22.804566, lng: 86.202875, radiusKm: 25 },
  { id: 'bhubaneswar', name: 'Bhubaneswar', state: 'Odisha', lat: 20.296059, lng: 85.824540, radiusKm: 25 },
  { id: 'cuttack', name: 'Cuttack', state: 'Odisha', lat: 20.462521, lng: 85.882989, radiusKm: 20 },
  { id: 'puri', name: 'Puri', state: 'Odisha', lat: 19.813455, lng: 85.831236, radiusKm: 20 },
  { id: 'raipur', name: 'Raipur', state: 'Chhattisgarh', lat: 21.251384, lng: 81.629641, radiusKm: 25 },
  { id: 'chandigarh', name: 'Chandigarh', state: 'Chandigarh', lat: 30.733315, lng: 76.779418, radiusKm: 25 },
  { id: 'ludhiana', name: 'Ludhiana', state: 'Punjab', lat: 30.900965, lng: 75.857276, radiusKm: 25 },
  { id: 'amritsar', name: 'Amritsar', state: 'Punjab', lat: 31.633979, lng: 74.872264, radiusKm: 25 },
  { id: 'jalandhar', name: 'Jalandhar', state: 'Punjab', lat: 31.326015, lng: 75.576183, radiusKm: 20 },
  { id: 'dehradun', name: 'Dehradun', state: 'Uttarakhand', lat: 30.316495, lng: 78.032192, radiusKm: 25 },
  { id: 'guwahati', name: 'Guwahati', state: 'Assam', lat: 26.144517, lng: 91.736237, radiusKm: 25 },
  { id: 'panaji', name: 'Panaji (Goa)', state: 'Goa', lat: 15.490930, lng: 73.827850, radiusKm: 30 },
  { id: 'puducherry', name: 'Puducherry', state: 'Puducherry', lat: 11.941592, lng: 79.808313, radiusKm: 20 },
  { id: 'siliguri', name: 'Siliguri', state: 'West Bengal', lat: 26.727101, lng: 88.395286, radiusKm: 25 },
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
    directory: INDIAN_CITIES_DIRECTORY,
  };
}

/**
 * Fallback search via OpenStreetMap Nominatim for any Indian town/city/mandal
 */
async function nominatimSearchIndia(query, limit = 6) {
  try {
    const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
      query.trim()
    )}&countrycodes=in&format=json&addressdetails=1&limit=${limit}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'PlanToPark-Admin/1.0 (plantopark@gmail.com)',
        'Accept-Language': 'en',
      },
    });
    if (!res.ok) return [];
    const data = await res.json();
    if (!Array.isArray(data)) return [];
    return data
      .map((item) => {
        const addr = item.address || {};
        const cityName =
          addr.city ||
          addr.town ||
          addr.municipality ||
          addr.county ||
          addr.state_district ||
          (item.display_name ? item.display_name.split(',')[0].trim() : '');
        const stateName = addr.state || '';
        const lat = Number(item.lat);
        const lng = Number(item.lon);
        if (!cityName || isNaN(lat) || isNaN(lng)) return null;
        return normalizeCityPayload({
          name: cityName,
          state: stateName,
          lat,
          lng,
          radiusKm: 25,
          isActive: true,
        });
      })
      .filter(Boolean);
  } catch (err) {
    return [];
  }
}

/**
 * Suggest cities/towns in India for Rapido-style autocomplete search
 */
async function suggestIndianCities(query) {
  const clean = String(query || '').trim();
  if (!clean) {
    return INDIAN_CITY_PRESETS.slice(0, 8).map((c) => ({ ...c, isActive: true }));
  }

  const lower = clean.toLowerCase();
  const startsWith = [];
  const contains = [];

  for (const c of INDIAN_CITIES_DIRECTORY) {
    const n = c.name.toLowerCase();
    const s = (c.state || '').toLowerCase();
    if (n.startsWith(lower)) {
      startsWith.push({ ...c, isActive: true });
    } else if (n.includes(lower) || s.includes(lower)) {
      contains.push({ ...c, isActive: true });
    }
  }

  const combined = [...startsWith, ...contains];

  // If fewer than 4 local matches & query is meaningful, query live Nominatim + Google Geocoding
  if (combined.length < 4 && clean.length >= 2) {
    const [nomResults, gFwd] = await Promise.all([
      nominatimSearchIndia(clean, 6),
      googleForwardGeocode(`${clean}, India`).catch(() => null),
    ]);

    const seen = new Set(combined.map((c) => `${c.name.toLowerCase()}|${(c.state || '').toLowerCase()}`));

    if (gFwd && !isNaN(gFwd.lat) && !isNaN(gFwd.lng)) {
      const gCity = normalizeCityPayload({
        name: gFwd.city || clean,
        state: 'India',
        lat: gFwd.lat,
        lng: gFwd.lng,
        radiusKm: 25,
        isActive: true,
      });
      const key = `${gCity.name.toLowerCase()}|${gCity.state.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(gCity);
      }
    }

    for (const nr of nomResults) {
      const key = `${nr.name.toLowerCase()}|${(nr.state || '').toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(nr);
      }
    }
  }

  return combined.slice(0, 10);
}

/**
 * Resolve any city name in India via full directory first, then Google Forward Geocode & Nominatim
 */
async function resolveCityInfo(cityName) {
  const clean = String(cityName || '').trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();

  const exactMatch = INDIAN_CITIES_DIRECTORY.find(
    (p) => p.name.toLowerCase() === lower || p.id === lower
  );
  if (exactMatch) {
    return { ...exactMatch, isActive: true };
  }

  const partialMatch = INDIAN_CITIES_DIRECTORY.find(
    (p) => p.name.toLowerCase().includes(lower) || lower.includes(p.name.toLowerCase())
  );
  if (partialMatch) {
    return { ...partialMatch, isActive: true };
  }

  const geo = await googleForwardGeocode(`${clean}, India`);
  if (geo && !isNaN(geo.lat) && !isNaN(geo.lng)) {
    return normalizeCityPayload({
      name: geo.city || clean,
      state: '',
      lat: geo.lat,
      lng: geo.lng,
      radiusKm: 25,
      isActive: true,
    });
  }

  const nom = await nominatimSearchIndia(clean, 1);
  if (nom && nom.length > 0) {
    return nom[0];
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
    const nearestPreset = INDIAN_CITIES_DIRECTORY.find((p) => haversineKm(numLat, numLng, p.lat, p.lng) <= p.radiusKm + 15);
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
  INDIAN_CITIES_DIRECTORY,
  DEFAULT_SERVICE_AREAS,
  haversineKm,
  normalizeCityPayload,
  getServiceAreasConfig,
  suggestIndianCities,
  resolveCityInfo,
  evaluateLocationAccess,
};
