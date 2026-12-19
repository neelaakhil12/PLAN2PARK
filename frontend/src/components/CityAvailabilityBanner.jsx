import React, { useEffect, useState, useContext, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { MapPin, Bell, RefreshCw } from 'lucide-react';

const CityAvailabilityBanner = () => {
  const { API_URL } = useContext(AuthContext);
  const location = useLocation();
  const [config, setConfig] = useState(null);
  const [geoResult, setGeoResult] = useState(null);
  const [coords, setCoords] = useState(null);
  const [bypassed, setBypassed] = useState(false);

  const [waitlistName, setWaitlistName] = useState('');
  const [waitlistContact, setWaitlistContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Never restrict Admin routes
  const isAdminRoute = location.pathname.startsWith('/admin');
  const isAuthGateRoute = ['/login', '/register', '/seeker/login', '/seeker/register', '/owner/login', '/owner/register'].includes(
    location.pathname
  );

  const checkGeolocation = useCallback(
    async (cfg) => {
      if (!cfg || cfg.mode === 'all_india' || !navigator.geolocation) return;
      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          const { latitude, longitude } = pos.coords;
          setCoords({ lat: latitude, lng: longitude });
          try {
            const res = await fetch(`${API_URL}/settings/service-areas/check?lat=${latitude}&lng=${longitude}`);
            if (res.ok) {
              setGeoResult(await res.json());
            }
          } catch (e) {}
        },
        () => {
          // User denied or browser blocked geolocation — keep non-intrusive top banner
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 60000 }
      );
    },
    [API_URL]
  );

  useEffect(() => {
    if (isAdminRoute) return;
    let mounted = true;
    fetch(`${API_URL}/settings/service-areas`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (mounted && data) {
          setConfig(data);
          if (data.mode === 'selected_cities') {
            checkGeolocation(data);
          }
        }
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [API_URL, isAdminRoute, checkGeolocation]);

  if (isAdminRoute || !config || config.mode === 'all_india') {
    return null;
  }

  const activeCities = (config.cities || []).filter((c) => c.isActive);
  const activeCityNames = activeCities.map((c) => c.name).join(', ') || 'Hyderabad';
  const showFullOverlay =
    isAuthGateRoute &&
    geoResult &&
    geoResult.allowed === false &&
    config.strictPreLoginBlock !== false &&
    !bypassed;

  const handleWaitlistSubmit = async (e) => {
    e.preventDefault();
    if (!waitlistContact.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/settings/service-waitlist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          city: geoResult?.detectedCity || 'Other City',
          name: waitlistName.trim(),
          contact: waitlistContact.trim(),
          lat: coords?.lat || null,
          lng: coords?.lng || null,
          source: 'website',
        }),
      });
      if (res.ok) {
        setSubmitted(true);
        setWaitlistContact('');
        setWaitlistName('');
      }
    } catch (err) {}
    setSubmitting(false);
  };

  return (
    <>
      {/* Subtle Live City Status Strip */}
      <div className="bg-emerald-950 text-emerald-100 text-xs font-semibold px-4 py-1.5 flex items-center justify-center gap-2 text-center border-b border-emerald-800/60">
        <MapPin className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        <span>
          Currently Live in <strong className="text-white">{activeCityNames}</strong> • Other cities coming soon!
        </span>
      </div>

      {/* Coming Soon Modal when user is outside active cities on Login/Register routes */}
      {showFullOverlay && (
        <div className="fixed inset-0 z-[9999] bg-slate-950/90 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-7 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider">
              🚀 Coming Soon
            </div>
            <h2 className="text-2xl font-black text-slate-900">
              We&apos;re Coming Soon to {geoResult?.detectedCity || 'Your City'}!
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              PlanToPark is currently available only in <strong className="text-emerald-700">{activeCityNames}</strong>.
              Leave your contact below and we&apos;ll notify you first when we launch in{' '}
              <strong>{geoResult?.detectedCity || 'your area'}</strong>!
            </p>

            {submitted ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-emerald-800 text-xs font-bold">
                ✓ Thank you! We&apos;ll notify you as soon as PlanToPark opens in {geoResult?.detectedCity || 'your city'}.
              </div>
            ) : (
              <form onSubmit={handleWaitlistSubmit} className="space-y-2.5 text-left bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <p className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                  <Bell className="h-3.5 w-3.5 text-emerald-600" /> Notify Me on Launch
                </p>
                <input
                  type="text"
                  value={waitlistName}
                  onChange={(e) => setWaitlistName(e.target.value)}
                  placeholder="Your Name (optional)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  required
                  value={waitlistContact}
                  onChange={(e) => setWaitlistContact(e.target.value)}
                  placeholder="Mobile Number or Email *"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:border-emerald-500"
                />
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs py-3 rounded-xl transition-all cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Notify Me When We Launch →'}
                </button>
              </form>
            )}

            <div className="flex items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => checkGeolocation(config)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" /> Retry Location Check
              </button>
              {!config.strictPreLoginBlock && (
                <button
                  type="button"
                  onClick={() => setBypassed(true)}
                  className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                >
                  Continue to {activeCities[0]?.name || 'Hyderabad'} →
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default CityAvailabilityBanner;
