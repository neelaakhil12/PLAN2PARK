import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Image,
  Alert,
  Platform,
  StatusBar,
  Linking,
} from 'react-native';
import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { getBaseApiUrl, COMMON_HEADERS } from '../config/api';
import { COLORS } from '../theme/colors';

export default function CityAvailabilityGate({ children }) {
  const insets = useSafeAreaInsets();
  const topPadding = Math.max(
    insets?.top || 0,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 0,
    14
  );

  const [checking, setChecking] = useState(true);
  const [bypassed, setBypassed] = useState(false);
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [gateState, setGateState] = useState({
    allowed: true,
    mode: 'selected_cities',
    strictPreLoginBlock: true,
    needsGpsPin: false,
    detectedCity: '',
    matchedCity: '',
    activeCities: [{ name: 'Hyderabad', radiusKm: 45 }],
  });
  const [coords, setCoords] = useState(null);

  // Waitlist form state
  const [waitlistName, setWaitlistName] = useState('');
  const [waitlistContact, setWaitlistContact] = useState('');
  const [submittingWaitlist, setSubmittingWaitlist] = useState(false);
  const [waitlistSubmitted, setWaitlistSubmitted] = useState(false);

  const verifyWithBackend = useCallback(async ({ lat, lng } = {}) => {
    try {
      const baseUrl = await getBaseApiUrl();
      const params = new URLSearchParams();
      if (lat && lng) {
        params.append('lat', String(lat));
        params.append('lng', String(lng));
      }
      const res = await fetch(`${baseUrl}/settings/service-areas/check?${params.toString()}`, {
        headers: COMMON_HEADERS,
      });
      if (!res.ok) {
        // Fail-open if server unreachable so app never permanently locks out on network issue
        return { allowed: true };
      }
      return await res.json();
    } catch (e) {
      return { allowed: true };
    }
  }, []);

  const runLocationCheck = useCallback(async () => {
    setChecking(true);
    setWaitlistSubmitted(false);
    try {
      const baseUrl = await getBaseApiUrl();
      const cfgRes = await fetch(`${baseUrl}/settings/service-areas`, { headers: COMMON_HEADERS });
      let cfg = null;
      if (cfgRes.ok) {
        cfg = await cfgRes.json();
      }

      // If Admin opened All Over India, allow immediately without requiring GPS
      if (cfg?.mode === 'all_india') {
        setGateState({
          allowed: true,
          mode: 'all_india',
          strictPreLoginBlock: false,
          needsGpsPin: false,
          matchedCity: 'All Over India',
          activeCities: cfg.cities || [],
        });
        setChecking(false);
        return;
      }

      // Check & request GPS permission for current location pin
      let perm = await Location.getForegroundPermissionsAsync();
      if (perm.status !== 'granted') {
        perm = await Location.requestForegroundPermissionsAsync();
      }
      setCanAskAgain(perm.canAskAgain !== false);

      if (perm.status !== 'granted') {
        setGateState({
          allowed: false,
          mode: cfg?.mode || 'selected_cities',
          strictPreLoginBlock: cfg?.strictPreLoginBlock !== false,
          needsGpsPin: true,
          detectedCity: '',
          activeCities: (cfg?.cities || [{ name: 'Hyderabad', radiusKm: 45 }]).filter((c) => c.isActive !== false),
        });
        setChecking(false);
        return;
      }

      // Pin user's live GPS coordinates (current GPS with last-known fallback)
      let pos = null;
      try {
        pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      } catch (gpsErr) {
        try {
          pos = await Location.getLastKnownPositionAsync({ maxAge: 120000 });
        } catch (e) {}
      }

      if (pos?.coords?.latitude && pos?.coords?.longitude) {
        const { latitude, longitude } = pos.coords;
        setCoords({ lat: latitude, lng: longitude });

        const checkData = await verifyWithBackend({ lat: latitude, lng: longitude });
        // Store detected city pin label cleanly if allowed
        if (checkData?.allowed && checkData?.matchedCity) {
          try {
            await AsyncStorage.setItem(
              'seeker_pinned_location',
              `🎯 ${checkData.matchedCity} (${latitude.toFixed(4)}, ${longitude.toFixed(4)})`
            );
          } catch (e) {}
        }

        setGateState({
          allowed: Boolean(checkData.allowed),
          mode: checkData.mode || 'selected_cities',
          strictPreLoginBlock: checkData.strictPreLoginBlock !== false,
          needsGpsPin: false,
          detectedCity: checkData.detectedCity || '',
          matchedCity: checkData.matchedCity || '',
          distanceToNearestKm: checkData.distanceToNearestKm || null,
          nearestCity: checkData.nearestCity || '',
          activeCities: checkData.activeCities || (cfg?.cities || []).filter((c) => c.isActive !== false),
        });
      } else {
        setGateState({
          allowed: false,
          mode: 'selected_cities',
          strictPreLoginBlock: cfg?.strictPreLoginBlock !== false,
          needsGpsPin: true,
          detectedCity: '',
          activeCities: (cfg?.cities || [{ name: 'Hyderabad', radiusKm: 45 }]).filter((c) => c.isActive !== false),
        });
      }
    } catch (err) {
      try {
        const baseUrl = await getBaseApiUrl();
        const cfgRes = await fetch(`${baseUrl}/settings/service-areas`, { headers: COMMON_HEADERS });
        const cfg = cfgRes.ok ? await cfgRes.json() : {};
        if (cfg?.mode === 'all_india') {
          setGateState({ allowed: true, mode: 'all_india', needsGpsPin: false, activeCities: [] });
        } else {
          setGateState({
            allowed: false,
            mode: 'selected_cities',
            strictPreLoginBlock: cfg?.strictPreLoginBlock !== false,
            needsGpsPin: true,
            detectedCity: '',
            activeCities: (cfg?.cities || [{ name: 'Hyderabad', radiusKm: 45 }]).filter((c) => c.isActive !== false),
          });
        }
      } catch (e) {
        setGateState((prev) => ({ ...prev, allowed: true }));
      }
    } finally {
      setChecking(false);
    }
  }, [verifyWithBackend]);

  useEffect(() => {
    runLocationCheck();
  }, [runLocationCheck]);

  const handleLocateMePress = async () => {
    if (!canAskAgain) {
      Linking.openSettings();
      return;
    }
    await runLocationCheck();
  };

  const handleJoinWaitlist = async () => {
    if (!waitlistContact.trim()) {
      Alert.alert('Required', 'Please enter your phone number or email to get notified.');
      return;
    }
    setSubmittingWaitlist(true);
    try {
      const baseUrl = await getBaseApiUrl();
      const res = await fetch(`${baseUrl}/settings/service-waitlist`, {
        method: 'POST',
        headers: COMMON_HEADERS,
        body: JSON.stringify({
          city: gateState.detectedCity || 'Other City',
          name: waitlistName.trim(),
          contact: waitlistContact.trim(),
          lat: coords?.lat || null,
          lng: coords?.lng || null,
          source: 'mobile',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setWaitlistSubmitted(true);
        setWaitlistContact('');
        setWaitlistName('');
      } else {
        Alert.alert('Error', data.message || 'Could not submit request.');
      }
    } catch (e) {
      Alert.alert('Network Error', 'Unable to submit notification request.');
    } finally {
      setSubmittingWaitlist(false);
    }
  };

  if (checking) {
    return (
      <View style={styles.loaderContainer}>
        <Image source={require('../../assets/icon.png')} style={styles.logo} resizeMode="contain" />
        <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 18 }} />
        <Text style={styles.loadingTitle}>Locating Your Area...</Text>
        <Text style={styles.loadingSub}>Checking PlanToPark availability near your GPS pin</Text>
      </View>
    );
  }

  // User is inside an active city, or All Over India mode is enabled, or Admin allowed soft explore
  if (gateState.allowed || bypassed) {
    return children;
  }

  const activeCityNames = (gateState.activeCities || []).map((c) => c.name).filter(Boolean);

  return (
    <SafeAreaView style={styles.container} edges={['left', 'right']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingTop: topPadding + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandRow}>
          <Image source={require('../../assets/icon.png')} style={styles.logoSmall} resizeMode="contain" />
          <Text style={styles.brandName}>PlanToPark</Text>
        </View>

        {gateState.needsGpsPin ? (
          /* GPS off / denied -> Pure Locate Me pin flow (no manual city picker) */
          <View style={styles.card}>
            <Text style={styles.emojiHero}>📍</Text>
            <Text style={styles.title}>Pin Your Location to Continue</Text>
            <Text style={styles.subtitle}>
              Tap <Text style={styles.highlightText}>Locate Me</Text> below so PlanToPark can pin your current GPS location and verify service availability in{' '}
              <Text style={styles.highlightText}>
                {activeCityNames.length > 0 ? activeCityNames.join(', ') : 'Hyderabad'}
              </Text>.
            </Text>

            <TouchableOpacity style={styles.primaryBtn} onPress={handleLocateMePress} activeOpacity={0.85}>
              <Text style={styles.primaryBtnText}>
                {canAskAgain ? '📍 Locate Me (Pin Current Location)' : '⚙️ Open Settings to Enable GPS'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.secondaryBtn} onPress={runLocationCheck} activeOpacity={0.85}>
              <Text style={styles.secondaryBtnText}>🔄 Retry Location Check</Text>
            </TouchableOpacity>
          </View>
        ) : (
          /* Outside active city radius -> Show Coming Soon screen */
          <View style={styles.card}>
            <Text style={styles.emojiHero}>🚀</Text>
            <View style={styles.comingBadge}>
              <Text style={styles.comingBadgeText}>COMING SOON</Text>
            </View>
            <Text style={styles.title}>
              We&apos;re Coming Soon to {gateState.detectedCity || 'Your City'}!
            </Text>
            <Text style={styles.subtitle}>
              PlanToPark is currently live exclusively in{' '}
              <Text style={styles.highlightText}>
                {activeCityNames.length > 0 ? activeCityNames.join(', ') : 'Hyderabad'}
              </Text>
              . Based on your current GPS location, we are not yet live in{' '}
              <Text style={styles.highlightText}>{gateState.detectedCity || 'your area'}</Text> — launching soon!
            </Text>

            {/* Notify Me Waitlist Form */}
            <View style={styles.waitlistBox}>
              <Text style={styles.waitlistTitle}>🔔 Notify Me When We Launch</Text>
              {waitlistSubmitted ? (
                <View style={styles.successBox}>
                  <Text style={styles.successText}>
                    ✓ Registered! We will notify you as soon as PlanToPark opens in {gateState.detectedCity || 'your city'}.
                  </Text>
                </View>
              ) : (
                <>
                  <TextInput
                    style={styles.input}
                    value={waitlistName}
                    onChangeText={setWaitlistName}
                    placeholder="Your Name (optional)"
                    placeholderTextColor="#64748b"
                  />
                  <TextInput
                    style={styles.input}
                    value={waitlistContact}
                    onChangeText={setWaitlistContact}
                    placeholder="Mobile Number or Email *"
                    placeholderTextColor="#64748b"
                  />
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={handleJoinWaitlist}
                    disabled={submittingWaitlist}
                  >
                    <Text style={styles.primaryBtnText}>
                      {submittingWaitlist ? 'Submitting...' : 'Notify Me on Launch →'}
                    </Text>
                  </TouchableOpacity>
                </>
              )}
            </View>

            <TouchableOpacity style={styles.secondaryBtn} onPress={runLocationCheck}>
              <Text style={styles.secondaryBtnText}>📍 Retry Locate Me</Text>
            </TouchableOpacity>

            {/* Soft mode option controlled by Admin Dashboard */}
            {!gateState.strictPreLoginBlock && (
              <TouchableOpacity
                style={styles.exploreBtn}
                onPress={() => setBypassed(true)}
              >
                <Text style={styles.exploreBtnText}>
                  Explore {activeCityNames[0] || 'Hyderabad'} Anyway →
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loaderContainer: {
    flex: 1,
    backgroundColor: COLORS.darkBg,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  logo: {
    width: 84,
    height: 84,
    borderRadius: 20,
  },
  loadingTitle: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '800',
    marginTop: 14,
  },
  loadingSub: {
    color: COLORS.textMuted,
    fontSize: 12.5,
    marginTop: 4,
  },
  container: {
    flex: 1,
    backgroundColor: COLORS.darkBg,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 10,
  },
  logoSmall: {
    width: 38,
    height: 38,
    borderRadius: 10,
  },
  brandName: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
  },
  card: {
    width: '100%',
    backgroundColor: COLORS.cardBg,
    borderRadius: 22,
    padding: 22,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.2)',
    alignItems: 'center',
  },
  emojiHero: {
    fontSize: 48,
    marginBottom: 10,
  },
  comingBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.5)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 99,
    marginBottom: 10,
  },
  comingBadgeText: {
    color: '#fbbf24',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  title: {
    color: COLORS.white,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: '#cbd5e1',
    fontSize: 13.5,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 18,
  },
  highlightText: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  waitlistBox: {
    width: '100%',
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.15)',
    marginBottom: 14,
  },
  waitlistTitle: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 10,
  },
  input: {
    backgroundColor: '#1e293b',
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    color: COLORS.white,
    fontSize: 13.5,
    marginBottom: 10,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 2,
    marginBottom: 8,
  },
  primaryBtnText: {
    color: '#022c22',
    fontSize: 14,
    fontWeight: '900',
  },
  secondaryBtn: {
    width: '100%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  secondaryBtnText: {
    color: COLORS.white,
    fontSize: 13,
    fontWeight: '700',
  },
  exploreBtn: {
    marginTop: 14,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
  },
  exploreBtnText: {
    color: COLORS.primary,
    fontSize: 12.5,
    fontWeight: '800',
  },
  successBox: {
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.4)',
    borderRadius: 12,
    padding: 12,
  },
  successText: {
    color: '#6ee7b7',
    fontSize: 12.5,
    fontWeight: '700',
    textAlign: 'center',
  },
});
