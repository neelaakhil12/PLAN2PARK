import React, { useState, useEffect, useContext, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  Users, MapPin, Car, DollarSign, TrendingUp, UserCheck,
  UserX, CheckCircle, XCircle, Activity, Layers, BarChart3,
  Bell, ChevronDown, Calendar, Search, LogOut, Settings,
  AlertTriangle, ShieldAlert, Heart, ClipboardList, HelpCircle, Star, MessageSquare,
  Menu, X, Send, Tag, Sparkles, Megaphone, FileText, Edit2, Trash2, Plus,
  Percent, Upload, Eye, Landmark, Smartphone, Check, Save, ExternalLink, QrCode,
  ArrowDownLeft, ArrowUpRight, RefreshCw, Clock
} from 'lucide-react';
import Invoice from './Invoice';

const AdminDashboard = () => {
  const { token, logout, API_URL, user, getImageUrl } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  // Derive active section from URL pathname
  const pathSegments = location.pathname.split('/').filter(Boolean);
  const lastSegment = pathSegments[pathSegments.length - 1];
  // Default to 'overview' when on /admin/dashboard or /admin/dashboard/overview
  const currentView = (lastSegment === 'dashboard' || lastSegment === 'overview' || !lastSegment)
    ? 'overview'
    : (lastSegment === 'storage-owners' ? 'owners' : lastSegment);

  const [analytics, setAnalytics] = useState(null);
  const [revenueStartDate, setRevenueStartDate] = useState('');
  const [revenueEndDate, setRevenueEndDate] = useState('');
  const [revenueReport, setRevenueReport] = useState(null);
  const [ownerSummaries, setOwnerSummaries] = useState([]);
  const [payoutOwnerId, setPayoutOwnerId] = useState(null);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [payoutLoading, setPayoutLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [spaces, setSpaces] = useState([]);
  const [spacesTab, setSpacesTab] = useState('all');
  const [spacesSearch, setSpacesSearch] = useState('');
  const [usersTab, setUsersTab] = useState('all');
  const [usersSearch, setUsersSearch] = useState('');
  const [overviewDirTab, setOverviewDirTab] = useState('spaces');
  const [bookings, setBookings] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [slotPrefixes, setSlotPrefixes] = useState({});
  const [resolvingId, setResolvingId] = useState(null);
  const [replyText, setReplyText] = useState('');
  const [viewingInvoiceId, setViewingInvoiceId] = useState(null);
  const [selectedOwnerForDetail, setSelectedOwnerForDetail] = useState(null);
  const [selectedStorageOwnerForDetail, setSelectedStorageOwnerForDetail] = useState(null);
  const [selectedSeekerForDetail, setSelectedSeekerForDetail] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 1024);
  const [bellOpen, setBellOpen] = useState(false);
  const [filterDate, setFilterDate] = useState('');
  const [filterSpaceId, setFilterSpaceId] = useState('');
  const [bookingStatusTab, setBookingStatusTab] = useState('all'); // 'all' | 'paid' | 'completed' | 'cancelled'
  const [bookingSearchQuery, setBookingSearchQuery] = useState('');
  const [promoBroadcasts, setPromoBroadcasts] = useState([]);
  const [promoTitle, setPromoTitle] = useState('');
  const [promoMessage, setPromoMessage] = useState('');
  const [promoCode, setPromoCode] = useState('');
  const [promoDiscount, setPromoDiscount] = useState('');
  const [promoAudience, setPromoAudience] = useState('seeker');
  const [promoValidUntil, setPromoValidUntil] = useState('');
  const [broadcastingPromo, setBroadcastingPromo] = useState(false);
  const bellRef = useRef(null);

  // ── Wallet & Payout Management States ──
  const [payoutRequests, setPayoutRequests] = useState([]);
  const [commissionRate, setCommissionRate] = useState(15);
  const [commissionInput, setCommissionInput] = useState('15');
  const [minWithdrawalAmount, setMinWithdrawalAmount] = useState(2000);
  const [minWithdrawalInput, setMinWithdrawalInput] = useState('2000');
  const [savingCommission, setSavingCommission] = useState(false);
  const [approvingPayout, setApprovingPayout] = useState(null);
  const [payoutReceiptFile, setPayoutReceiptFile] = useState(null);
  const [payoutReceiptPreview, setPayoutReceiptPreview] = useState('');
  const [payoutUtr, setPayoutUtr] = useState('');
  const [payoutNotes, setPayoutNotes] = useState('');
  const [submittingApproval, setSubmittingApproval] = useState(false);
  const [viewingReceiptUrl, setViewingReceiptUrl] = useState(null);
  const [payoutsFilter, setPayoutsFilter] = useState('all');
  const [adminWalletFilter, setAdminWalletFilter] = useState('all');

  // ── Global Owner Earnings Breakdown Modal States ──
  const [showOwnerEarningsModal, setShowOwnerEarningsModal] = useState(false);
  const [ownerEarningsSearch, setOwnerEarningsSearch] = useState('');
  const [ownerEarningsSort, setOwnerEarningsSort] = useState('earnings'); // 'earnings' | 'bookings' | 'name'

  const unreadCount = notifications.filter(n => !n.read).length;

  // Close bell dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (bellRef.current && !bellRef.current.contains(e.target)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Auto-close sidebar on small screen resize
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 1024) setSidebarOpen(false);
      else setSidebarOpen(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [terms, setTerms] = useState([]);
  const [termsType, setTermsType] = useState('owner');
  const [editingTerm, setEditingTerm] = useState(null);
  const [termClauseInput, setTermClauseInput] = useState('');
  const [termOrderInput, setTermOrderInput] = useState(1);
  const [termSearchQuery, setTermSearchQuery] = useState('');
  const [showAddTermModal, setShowAddTermModal] = useState(false);
  const [termLoading, setTermLoading] = useState(false);
  const [showBulkEditTermsModal, setShowBulkEditTermsModal] = useState(false);
  const [bulkTermsText, setBulkTermsText] = useState('');
  const [showBulkEditFaqsModal, setShowBulkEditFaqsModal] = useState(false);
  const [bulkFaqsText, setBulkFaqsText] = useState('');
  const [savingBulkFaqs, setSavingBulkFaqs] = useState(false);
  const [savingBulkTerms, setSavingBulkTerms] = useState(false);

  // ── On-page View Modes & Direct Inline Editing States (Zero Black Overlays) ──
  const [termsViewMode, setTermsViewMode] = useState('table'); // 'table' | 'editor'
  const [inlineEditingTermId, setInlineEditingTermId] = useState(null);
  const [inlineTermText, setInlineTermText] = useState('');
  const [showInlineAddTerm, setShowInlineAddTerm] = useState(false);
  const [newTermClause, setNewTermClause] = useState('');
  const [newTermOrder, setNewTermOrder] = useState(1);

  const [faqsViewMode, setFaqsViewMode] = useState('table'); // 'table' | 'editor'
  const [inlineEditingFaqId, setInlineEditingFaqId] = useState(null);
  const [inlineFaqCategory, setInlineFaqCategory] = useState('');
  const [inlineFaqQuestion, setInlineFaqQuestion] = useState('');
  const [inlineFaqAnswer, setInlineFaqAnswer] = useState('');
  const [showInlineAddFaq, setShowInlineAddFaq] = useState(false);
  const [newFaqCategory, setNewFaqCategory] = useState('');
  const [isCustomFaqCategory, setIsCustomFaqCategory] = useState(false);
  const [newFaqQuestion, setNewFaqQuestion] = useState('');
  const [newFaqAnswer, setNewFaqAnswer] = useState('');
  const [newFaqOrder, setNewFaqOrder] = useState(1);

  // ── Chatbot FAQs Management States ──
  const [faqs, setFaqs] = useState([]);
  const [faqsAudience, setFaqsAudience] = useState('parking_seeker'); // 'parking_seeker' | 'bank_finance'
  const [editingFaq, setEditingFaq] = useState(null);
  const [faqCategoryInput, setFaqCategoryInput] = useState('');
  const [faqQuestionInput, setFaqQuestionInput] = useState('');
  const [faqAnswerInput, setFaqAnswerInput] = useState('');
  const [faqOrderInput, setFaqOrderInput] = useState(1);
  const [faqAudienceInput, setFaqAudienceInput] = useState('parking_seeker');
  const [faqSearchQuery, setFaqSearchQuery] = useState('');
  const [faqCategoryFilter, setFaqCategoryFilter] = useState('all');
  const [showAddFaqModal, setShowAddFaqModal] = useState(false);
  const [faqLoading, setFaqLoading] = useState(false);

  const [supportSettings, setSupportSettings] = useState({
    supportEmail: 'plantopark@gmail.com',
    supportResponseNote: 'Contact us through email. If you have any query, response will be received within 24 to 48 hours.',
  });
  const [savingSupportSettings, setSavingSupportSettings] = useState(false);
  const [supportSettingsSuccess, setSupportSettingsSuccess] = useState(false);

  const [cancellationGraceMinutes, setCancellationGraceMinutes] = useState(10);
  const [savingGraceMinutes, setSavingGraceMinutes] = useState(false);
  const [graceSuccess, setGraceSuccess] = useState(false);

  const [serviceAreas, setServiceAreas] = useState({
    mode: 'selected_cities',
    strictPreLoginBlock: true,
    cities: [
      { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385044, lng: 78.486671, radiusKm: 45, isActive: true },
    ],
    presets: [],
    directory: [],
  });
  const [savingServiceAreas, setSavingServiceAreas] = useState(false);
  const [serviceAreasSuccess, setServiceAreasSuccess] = useState(false);
  const [newCityQuery, setNewCityQuery] = useState('');
  const [resolvingCity, setResolvingCity] = useState(false);
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [loadingCitySuggestions, setLoadingCitySuggestions] = useState(false);
  const [showCitySuggestions, setShowCitySuggestions] = useState(false);
  const [addedCityNotice, setAddedCityNotice] = useState('');
  const citySearchRef = useRef(null);
  const [serviceWaitlist, setServiceWaitlist] = useState({ entries: [], cityCounts: {} });

  // New Registrations tab & unread badge state
  const [registrationsData, setRegistrationsData] = useState({
    users: [],
    spaces: [],
    unreadCount: 0,
    unreadUsersCount: 0,
    unreadSpacesCount: 0,
    lastSeenAt: null,
  });
  const [registrationsFilter, setRegistrationsFilter] = useState('all'); // 'all' | 'seeker' | 'owner' | 'spaces'
  const [registrationsSearch, setRegistrationsSearch] = useState('');
  const [sessionUnreadIds, setSessionUnreadIds] = useState(new Set());
  const [selectedRegUser, setSelectedRegUser] = useState(null);
  const [brokenAvatarIds, setBrokenAvatarIds] = useState({});

  const fetchRegistrationsData = async (autoMarkRead = false) => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/analytics/admin/registrations`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setRegistrationsData(data);

        // Preserve "NEW" tags during the current viewing session so Admin sees which entries were just opened
        const freshIds = new Set();
        (data.users || []).forEach((u) => {
          if (u.isUnread) freshIds.add(String(u._id));
        });
        (data.spaces || []).forEach((s) => {
          if (s.isUnread) freshIds.add(String(s._id));
        });
        if (freshIds.size > 0) {
          setSessionUnreadIds((prev) => new Set([...prev, ...freshIds]));
        }

        if (autoMarkRead && (data.unreadCount || 0) > 0) {
          await markRegistrationsAsRead();
        }
      }
    } catch (e) {
      console.error('Fetch registrations error:', e);
    }
  };

  const markRegistrationsAsRead = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_URL}/analytics/admin/registrations/mark-read`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const d = await res.json();
        setRegistrationsData((prev) => ({
          ...prev,
          unreadCount: 0,
          unreadUsersCount: 0,
          unreadSpacesCount: 0,
          lastSeenAt: d.lastSeenAt || new Date().toISOString(),
        }));
      }
    } catch (e) {
      console.error('Mark registrations read error:', e);
    }
  };

  const fetchServiceAreas = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/service-areas`);
      if (res.ok) {
        const data = await res.json();
        setServiceAreas(prev => ({
          ...prev,
          mode: data.mode || 'selected_cities',
          strictPreLoginBlock: data.strictPreLoginBlock !== false,
          cities: Array.isArray(data.cities) ? data.cities : prev.cities,
          presets: Array.isArray(data.presets) ? data.presets : prev.presets,
          directory: Array.isArray(data.directory) ? data.directory : prev.directory,
        }));
      }
      const wRes = await fetch(`${API_URL}/settings/service-waitlist`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (wRes.ok) {
        setServiceWaitlist(await wRes.json());
      }
    } catch (e) {
      console.error('Fetch service areas error:', e);
    }
  };

  // Rapido-style instant + backend city autocomplete suggestions
  useEffect(() => {
    const q = newCityQuery.trim();
    if (!q) {
      setCitySuggestions([]);
      setLoadingCitySuggestions(false);
      return;
    }

    // 1. Instant 0ms local directory match
    const lower = q.toLowerCase();
    const pool = (serviceAreas.directory && serviceAreas.directory.length > 0)
      ? serviceAreas.directory
      : (serviceAreas.presets || []);
    const starts = pool.filter(c => c.name?.toLowerCase().startsWith(lower));
    const contains = pool.filter(
      c => !c.name?.toLowerCase().startsWith(lower) &&
           (c.name?.toLowerCase().includes(lower) || (c.state || '').toLowerCase().includes(lower))
    );
    const localMatches = [...starts, ...contains].slice(0, 8);
    if (localMatches.length > 0) {
      setCitySuggestions(localMatches);
    }

    // 2. Live backend autocomplete query (for any town/city across India)
    let cancelled = false;
    setLoadingCitySuggestions(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_URL}/settings/service-areas/suggest?q=${encodeURIComponent(q)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.ok && !cancelled) {
          const data = await res.json();
          if (Array.isArray(data.suggestions) && data.suggestions.length > 0) {
            setCitySuggestions(data.suggestions);
          }
        }
      } catch (err) {
        // Ignore network abort
      } finally {
        if (!cancelled) setLoadingCitySuggestions(false);
      }
    }, 200);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [newCityQuery, serviceAreas.directory, serviceAreas.presets, API_URL, token]);

  // Close city dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (citySearchRef.current && !citySearchRef.current.contains(e.target)) {
        setShowCitySuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSaveServiceAreas = async (e) => {
    if (e) e.preventDefault();
    setSavingServiceAreas(true);
    try {
      const res = await fetch(`${API_URL}/settings/service-areas`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          mode: serviceAreas.mode,
          strictPreLoginBlock: serviceAreas.strictPreLoginBlock,
          cities: serviceAreas.cities,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setServiceAreasSuccess(true);
        setTimeout(() => setServiceAreasSuccess(false), 3500);
      } else {
        alert(data.message || 'Failed to save service area settings');
      }
    } catch (err) {
      alert('Error updating service areas: ' + err.message);
    } finally {
      setSavingServiceAreas(false);
    }
  };

  const handleAddPresetCity = (preset) => {
    setServiceAreas(prev => {
      const exists = prev.cities.find(c => c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase());
      if (exists) {
        return {
          ...prev,
          cities: prev.cities.map(c =>
            (c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase())
              ? { ...c, isActive: true }
              : c
          ),
        };
      }
      return {
        ...prev,
        cities: [...prev.cities, { ...preset, isActive: true }],
      };
    });
    setAddedCityNotice(`✓ "${preset.name}" added & enabled! Adjust radius if needed and click "Save City & Geofencing Settings" below.`);
    setTimeout(() => setAddedCityNotice(''), 6000);
  };

  const handleSelectCitySuggestion = (suggestion) => {
    handleAddPresetCity(suggestion);
    setNewCityQuery('');
    setCitySuggestions([]);
    setShowCitySuggestions(false);
  };

  const handleFindAndAddCity = async () => {
    if (!newCityQuery.trim()) return;
    // If there is an exact/top live suggestion already loaded, add it right away
    const exactSugg = citySuggestions.find(
      s => s.name?.toLowerCase() === newCityQuery.trim().toLowerCase()
    );
    if (exactSugg) {
      handleSelectCitySuggestion(exactSugg);
      return;
    }

    setResolvingCity(true);
    try {
      const res = await fetch(`${API_URL}/settings/service-areas/resolve-city`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ cityName: newCityQuery.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.message || 'Could not locate that city.');
        return;
      }
      handleAddPresetCity(data);
      setNewCityQuery('');
      setCitySuggestions([]);
      setShowCitySuggestions(false);
    } catch (err) {
      alert('Failed to find city: ' + err.message);
    } finally {
      setResolvingCity(false);
    }
  };

  const fetchCancellationRules = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/cancellation-rules`);
      if (res.ok) {
        const data = await res.json();
        if (data.postCheckInGraceMinutes !== undefined) {
          setCancellationGraceMinutes(data.postCheckInGraceMinutes);
        }
      }
    } catch (e) {
      console.error('Fetch cancellation rules error:', e);
    }
  };

  const handleSaveCancellationRules = async (e) => {
    if (e) e.preventDefault();
    setSavingGraceMinutes(true);
    try {
      const res = await fetch(`${API_URL}/settings/cancellation-rules`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ postCheckInGraceMinutes: Number(cancellationGraceMinutes) }),
      });
      if (res.ok) {
        setGraceSuccess(true);
        setTimeout(() => setGraceSuccess(false), 3500);
      } else {
        const d = await res.json();
        alert(d.message || 'Failed to update cancellation grace window');
      }
    } catch (err) {
      alert('Error updating cancellation rules: ' + err.message);
    } finally {
      setSavingGraceMinutes(false);
    }
  };

  const fetchSupportSettings = async () => {
    try {
      const res = await fetch(`${API_URL}/settings/support`);
      if (res.ok) {
        setSupportSettings(await res.json());
      }
    } catch (e) {
      console.error('Fetch support settings error:', e);
    }
  };

  const handleSaveSupportSettings = async (e) => {
    if (e) e.preventDefault();
    setSavingSupportSettings(true);
    try {
      const res = await fetch(`${API_URL}/settings/support`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ...supportSettings,
          ownerSupportEmail: supportSettings.supportEmail,
          seekerSupportEmail: supportSettings.supportEmail,
          storageYardSupportEmail: supportSettings.supportEmail,
          bankFinanceSupportEmail: supportSettings.supportEmail,
          ownerSupportPhone: supportSettings.supportPhone,
          seekerSupportPhone: supportSettings.supportPhone,
          storageYardSupportPhone: supportSettings.supportPhone,
          bankFinanceSupportPhone: supportSettings.supportPhone,
        }),
      });
      if (res.ok) {
        setSupportSettingsSuccess(true);
        setTimeout(() => setSupportSettingsSuccess(false), 3500);
      }
    } catch (err) {
      alert('Error updating support contacts: ' + err.message);
    } finally {
      setSavingSupportSettings(false);
    }
  };

  const fetchTerms = async () => {
    try {
      const res = await fetch(`${API_URL}/terms/admin/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTerms(await res.json());
      }
    } catch (e) {
      console.error('Fetch terms error:', e);
    }
  };

  const handleSaveTerm = async (e) => {
    e.preventDefault();
    if (!termClauseInput.trim()) return;
    setTermLoading(true);
    try {
      if (editingTerm) {
        const res = await fetch(`${API_URL}/terms/admin/${editingTerm._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            clause: termClauseInput.trim(),
            order: termOrderInput,
            type: termsType,
          })
        });
        if (res.ok) {
          const updated = await res.json();
          setTerms(prev => prev.map(t => t._id === updated._id ? updated : t));
          setEditingTerm(null);
          setTermClauseInput('');
          setShowAddTermModal(false);
        }
      } else {
        const res = await fetch(`${API_URL}/terms/admin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            clause: termClauseInput.trim(),
            order: termOrderInput,
            type: termsType,
          })
        });
        if (res.ok) {
          const created = await res.json();
          setTerms(prev => [...prev, created]);
          setTermClauseInput('');
          setShowAddTermModal(false);
        }
      }
    } catch (err) {
      alert('Error saving term: ' + err.message);
    } finally {
      setTermLoading(false);
    }
  };

  const handleDeleteTerm = async (id) => {
    if (!window.confirm('Are you sure you want to delete this term clause?')) return;
    try {
      const res = await fetch(`${API_URL}/terms/admin/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setTerms(prev => prev.filter(t => t._id !== id));
      }
    } catch (err) {
      alert('Delete term error: ' + err.message);
    }
  };

  const openBulkEditTerms = () => {
    const currentList = terms
      .filter(t => t.type === termsType)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
      .map(t => t.clause);
    let text = '';
    if (currentList.length > 0) {
      text = currentList.join('\n\n');
    } else {
      text = `TERMS AND CONDITIONS\n\nLast Updated: October 2026\n\nWelcome to Plan To Park. These Terms and Conditions ("Terms") govern your access to and use of the platform.\n\n1. About the Platform\nPlan To Park connects vehicle owners with available parking and storage spaces.\n\n2. User Responsibilities\nAll users agree to adhere to parking safety guidelines, timely check-outs, and lawful use of spots.`;
    }
    setBulkTermsText(text);
    setTermsViewMode('editor');
  };

  const handleSelectTermsType = (type) => {
    setTermsType(type);
    setInlineEditingTermId(null);
    setShowInlineAddTerm(false);
    if (termsViewMode === 'editor') {
      const currentList = terms
        .filter(t => t.type === type)
        .sort((a, b) => (a.order || 0) - (b.order || 0))
        .map(t => t.clause);
      setBulkTermsText(currentList.length > 0 ? currentList.join('\n\n') : '');
    }
  };

  const handleSaveInlineTerm = async (id) => {
    if (!inlineTermText.trim()) return;
    setTermLoading(true);
    try {
      const res = await fetch(`${API_URL}/terms/admin/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          clause: inlineTermText.trim(),
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setTerms(prev => prev.map(t => t._id === updated._id ? updated : t));
        setInlineEditingTermId(null);
        setInlineTermText('');
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update clause');
      }
    } catch (err) {
      alert('Error saving clause: ' + err.message);
    } finally {
      setTermLoading(false);
    }
  };

  const handleCreateInlineTerm = async (e) => {
    if (e) e.preventDefault();
    if (!newTermClause.trim()) return;
    setTermLoading(true);
    try {
      const res = await fetch(`${API_URL}/terms/admin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          clause: newTermClause.trim(),
          order: newTermOrder,
          type: termsType,
        })
      });
      if (res.ok) {
        const created = await res.json();
        setTerms(prev => [...prev, created]);
        setNewTermClause('');
        setShowInlineAddTerm(false);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to create clause');
      }
    } catch (err) {
      alert('Error creating clause: ' + err.message);
    } finally {
      setTermLoading(false);
    }
  };

  const handleSaveBulkTerms = async (e) => {
    if (e) e.preventDefault();
    if (!bulkTermsText || !bulkTermsText.trim()) {
      alert('Please provide terms content before publishing.');
      return;
    }
    const trimmed = bulkTermsText.trim();
    let cleaned = [];
    if (/\n\s*\n/.test(trimmed)) {
      cleaned = trimmed.split(/\n\s*\n+/).map(s => s.trim()).filter(Boolean);
    } else {
      cleaned = trimmed.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    }

    if (cleaned.length === 0) {
      alert('Please provide at least one clause text');
      return;
    }
    setSavingBulkTerms(true);
    try {
      const res = await fetch(`${API_URL}/terms/admin/bulk/${termsType}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ clauses: cleaned }),
      });
      const data = await res.json();
      if (res.ok && data.terms) {
        setTerms(data.terms);
        setTermsViewMode('table');
        alert(`🎉 Terms & Conditions saved and published live to app and web! (${cleaned.length} clauses saved)`);
      } else {
        alert(data.message || 'Failed to save terms');
      }
    } catch (err) {
      alert('Error updating terms: ' + err.message);
    } finally {
      setSavingBulkTerms(false);
    }
  };

  const handleToggleTermActive = async (term) => {
    try {
      const res = await fetch(`${API_URL}/terms/admin/${term._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: !term.isActive })
      });
      if (res.ok) {
        const updated = await res.json();
        setTerms(prev => prev.map(t => t._id === updated._id ? updated : t));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Helper to serialize FAQs into clean human-readable text
  const serializeFaqsToText = (faqList) => {
    if (!faqList || faqList.length === 0) {
      return `[Category: General]\n\nQ: How do I book a parking spot?\nA: Search for your destination on the map, choose an available bay, and confirm payment.\n\nQ: What payment methods are accepted?\nA: UPI, cards, net banking, and wallets are supported.\n\n[Category: Cancellations & Refunds]\n\nQ: Can I cancel my booking?\nA: Yes, cancellations made at least 1 hour before scheduled arrival receive an instant refund.`;
    }
    let text = '';
    let lastCategory = '';
    faqList.forEach(faq => {
      const cat = faq.category || 'General';
      if (cat !== lastCategory) {
        if (text) text += '\n\n';
        text += `[Category: ${cat}]\n\n`;
        lastCategory = cat;
      } else {
        text += '\n\n';
      }
      text += `Q: ${faq.question}\nA: ${faq.answer}`;
    });
    return text.trim();
  };

  // Helper to parse FAQs from clean human-readable text
  const parseFaqsFromText = (raw) => {
    if (!raw || !raw.trim()) return [];
    const lines = raw.split(/\r?\n/);
    const items = [];
    let currentCategory = 'General';
    let currentQ = '';
    let currentA = [];

    const pushCurrent = () => {
      if (currentQ.trim() && currentA.join(' ').trim()) {
        items.push({
          category: currentCategory.trim() || 'General',
          question: currentQ.trim(),
          answer: currentA.join('\n').trim(),
          isActive: true,
        });
      }
      currentQ = '';
      currentA = [];
    };

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line) continue;

      const catMatch = line.match(/^\[(?:category:\s*)?([^\]]+)\]$/i) || line.match(/^category:\s*(.+)$/i);
      if (catMatch) {
        pushCurrent();
        currentCategory = catMatch[1].trim();
        continue;
      }

      const qMatch = line.match(/^(?:Q\d*|Question\s*\d*)\s*[:.-]\s*(.+)$/i);
      if (qMatch) {
        pushCurrent();
        currentQ = qMatch[1].trim();
        continue;
      }

      const aMatch = line.match(/^(?:A\d*|Answer\s*\d*)\s*[:.-]\s*(.+)$/i);
      if (aMatch) {
        currentA.push(aMatch[1].trim());
        continue;
      }

      if (currentA.length > 0) {
        currentA.push(line);
        continue;
      }

      if (!currentQ && line.endsWith('?')) {
        currentQ = line.replace(/^\d+[\.\)]\s*/, '').trim();
        continue;
      }

      if (currentQ && currentA.length === 0) {
        currentA.push(line);
        continue;
      }
    }
    pushCurrent();
    return items;
  };

  const openBulkEditFaqs = () => {
    const list = faqs
      .filter(f => (f.audience || 'parking_seeker') === faqsAudience)
      .sort((a, b) => (a.order || 0) - (b.order || 0));
    setBulkFaqsText(serializeFaqsToText(list));
    setFaqsViewMode('editor');
  };

  const handleSaveInlineFaq = async (id) => {
    if (!inlineFaqQuestion.trim() || !inlineFaqAnswer.trim()) {
      alert('Please fill out both the question and answer.');
      return;
    }
    setFaqLoading(true);
    try {
      const res = await fetch(`${API_URL}/faqs/admin/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          category: (inlineFaqCategory || 'General').trim(),
          question: inlineFaqQuestion.trim(),
          answer: inlineFaqAnswer.trim(),
        })
      });
      if (res.ok) {
        const updated = await res.json();
        setFaqs(prev => prev.map(f => (f._id === updated._id || f.id === updated._id) ? updated : f));
        setInlineEditingFaqId(null);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update FAQ');
      }
    } catch (err) {
      alert('Error updating FAQ: ' + err.message);
    } finally {
      setFaqLoading(false);
    }
  };

  const handleCreateInlineFaq = async (e) => {
    if (e) e.preventDefault();
    if (!newFaqQuestion.trim() || !newFaqAnswer.trim()) {
      alert('Please fill out both question and answer.');
      return;
    }
    setFaqLoading(true);
    try {
      const res = await fetch(`${API_URL}/faqs/admin`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          audience: 'parking_seeker',
          category: (newFaqCategory || 'General').trim(),
          question: newFaqQuestion.trim(),
          answer: newFaqAnswer.trim(),
          order: newFaqOrder,
        })
      });
      if (res.ok) {
        const created = await res.json();
        setFaqs(prev => [...prev, created]);
        setNewFaqQuestion('');
        setNewFaqAnswer('');
        setNewFaqCategory('');
        setShowInlineAddFaq(false);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to create FAQ');
      }
    } catch (err) {
      alert('Error creating FAQ: ' + err.message);
    } finally {
      setFaqLoading(false);
    }
  };

  const handleSaveBulkFaqs = async () => {
    const cleaned = parseFaqsFromText(bulkFaqsText);
    if (cleaned.length === 0) {
      alert('Please provide at least one FAQ with Q: Question and A: Answer');
      return;
    }
    setSavingBulkFaqs(true);
    try {
      const res = await fetch(`${API_URL}/faqs/admin/bulk/${faqsAudience}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ faqs: cleaned }),
      });
      const data = await res.json();
      if (res.ok && data.faqs) {
        setFaqs(data.faqs);
        setFaqsViewMode('table');
        alert(`🎉 All ${cleaned.length} FAQs saved and published live to chatbot & web!`);
      } else {
        alert(data.message || 'Failed to save FAQs');
      }
    } catch (err) {
      alert('Error saving FAQs: ' + err.message);
    } finally {
      setSavingBulkFaqs(false);
    }
  };

  const fetchFaqs = async () => {
    try {
      const res = await fetch(`${API_URL}/faqs/admin/all`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setFaqs(await res.json());
      }
    } catch (e) {
      console.error('Fetch FAQs error:', e);
    }
  };

  const handleSaveFaq = async (e) => {
    e.preventDefault();
    if (!faqQuestionInput.trim() || !faqAnswerInput.trim() || !faqCategoryInput.trim()) {
      alert('Please fill out the Category, Question, and Answer.');
      return;
    }
    setFaqLoading(true);
    try {
      if (editingFaq) {
        const res = await fetch(`${API_URL}/faqs/admin/${editingFaq._id}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            audience: faqAudienceInput,
            category: faqCategoryInput.trim(),
            question: faqQuestionInput.trim(),
            answer: faqAnswerInput.trim(),
            order: faqOrderInput,
          })
        });
        if (res.ok) {
          const updated = await res.json();
          setFaqs(prev => prev.map(f => f._id === updated._id ? updated : f));
          setEditingFaq(null);
          setFaqQuestionInput('');
          setFaqAnswerInput('');
          setFaqCategoryInput('');
          setShowAddFaqModal(false);
        } else {
          const err = await res.json();
          alert(err.message || 'Failed to update FAQ');
        }
      } else {
        const res = await fetch(`${API_URL}/faqs/admin`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            audience: faqAudienceInput,
            category: faqCategoryInput.trim(),
            question: faqQuestionInput.trim(),
            answer: faqAnswerInput.trim(),
            order: faqOrderInput,
          })
        });
        if (res.ok) {
          const created = await res.json();
          setFaqs(prev => [...prev, created]);
          setFaqQuestionInput('');
          setFaqAnswerInput('');
          setFaqCategoryInput('');
          setShowAddFaqModal(false);
        } else {
          const err = await res.json();
          alert(err.message || 'Failed to create FAQ');
        }
      }
    } catch (err) {
      alert('Error saving FAQ: ' + err.message);
    } finally {
      setFaqLoading(false);
    }
  };

  const handleDeleteFaq = async (id) => {
    if (!window.confirm('Are you sure you want to permanently delete this FAQ from the chatbot?')) return;
    try {
      const res = await fetch(`${API_URL}/faqs/admin/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setFaqs(prev => prev.filter(f => f._id !== id));
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete FAQ');
      }
    } catch (err) {
      alert('Delete FAQ error: ' + err.message);
    }
  };

  const handleToggleFaqActive = async (faq) => {
    try {
      const res = await fetch(`${API_URL}/faqs/admin/${faq._id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: !faq.isActive })
      });
      if (res.ok) {
        const updated = await res.json();
        setFaqs(prev => prev.map(f => f._id === updated._id ? updated : f));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [rAnal, rUsers, rSpaces, rBookings, rComplaints, rReviews, rTerms, rFaqs] = await Promise.all([
        fetch(`${API_URL}/analytics/admin`, { headers }),
        fetch(`${API_URL}/auth/admin/users`, { headers }),
        fetch(`${API_URL}/spaces/admin/all`, { headers }),
        fetch(`${API_URL}/bookings/admin-bookings`, { headers }), // lists bookings
        fetch(`${API_URL}/complaints`, { headers }),
        fetch(`${API_URL}/reviews`, { headers }),
        fetch(`${API_URL}/terms/admin/all`, { headers }),
        fetch(`${API_URL}/faqs/admin/all`, { headers }),
      ]);
      let userList = [];
      let spaceList = [];
      let bookingList = [];
      if (rAnal.ok) setAnalytics(await rAnal.json());
      if (rUsers.ok) {
        const data = await rUsers.json();
        setUsers(data);
        userList = data;
      }
      if (rSpaces.ok) {
        const data = await rSpaces.json();
        setSpaces(data);
        spaceList = data;
      } else {
        try {
          const rFb = await fetch(`${API_URL}/spaces?includeInactive=true`, { headers });
          if (rFb.ok) {
            const data = await rFb.json();
            setSpaces(data);
            spaceList = data;
          }
        } catch (e) {}
      }
      if (rBookings.ok) {
        const data = await rBookings.json();
        setBookings(data);
        bookingList = data;
      }
      if (rComplaints.ok) setComplaints(await rComplaints.json());
      if (rReviews.ok) setReviews(await rReviews.json());
      if (rTerms && rTerms.ok) setTerms(await rTerms.json());
      if (rFaqs && rFaqs.ok) setFaqs(await rFaqs.json());
      fetchSupportSettings();
      fetchCancellationRules();
      fetchServiceAreas();
      fetchRegistrationsData(currentView === 'registrations');

      // Fetch wallet payouts, commission & owner revenue summary
      try {
        const [rPayouts, rComm, rOwnerRev] = await Promise.all([
          fetch(`${API_URL}/wallet/admin/requests`, { headers }),
          fetch(`${API_URL}/wallet/admin/commission`, { headers }),
          fetch(`${API_URL}/bookings/owner-revenue-summary`, { headers }),
        ]);
        if (rPayouts.ok) {
          const pData = await rPayouts.json();
          setPayoutRequests(pData.requests || []);
        }
        if (rComm.ok) {
          const cData = await rComm.json();
          const comm = cData.commissionPercentage !== undefined ? cData.commissionPercentage : 15;
          const minW = cData.minWithdrawalAmount !== undefined ? cData.minWithdrawalAmount : 2000;
          setCommissionRate(comm);
          setCommissionInput(String(comm));
          setMinWithdrawalAmount(minW);
          setMinWithdrawalInput(String(minW));
        }
        if (rOwnerRev && rOwnerRev.ok) {
          setOwnerSummaries(await rOwnerRev.json());
        }
      } catch (e) {}

      // Generate actual live dynamic notifications based on real DB records
      const dynamicNotifs = [];

      // 1. Pending Approvals (Users)
      userList.forEach(u => {
        if (u.status === 'pending') {
          dynamicNotifs.push({
            id: `u-${u._id}`,
            text: `Approval required for user registration: ${u.name} (${u.role === 'owner' ? 'Host' : 'Seeker'})`,
            time: new Date(u.createdAt).toLocaleDateString(),
            read: false
          });
        }
      });

      // 2. Pending Approvals (Parking Spaces)
      spaceList.forEach(s => {
        if (s.status === 'pending') {
          dynamicNotifs.push({
            id: `s-${s._id}`,
            text: `Approval required for new parking space listing: ${s.address}`,
            time: 'Needs Prefix',
            read: false
          });
        }
      });

      // 3. Paid Bookings (Confirmations)
      bookingList.forEach(b => {
        if (b.status === 'paid') {
          dynamicNotifs.push({
            id: `b-paid-${b._id}`,
            text: `Booking Details Confirmed: Payment of ₹${b.totalAmount} verified for slot ${b.slotId || 'A-1'} (${b.seekerName})`,
            time: new Date(b.createdAt).toLocaleDateString(),
            read: true
          });
        } else if (b.status === 'pending_approval') {
          dynamicNotifs.push({
            id: `b-pend-${b._id}`,
            text: `Awaiting Host Allotment: Booking request from ${b.seekerName} for spot ${b.spaceId?.address || 'Parking space'}`,
            time: new Date(b.createdAt).toLocaleDateString(),
            read: false
          });
        }
      });

      // Default mock notifications if DB is empty
      if (dynamicNotifs.length === 0) {
        dynamicNotifs.push({ id: 'mock-1', text: 'All system checks verified. Zero pending notifications.', time: 'Just now', read: true });
      }

      setNotifications(dynamicNotifs);
    } catch (e) { console.error(e); }
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [token]);

  // Mark New Registrations as read whenever Admin opens the New Registrations tab
  useEffect(() => {
    if (currentView === 'registrations' && token) {
      fetchRegistrationsData(true);
    }
  }, [currentView, token]);

  // Background poll every 15s so the unread badge count (1, 2, 3, 4...) updates live
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      fetchRegistrationsData(currentView === 'registrations');
    }, 15000);
    return () => clearInterval(interval);
  }, [token, currentView]);

  const fetchRevenueData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const repRes = await fetch(`${API_URL}/bookings/revenue-report?startDate=${revenueStartDate}&endDate=${revenueEndDate}`, { headers });
      if (repRes.ok) {
        setRevenueReport(await repRes.json());
      }
      const ownRes = await fetch(`${API_URL}/bookings/owner-revenue-summary`, { headers });
      if (ownRes.ok) {
        setOwnerSummaries(await ownRes.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (currentView === 'revenue' && token) {
      fetchRevenueData();
    }
    if (currentView === 'wallet' && token) {
      fetchData();
    }
    if (currentView === 'promotions' && token) {
      fetchPromotions();
    }
    if (currentView === 'faqs' && token) {
      fetchFaqs();
    }
  }, [currentView, revenueStartDate, revenueEndDate, token]);

  const handlePayoutSubmit = async (e) => {
    if (e) e.preventDefault();
    if (!payoutAmount || Number(payoutAmount) <= 0) return alert('Please enter a valid payout amount');
    setPayoutLoading(true);
    try {
      const res = await fetch(`${API_URL}/bookings/payout-owner`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          ownerId: payoutOwnerId,
          amount: Number(payoutAmount)
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message || 'Payout recorded successfully');
        setPayoutOwnerId(null);
        setPayoutAmount('');
        fetchRevenueData();
      } else {
        alert(data.message || 'Payout recording failed');
      }
    } catch (e) {
      console.error(e);
      alert('Error recording payout');
    }
    setPayoutLoading(false);
  };

  const handleUserVerify = async (userId, status) => {
    const res = await fetch(`${API_URL}/auth/admin/users/${userId}/verify`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status }),
    });
    if (res.ok) { alert(`User status updated to ${status}`); fetchData(); }
  };

  const handleSpaceApprove = async (spaceId, status) => {
    const prefix = slotPrefixes[spaceId] || 'Slot-';
    const res = await fetch(`${API_URL}/spaces/${spaceId}/approve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ status, slotPrefix: prefix }),
    });
    if (res.ok) { alert(`Space listing approved successfully!`); fetchData(); }
  };

  const handleToggleSpaceActive = async (spaceId, currentActive) => {
    try {
      const res = await fetch(`${API_URL}/spaces/admin/toggle/${spaceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive: !currentActive })
      });
      if (res.ok) {
        setSpaces(prev => prev.map(s => s._id === spaceId ? { ...s, isActive: !currentActive } : s));
      } else {
        const res2 = await fetch(`${API_URL}/spaces/${spaceId}/toggle`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({ isActive: !currentActive })
        });
        if (res2.ok) {
          setSpaces(prev => prev.map(s => s._id === spaceId ? { ...s, isActive: !currentActive } : s));
        }
      }
    } catch (e) {
      console.error('Toggle space error:', e);
    }
  };

  const handleDeleteUser = async (userId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete user "${userName || 'User'}"? This action cannot be undone and will delete all their listings.`)) return;
    try {
      const res = await fetch(`${API_URL}/auth/admin/users/${userId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        alert('User account deleted and Unique IDs re-sequenced successfully.');
        fetchData();
        if (selectedOwnerForDetail?._id === userId) setSelectedOwnerForDetail(null);
        if (selectedStorageOwnerForDetail?._id === userId) setSelectedStorageOwnerForDetail(null);
        if (selectedSeekerForDetail?._id === userId) setSelectedSeekerForDetail(null);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to delete user');
      }
    } catch (e) {
      console.error(e);
      alert('Error deleting user: ' + e.message);
    }
  };

  const handleDeleteSpace = async (spaceId, spaceTitle) => {
    if (!window.confirm(`Are you sure you want to delete parking space "${spaceTitle || 'Space'}"?`)) return;
    try {
      let res = await fetch(`${API_URL}/spaces/admin/${spaceId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) {
        res = await fetch(`${API_URL}/spaces/${spaceId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      if (res.ok) {
        alert('Parking space deleted successfully.');
        setSpaces(prev => prev.filter(s => s._id !== spaceId));
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.message || 'Failed to delete parking space');
      }
    } catch (e) {
      console.error(e);
      alert('Error deleting space: ' + e.message);
    }
  };

  useEffect(() => {
    setSelectedOwnerForDetail(null);
    setSelectedStorageOwnerForDetail(null);
    setSelectedSeekerForDetail(null);
  }, [currentView]);

  const handleResolveComplaint = async (id) => {
    const res = await fetch(`${API_URL}/complaints/${id}/resolve`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ reply: replyText, status: 'resolved' }),
    });
    if (res.ok) { alert('Complaint ticket marked resolved.'); setResolvingId(null); setReplyText(''); fetchData(); }
  };

  const handleSaveCommission = async (e) => {
    e.preventDefault();
    setSavingCommission(true);
    try {
      const res = await fetch(`${API_URL}/wallet/admin/commission`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          commissionPercentage: Number(commissionInput),
          minWithdrawalAmount: Number(minWithdrawalInput),
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setCommissionRate(Number(commissionInput));
        setMinWithdrawalAmount(Number(minWithdrawalInput));
        alert(`Financial settings updated! Commission: ${commissionInput}%, Min Withdrawal: ₹${minWithdrawalInput}`);
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to update financial settings.');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSavingCommission(false);
    }
  };

  const handleApprovePayoutSubmit = async (e) => {
    e.preventDefault();
    if (!approvingPayout) return;
    setSubmittingApproval(true);
    try {
      const fd = new FormData();
      if (payoutUtr) fd.append('transactionReference', payoutUtr.trim());
      if (payoutNotes) fd.append('adminNotes', payoutNotes.trim());
      if (payoutReceiptFile) fd.append('receiptImage', payoutReceiptFile);

      const res = await fetch(`${API_URL}/wallet/admin/approve/${approvingPayout._id}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });

      if (res.ok) {
        alert('Payout request approved and marked paid successfully!');
        setApprovingPayout(null);
        setPayoutReceiptFile(null);
        setPayoutReceiptPreview('');
        setPayoutUtr('');
        setPayoutNotes('');
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to approve payout request.');
      }
    } catch (err) {
      alert(err.message);
    } finally {
      setSubmittingApproval(false);
    }
  };

  const handleRejectPayout = async (requestId, ownerName, amount) => {
    const reason = window.prompt(`Please enter the rejection reason for ${ownerName}'s ₹${amount} withdrawal request:`, 'Bank details or UPI ID could not be verified.');
    if (reason === null) return;
    try {
      const res = await fetch(`${API_URL}/wallet/admin/reject/${requestId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        alert('Payout request rejected. Funds refunded back to owner wallet.');
        fetchData();
      } else {
        const err = await res.json();
        alert(err.message || 'Failed to reject payout request.');
      }
    } catch (err) {
      alert(err.message);
    }
  };

  const fetchPromotions = async () => {
    try {
      const res = await fetch(`${API_URL}/notifications/admin/history`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setPromoBroadcasts(data.broadcasts || []);
      }
    } catch (e) {
      console.log('Error loading promo broadcasts', e);
    }
  };

  const handleBroadcastPromo = async (e) => {
    e.preventDefault();
    if (!promoTitle || !promoMessage) {
      alert('Please provide Title and Message for the broadcast');
      return;
    }
    setBroadcastingPromo(true);
    try {
      const res = await fetch(`${API_URL}/notifications/admin/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title: promoTitle,
          message: promoMessage,
          promoCode,
          discountPercent: promoDiscount,
          targetRole: promoAudience,
          validUntil: promoValidUntil || 'Limited Time Offer',
        }),
      });
      const data = await res.json();
      if (res.ok) {
        alert('🎉 Promotional offer broadcasted successfully to all users!');
        setPromoTitle('');
        setPromoMessage('');
        setPromoCode('');
        setPromoDiscount('');
        setPromoValidUntil('');
        fetchPromotions();
      } else {
        alert(data.message || 'Failed to broadcast');
      }
    } catch (err) {
      alert('Error broadcasting notification: ' + err.message);
    } finally {
      setBroadcastingPromo(false);
    }
  };

  const handleDeletePromo = async (id) => {
    if (!window.confirm('Delete this promotional broadcast?')) return;
    try {
      const res = await fetch(`${API_URL}/notifications/admin/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setPromoBroadcasts(prev => prev.filter(p => p._id !== id));
      }
    } catch (e) {
      console.log('Error deleting promo', e);
    }
  };

  // SVG Line Chart builder for Bookings & Revenue
  const renderSVGLineChart = () => {
    if (!analytics || !analytics.chartData) return null;
    const { bookings: bData, revenue: rData, labels } = analytics.chartData;
    const maxVal = Math.max(...rData, 100);
    const height = 180;
    const width = 500;
    const points = rData.map((val, idx) => {
      const x = (idx / (rData.length - 1)) * (width - 60) + 30;
      const y = height - (val / maxVal) * (height - 40) - 20;
      return `${x},${y}`;
    }).join(' ');

    const bPoints = bData.map((val, idx) => {
      const maxB = Math.max(...bData, 5);
      const x = (idx / (bData.length - 1)) * (width - 60) + 30;
      const y = height - (val / maxB) * (height - 40) - 20;
      return `${x},${y}`;
    }).join(' ');

    return (
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((r, i) => (
          <line key={i} x1="30" y1={height - r * (height - 40) - 20} x2={width - 30} y2={height - r * (height - 40) - 20} stroke="#f1f5f9" strokeWidth="1" />
        ))}
        {/* Bookings path (Green) */}
        <polyline fill="none" stroke="#10b981" strokeWidth="3" points={bPoints} strokeLinecap="round" strokeLinejoin="round" />
        {/* Revenue path (Blue) */}
        <polyline fill="none" stroke="#3b82f6" strokeWidth="3" points={points} strokeLinecap="round" strokeLinejoin="round" />
        {/* Labels */}
        {labels.map((lbl, idx) => {
          const x = (idx / (labels.length - 1)) * (width - 60) + 30;
          return <text key={idx} x={x} y={height - 2} textAnchor="middle" className="text-[9px] fill-slate-400 font-bold">{lbl}</text>;
        })}
      </svg>
    );
  };

  // SVG Pie Chart builder for Parking Status distribution
  const renderSVGPieChart = () => {
    if (!analytics || !analytics.parkingDistribution) return null;
    const { available, booked, blocked, inactive } = analytics.parkingDistribution;
    const total = available + booked + blocked + inactive || 10;
    
    // Simple pie chart visual arcs using dasharray
    const pAvailable = (available / total) * 100;
    const pBooked = (booked / total) * 100;
    const pBlocked = (blocked / total) * 100;
    const pInactive = (inactive / total) * 100;

    return (
      <div className="relative h-44 w-44 mx-auto flex items-center justify-center">
        <svg viewBox="0 0 36 36" className="w-full h-full transform -rotate-90">
          <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#f1f5f9" strokeWidth="4.2" />
          
          {/* Available circle (Green) */}
          <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#10b981" strokeWidth="4.2"
            strokeDasharray={`${pAvailable} ${100 - pAvailable}`} strokeDashoffset="0" />
          
          {/* Booked circle (Blue) */}
          <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#3b82f6" strokeWidth="4.2"
            strokeDasharray={`${pBooked} ${100 - pBooked}`} strokeDashoffset={-pAvailable} />

          {/* Blocked circle (Amber) */}
          <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#f59e0b" strokeWidth="4.2"
            strokeDasharray={`${pBlocked} ${100 - pBlocked}`} strokeDashoffset={-(pAvailable + pBooked)} />

          {/* Inactive circle (Rose) */}
          <circle cx="18" cy="18" r="15.915" fill="transparent" stroke="#f43f5e" strokeWidth="4.2"
            strokeDasharray={`${pInactive} ${100 - pInactive}`} strokeDashoffset={-(pAvailable + pBooked + pBlocked)} />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="text-xl font-black text-slate-800">{total}</span>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Total Slots</span>
        </div>
      </div>
    );
  };

  // Section title map for topbar
  const sectionTitles = {
    overview: 'Dashboard Overview',
    registrations: '🆕 New Registrations & Spot Listings',
    spaces: 'Parking Spaces Directory & Approvals',
    owners: '🏢 Space Owners & Listings',
    seekers: '🚗 Parking Seekers (Drivers & Commuters)',
    users: 'All Registered Platform Users',
    bookings: 'Platform Bookings',
    revenue: 'Revenue Reports & Ledger',
    wallet: '💳 Platform Wallet / Treasury',
    payouts: '💸 Owner Withdrawals & Payout Requests',
    terms: '📜 Terms & Conditions Management',
    faqs: '💬 Chatbot FAQs (Parking Seeker)',
    settings: '⚙️ Platform Settings & Configurations',
  };

  const menuItems = [
    { id: 'overview', path: '/admin/dashboard', label: 'Dashboard Overview', icon: <Layers className="h-4.5 w-4.5" /> },
    { id: 'registrations', path: '/admin/registrations', label: '🆕 New Registrations', icon: <Bell className="h-4.5 w-4.5 text-rose-400" /> },
    { id: 'spaces', path: '/admin/spaces', label: '🅿️ Parking Spaces', icon: <MapPin className="h-4.5 w-4.5 text-indigo-400" /> },
    { id: 'owners', path: '/admin/owners', label: '🏢 Space Owners', icon: <UserCheck className="h-4.5 w-4.5 text-amber-400" /> },
    { id: 'seekers', path: '/admin/seekers', label: '🚗 Parking Seekers', icon: <Car className="h-4.5 w-4.5 text-blue-400" /> },
    { id: 'users', path: '/admin/users', label: '👥 Users Management', icon: <Users className="h-4.5 w-4.5 text-emerald-400" /> },
    { id: 'bookings', path: '/admin/bookings', label: 'Platform Bookings', icon: <ClipboardList className="h-4.5 w-4.5" /> },
    { id: 'revenue', path: '/admin/revenue', label: 'Revenue & Invoices', icon: <DollarSign className="h-4.5 w-4.5 text-emerald-400" /> },
    { id: 'wallet', path: '/admin/wallet', label: '💳 Platform Wallet', icon: <Landmark className="h-4.5 w-4.5 text-purple-400" /> },
    { id: 'payouts', path: '/admin/payouts', label: '💸 Owner Withdrawals', icon: <DollarSign className="h-4.5 w-4.5 text-amber-400" /> },
    { id: 'terms', path: '/admin/terms', label: '📜 Terms & Conditions', icon: <FileText className="h-4.5 w-4.5 text-indigo-400" /> },
    { id: 'faqs', path: '/admin/faqs', label: '💬 Chatbot FAQs', icon: <HelpCircle className="h-4.5 w-4.5 text-cyan-400" /> },
    { id: 'settings', path: '/admin/settings', label: '⚙️ Platform Settings', icon: <Settings className="h-4.5 w-4.5 text-indigo-400" /> },
  ];  return (
    <div className="h-screen w-screen bg-slate-50 flex font-sans overflow-hidden">

      {/* ─── MOBILE BACKDROP ─────────────────────────────────────────────── */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Invoice Modal Overlay */}
      {viewingInvoiceId && (
        <Invoice inlineBookingId={viewingInvoiceId} onClose={() => setViewingInvoiceId(null)} />
      )}

      {/* ─── SIDEBAR ──────────────────────────────────────────────────────── */}
      <aside
        className={`bg-gradient-to-b from-slate-900 to-slate-950 text-slate-300 w-64 fixed inset-y-0 left-0 transform
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
          transition-transform duration-300 ease-in-out z-30 flex flex-col border-r border-slate-800/60 shadow-2xl`}
      >
        {/* Logo */}
        <div className="h-16 px-4 border-b border-slate-800/60 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 bg-gradient-to-br from-amber-400 to-amber-600 rounded-xl flex items-center justify-center font-black text-white text-sm shrink-0 shadow-lg shadow-amber-500/30">P</div>
            <div className="flex flex-col min-w-0 leading-tight">
              <span className="font-black text-white text-sm tracking-tight truncate">PLANTO<span className="text-amber-400">PARK</span></span>
              <span className="text-[9px] uppercase tracking-widest text-slate-500 font-bold">Admin Portal</span>
            </div>
          </div>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden h-7 w-7 flex items-center justify-center text-slate-500 hover:text-white hover:bg-slate-800 rounded-lg transition-colors shrink-0"
            aria-label="Close Sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation List */}
        <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto scrollbar-thin">
          {menuItems.map(item => {
            const isActive = currentView === item.id;
            const badgeCount = item.id === 'registrations'
              ? (registrationsData.unreadCount || 0)
              : item.id === 'spaces'
              ? spaces.filter(s => s.status === 'pending').length
              : item.id === 'owners'
              ? users.filter(u => u.role === 'owner' && u.status === 'pending').length
              : item.id === 'seekers'
              ? users.filter(u => u.role === 'seeker' && u.status === 'pending').length
              : item.id === 'users'
              ? users.filter(u => u.status === 'pending').length
              : item.id === 'payouts'
              ? payoutRequests.filter(r => r.status === 'pending').length
              : 0;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setSelectedRegUser(null);
                  navigate(item.path);
                  if (window.innerWidth < 1024) setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[11px] font-bold transition-all duration-150 whitespace-nowrap ${
                  isActive
                    ? 'bg-amber-500 text-white shadow-md shadow-amber-500/25'
                    : 'text-slate-400 hover:bg-slate-800/70 hover:text-slate-100'
                }`}
              >
                <span className={`relative shrink-0 ${isActive ? 'text-white' : 'text-slate-500'}`}>
                  {item.icon}
                  {item.id === 'registrations' && badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-red-500 text-white text-[9px] font-black flex items-center justify-center leading-none shadow-sm ring-2 ring-slate-900">
                      {badgeCount}
                    </span>
                  )}
                </span>
                <span className="truncate flex-1 text-left">{item.label}</span>
                {badgeCount > 0 && (
                  <span className={`shrink-0 min-w-[18px] h-[18px] px-1 rounded-full text-[9px] font-black flex items-center justify-center leading-none ${
                    isActive ? 'bg-white/25 text-white' : 'bg-red-500 text-white animate-pulse'
                  }`}>{badgeCount}</span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-2 border-t border-slate-800/60 shrink-0">
          <div className="px-3 py-2 mb-1">
            <p className="text-[9px] font-bold text-slate-600 uppercase tracking-widest">Logged in as</p>
            <p className="text-xs font-bold text-slate-300 truncate mt-0.5">{user?.name || 'Super Admin'}</p>
          </div>
          <button
            onClick={() => { logout(); window.location.href = '/admin/login'; }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl text-[11px] font-bold transition-all whitespace-nowrap"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span className="truncate">Sign Out</span>
          </button>
        </div>
      </aside>

      {/* ─── MAIN WRAPPER ─────────────────────────────────────────────────── */}
      <div className={`flex-grow min-w-0 h-screen flex flex-col overflow-hidden transition-all duration-300 ${sidebarOpen ? 'lg:ml-64' : 'ml-0'}`}>
        
        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200 h-16 sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 shadow-sm shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(prev => !prev)}
              className="h-9 w-9 flex items-center justify-center text-slate-600 hover:bg-slate-100 rounded-xl transition-colors shrink-0 border border-slate-200"
              aria-label="Toggle Sidebar"
            >
              {sidebarOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
            <h2 className="font-black text-slate-800 text-sm sm:text-base capitalize truncate leading-none">
              {sectionTitles[currentView] || 'Dashboard Overview'}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Quick New Registrations Unread Pill */}
            {(registrationsData.unreadCount || 0) > 0 && currentView !== 'registrations' && (
              <button
                type="button"
                onClick={() => navigate('/admin/registrations')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-black transition-colors cursor-pointer"
              >
                <span>🆕 New Registrations</span>
                <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center leading-none animate-pulse">
                  {registrationsData.unreadCount}
                </span>
              </button>
            )}
            {/* Notification Bell */}
            <div className="relative" ref={bellRef}>
              <button
                onClick={() => setBellOpen(prev => !prev)}
                className="relative h-9 w-9 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-0.5 bg-red-500 text-white text-[8px] font-black rounded-full flex items-center justify-center leading-none">
                    {unreadCount}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {bellOpen && (
                <div className="absolute right-0 top-11 w-72 sm:w-80 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-100 flex justify-between items-center">
                    <div>
                      <span className="font-black text-slate-800 text-sm">Notifications</span>
                      {unreadCount > 0 && <span className="ml-2 text-[9px] text-red-500 font-bold">{unreadCount} unread</span>}
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => setNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                        className="text-[10px] text-amber-600 font-bold hover:underline"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="text-center text-slate-400 text-xs py-6">No notifications</p>
                    ) : notifications.map(n => (
                      <div
                        key={n.id}
                        className={`px-4 py-3 flex items-start gap-3 cursor-pointer hover:bg-slate-50 transition-colors ${!n.read ? 'bg-amber-50/50' : ''}`}
                        onClick={() => setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, read: true } : item))}
                      >
                        <span className={`mt-1 h-2 w-2 rounded-full shrink-0 ${n.read ? 'bg-slate-200' : 'bg-red-500'}`} />
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs leading-snug ${n.read ? 'text-slate-500' : 'text-slate-800 font-semibold'}`}>{n.text}</p>
                          <span className="text-[9px] text-slate-400 font-medium mt-0.5 inline-block">{n.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="px-4 py-2.5 border-t border-slate-100 text-center">
                    <button
                      onClick={() => { setBellOpen(false); navigate('/admin/notifications'); }}
                      className="text-xs text-amber-600 font-bold hover:underline"
                    >
                      View All Notifications →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile badge */}
            <div className="flex items-center gap-2">
              <div className="hidden sm:block text-right">
                <p className="text-xs font-bold text-slate-800 truncate max-w-[100px]">{user?.name || 'Super Admin'}</p>
                <p className="text-[9px] text-slate-400 uppercase tracking-widest font-bold">Admin</p>
              </div>
              <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 flex items-center justify-center shadow-md shadow-amber-500/20 text-white font-black text-sm">
                {(user?.name?.[0] || 'A').toUpperCase()}
              </div>
            </div>
          </div>
        </header>

        {/* Content Container */}
        <main className="flex-grow p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center min-h-[40vh]">
              <div className="h-10 w-10 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="space-y-8">
              
              {/* ── VIEW: PLATFORM SETTINGS ────────────────────────────────────── */}
              {currentView === 'settings' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Header */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                        <Settings className="h-6 w-6 text-indigo-500" />
                        ⚙️ Platform Settings & Configurations
                      </h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Manage platform commission fee, space host minimum payout withdrawal limits, and official contact helplines.
                      </p>
                    </div>
                  </div>

                  {/* Financial & Fee Rules */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
                    <div className="border-b border-slate-100 pb-4">
                      <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                        <DollarSign className="h-5 w-5 text-amber-500" />
                        Platform Financial & Payout Rules
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        These rates directly govern space owner earnings and payout withdrawal eligibility across PlanToPark.
                      </p>
                    </div>

                    <form onSubmit={handleSaveCommission} className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Commission Fee Input */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                              <Percent className="h-4 w-4 text-indigo-500" />
                              Platform Commission Fee (%)
                            </label>
                            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                              Active: {commissionRate}%
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                            Percentage retained by PlanToPark from each completed booking. The remaining amount is credited directly to the space owner's wallet.
                          </p>
                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              value={commissionInput}
                              onChange={(e) => setCommissionInput(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 pr-10"
                            />
                            <span className="absolute right-3.5 top-2.5 text-sm text-slate-400 font-bold">%</span>
                          </div>
                          <div className="mt-3 text-[11px] text-slate-600 font-medium bg-white/80 p-2.5 rounded-lg border border-slate-200">
                            💡 Example: On a ₹100 booking, PlanToPark keeps <strong>₹{Number(commissionInput) || 0}</strong> and the space host receives <strong>₹{Math.max(0, 100 - (Number(commissionInput) || 0))}</strong>.
                          </div>
                        </div>

                        {/* Minimum Withdrawal Limit Input */}
                        <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80">
                          <div className="flex items-center justify-between mb-2">
                            <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                              <DollarSign className="h-4 w-4 text-amber-500" />
                              Minimum Wallet Payout Limit (₹)
                            </label>
                            <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                              Active: ₹{Number(minWithdrawalAmount).toLocaleString('en-IN')}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                            Minimum balance a space host must accumulate before they can request a wallet withdrawal into their Bank Account or UPI ID.
                          </p>
                          <div className="relative">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={minWithdrawalInput}
                              onChange={(e) => setMinWithdrawalInput(e.target.value)}
                              className="w-full bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 pl-8"
                            />
                            <span className="absolute left-3.5 top-2.5 text-sm text-slate-400 font-bold">₹</span>
                          </div>
                          <div className="mt-3 text-[11px] text-slate-600 font-medium bg-white/80 p-2.5 rounded-lg border border-slate-200">
                            💡 Hosts with wallet balances lower than <strong>₹{Number(minWithdrawalInput) || 0}</strong> cannot submit withdrawal requests until reaching this threshold.
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingCommission}
                          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold px-6 py-3 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
                        >
                          {savingCommission ? 'Saving Financial Settings...' : '💾 Save Financial Settings'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* ── POST-CHECK-IN CANCELLATION GRACE WINDOW SETTINGS ── */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
                    <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                          <Clock className="h-5 w-5 text-indigo-500" />
                          ⏱️ Commuter Post-Check-In Cancellation Window
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Controls how many minutes after check-in a commuter can cancel their parking session (with 20% partial refund).
                        </p>
                      </div>
                      {graceSuccess && (
                        <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 animate-fadeIn">
                          ✓ Cancellation Window Saved!
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleSaveCancellationRules} className="space-y-6">
                      <div className="bg-slate-50 rounded-2xl p-5 border border-slate-200/80 max-w-2xl">
                        <div className="flex items-center justify-between mb-2">
                          <label className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-indigo-500" />
                            Cancellation Grace Window (Minutes)
                          </label>
                          <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-100 text-indigo-700">
                            Active: {cancellationGraceMinutes} mins
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mb-4 leading-relaxed">
                          When a commuter checks into a parking spot, they have a grace period of this many minutes to cancel (e.g. in case of emergency or immediate departure). Once this time passes, the Cancel button is automatically disabled and hidden on both the Website and Seeker Mobile App to prevent revenue loss for space owners.
                        </p>
                        <div className="flex items-center gap-3">
                          <input
                            type="number"
                            min="1"
                            max="180"
                            value={cancellationGraceMinutes}
                            onChange={(e) => setCancellationGraceMinutes(e.target.value)}
                            className="w-40 bg-white border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                          />
                          <span className="text-sm font-bold text-slate-600">Minutes</span>
                        </div>

                        {/* Quick Presets */}
                        <div className="flex items-center gap-2 mt-3 flex-wrap">
                          {[5, 10, 15, 20, 30, 45, 60].map(m => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setCancellationGraceMinutes(m)}
                              className={`px-3 py-1 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                                Number(cancellationGraceMinutes) === m
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                              }`}
                            >
                              {m} mins
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingGraceMinutes}
                          className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold px-6 py-3 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
                        >
                          {savingGraceMinutes ? 'Saving...' : '💾 Save Cancellation Rule'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* ── CITY LAUNCH, RADIUS GEOFENCING & ALL-OVER-INDIA CONTROLS ── */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-6">
                    <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                          <MapPin className="h-5 w-5 text-emerald-500" />
                          🌍 City Launch, Geofencing &amp; &quot;Coming Soon&quot; Control
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Control which cities can access PlanToPark before login. Set specific cities with custom radius (e.g. Whole Hyderabad) or open All Over India anytime.
                        </p>
                      </div>
                      {serviceAreasSuccess && (
                        <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 animate-fadeIn">
                          ✓ Service Cities Updated Live!
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleSaveServiceAreas} className="space-y-6">
                      {/* Launch Mode Switcher */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <button
                          type="button"
                          onClick={() => setServiceAreas(prev => ({ ...prev, mode: 'selected_cities' }))}
                          className={`text-left p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                            serviceAreas.mode === 'selected_cities'
                              ? 'border-emerald-500 bg-emerald-50/70 shadow-sm'
                              : 'border-slate-200 bg-slate-50 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-black text-slate-900">🏙️ Selected Cities Only</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              serviceAreas.mode === 'selected_cities' ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {serviceAreas.mode === 'selected_cities' ? 'Active Mode' : 'Select'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Only users within your selected cities &amp; radius (e.g. Whole Hyderabad) can proceed. Users in other cities (e.g. Bengaluru) see <strong>Coming Soon</strong>.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setServiceAreas(prev => ({ ...prev, mode: 'all_india' }))}
                          className={`text-left p-5 rounded-2xl border-2 transition-all cursor-pointer ${
                            serviceAreas.mode === 'all_india'
                              ? 'border-indigo-500 bg-indigo-50/70 shadow-sm'
                              : 'border-slate-200 bg-slate-50 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-sm font-black text-slate-900">🇮🇳 All Over India (Open Everywhere)</span>
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                              serviceAreas.mode === 'all_india' ? 'bg-indigo-600 text-white' : 'bg-slate-200 text-slate-600'
                            }`}>
                              {serviceAreas.mode === 'all_india' ? 'Active Mode' : 'Select'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Removes city restrictions everywhere. Anyone across India can install, register, list spots, and book without any Coming Soon block.
                          </p>
                        </button>
                      </div>

                      {serviceAreas.mode === 'selected_cities' && (
                        <>
                          {/* Strict Block vs Soft Mode */}
                          <div className="bg-amber-50/70 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <p className="text-xs font-black text-amber-900 flex items-center gap-1.5">
                                🔒 Pre-Login Gate Behaviour in Unsupported Cities
                              </p>
                              <p className="text-[11px] text-amber-800 mt-0.5">
                                <strong>Strict Block ON:</strong> Users outside active cities cannot pass the Coming Soon screen before Login. (Turn OFF temporarily if Google Play reviewers need to test from USA).
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setServiceAreas(prev => ({ ...prev, strictPreLoginBlock: !prev.strictPreLoginBlock }))}
                              className={`shrink-0 px-4 py-2 rounded-xl text-xs font-black border transition-all cursor-pointer ${
                                serviceAreas.strictPreLoginBlock
                                  ? 'bg-rose-600 text-white border-rose-600'
                                  : 'bg-emerald-600 text-white border-emerald-600'
                              }`}
                            >
                              {serviceAreas.strictPreLoginBlock ? '🔒 Strict Pre-Login Block: ON' : '🪧 Soft Banner (Allow Explore): ON'}
                            </button>
                          </div>

                          {/* Quick Preset Cities */}
                          <div className="space-y-2">
                            <label className="text-xs font-black text-slate-700 uppercase tracking-wider">
                              ⚡ Quick-Add Major Cities (Click to Add Whole City)
                            </label>
                            <div className="flex flex-wrap gap-2">
                              {(serviceAreas.presets && serviceAreas.presets.length > 0 ? serviceAreas.presets : [
                                { id: 'hyderabad', name: 'Hyderabad', state: 'Telangana', lat: 17.385044, lng: 78.486671, radiusKm: 45 },
                                { id: 'bengaluru', name: 'Bengaluru', state: 'Karnataka', lat: 12.971599, lng: 77.594566, radiusKm: 40 },
                                { id: 'vijayawada', name: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.506174, lng: 80.648015, radiusKm: 25 },
                                { id: 'visakhapatnam', name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.686816, lng: 83.218482, radiusKm: 30 },
                                { id: 'chennai', name: 'Chennai', state: 'Tamil Nadu', lat: 13.082680, lng: 80.270718, radiusKm: 40 },
                                { id: 'mumbai', name: 'Mumbai', state: 'Maharashtra', lat: 19.075984, lng: 72.877656, radiusKm: 45 },
                                { id: 'delhi_ncr', name: 'Delhi NCR', state: 'Delhi', lat: 28.613939, lng: 77.209021, radiusKm: 50 },
                                { id: 'pune', name: 'Pune', state: 'Maharashtra', lat: 18.520430, lng: 73.856744, radiusKm: 35 },
                              ]).map(preset => {
                                const alreadyAdded = serviceAreas.cities.some(
                                  c => c.id === preset.id || c.name.toLowerCase() === preset.name.toLowerCase()
                                );
                                return (
                                  <button
                                    key={preset.id}
                                    type="button"
                                    onClick={() => handleAddPresetCity(preset)}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                                      alreadyAdded
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40'
                                    }`}
                                  >
                                    {alreadyAdded ? `✓ ${preset.name}` : `+ ${preset.name} (${preset.radiusKm} km)`}
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Custom City Search with Rapido-style Autocomplete Suggestions */}
                          <div className="space-y-2 relative" ref={citySearchRef}>
                            <label className="text-xs font-black text-slate-700 uppercase tracking-wider">
                              🔍 Search &amp; Select Any City / Town in India (Live Suggestions)
                            </label>
                            <div className="flex flex-col sm:flex-row gap-2">
                              <div className="relative flex-1">
                                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400 pointer-events-none" />
                                <input
                                  type="text"
                                  value={newCityQuery}
                                  onFocus={() => setShowCitySuggestions(true)}
                                  onChange={(e) => {
                                    setNewCityQuery(e.target.value);
                                    setShowCitySuggestions(true);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      if (citySuggestions.length > 0) {
                                        handleSelectCitySuggestion(citySuggestions[0]);
                                      } else {
                                        handleFindAndAddCity();
                                      }
                                    }
                                  }}
                                  placeholder="Type any city name (e.g. Kurnool, Nandyal, Guntur, Karimnagar)..."
                                  className="w-full pl-10 pr-9 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 transition-all"
                                />
                                {newCityQuery && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNewCityQuery('');
                                      setCitySuggestions([]);
                                    }}
                                    className="absolute right-3 top-2.5 p-0.5 rounded-md text-slate-400 hover:text-slate-700 cursor-pointer"
                                    title="Clear search"
                                  >
                                    <X className="h-4 w-4" />
                                  </button>
                                )}

                                {/* Rapido-style Suggestions Dropdown */}
                                {showCitySuggestions && newCityQuery.trim().length > 0 && (
                                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white border border-slate-200 rounded-2xl shadow-2xl z-40 overflow-hidden max-h-72 overflow-y-auto">
                                    {loadingCitySuggestions && citySuggestions.length === 0 ? (
                                      <div className="px-4 py-3 text-xs font-bold text-slate-500 flex items-center gap-2">
                                        <RefreshCw className="h-3.5 w-3.5 animate-spin text-indigo-500" />
                                        Searching cities across India...
                                      </div>
                                    ) : citySuggestions.length === 0 ? (
                                      <div className="px-4 py-3 text-xs text-slate-500">
                                        No preset matches. Click <strong>&quot;+ Find &amp; Add City&quot;</strong> to locate &quot;{newCityQuery}&quot;.
                                      </div>
                                    ) : (
                                      <div className="divide-y divide-slate-100">
                                        {citySuggestions.map((sugg, sIdx) => {
                                          const alreadyConfigured = serviceAreas.cities.some(
                                            c => c.id === sugg.id || c.name.toLowerCase() === sugg.name.toLowerCase()
                                          );
                                          return (
                                            <button
                                              key={`${sugg.id || sugg.name}-${sIdx}`}
                                              type="button"
                                              onClick={() => handleSelectCitySuggestion(sugg)}
                                              className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-indigo-50/70 transition-colors cursor-pointer group"
                                            >
                                              <div className="flex items-center gap-3 min-w-0">
                                                <div className="h-8 w-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                                                  <MapPin className="h-4 w-4" />
                                                </div>
                                                <div className="min-w-0">
                                                  <p className="text-sm font-black text-slate-900 truncate">
                                                    {sugg.name}
                                                    {sugg.state ? (
                                                      <span className="font-semibold text-slate-500 text-xs ml-1.5">
                                                        • {sugg.state}
                                                      </span>
                                                    ) : null}
                                                  </p>
                                                  <p className="text-[11px] text-slate-400 font-mono">
                                                    {Number(sugg.lat).toFixed(4)}, {Number(sugg.lng).toFixed(4)} • Default radius: {sugg.radiusKm || 25} km
                                                  </p>
                                                </div>
                                              </div>
                                              <span className={`shrink-0 px-3 py-1 rounded-xl text-[11px] font-black ${
                                                alreadyConfigured
                                                  ? 'bg-emerald-100 text-emerald-700'
                                                  : 'bg-slate-900 text-white group-hover:bg-indigo-600'
                                              }`}>
                                                {alreadyConfigured ? '✓ Enable City' : '+ Select City'}
                                              </span>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={handleFindAndAddCity}
                                disabled={resolvingCity || !newCityQuery.trim()}
                                className="bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs cursor-pointer shrink-0"
                              >
                                {resolvingCity ? 'Finding City...' : '+ Find & Add City'}
                              </button>
                            </div>

                            {addedCityNotice && (
                              <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-extrabold flex items-center justify-between gap-2 animate-fadeIn">
                                <span>{addedCityNotice}</span>
                              </div>
                            )}
                          </div>

                          {/* Configured Cities Table/List */}
                          <div className="space-y-3">
                            <label className="text-xs font-black text-slate-700 uppercase tracking-wider">
                              📍 Configured Cities &amp; Editable Coverage Radius
                            </label>
                            {serviceAreas.cities.map((cityItem, idx) => (
                              <div
                                key={cityItem.id || idx}
                                className={`rounded-2xl p-4 border transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                                  cityItem.isActive ? 'bg-white border-emerald-200 shadow-xs' : 'bg-slate-50 border-slate-200 opacity-75'
                                }`}
                              >
                                <div className="space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="text-sm font-black text-slate-900">{cityItem.name}</span>
                                    {cityItem.state && (
                                      <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                        {cityItem.state}
                                      </span>
                                    )}
                                    <span className={`text-[10px] font-black px-2 py-0.5 rounded-full uppercase ${
                                      cityItem.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'
                                    }`}>
                                      {cityItem.isActive ? 'LIVE' : 'PAUSED'}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 font-mono">
                                    Center: {Number(cityItem.lat).toFixed(4)}, {Number(cityItem.lng).toFixed(4)}
                                  </p>
                                </div>

                                <div className="flex items-center gap-3 flex-wrap">
                                  {/* Radius input */}
                                  <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
                                    <span className="text-[11px] font-bold text-slate-500">Radius:</span>
                                    <input
                                      type="number"
                                      min="1"
                                      max="500"
                                      value={cityItem.radiusKm}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        setServiceAreas(prev => ({
                                          ...prev,
                                          cities: prev.cities.map((c, i) => i === idx ? { ...c, radiusKm: val } : c),
                                        }));
                                      }}
                                      className="w-16 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs font-black text-slate-800 text-center"
                                    />
                                    <span className="text-xs font-bold text-slate-600">km</span>
                                  </div>

                                  {/* Quick Radius chips */}
                                  <div className="flex items-center gap-1">
                                    {[15, 25, 45, 60].map(r => (
                                      <button
                                        key={r}
                                        type="button"
                                        onClick={() => {
                                          setServiceAreas(prev => ({
                                            ...prev,
                                            cities: prev.cities.map((c, i) => i === idx ? { ...c, radiusKm: r } : c),
                                          }));
                                        }}
                                        className={`px-2 py-1 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                                          Number(cityItem.radiusKm) === r
                                            ? 'bg-indigo-600 text-white border-indigo-600'
                                            : 'bg-white text-slate-600 border-slate-200'
                                        }`}
                                      >
                                        {r}km
                                      </button>
                                    ))}
                                  </div>

                                  {/* Toggle Active */}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setServiceAreas(prev => ({
                                        ...prev,
                                        cities: prev.cities.map((c, i) => i === idx ? { ...c, isActive: !c.isActive } : c),
                                      }));
                                    }}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-black border cursor-pointer ${
                                      cityItem.isActive
                                        ? 'bg-emerald-500 text-white border-emerald-500'
                                        : 'bg-slate-200 text-slate-700 border-slate-300'
                                    }`}
                                  >
                                    {cityItem.isActive ? 'Enabled' : 'Disabled'}
                                  </button>

                                  {/* Remove */}
                                  {serviceAreas.cities.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setServiceAreas(prev => ({
                                          ...prev,
                                          cities: prev.cities.filter((_, i) => i !== idx),
                                        }));
                                      }}
                                      className="p-2 rounded-xl text-rose-500 hover:bg-rose-50 cursor-pointer"
                                      title="Remove City"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={savingServiceAreas}
                          className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-extrabold px-6 py-3 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
                        >
                          {savingServiceAreas ? 'Saving City Settings...' : '💾 Save City & Geofencing Settings'}
                        </button>
                      </div>
                    </form>

                    {/* Coming Soon Demand / Waitlist Summary */}
                    {Object.keys(serviceWaitlist.cityCounts || {}).length > 0 && (
                      <div className="border-t border-slate-100 pt-4 space-y-2">
                        <p className="text-xs font-black text-slate-700 uppercase tracking-wider">
                          🔔 &quot;Coming Soon&quot; Launch Requests from Users
                        </p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(serviceWaitlist.cityCounts).map(([cityName, count]) => (
                            <span
                              key={cityName}
                              className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-indigo-50 text-indigo-700 border border-indigo-200"
                            >
                              {cityName}: {count} {count === 1 ? 'request' : 'requests'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ── VIEW: DASHBOARD OVERVIEW ────────────────────────────────────────── */}
              {currentView === 'overview' && analytics && (
                <div className="space-y-8 animate-fadeIn">
                  
                  {/* ── 4 CORE HERO FINANCIAL & OWNER KPI METRICS ── */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* 1. Total Platform Earnings (Gross Volume) */}
                    <div 
                      onClick={() => navigate('/admin/revenue')}
                      className="bg-gradient-to-br from-emerald-500/10 via-white to-white border-2 border-emerald-500/20 hover:border-emerald-500/50 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-emerald-800 bg-emerald-100/80 px-2.5 py-1 rounded-full">
                          Platform Gross Turnover
                        </span>
                        <div className="h-9 w-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-110 transition-transform">
                          <DollarSign className="h-5 w-5" />
                        </div>
                      </div>
                      <p className="text-xs font-bold text-slate-500">Total Platform Earnings</p>
                      <p className="text-2xl lg:text-3xl font-black text-slate-900 mt-1 tracking-tight">
                        ₹{Number(analytics.finances?.totalRevenue || 0).toLocaleString('en-IN')}
                      </p>
                      <div className="mt-3 pt-2.5 border-t border-emerald-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">Completed bookings</span>
                        <span className="text-emerald-700 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                          View Invoices →
                        </span>
                      </div>
                    </div>

                    {/* 2. Admin Commission Received */}
                    <div 
                      onClick={() => navigate('/admin/settings')}
                      className="bg-gradient-to-br from-indigo-500/10 via-white to-white border-2 border-indigo-500/20 hover:border-indigo-500/50 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all cursor-pointer group relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-indigo-800 bg-indigo-100/80 px-2.5 py-1 rounded-full">
                          Admin Cut ({commissionRate}%)
                        </span>
                        <div className="h-9 w-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-600/20 group-hover:scale-110 transition-transform">
                          <Percent className="h-5 w-5" />
                        </div>
                      </div>
                      <p className="text-xs font-bold text-slate-500">Admin Commission Earned</p>
                      <p className="text-2xl lg:text-3xl font-black text-indigo-900 mt-1 tracking-tight">
                        ₹{Number(analytics.finances?.totalCommission || 0).toLocaleString('en-IN')}
                      </p>
                      <div className="mt-3 pt-2.5 border-t border-indigo-100 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">Retained from owners</span>
                        <span className="text-indigo-700 font-bold group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                          Fee Settings →
                        </span>
                      </div>
                    </div>

                    {/* 3. Space Owners Net Earnings (Click to view Global Owner Earnings Breakdown) */}
                    <div 
                      onClick={() => {
                        setShowOwnerEarningsModal(prev => {
                          const next = !prev;
                          if (next) {
                            setTimeout(() => {
                              document.getElementById('owner-earnings-breakdown-section')?.scrollIntoView({ behavior: 'smooth' });
                            }, 50);
                          }
                          return next;
                        });
                      }}
                      className="bg-gradient-to-br from-amber-500/15 via-white to-amber-50/20 border-2 border-amber-500/30 hover:border-amber-500 hover:ring-4 hover:ring-amber-500/10 rounded-2xl p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer group relative overflow-hidden ring-1 ring-amber-400/40"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-100/90 px-2.5 py-1 rounded-full flex items-center gap-1">
                          <Sparkles className="h-3 w-3 text-amber-600" />
                          Net After Commission
                        </span>
                        <div className="h-9 w-9 rounded-xl bg-amber-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25 group-hover:scale-110 transition-transform">
                          <TrendingUp className="h-5 w-5" />
                        </div>
                      </div>
                      <p className="text-xs font-bold text-slate-500">Owners Net Earnings</p>
                      <p className="text-2xl lg:text-3xl font-black text-amber-900 mt-1 tracking-tight">
                        ₹{Number(analytics.finances?.totalOwnerPayout || 0).toLocaleString('en-IN')}
                      </p>
                      <div className="mt-3 pt-2.5 border-t border-amber-100 flex items-center justify-between text-[11px]">
                        <span className="text-amber-800 font-bold flex items-center gap-1">
                          <span>{showOwnerEarningsModal ? '▲ Hide breakdown' : '▼ View breakdown inline'}</span>
                        </span>
                        <span className="bg-amber-500 text-white font-extrabold px-2 py-0.5 rounded-full text-[10px] group-hover:bg-amber-600 transition-colors">
                          {showOwnerEarningsModal ? 'Hide ✕' : 'View Breakdown ↓'}
                        </span>
                      </div>
                    </div>

                    {/* 4. Total Space Owners Count (Click to navigate to Owners directory) */}
                    <div 
                      onClick={() => navigate('/admin/owners')}
                      className="bg-gradient-to-br from-purple-500/10 via-white to-purple-50/20 border-2 border-purple-500/20 hover:border-purple-500 hover:ring-4 hover:ring-purple-500/10 rounded-2xl p-5 shadow-sm hover:shadow-lg transition-all cursor-pointer group relative overflow-hidden"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-[10px] font-black uppercase tracking-wider text-purple-800 bg-purple-100/80 px-2.5 py-1 rounded-full">
                          Registered Hosts
                        </span>
                        <div className="h-9 w-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-md shadow-purple-600/20 group-hover:scale-110 transition-transform">
                          <UserCheck className="h-5 w-5" />
                        </div>
                      </div>
                      <p className="text-xs font-bold text-slate-500">Total Space Owners</p>
                      <p className="text-2xl lg:text-3xl font-black text-purple-900 mt-1 tracking-tight">
                        {users.filter(u => u.role === 'owner').length || analytics.users?.owners || 0}
                        <span className="text-xs font-extrabold text-slate-400 ml-1.5 uppercase">Hosts</span>
                      </p>
                      <div className="mt-3 pt-2.5 border-t border-purple-100 flex items-center justify-between text-[11px]">
                        <span className="text-purple-800 font-bold flex items-center gap-1">
                          <span>👉</span> Click to view directory
                        </span>
                        <span className="bg-purple-600 text-white font-extrabold px-2 py-0.5 rounded-full text-[10px] group-hover:bg-purple-700 transition-colors">
                          Open Hosts ↗
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Secondary Platform Volume Bar */}
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      { title: 'Total Registered Users', value: analytics.users?.total || 0, icon: <Users className="h-4 w-4 text-emerald-600" />, path: '/admin/users' },
                      { title: 'Parking Seekers (Drivers)', value: analytics.users?.seekers || 0, icon: <Car className="h-4 w-4 text-blue-600" />, path: '/admin/seekers' },
                      { title: 'Total Parking Spaces', value: analytics.spaces?.total || 0, icon: <MapPin className="h-4 w-4 text-indigo-600" />, path: '/admin/spaces' },
                      { title: 'Total Bookings Processed', value: analytics.bookings?.total || 0, icon: <ClipboardList className="h-4 w-4 text-teal-600" />, path: '/admin/bookings' },
                    ].map((sec, sIdx) => (
                      <div 
                        key={sIdx} 
                        onClick={() => navigate(sec.path)}
                        className="bg-white rounded-xl border border-slate-200/80 p-3.5 shadow-xs hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer flex items-center justify-between"
                      >
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider truncate">{sec.title}</p>
                          <p className="text-lg font-black text-slate-800 mt-0.5">{sec.value}</p>
                        </div>
                        <div className="h-8 w-8 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0">
                          {sec.icon}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* ── MODAL: GLOBAL OWNER EARNINGS & COMMISSION BREAKDOWN ── */}
                  {showOwnerEarningsModal && (() => {
                    const rawList = (ownerSummaries && ownerSummaries.length > 0)
                      ? ownerSummaries
                      : users.filter(u => u.role === 'owner').map(o => {
                          const ownerSpaces = spaces.filter(s => (s.ownerId?._id || s.ownerId)?.toString() === o._id.toString());
                          const ownerBookings = bookings.filter(b => (b.spaceId?.ownerId?._id || b.spaceId?.ownerId || b.ownerId)?.toString() === o._id.toString() && b.paymentStatus === 'paid');
                          const gross = ownerBookings.reduce((sum, b) => sum + ((b.totalAmount || 0) + (b.walletAmountUsed || 0)), 0);
                          const comm = ownerBookings.reduce((sum, b) => sum + (b.adminCommission || (((b.totalAmount || 0) + (b.walletAmountUsed || 0)) * (commissionRate / 100)) || 0), 0);
                          const net = Math.max(0, gross - comm);
                          return {
                            ownerId: o._id,
                            name: o.name,
                            email: o.email,
                            contact: o.contact,
                            status: o.status,
                            createdAt: o.createdAt,
                            walletBalance: o.walletBalance || 0,
                            spacesCount: ownerSpaces.length,
                            bookingsCount: ownerBookings.length,
                            grossRevenue: Number(gross.toFixed(2)),
                            adminCommission: Number(comm.toFixed(2)),
                            totalEarnings: o.walletBalance !== undefined
                              ? Number(((o.walletBalance || 0) + (o.ownerPaidRevenue || 0)).toFixed(2))
                              : Number(net.toFixed(2)),
                            paidAmount: Number((o.ownerPaidRevenue || 0).toFixed(2)),
                            owedAmount: Number((o.walletBalance !== undefined ? o.walletBalance : Math.max(0, net - (o.ownerPaidRevenue || 0))).toFixed(2)),
                          };
                        });

                    const filtered = rawList.filter(o => {
                      if (!ownerEarningsSearch) return true;
                      const q = ownerEarningsSearch.toLowerCase();
                      return (
                        (o.name && o.name.toLowerCase().includes(q)) ||
                        (o.email && o.email.toLowerCase().includes(q)) ||
                        (o.contact && o.contact.toLowerCase().includes(q))
                      );
                    });

                    filtered.sort((a, b) => {
                      if (ownerEarningsSort === 'earnings') return (b.totalEarnings || 0) - (a.totalEarnings || 0);
                      if (ownerEarningsSort === 'bookings') return (b.bookingsCount || 0) - (a.bookingsCount || 0);
                      if (ownerEarningsSort === 'name') return (a.name || '').localeCompare(b.name || '');
                      return 0;
                    });

                    const totalGrossSum = filtered.reduce((sum, o) => sum + (o.grossRevenue || 0), 0);
                    const totalCommSum = filtered.reduce((sum, o) => sum + (o.adminCommission || 0), 0);
                    const totalNetSum = filtered.reduce((sum, o) => sum + (o.totalEarnings || 0), 0);

                    return (
                      <div id="owner-earnings-breakdown-section" className="bg-white rounded-3xl border-2 border-amber-400/50 shadow-md w-full flex flex-col overflow-hidden animate-fadeIn scroll-mt-6">
                        {/* Section Header */}
                        <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-slate-800 to-amber-950 text-white flex items-center justify-between shrink-0">
                          <div>
                            <h3 className="text-lg font-black flex items-center gap-2">
                              <TrendingUp className="h-5 w-5 text-amber-400" />
                              Global Space Owner Earnings &amp; Commission Breakdown
                            </h3>
                            <p className="text-xs text-slate-300 mt-0.5">
                              Transparency report detailing individual host gross volume, platform commission, and net earnings.
                            </p>
                          </div>
                          <button
                            onClick={() => setShowOwnerEarningsModal(false)}
                            className="px-3.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <span>Hide Breakdown</span>
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        {/* Quick Summary Strip */}
                        <div className="px-6 py-3.5 bg-slate-50 border-b border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-3 shrink-0">
                          <div className="bg-white p-3 rounded-xl border border-slate-200">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Space Hosts Shown</p>
                            <p className="text-base font-black text-slate-800 mt-0.5">{filtered.length} Hosts</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-200">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Gross Booking Volume</p>
                            <p className="text-base font-black text-slate-900 mt-0.5">₹{totalGrossSum.toLocaleString('en-IN')}</p>
                          </div>
                          <div className="bg-white p-3 rounded-xl border border-slate-200">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Admin Commission Cut</p>
                            <p className="text-base font-black text-indigo-600 mt-0.5">₹{totalCommSum.toLocaleString('en-IN')}</p>
                          </div>
                          <div className="bg-amber-50 p-3 rounded-xl border border-amber-200">
                            <p className="text-[10px] font-bold text-amber-800 uppercase">Total Net to Owners</p>
                            <p className="text-base font-black text-amber-900 mt-0.5">₹{totalNetSum.toLocaleString('en-IN')}</p>
                          </div>
                        </div>

                        {/* Search & Sort Controls */}
                        <div className="px-6 py-3 border-b border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                          <div className="relative w-full sm:w-72">
                            <Search className="h-4 w-4 absolute left-3 top-2.5 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Search owner by name, email, phone..."
                              value={ownerEarningsSearch}
                              onChange={(e) => setOwnerEarningsSearch(e.target.value)}
                              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-amber-500"
                            />
                          </div>

                          <div className="flex items-center gap-1.5 w-full sm:w-auto">
                            <span className="text-[11px] font-bold text-slate-500">Sort By:</span>
                            <button
                              onClick={() => setOwnerEarningsSort('earnings')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                                ownerEarningsSort === 'earnings' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              💰 Net Earnings
                            </button>
                            <button
                              onClick={() => setOwnerEarningsSort('bookings')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                                ownerEarningsSort === 'bookings' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              📋 Bookings
                            </button>
                            <button
                              onClick={() => setOwnerEarningsSort('name')}
                              className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                                ownerEarningsSort === 'name' ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              🔤 Name
                            </button>
                          </div>
                        </div>

                        {/* Owners Table */}
                        <div className="overflow-x-auto max-h-[500px] overflow-y-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 text-slate-400 text-[10px] font-bold uppercase tracking-wider sticky top-0 z-10 border-b border-slate-200">
                              <tr>
                                <th className="px-6 py-3">Space Owner</th>
                                <th className="px-4 py-3 text-center">Spots</th>
                                <th className="px-4 py-3 text-center">Bookings</th>
                                <th className="px-4 py-3 text-right">Gross Generated</th>
                                <th className="px-4 py-3 text-right">Admin Fee</th>
                                <th className="px-6 py-3 text-right">Net Earned (After Comm.)</th>
                                <th className="px-4 py-3 text-right">Wallet Balance</th>
                                <th className="px-6 py-3 text-right">Action</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                              {filtered.length === 0 ? (
                                <tr>
                                  <td colSpan="8" className="text-center py-12 text-slate-400 font-medium">
                                    No space owners found matching "{ownerEarningsSearch}".
                                  </td>
                                </tr>
                              ) : (
                                filtered.map((own) => (
                                  <tr key={own.ownerId} className="hover:bg-amber-50/30 transition-colors">
                                    <td className="px-6 py-3.5">
                                      <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-full bg-gradient-to-tr from-amber-400 to-amber-600 text-white font-black text-xs flex items-center justify-center shrink-0">
                                          {(own.name || 'O').charAt(0).toUpperCase()}
                                        </div>
                                        <div>
                                          <p className="font-extrabold text-slate-900 leading-snug">{own.name || 'Owner'}</p>
                                          <p className="text-[11px] text-slate-400">{own.contact || own.email || '-'}</p>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-4 py-3.5 text-center font-bold text-slate-700">
                                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-extrabold">
                                        {own.spacesCount || 0}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3.5 text-center font-bold text-slate-700">
                                      <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-extrabold">
                                        {own.bookingsCount || 0}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3.5 text-right font-bold text-slate-800">
                                      ₹{(own.grossRevenue || 0).toLocaleString('en-IN')}
                                    </td>
                                    <td className="px-4 py-3.5 text-right font-bold text-indigo-600">
                                      -₹{(own.adminCommission || 0).toLocaleString('en-IN')}
                                    </td>
                                    <td className="px-6 py-3.5 text-right">
                                      <span className="text-sm font-black text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                                        ₹{(own.totalEarnings || 0).toLocaleString('en-IN')}
                                      </span>
                                    </td>
                                    <td className="px-4 py-3.5 text-right font-extrabold text-slate-700">
                                      ₹{(own.walletBalance || 0).toLocaleString('en-IN')}
                                    </td>
                                    <td className="px-6 py-3.5 text-right">
                                      <button
                                        onClick={() => {
                                          setShowOwnerEarningsModal(false);
                                          const fullUser = users.find(u => u._id === own.ownerId);
                                          if (fullUser) setSelectedOwnerForDetail(fullUser);
                                          navigate('/admin/owners');
                                        }}
                                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 cursor-pointer"
                                      >
                                        <span>View Spaces</span>
                                        <ExternalLink className="h-3 w-3" />
                                      </button>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Section Footer */}
                        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
                          <span className="text-xs text-slate-500 font-medium">
                            💡 Need to process host payouts? Manage them in Owner Withdrawals.
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setShowOwnerEarningsModal(false);
                                navigate('/admin/payouts');
                              }}
                              className="px-4 py-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            >
                              Manage Withdrawals →
                            </button>
                            <button
                              onClick={() => setShowOwnerEarningsModal(false)}
                              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors cursor-pointer"
                            >
                              Hide Breakdown
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })()}



                  {/* Recent Bookings List */}
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                    <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="font-extrabold text-slate-800">Recent Booking Log</h3>
                      <button onClick={() => navigate('/admin/dashboard/bookings')} className="text-xs text-emerald-600 font-bold hover:underline">View All Platform Bookings →</button>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-400 text-xs font-semibold uppercase">
                          <tr>
                            <th className="px-6 py-3.5">Seeker Name</th>
                            <th className="px-6 py-3.5">Vehicle plate</th>
                            <th className="px-6 py-3.5">Allotted Spot</th>
                            <th className="px-6 py-3.5">Duration</th>
                            <th className="px-6 py-3.5">Fee Paid</th>
                            <th className="px-6 py-3.5">Admin Commission (10%)</th>
                            <th className="px-6 py-3.5">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {analytics.recentBookings?.length === 0 ? (
                            <tr><td colSpan="7" className="text-center py-8 text-slate-400">No recent bookings.</td></tr>
                          ) : analytics.recentBookings?.map(b => (
                            <tr key={b._id} className="hover:bg-slate-50 transition-colors">
                              <td className="px-6 py-4 text-slate-800 font-bold">{b.seekerName}</td>
                              <td className="px-6 py-4 font-mono font-bold text-slate-600 text-xs uppercase">{b.vehicleNumber}</td>
                              <td className="px-6 py-4 text-slate-500 truncate max-w-[150px]">{b.spaceId?.address || 'Deleted Space'}</td>
                              <td className="px-6 py-4 text-slate-500">{b.hours} hrs</td>
                              <td className="px-6 py-4 font-bold text-slate-900">
                                {(() => {
                                  const gross = Number(((b.totalAmount || 0) + (b.walletAmountUsed || 0)).toFixed(2));
                                  const isWallet = (b.walletAmountUsed || 0) > 0;
                                  if (b.status === 'cancelled') {
                                    return (
                                      <div className="flex flex-col">
                                        <span className="line-through text-slate-400">₹{gross}</span>
                                        <span className="text-[10px] text-rose-500 font-extrabold uppercase tracking-wider">Refunded</span>
                                      </div>
                                    );
                                  }
                                  return (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span>₹{gross}</span>
                                      {isWallet && (
                                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                          WALLET {b.totalAmount > 0 ? `(₹${b.walletAmountUsed})` : ''}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })()}
                              </td>
                              <td className="px-6 py-4 font-bold">
                                {b.status === 'cancelled' ? (
                                  <span className="text-slate-400 font-bold text-xs px-2 py-0.5 rounded-md bg-slate-100">₹0 (Void)</span>
                                ) : (
                                  <span className="text-emerald-600">₹{b.adminCommission || 0}</span>
                                )}
                              </td>
                              <td className="px-6 py-4"><StatusBadge status={b.status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* ── OVERVIEW DIRECTORY SHOWCASE: Parking Spaces, Parking Owners, Parking Seekers ── */}
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                    {/* Header + Selector Tabs */}
                    <div className="px-6 py-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          <Layers className="h-5 w-5 text-amber-500" />
                          Platform Marketplace Directory
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Direct live directory of all Parking Spaces, registered Parking Owners, and active Parking Seekers.
                        </p>
                      </div>

                      {/* Tab Buttons */}
                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl shrink-0">
                        <button
                          type="button"
                          onClick={() => setOverviewDirTab('spaces')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                            overviewDirTab === 'spaces'
                              ? 'bg-white text-indigo-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span>Parking Spaces</span>
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-50 text-indigo-700">
                            {spaces.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOverviewDirTab('owners')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                            overviewDirTab === 'owners'
                              ? 'bg-white text-amber-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Parking Owners</span>
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-50 text-amber-700">
                            {users.filter(u => u.role === 'owner').length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setOverviewDirTab('seekers')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                            overviewDirTab === 'seekers'
                              ? 'bg-white text-blue-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Car className="h-3.5 w-3.5" />
                          <span>Parking Seekers</span>
                          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-blue-50 text-blue-700">
                            {users.filter(u => u.role === 'seeker').length}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Content Section 1: Parking Spaces */}
                    {overviewDirTab === 'spaces' && (
                      <div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-400 text-xs uppercase font-semibold">
                              <tr>
                                <th className="px-6 py-3.5">Parking Spot</th>
                                <th className="px-6 py-3.5">Host / Owner</th>
                                <th className="px-6 py-3.5">Rate</th>
                                <th className="px-6 py-3.5">Capacity</th>
                                <th className="px-6 py-3.5">Status</th>
                                <th className="px-6 py-3.5 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                              {spaces.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="text-center py-8 text-slate-400">
                                    No parking spaces found in database.
                                  </td>
                                </tr>
                              ) : (
                                spaces.map(sp => (
                                  <tr key={sp._id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                        <img
                                          src={getImageUrl ? getImageUrl(sp.image || (sp.images && sp.images[0])) : (sp.image || '')}
                                          alt={sp.title || sp.address}
                                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                                          onError={(e) => { e.target.style.display = 'none'; }}
                                        />
                                        <div>
                                          <p className="font-bold text-slate-900 leading-snug">{sp.title || sp.address}</p>
                                          <p className="text-xs text-slate-400 truncate max-w-xs">{sp.address}</p>
                                          <div className="flex items-center gap-2 mt-1">
                                            <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                                              {sp.city || 'Hyderabad'}
                                            </span>
                                            {sp.hasEvCharger && (
                                              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded border border-emerald-200">
                                                ⚡ EV Ready
                                              </span>
                                            )}
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <p className="font-bold text-slate-800">{sp.ownerId?.name || 'Host'}</p>
                                      <p className="text-xs text-slate-400">{sp.ownerId?.email || sp.ownerId?.contact || '-'}</p>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="font-black text-slate-900 text-sm">₹{sp.pricePerHour || 50}</span>
                                      <span className="text-xs text-slate-400">/hr</span>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="text-xs">
                                        <span className="font-bold text-slate-800">{sp.totalSlots || 5}</span> slots
                                        {sp.availableSlots !== undefined && (
                                          <p className="text-[11px] text-emerald-600 font-bold">{sp.availableSlots} available</p>
                                        )}
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <div className="flex flex-col items-start gap-1">
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                                          sp.status === 'approved'
                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            : sp.status === 'pending'
                                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                            : 'bg-rose-50 text-rose-600 border border-rose-200'
                                        }`}>
                                          {sp.status || 'approved'}
                                        </span>
                                        <span className={`text-[10px] font-bold ${sp.isActive !== false ? 'text-emerald-600' : 'text-slate-400'}`}>
                                          {sp.isActive !== false ? '● Live' : '○ Offline'}
                                        </span>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                        {sp.locationLink && (
                                          <a
                                            href={sp.locationLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                                          >
                                            <MapPin className="h-3 w-3" /> Map
                                          </a>
                                        )}
                                        <button
                                          onClick={() => handleToggleSpaceActive(sp._id, sp.isActive !== false)}
                                          className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                            sp.isActive !== false
                                              ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                                              : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                          }`}
                                        >
                                          {sp.isActive !== false ? 'Disable' : 'Activate'}
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                ))
                              )}
                            </tbody>
                          </table>
                        </div>
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs text-slate-400 font-medium">
                            Showing all {spaces.length} parking spaces
                          </span>
                          <button
                            onClick={() => navigate('/admin/spaces')}
                            className="text-xs text-indigo-600 font-bold hover:underline"
                          >
                            Go to Parking Spaces Directory →
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Content Section 2: Parking Owners */}
                    {overviewDirTab === 'owners' && (
                      <div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-400 text-xs uppercase font-semibold">
                              <tr>
                                <th className="px-6 py-3.5">Owner / Host</th>
                                <th className="px-6 py-3.5">Unique ID</th>
                                <th className="px-6 py-3.5">Contact</th>
                                <th className="px-6 py-3.5">Spaces Listed</th>
                                <th className="px-6 py-3.5">Verification</th>
                                <th className="px-6 py-3.5 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                              {users.filter(u => u.role === 'owner').length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="text-center py-8 text-slate-400">
                                    No place owners registered yet.
                                  </td>
                                </tr>
                              ) : (
                                users.filter(u => u.role === 'owner').map(owner => {
                                  const ownerSpaces = spaces.filter(s => (s.ownerId?._id || s.ownerId) === owner._id);
                                  return (
                                    <tr key={owner._id} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-800 font-black flex items-center justify-center text-sm shrink-0 border border-amber-200">
                                            {owner.name?.charAt(0)?.toUpperCase() || 'H'}
                                          </div>
                                          <div>
                                            <p className="font-bold text-slate-900">{owner.name}</p>
                                            <p className="text-xs text-slate-400">{owner.email}</p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                          {owner.uniqueId || 'SO000000'}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-slate-600 text-xs font-mono">
                                        {owner.contact || 'No phone'}
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="font-black text-slate-800 text-sm">
                                          {ownerSpaces.length}
                                        </span>{' '}
                                        <span className="text-xs text-slate-400">spaces</span>
                                      </td>
                                      <td className="px-6 py-4">
                                        <StatusBadge status={owner.status} />
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                        {owner.status === 'pending' ? (
                                          <div className="flex items-center justify-end gap-2">
                                            <button
                                              onClick={() => handleUserVerify(owner._id, 'verified')}
                                              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                                            >
                                              Approve
                                            </button>
                                            <button
                                              onClick={() => handleUserVerify(owner._id, 'rejected')}
                                              className="bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                                            >
                                              Reject
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => navigate('/admin/owners')}
                                            className="text-xs text-amber-600 font-bold hover:underline"
                                          >
                                            View Host Details →
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs text-slate-400 font-medium">
                            Total {users.filter(u => u.role === 'owner').length} registered hosts
                          </span>
                          <button
                            onClick={() => navigate('/admin/owners')}
                            className="text-xs text-amber-600 font-bold hover:underline"
                          >
                            Go to Parking Owners Directory →
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Content Section 3: Parking Seekers */}
                    {overviewDirTab === 'seekers' && (
                      <div>
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-400 text-xs uppercase font-semibold">
                              <tr>
                                <th className="px-6 py-3.5">Parking Seeker</th>
                                <th className="px-6 py-3.5">Unique ID</th>
                                <th className="px-6 py-3.5">Phone</th>
                                <th className="px-6 py-3.5">Wallet Balance</th>
                                <th className="px-6 py-3.5">Total Bookings</th>
                                <th className="px-6 py-3.5">Status</th>
                                <th className="px-6 py-3.5 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                              {users.filter(u => u.role === 'seeker').length === 0 ? (
                                <tr>
                                  <td colSpan="7" className="text-center py-8 text-slate-400">
                                    No parking seekers registered yet.
                                  </td>
                                </tr>
                              ) : (
                                users.filter(u => u.role === 'seeker').map(seeker => {
                                  const seekerBookings = bookings.filter(b => (b.seekerId?._id || b.seekerId) === seeker._id);
                                  return (
                                    <tr key={seeker._id} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-6 py-4">
                                        <div className="flex items-center gap-3">
                                          <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-black flex items-center justify-center text-sm shrink-0 border border-blue-200">
                                            {seeker.name?.charAt(0)?.toUpperCase() || 'D'}
                                          </div>
                                          <div>
                                            <p className="font-bold text-slate-900">{seeker.name}</p>
                                            <p className="text-xs text-slate-400">{seeker.email}</p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                          {seeker.uniqueId || 'PS000000'}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 text-slate-600 text-xs font-mono">
                                        {seeker.contact || 'No phone'}
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="font-bold text-emerald-600">
                                          ₹{seeker.walletBalance || 0}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="font-black text-slate-800 text-sm">
                                          {seekerBookings.length}
                                        </span>{' '}
                                        <span className="text-xs text-slate-400">trips</span>
                                      </td>
                                      <td className="px-6 py-4">
                                        <StatusBadge status={seeker.status} />
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                        {seeker.status === 'pending' ? (
                                          <div className="flex items-center justify-end gap-2">
                                            <button
                                              onClick={() => handleUserVerify(seeker._id, 'verified')}
                                              className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                                            >
                                              Approve
                                            </button>
                                            <button
                                              onClick={() => handleUserVerify(seeker._id, 'rejected')}
                                              className="bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                                            >
                                              Reject
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => navigate('/admin/seekers')}
                                            className="text-xs text-blue-600 font-bold hover:underline"
                                          >
                                            View Driver Details →
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
                          <span className="text-xs text-slate-400 font-medium">
                            Total {users.filter(u => u.role === 'seeker').length} registered commuters
                          </span>
                          <button
                            onClick={() => navigate('/admin/seekers')}
                            className="text-xs text-blue-600 font-bold hover:underline"
                          >
                            Go to Parking Seekers Directory →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                </div>
              )}

              {/* ── VIEW: TERMS & CONDITIONS MANAGEMENT ────────────────────── */}
              {currentView === 'terms' && (() => {
                const filteredTerms = terms
                  .filter(t => t.type === termsType)
                  .filter(t => !termSearchQuery || t.clause.toLowerCase().includes(termSearchQuery.toLowerCase()))
                  .sort((a, b) => a.order - b.order);

                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header Banner */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                          <FileText className="h-6 w-6 text-indigo-500" />
                          Terms & Conditions Live Editor
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Manage, edit, add, or delete legal clauses for Space Owners and Parking Seekers. Updates reflect instantly in the mobile apps and web.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* View Switcher: Table vs Document Editor */}
                        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setTermsViewMode('table')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              termsViewMode === 'table'
                                ? 'bg-white text-indigo-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            📋 Table View
                          </button>
                          <button
                            type="button"
                            onClick={openBulkEditTerms}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              termsViewMode === 'editor'
                                ? 'bg-indigo-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            ✏️ Document Editor
                          </button>
                        </div>

                        {termsViewMode === 'table' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setInlineEditingTermId(null);
                                setNewTermClause('');
                                setNewTermOrder((filteredTerms.length || 0) + 1);
                                setShowInlineAddTerm(prev => !prev);
                              }}
                              className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                            >
                              <Plus className="h-4 w-4" /> {showInlineAddTerm ? 'Close Add Form' : 'Add Clause'}
                            </button>
                            <button
                              type="button"
                              onClick={openBulkEditTerms}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-indigo-600/25 transition-all cursor-pointer"
                            >
                              <Edit2 className="h-4 w-4" /> ✏️ Edit All Terms (One-Click)
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setTermsViewMode('table')}
                              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                            >
                              📋 Back to Table
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveBulkTerms}
                              disabled={savingBulkTerms}
                              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
                            >
                              <Save className="h-4 w-4" />
                              {savingBulkTerms ? 'Publishing...' : '💾 Save & Publish to App & Web'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Navigation Filter Tabs & Search */}
                    <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-2 bg-slate-200/60 p-1.5 rounded-2xl">
                        <button
                          type="button"
                          onClick={() => handleSelectTermsType('owner')}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            termsType === 'owner'
                              ? 'bg-white text-indigo-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <span>🏢 Space Owner</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-indigo-50 text-indigo-600 font-bold">
                            {terms.filter(t => t.type === 'owner').length} Clauses
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectTermsType('seeker')}
                          className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                            termsType === 'seeker'
                              ? 'bg-white text-blue-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <span>🚗 Parking Seeker</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-50 text-blue-600 font-bold">
                            {terms.filter(t => t.type === 'seeker').length} Clauses
                          </span>
                        </button>
                      </div>

                      {termsViewMode === 'table' && (
                        <div className="relative w-full sm:w-72">
                          <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search clauses..."
                            value={termSearchQuery}
                            onChange={(e) => setTermSearchQuery(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all"
                          />
                        </div>
                      )}
                    </div>

                    {/* ── OFFICIAL PLATFORM SUPPORT DESK & EMAIL SETTINGS ── */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                        <div>
                          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                            <span className="text-lg">✉️</span> Official Platform Support Desk & Email Settings
                          </h3>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Configure the official PlanToPark support email and customer response note. Updates reflect instantly across Space Owner App, Seeker App, and Web Dashboards.
                          </p>
                        </div>
                        {supportSettingsSuccess && (
                          <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-50 text-emerald-700 border border-emerald-200 animate-fadeIn">
                            ✓ Support Settings Saved!
                          </span>
                        )}
                      </div>

                      <form onSubmit={handleSaveSupportSettings} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              ✉️ Official Support Email *
                            </label>
                            <input
                              type="email"
                              required
                              value={supportSettings.supportEmail || ''}
                              onChange={(e) => setSupportSettings({ ...supportSettings, supportEmail: e.target.value })}
                              placeholder="plantopark@gmail.com"
                              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-400"
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Users will send support queries to this email address.</p>
                          </div>

                          <div className="md:col-span-2">
                            <label className="block text-xs font-bold text-slate-700 mb-1">
                              ⏱️ Support Response Note / Expected Resolution Time *
                            </label>
                            <textarea
                              rows={2}
                              required
                              value={supportSettings.supportResponseNote || ''}
                              onChange={(e) => setSupportSettings({ ...supportSettings, supportResponseNote: e.target.value })}
                              placeholder="Contact us through email. If you have any query, response will be received within 24 to 48 hours."
                              className="w-full px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-indigo-400 resize-y"
                            />
                            <p className="text-[10px] text-slate-400 mt-1">Displayed directly to users in the mobile app and web help desks.</p>
                          </div>
                        </div>

                        <div className="flex justify-end pt-1">
                          <button
                            type="submit"
                            disabled={savingSupportSettings}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                          >
                            <Save className="h-4 w-4" />
                            {savingSupportSettings ? 'Saving Settings...' : '💾 Save Support Settings'}
                          </button>
                        </div>
                      </form>
                    </div>

                    {/* ── ON-PAGE DIRECT DOCUMENT LIVE EDITOR (ZERO OVERLAY / ZERO POPUP) ── */}
                    {termsViewMode === 'editor' ? (
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4 animate-fadeIn">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                          <div>
                            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                              <FileText className="h-5 w-5 text-indigo-600" />
                              {termsType === 'owner'
                                ? '🏢 Space Owner Agreement — Direct On-Page Document Editor'
                                : '🚗 Parking Seeker Agreement — Direct On-Page Document Editor'}
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              Edit all clauses directly below without any modal popup. Separate each clause or paragraph with an empty line. Updates publish live to mobile apps and website.
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setTermsViewMode('table')}
                              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                            >
                              📋 Back to Table
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveBulkTerms}
                              disabled={savingBulkTerms}
                              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                            >
                              <Save className="h-4 w-4" />
                              {savingBulkTerms ? 'Publishing...' : '💾 Save & Publish to App and Web'}
                            </button>
                          </div>
                        </div>

                        <div>
                          <textarea
                            value={bulkTermsText}
                            onChange={(e) => setBulkTermsText(e.target.value)}
                            rows={22}
                            placeholder={`TERMS AND CONDITIONS\n\nLast Updated: October 2026\n\nWelcome to Plan To Park. These Terms and Conditions govern your access to and use of the platform.\n\n1. About the Platform\n...`}
                            className="w-full min-h-[460px] bg-slate-50/50 border border-slate-200 rounded-2xl p-5 text-slate-800 text-[13px] leading-relaxed font-sans placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all resize-y shadow-inner"
                          />
                          <div className="flex items-center justify-between pt-3 text-xs text-slate-500 font-medium px-1">
                            <span>💡 Tip: Separate paragraphs or numbered clauses with an empty line.</span>
                            <span className="font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full border border-indigo-100">
                              {bulkTermsText.trim() ? `${bulkTermsText.split(/\n\s*\n+/).filter(Boolean).length} clauses loaded` : '0 clauses'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setTermsViewMode('table')}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                          >
                            Cancel / Back to Table
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveBulkTerms}
                            disabled={savingBulkTerms}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                          >
                            <Save className="h-4 w-4" />
                            {savingBulkTerms ? 'Publishing...' : '💾 Save & Publish to App and Web'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* ── CLAUSES TABLE & INLINE EDITING (ZERO OVERLAY) ── */
                      <div className="space-y-4">
                        {/* Inline Add Clause Box */}
                        {showInlineAddTerm && (
                          <div className="bg-indigo-50/50 border-2 border-dashed border-indigo-200 rounded-3xl p-5 shadow-xs animate-fadeIn space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-black uppercase text-indigo-900 tracking-wider flex items-center gap-2">
                                <Plus className="h-4 w-4 text-indigo-600" />
                                Add New Clause to {termsType === 'owner' ? 'Space Owner' : 'Parking Seeker'} Agreement
                              </h4>
                              <button
                                type="button"
                                onClick={() => { setShowInlineAddTerm(false); setNewTermClause(''); }}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                              <div className="w-full sm:w-28 shrink-0">
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Clause Order</label>
                                <input
                                  type="number"
                                  value={newTermOrder}
                                  onChange={(e) => setNewTermOrder(Number(e.target.value))}
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                                />
                              </div>
                              <div className="w-full flex-1">
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Clause Text *</label>
                                <textarea
                                  rows={2}
                                  value={newTermClause}
                                  onChange={(e) => setNewTermClause(e.target.value)}
                                  placeholder="Enter the full text of the new clause..."
                                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-y"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => { setShowInlineAddTerm(false); setNewTermClause(''); }}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-white cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleCreateInlineTerm}
                                disabled={termLoading || !newTermClause.trim()}
                                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                              >
                                <Check className="h-4 w-4" />
                                {termLoading ? 'Adding...' : 'Create Clause'}
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div>
                              <h3 className="font-extrabold text-slate-800 text-sm">
                                {termsType === 'owner'
                                  ? '🏢 Parking Space Owner (Host Agreement) Clauses'
                                  : '🚗 Parking Seeker (Driver & Commuter) Clauses'}
                              </h3>
                              <p className="text-[11px] text-slate-400">Total {filteredTerms.length} active clauses loaded • Click ✏️ to edit inline directly</p>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                              <thead className="bg-slate-50 text-slate-400 text-xs uppercase">
                                <tr>
                                  <th className="px-6 py-3 w-16">#</th>
                                  <th className="px-6 py-3">Clause Description</th>
                                  <th className="px-6 py-3 w-28 text-center">Status</th>
                                  <th className="px-6 py-3 w-28 text-center">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-medium">
                                {filteredTerms.length === 0 ? (
                                  <tr>
                                    <td colSpan="4" className="text-center py-12 text-slate-400">
                                      No clauses found matching your search.
                                    </td>
                                  </tr>
                                ) : (
                                  filteredTerms.map((t, idx) => {
                                    const isInlineEditing = inlineEditingTermId === t._id;
                                    return (
                                      <tr key={t._id} className={isInlineEditing ? "bg-indigo-50/30" : "hover:bg-slate-50/70 transition-colors"}>
                                        <td className="px-6 py-4 align-top">
                                          <span className="h-7 w-7 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 font-black text-xs flex items-center justify-center font-mono">
                                            {t.order || idx + 1}
                                          </span>
                                        </td>
                                        <td className="px-6 py-4 text-slate-800 font-medium text-xs leading-relaxed max-w-xl">
                                          {isInlineEditing ? (
                                            <div className="space-y-2">
                                              <textarea
                                                rows={4}
                                                value={inlineTermText}
                                                onChange={(e) => setInlineTermText(e.target.value)}
                                                className="w-full p-3 bg-white border border-indigo-300 rounded-xl text-xs font-normal text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-y shadow-xs"
                                                autoFocus
                                              />
                                              <div className="flex items-center gap-2">
                                                <button
                                                  type="button"
                                                  onClick={() => handleSaveInlineTerm(t._id)}
                                                  disabled={termLoading || !inlineTermText.trim()}
                                                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 shadow-xs cursor-pointer"
                                                >
                                                  <Check className="h-3.5 w-3.5" />
                                                  {termLoading ? 'Saving...' : 'Save Clause'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => { setInlineEditingTermId(null); setInlineTermText(''); }}
                                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                                                >
                                                  <X className="h-3.5 w-3.5" /> Cancel
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <span>{t.clause}</span>
                                          )}
                                        </td>
                                        <td className="px-6 py-4 text-center align-top">
                                          <button
                                            type="button"
                                            onClick={() => handleToggleTermActive(t)}
                                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all cursor-pointer ${
                                              t.isActive
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                                            }`}
                                          >
                                            {t.isActive ? '✓ Active' : 'Inactive'}
                                          </button>
                                        </td>
                                        <td className="px-6 py-4 text-center align-top">
                                          {!isInlineEditing && (
                                            <div className="flex items-center justify-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setInlineEditingTermId(t._id);
                                                  setInlineTermText(t.clause);
                                                  setShowInlineAddTerm(false);
                                                }}
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                                                title="Edit Clause Directly"
                                              >
                                                <Edit2 className="h-4 w-4" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteTerm(t._id)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                title="Delete Clause"
                                              >
                                                <Trash2 className="h-4 w-4" />
                                              </button>
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ── VIEW: CHATBOT FAQS MANAGEMENT ─────────────────────────── */}
              {currentView === 'faqs' && (() => {
                const audienceFaqs = faqs.filter(f => (f.audience || 'parking_seeker') === faqsAudience);
                const uniqueCategories = ['all', ...new Set(audienceFaqs.map(f => f.category).filter(Boolean))];

                const filteredFaqs = audienceFaqs
                  .filter(f => {
                    if (faqCategoryFilter !== 'all' && f.category !== faqCategoryFilter) return false;
                    if (faqSearchQuery) {
                      const q = faqSearchQuery.toLowerCase();
                      return (
                        (f.question && f.question.toLowerCase().includes(q)) ||
                        (f.answer && f.answer.toLowerCase().includes(q)) ||
                        (f.category && f.category.toLowerCase().includes(q))
                      );
                    }
                    return true;
                  })
                  .sort((a, b) => (a.order || 0) - (b.order || 0));

                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header Banner */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-black text-slate-900 flex items-center gap-2">
                          <HelpCircle className="h-6 w-6 text-cyan-500" />
                          Chatbot FAQs Live Editor & Content Manager
                        </h2>
                        <p className="text-xs text-slate-500 mt-1">
                          Manage, edit, add, or customize questions & answers for Parking Seekers. Updates reflect instantly in the mobile AI assistant.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {/* View Switcher: Table vs Document Editor */}
                        <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
                          <button
                            type="button"
                            onClick={() => setFaqsViewMode('table')}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              faqsViewMode === 'table'
                                ? 'bg-white text-cyan-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            📋 Table View
                          </button>
                          <button
                            type="button"
                            onClick={openBulkEditFaqs}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                              faqsViewMode === 'editor'
                                ? 'bg-cyan-600 text-white shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            ✏️ Document Editor
                          </button>
                        </div>

                        {faqsViewMode === 'table' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                setInlineEditingFaqId(null);
                                setNewFaqQuestion('');
                                setNewFaqAnswer('');
                                const cats = uniqueCategories.filter(c => c !== 'all');
                                setNewFaqCategory(cats[0] || 'General');
                                setIsCustomFaqCategory(false);
                                setNewFaqOrder((audienceFaqs.length || 0) + 1);
                                setShowInlineAddFaq(prev => !prev);
                              }}
                              className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
                            >
                              <Plus className="h-4 w-4" /> {showInlineAddFaq ? 'Close Add Form' : 'Add FAQ'}
                            </button>
                            <button
                              type="button"
                              onClick={openBulkEditFaqs}
                              className="bg-cyan-600 hover:bg-cyan-700 text-white font-extrabold px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-cyan-600/25 transition-all cursor-pointer"
                            >
                              <Edit2 className="h-4 w-4" /> ✏️ Edit All FAQs (One-Click)
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => setFaqsViewMode('table')}
                              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                            >
                              📋 Back to Table
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveBulkFaqs}
                              disabled={savingBulkFaqs}
                              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/25 transition-all cursor-pointer"
                            >
                              <Save className="h-4 w-4" />
                              {savingBulkFaqs ? 'Publishing...' : '💾 Save & Publish to Chatbot & Web'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Filter Tabs & Search & Category Filter (Visible in Table View) */}
                    {faqsViewMode === 'table' && (
                      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
                        <div className="flex items-center gap-2 bg-slate-200/60 p-1.5 rounded-2xl">
                          <div className="px-4 py-2 rounded-xl text-xs font-black bg-white text-blue-700 shadow-sm flex items-center gap-2">
                            <span>🚗 Parking Seeker FAQs</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-50 text-blue-600 font-bold">
                              {audienceFaqs.length}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                          {/* Category Filter */}
                          <div className="relative">
                            <select
                              value={faqCategoryFilter}
                              onChange={(e) => setFaqCategoryFilter(e.target.value)}
                              className="w-full sm:w-52 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 font-semibold focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100 cursor-pointer"
                            >
                              <option value="all">All Categories ({audienceFaqs.length})</option>
                              {uniqueCategories.filter(c => c !== 'all').map(cat => (
                                <option key={cat} value={cat}>
                                  {cat} ({audienceFaqs.filter(f => f.category === cat).length})
                                </option>
                              ))}
                            </select>
                          </div>

                          {/* Search Input */}
                          <div className="relative w-full sm:w-64">
                            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                            <input
                              type="text"
                              placeholder="Search questions & answers..."
                              value={faqSearchQuery}
                              onChange={(e) => setFaqSearchQuery(e.target.value)}
                              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-100 transition-all"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* ── ON-PAGE DIRECT FAQ DOCUMENT LIVE EDITOR (ZERO OVERLAY / ZERO POPUP) ── */}
                    {faqsViewMode === 'editor' ? (
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-4 animate-fadeIn">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                          <div>
                            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                              <HelpCircle className="h-5 w-5 text-cyan-500" />
                              🚗 Parking Seeker Chatbot FAQs — Direct On-Page Document Editor
                            </h3>
                            <p className="text-xs text-slate-500 mt-1">
                              Edit, add, or delete all questions and answers directly below without any modal popup. Format: [Category: Category Name] followed by Q: Question and A: Answer.
                            </p>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => setFaqsViewMode('table')}
                              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                            >
                              📋 Back to Table
                            </button>
                            <button
                              type="button"
                              onClick={handleSaveBulkFaqs}
                              disabled={savingBulkFaqs}
                              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-5 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                            >
                              <Save className="h-4 w-4" />
                              {savingBulkFaqs ? 'Publishing...' : '💾 Save & Publish to Chatbot & Web'}
                            </button>
                          </div>
                        </div>

                        <div>
                          <textarea
                            value={bulkFaqsText}
                            onChange={(e) => setBulkFaqsText(e.target.value)}
                            rows={22}
                            placeholder={`[Category: Booking & Reservations]\n\nQ: How do I book a parking spot?\nA: Search for your destination, choose a slot, and confirm payment.\n\n[Category: Payments & Refunds]\n\nQ: What payment methods are supported?\nA: UPI, credit/debit cards, net banking, and wallets are accepted.`}
                            className="w-full min-h-[460px] bg-slate-50/50 border border-slate-200 rounded-2xl p-5 text-slate-800 text-[13px] leading-relaxed font-sans placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500 focus:border-cyan-500 transition-all resize-y shadow-inner"
                          />
                          <div className="flex items-center justify-between pt-3 text-xs text-slate-500 font-medium px-1">
                            <span>💡 Format: <code>[Category: Name]</code> followed by <code>Q: Question</code> and <code>A: Answer</code>.</span>
                            <span className="font-bold text-cyan-800 bg-cyan-50 px-3 py-1 rounded-full border border-cyan-100">
                              {`${parseFaqsFromText(bulkFaqsText).length} Questions & Answers ready to publish`}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
                          <button
                            type="button"
                            onClick={() => setFaqsViewMode('table')}
                            className="px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-all cursor-pointer"
                          >
                            Cancel / Back to Table
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveBulkFaqs}
                            disabled={savingBulkFaqs}
                            className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-black px-6 py-2.5 rounded-xl text-xs flex items-center gap-2 shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                          >
                            <Save className="h-4 w-4" />
                            {savingBulkFaqs ? 'Publishing...' : '💾 Save & Publish to Chatbot & Web'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* ── FAQS TABLE & INLINE EDITING (ZERO OVERLAY) ── */
                      <div className="space-y-4">
                        {/* Inline Add FAQ Box */}
                        {showInlineAddFaq && (
                          <div className="bg-cyan-50/50 border-2 border-dashed border-cyan-200 rounded-3xl p-5 shadow-xs animate-fadeIn space-y-3">
                            <div className="flex items-center justify-between">
                              <h4 className="text-xs font-black uppercase text-cyan-900 tracking-wider flex items-center gap-2">
                                <Plus className="h-4 w-4 text-cyan-600" />
                                Add New Chatbot Question & Answer
                              </h4>
                              <button
                                type="button"
                                onClick={() => { setShowInlineAddFaq(false); setNewFaqQuestion(''); setNewFaqAnswer(''); }}
                                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-white cursor-pointer"
                              >
                                <X className="h-4 w-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                              <div>
                                <div className="flex items-center justify-between mb-1">
                                  <label className="block text-[10px] font-bold text-slate-500">Topic / Category *</label>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsCustomFaqCategory(!isCustomFaqCategory);
                                      if (!isCustomFaqCategory) setNewFaqCategory('');
                                    }}
                                    className="text-[10px] text-cyan-700 hover:text-cyan-900 font-extrabold underline cursor-pointer"
                                  >
                                    {isCustomFaqCategory ? '‹ Pick Existing Category' : '+ Create New Category'}
                                  </button>
                                </div>
                                {isCustomFaqCategory ? (
                                  <input
                                    type="text"
                                    required
                                    value={newFaqCategory}
                                    onChange={(e) => setNewFaqCategory(e.target.value)}
                                    placeholder="Enter new category name..."
                                    className="w-full px-3 py-2 bg-white border border-cyan-400 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-200"
                                    autoFocus
                                  />
                                ) : (
                                  <select
                                    value={newFaqCategory}
                                    onChange={(e) => {
                                      if (e.target.value === '__new__') {
                                        setIsCustomFaqCategory(true);
                                        setNewFaqCategory('');
                                      } else {
                                        setNewFaqCategory(e.target.value);
                                      }
                                    }}
                                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500 cursor-pointer"
                                  >
                                    <option value="" disabled>-- Select Existing Category --</option>
                                    {uniqueCategories.filter(c => c !== 'all').map(cat => (
                                      <option key={cat} value={cat}>
                                        {cat} ({audienceFaqs.filter(f => f.category === cat).length} FAQs)
                                      </option>
                                    ))}
                                    <option value="__new__">➕ + Create New Category...</option>
                                  </select>
                                )}
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Display Order</label>
                                <input
                                  type="number"
                                  value={newFaqOrder}
                                  onChange={(e) => setNewFaqOrder(Number(e.target.value))}
                                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500"
                                />
                              </div>
                              <div className="sm:col-span-3">
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Question Text *</label>
                                <input
                                  type="text"
                                  value={newFaqQuestion}
                                  onChange={(e) => setNewFaqQuestion(e.target.value)}
                                  placeholder="e.g. How do I extend my active parking time?"
                                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 font-medium"
                                />
                              </div>
                              <div className="sm:col-span-3">
                                <label className="block text-[10px] font-bold text-slate-500 mb-1">Answer Text *</label>
                                <textarea
                                  rows={3}
                                  value={newFaqAnswer}
                                  onChange={(e) => setNewFaqAnswer(e.target.value)}
                                  placeholder="Enter the complete response or resolution provided to users..."
                                  className="w-full px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 resize-y"
                                />
                              </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() => { setShowInlineAddFaq(false); setNewFaqQuestion(''); setNewFaqAnswer(''); }}
                                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:bg-white cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={handleCreateInlineFaq}
                                disabled={faqLoading || !newFaqQuestion.trim() || !newFaqAnswer.trim()}
                                className="bg-cyan-600 hover:bg-cyan-700 disabled:opacity-50 text-white font-bold px-4 py-1.5 rounded-xl text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                              >
                                <Check className="h-4 w-4" />
                                {faqLoading ? 'Adding...' : 'Create FAQ'}
                              </button>
                            </div>
                          </div>
                        )}

                        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div>
                              <h3 className="font-extrabold text-slate-800 text-sm flex items-center gap-2">
                                <span>🚗 Parking Seeker Chatbot FAQs</span>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                                  {filteredFaqs.length} of {audienceFaqs.length} questions
                                </span>
                              </h3>
                              <p className="text-[11px] text-slate-400 mt-0.5">
                                Click ✏️ on any question to edit inline directly, or click "Edit All FAQs (One-Click)" to edit everything at once.
                              </p>
                            </div>
                          </div>

                          <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                              <thead className="bg-slate-50 text-slate-400 text-xs uppercase">
                                <tr>
                                  <th className="px-5 py-3 w-16">#</th>
                                  <th className="px-5 py-3 w-44">Category</th>
                                  <th className="px-5 py-3">Question & Answer</th>
                                  <th className="px-5 py-3 w-28 text-center">Status</th>
                                  <th className="px-5 py-3 w-28 text-center">Actions</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 font-medium">
                                {filteredFaqs.length === 0 ? (
                                  <tr>
                                    <td colSpan="5" className="text-center py-12 text-slate-400">
                                      No FAQs found matching your query.
                                    </td>
                                  </tr>
                                ) : (
                                  filteredFaqs.map((faq, idx) => {
                                    const faqId = faq._id || faq.id || idx;
                                    const isInlineEditing = inlineEditingFaqId === faqId;
                                    return (
                                      <tr key={faqId} className={isInlineEditing ? "bg-cyan-50/30" : "hover:bg-slate-50/70 transition-colors"}>
                                        <td className="px-5 py-4 align-top">
                                          <span className="h-7 w-7 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 font-black text-xs flex items-center justify-center font-mono">
                                            {faq.order || idx + 1}
                                          </span>
                                        </td>
                                        <td className="px-5 py-4 align-top">
                                          {isInlineEditing ? (
                                            <div className="space-y-1">
                                              <select
                                                value={uniqueCategories.includes(inlineFaqCategory) ? inlineFaqCategory : '__custom__'}
                                                onChange={(e) => {
                                                  if (e.target.value !== '__custom__') {
                                                    setInlineFaqCategory(e.target.value);
                                                  }
                                                }}
                                                className="w-full px-2 py-1 bg-white border border-cyan-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none cursor-pointer"
                                              >
                                                {uniqueCategories.filter(c => c !== 'all').map(cat => (
                                                  <option key={cat} value={cat}>{cat}</option>
                                                ))}
                                                <option value="__custom__">Custom / Type Other...</option>
                                              </select>
                                              <input
                                                type="text"
                                                value={inlineFaqCategory}
                                                onChange={(e) => setInlineFaqCategory(e.target.value)}
                                                placeholder="Category name"
                                                className="w-full px-2.5 py-1 bg-white border border-cyan-300 rounded-lg text-xs font-semibold text-slate-800 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                                              />
                                            </div>
                                          ) : (
                                            <span className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                              {faq.category || 'General'}
                                            </span>
                                          )}
                                        </td>
                                        <td className="px-5 py-4 align-top">
                                          {isInlineEditing ? (
                                            <div className="space-y-2">
                                              <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Question</label>
                                                <input
                                                  type="text"
                                                  value={inlineFaqQuestion}
                                                  onChange={(e) => setInlineFaqQuestion(e.target.value)}
                                                  className="w-full p-2.5 bg-white border border-cyan-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-cyan-500"
                                                  autoFocus
                                                />
                                              </div>
                                              <div>
                                                <label className="block text-[10px] font-bold text-slate-500 mb-0.5">Answer</label>
                                                <textarea
                                                  rows={4}
                                                  value={inlineFaqAnswer}
                                                  onChange={(e) => setInlineFaqAnswer(e.target.value)}
                                                  className="w-full p-2.5 bg-white border border-cyan-300 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-cyan-500 resize-y shadow-xs"
                                                />
                                              </div>
                                              <div className="flex items-center gap-2 pt-1">
                                                <button
                                                  type="button"
                                                  onClick={() => handleSaveInlineFaq(faqId)}
                                                  disabled={faqLoading || !inlineFaqQuestion.trim() || !inlineFaqAnswer.trim()}
                                                  className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 shadow-xs cursor-pointer"
                                                >
                                                  <Check className="h-3.5 w-3.5" />
                                                  {faqLoading ? 'Saving...' : 'Save FAQ'}
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setInlineEditingFaqId(null)}
                                                  className="bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold px-3 py-1.5 rounded-lg text-xs flex items-center gap-1 cursor-pointer"
                                                >
                                                  <X className="h-3.5 w-3.5" /> Cancel
                                                </button>
                                              </div>
                                            </div>
                                          ) : (
                                            <div className="space-y-1.5 max-w-2xl">
                                              <p className="font-bold text-slate-900 text-xs leading-snug">
                                                {faq.question}
                                              </p>
                                              <p className="text-slate-600 text-xs leading-relaxed">
                                                {faq.answer}
                                              </p>
                                            </div>
                                          )}
                                        </td>
                                        <td className="px-5 py-4 align-top text-center">
                                          <button
                                            type="button"
                                            onClick={() => handleToggleFaqActive(faq)}
                                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-all cursor-pointer ${
                                              faq.isActive !== false
                                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100'
                                                : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200'
                                            }`}
                                          >
                                            {faq.isActive !== false ? '✓ Active' : 'Inactive'}
                                          </button>
                                        </td>
                                        <td className="px-5 py-4 align-top text-center">
                                          {!isInlineEditing && (
                                            <div className="flex items-center justify-center gap-1.5">
                                              <button
                                                type="button"
                                                onClick={() => {
                                                  setInlineEditingFaqId(faqId);
                                                  setInlineFaqCategory(faq.category || 'General');
                                                  setInlineFaqQuestion(faq.question || '');
                                                  setInlineFaqAnswer(faq.answer || '');
                                                  setShowInlineAddFaq(false);
                                                }}
                                                className="p-1.5 rounded-lg text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 transition-colors cursor-pointer"
                                                title="Edit FAQ Directly"
                                              >
                                                <Edit2 className="h-4 w-4" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() => handleDeleteFaq(faqId)}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                                title="Delete FAQ"
                                              >
                                                <Trash2 className="h-4 w-4" />
                                              </button>
                                            </div>
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  })
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ── VIEW: USERS MANAGEMENT (ALL USERS) ────────────────────── */}
              {currentView === 'users' && (() => {
                const filteredUsers = users
                  .filter(u => {
                    if (usersTab === 'owner') return u.role === 'owner';
                    if (usersTab === 'seeker') return u.role === 'seeker';
                    return true;
                  })
                  .filter(u => {
                    if (!usersSearch) return true;
                    const q = usersSearch.toLowerCase();
                    return (
                      (u.name && u.name.toLowerCase().includes(q)) ||
                      (u.email && u.email.toLowerCase().includes(q)) ||
                      (u.contact && u.contact.toLowerCase().includes(q)) ||
                      (u.uniqueId && u.uniqueId.toLowerCase().includes(q))
                    );
                  });

                return (
                  <div className="space-y-6 animate-fadeIn">
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          <Users className="h-5 w-5 text-emerald-500" />
                          Platform User Directory
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          View, filter, verify, and manage all registered Parking Owners (hosts) and Parking Seekers (commuters).
                        </p>
                      </div>

                      {/* Role Filter Tabs */}
                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl shrink-0">
                        <button
                          type="button"
                          onClick={() => setUsersTab('all')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            usersTab === 'all'
                              ? 'bg-white text-slate-900 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All ({users.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setUsersTab('owner')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                            usersTab === 'owner'
                              ? 'bg-white text-amber-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>Owners ({users.filter(u => u.role === 'owner').length})</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setUsersTab('seeker')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
                            usersTab === 'seeker'
                              ? 'bg-white text-blue-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          <Car className="h-3.5 w-3.5" />
                          <span>Seekers ({users.filter(u => u.role === 'seeker').length})</span>
                        </button>
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative max-w-md">
                      <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search users by name, email, phone, ID..."
                        value={usersSearch}
                        onChange={e => setUsersSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 shadow-sm"
                      />
                    </div>

                    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50 text-slate-400 text-xs uppercase font-semibold">
                            <tr>
                              <th className="px-6 py-3.5">User Details</th>
                              <th className="px-6 py-3.5">Unique ID</th>
                              <th className="px-6 py-3.5">Phone</th>
                              <th className="px-6 py-3.5">System Role</th>
                              <th className="px-6 py-3.5">Account Status</th>
                              <th className="px-6 py-3.5">Registered</th>
                              <th className="px-6 py-3.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredUsers.length === 0 ? (
                              <tr>
                                <td colSpan="7" className="text-center py-12 text-slate-400 font-bold">
                                  No users match the selected criteria.
                                </td>
                              </tr>
                            ) : (
                              filteredUsers.map(u => (
                                <tr key={u._id} className="hover:bg-slate-50 transition-colors">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      {u.profileImage ? (
                                        <img src={getImageUrl ? getImageUrl(u.profileImage) : u.profileImage} alt="Profile" className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" />
                                      ) : (
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black uppercase text-sm shrink-0 ${
                                          u.role === 'owner' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                                        }`}>
                                          {u.name?.charAt(0) || 'U'}
                                        </div>
                                      )}
                                      <div>
                                        <p className="font-bold text-slate-900">{u.name}</p>
                                        <p className="text-xs text-slate-400">{u.email}</p>
                                        {u.driverLicenseImage && (
                                          <a href={getImageUrl ? getImageUrl(u.driverLicenseImage) : u.driverLicenseImage} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 font-bold hover:underline mt-0.5 inline-block">
                                            View License
                                          </a>
                                        )}
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold tracking-wider ${
                                      u.role === 'owner'
                                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                                    }`}>
                                      {u.uniqueId || (u.role === 'owner' ? 'SO000000' : 'PS000000')}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-slate-600 text-xs font-mono">{u.contact || 'No phone'}</td>
                                  <td className="px-6 py-4">
                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                                      u.role === 'owner' ? 'bg-amber-50 text-amber-700 border border-amber-200' : 'bg-blue-50 text-blue-700 border border-blue-200'
                                    }`}>
                                      {u.role === 'owner' ? '🏢 Owner (Host)' : '🚗 Parking Seeker'}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4"><StatusBadge status={u.status} /></td>
                                  <td className="px-6 py-4 text-slate-400 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                                  <td className="px-6 py-4 text-right">
                                    <div className="flex items-center justify-end gap-2">
                                      {u.status === 'pending' ? (
                                        <>
                                          <button onClick={() => handleUserVerify(u._id, 'verified')} className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors">Approve</button>
                                          <button onClick={() => handleUserVerify(u._id, 'rejected')} className="bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors">Reject</button>
                                        </>
                                      ) : (
                                        <span className="text-slate-400 text-xs font-medium">Reviewed</span>
                                      )}
                                      {u.role !== 'admin' && (
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteUser(u._id, u.name)}
                                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                                          title="Delete User Account"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ── VIEW: NEW REGISTRATIONS & SPOT LISTINGS FEED ────────────────────── */}
              {currentView === 'registrations' && (() => {
                const regUsers = (registrationsData.users && registrationsData.users.length > 0)
                  ? registrationsData.users
                  : users;
                const regSpaces = (registrationsData.spaces && registrationsData.spaces.length > 0)
                  ? registrationsData.spaces
                  : spaces;

                const q = registrationsSearch.trim().toLowerCase();
                const filteredRegUsers = regUsers.filter(u => {
                  if (registrationsFilter === 'seeker' && u.role !== 'seeker') return false;
                  if (registrationsFilter === 'owner' && u.role !== 'owner') return false;
                  if (!q) return true;
                  return (
                    (u.name && u.name.toLowerCase().includes(q)) ||
                    (u.email && u.email.toLowerCase().includes(q)) ||
                    (u.contact && u.contact.toLowerCase().includes(q)) ||
                    (u.uniqueId && u.uniqueId.toLowerCase().includes(q)) ||
                    (u.organizationName && u.organizationName.toLowerCase().includes(q))
                  );
                });

                const filteredRegSpaces = regSpaces.filter(sp => {
                  if (!q) return true;
                  return (
                    (sp.title && sp.title.toLowerCase().includes(q)) ||
                    (sp.address && sp.address.toLowerCase().includes(q)) ||
                    (sp.city && sp.city.toLowerCase().includes(q)) ||
                    (sp.ownerId?.name && sp.ownerId.name.toLowerCase().includes(q)) ||
                    (sp.ownerId?.contact && sp.ownerId.contact.toLowerCase().includes(q))
                  );
                });

                const todayStart = new Date();
                todayStart.setHours(0, 0, 0, 0);
                const todayUsersCount = regUsers.filter(u => new Date(u.createdAt) >= todayStart).length;
                const vehicleOwnersCount = regUsers.filter(u => u.role === 'seeker').length;
                const spaceOwnersCount = regUsers.filter(u => u.role === 'owner').length;

                const formatExactRegDate = (dt) => {
                  if (!dt) return 'N/A';
                  try {
                    return new Date(dt).toLocaleString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    });
                  } catch (e) {
                    return new Date(dt).toLocaleDateString();
                  }
                };

                const getUserCategoryBadge = (u) => {
                  if (u.role === 'owner') {
                    return u.accountCategory === 'vehicle_storage_owner'
                      ? { label: '🏢 Parking Space Owner (1+ Acre Yard)', cls: 'bg-amber-50 text-amber-800 border-amber-200' }
                      : { label: '🅿️ Parking Space Owner', cls: 'bg-amber-50 text-amber-700 border-amber-200' };
                  }
                  return u.accountCategory === 'bank_finance_seeker'
                    ? { label: '🏦 Vehicle Owner (Bank / Auto Finance)', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' }
                    : { label: '🚗 Vehicle Owner (Seeker)', cls: 'bg-blue-50 text-blue-700 border-blue-200' };
                };

                const getUserAvatar = (u) => {
                  const hasValidImg = u.profileImage && !brokenAvatarIds[String(u._id)];
                  if (hasValidImg) {
                    return (
                      <img
                        src={getImageUrl ? getImageUrl(u.profileImage) : u.profileImage}
                        alt={u.name}
                        onError={() => setBrokenAvatarIds(prev => ({ ...prev, [String(u._id)]: true }))}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    );
                  }
                  return (
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center font-black uppercase text-sm shrink-0 ${
                      u.role === 'owner' ? 'bg-amber-100 text-amber-800' : 'bg-blue-100 text-blue-800'
                    }`}>
                      {u.name?.charAt(0) || 'U'}
                    </div>
                  );
                };

                // Helper: Bookings placed by a Seeker, or Bookings received on an Owner's spots
                const getSeekerOrders = (uid) =>
                  bookings.filter(b => String(b.seekerId?._id || b.seekerId || '') === String(uid));

                const getOwnerSpacesList = (uid) =>
                  regSpaces.filter(sp => String(sp.ownerId?._id || sp.ownerId || '') === String(uid));

                const getOwnerOrders = (uid) => {
                  const ownerSpaceIds = new Set(getOwnerSpacesList(uid).map(s => String(s._id)));
                  return bookings.filter(b => {
                    const bOwnerId = b.spaceId?.ownerId?._id || b.spaceId?.ownerId;
                    const bSpaceId = b.spaceId?._id || b.spaceId;
                    return (bOwnerId && String(bOwnerId) === String(uid)) || (bSpaceId && ownerSpaceIds.has(String(bSpaceId)));
                  });
                };

                // ── DETAIL VIEW WHEN ADMIN CLICKS ANY REGISTERED USER ──
                if (selectedRegUser) {
                  const u = selectedRegUser;
                  const cat = getUserCategoryBadge(u);
                  const isOwnerUser = u.role === 'owner';
                  const userOrders = isOwnerUser ? getOwnerOrders(u._id) : getSeekerOrders(u._id);
                  const ownerCreatedSpaces = isOwnerUser ? getOwnerSpacesList(u._id) : [];

                  return (
                    <div className="space-y-6 animate-fadeIn">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => setSelectedRegUser(null)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-extrabold text-slate-700 hover:bg-slate-50 shadow-xs cursor-pointer self-start"
                        >
                          ← Back to New Registrations
                        </button>
                        <span className={`inline-block px-3 py-1 rounded-full text-xs font-extrabold border ${cat.cls}`}>
                          {cat.label}
                        </span>
                      </div>

                      {/* Registration Profile Card (Only Signup Details + Exact Date) */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
                          <div className="flex items-center gap-4">
                            {getUserAvatar(u)}
                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-xl font-black text-slate-900">{u.name}</h3>
                                <span className={`px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold ${
                                  isOwnerUser
                                    ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                    : 'bg-blue-50 text-blue-700 border border-blue-200'
                                }`}>
                                  {u.uniqueId || (isOwnerUser ? 'SO000000' : 'PS000000')}
                                </span>
                                <StatusBadge status={u.status} />
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                Registered on <strong className="text-slate-800">{formatExactRegDate(u.createdAt)}</strong> • Via <span className="uppercase font-bold">{u.registrationMethod || 'email'}</span>
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5 text-xs">
                          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Mobile Number</p>
                            <p className="font-mono font-black text-slate-900 text-sm mt-0.5">{u.contact || 'Not provided'}</p>
                          </div>
                          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">Email Address</p>
                            <p className="font-bold text-slate-800 mt-0.5 break-all">{u.email}</p>
                          </div>
                          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">User Category</p>
                            <p className="font-extrabold text-slate-900 mt-0.5">{cat.label}</p>
                          </div>
                          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-100">
                            <p className="text-[10px] font-bold text-slate-400 uppercase">
                              {isOwnerUser ? 'Spots Created / Orders' : 'Total Orders Placed'}
                            </p>
                            <p className="font-black text-emerald-700 text-sm mt-0.5">
                              {isOwnerUser
                                ? `${ownerCreatedSpaces.length} Spots • ${userOrders.length} Orders`
                                : `${userOrders.length} Orders`}
                            </p>
                          </div>
                        </div>

                        {/* Special signup details only if entered during registration */}
                        {(u.organizationName || u.landAcres > 0 || u.fencingType || u.hasSecurityGuards) && (
                          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-2 text-xs">
                            {u.organizationName && (
                              <span className="px-3 py-1 rounded-xl bg-indigo-50 text-indigo-800 font-bold border border-indigo-200">
                                🏢 Organization: {u.organizationName}
                              </span>
                            )}
                            {u.landAcres > 0 && (
                              <span className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 font-bold border border-amber-200">
                                📐 Land Area: {u.landAcres} Acres
                              </span>
                            )}
                            {u.fencingType && (
                              <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 font-bold">
                                🧱 Fencing: {u.fencingType}
                              </span>
                            )}
                            {u.hasSecurityGuards && (
                              <span className="px-3 py-1 rounded-xl bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                👮 24/7 Security Guards
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      {/* If Owner: Show Parking Spots Created by This Owner (with Address details here!) */}
                      {isOwnerUser && (
                        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                            <div>
                              <h4 className="text-base font-black text-slate-900">
                                🅿️ Parking Spots Created by {u.name} ({ownerCreatedSpaces.length})
                              </h4>
                              <p className="text-xs text-slate-400">All parking spots and addresses listed by this owner</p>
                            </div>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm text-left">
                              <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase font-bold">
                                <tr>
                                  <th className="px-5 py-3">Spot Name</th>
                                  <th className="px-5 py-3">Spot Address &amp; City</th>
                                  <th className="px-5 py-3">Rate &amp; Capacity</th>
                                  <th className="px-5 py-3">Created Date &amp; Time</th>
                                  <th className="px-5 py-3">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100 text-xs">
                                {ownerCreatedSpaces.length === 0 ? (
                                  <tr>
                                    <td colSpan="5" className="text-center py-10 text-slate-400 font-bold">
                                      This owner has not created any parking spots yet.
                                    </td>
                                  </tr>
                                ) : (
                                  ownerCreatedSpaces.map(sp => (
                                    <tr key={sp._id} className="hover:bg-slate-50">
                                      <td className="px-5 py-3.5">
                                        <p className="font-bold text-slate-900">{sp.title || 'Parking Spot'}</p>
                                        <p className="text-[11px] text-slate-400">
                                          {sp.spaceCategory === 'commercial_vehicle_storage' ? '🏢 1+ Acre Yard' : '🅿️ Standard Spot'}
                                        </p>
                                      </td>
                                      <td className="px-5 py-3.5 max-w-xs">
                                        <p className="font-semibold text-slate-800">{sp.address || sp.location}</p>
                                        <p className="text-[11px] text-slate-400">{sp.city || 'Hyderabad'} {sp.pincode ? `- ${sp.pincode}` : ''}</p>
                                        {sp.googleMapsLink && (
                                          <a
                                            href={sp.googleMapsLink}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-[11px] text-blue-600 font-bold hover:underline mt-0.5"
                                          >
                                            Open Map <ExternalLink className="h-3 w-3" />
                                          </a>
                                        )}
                                      </td>
                                      <td className="px-5 py-3.5">
                                        <p className="font-black text-emerald-700">
                                          {sp.spaceCategory === 'commercial_vehicle_storage'
                                            ? `₹${sp.monthlyStorageRate || 1500}/mo`
                                            : `₹${sp.pricePerHour || 50}/hr`}
                                        </p>
                                        <p className="text-slate-500">{sp.totalSlots || 5} Spots</p>
                                      </td>
                                      <td className="px-5 py-3.5 font-semibold text-slate-600 whitespace-nowrap">
                                        {formatExactRegDate(sp.createdAt)}
                                      </td>
                                      <td className="px-5 py-3.5"><StatusBadge status={sp.status} /></td>
                                    </tr>
                                  ))
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Orders Table: For Seekers -> Orders they placed & Owner booked; For Owners -> Orders received */}
                      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                        <div className="px-6 py-4 border-b border-slate-100">
                          <h4 className="text-base font-black text-slate-900">
                            {isOwnerUser
                              ? `📋 Orders / Bookings Received by ${u.name} (${userOrders.length})`
                              : `📋 Orders / Bookings Placed by ${u.name} (${userOrders.length})`}
                          </h4>
                          <p className="text-xs text-slate-400">
                            {isOwnerUser
                              ? 'Every booking made by Vehicle Owners on this Owner’s parking spots'
                              : 'Complete order details showing which spot & which Parking Space Owner was booked'}
                          </p>
                        </div>

                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase font-bold">
                              <tr>
                                <th className="px-5 py-3">Order / Spot Details</th>
                                <th className="px-5 py-3">
                                  {isOwnerUser ? 'Booked By (Vehicle Owner)' : 'Booked Owner ("I Have Parking")'}
                                </th>
                                <th className="px-5 py-3">Slot &amp; Vehicle</th>
                                <th className="px-5 py-3">Timing &amp; Duration</th>
                                <th className="px-5 py-3">Amount &amp; Payment</th>
                                <th className="px-5 py-3">Order Date &amp; Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-xs">
                              {userOrders.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="text-center py-10 text-slate-400 font-bold">
                                    {isOwnerUser
                                      ? 'No orders received on this owner’s spots yet.'
                                      : 'This user has not placed any parking orders yet.'}
                                  </td>
                                </tr>
                              ) : (
                                userOrders.map(b => {
                                  const spotOwner = b.spaceId?.ownerId;
                                  const bookingSeeker = b.seekerId;
                                  return (
                                    <tr key={b._id} className="hover:bg-slate-50">
                                      <td className="px-5 py-3.5 max-w-xs">
                                        <p className="font-mono text-[10px] font-bold text-slate-400">
                                          #{String(b._id).slice(-8).toUpperCase()}
                                        </p>
                                        <p className="font-bold text-slate-900 mt-0.5">
                                          {b.spaceId?.title || b.spaceId?.address || 'Parking Spot'}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                          {b.spaceId?.address || b.spaceId?.location || ''}
                                        </p>
                                      </td>
                                      <td className="px-5 py-3.5">
                                        {isOwnerUser ? (
                                          <div>
                                            <p className="font-bold text-slate-900">
                                              {bookingSeeker?.name || b.seekerName || 'Vehicle Owner'}
                                            </p>
                                            <p className="font-mono text-[11px] text-slate-600">
                                              {bookingSeeker?.contact || b.seekerContact || 'N/A'}
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                              {bookingSeeker?.email || ''}
                                            </p>
                                          </div>
                                        ) : (
                                          <div>
                                            <p className="font-bold text-amber-800">
                                              {spotOwner?.name || 'Parking Space Owner'}
                                            </p>
                                            {spotOwner?.uniqueId && (
                                              <span className="inline-block px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-700 font-mono text-[10px] font-bold mt-0.5">
                                                {spotOwner.uniqueId}
                                              </span>
                                            )}
                                            <p className="font-mono text-[11px] text-slate-700 mt-0.5">
                                              {spotOwner?.contact || 'N/A'}
                                            </p>
                                            <p className="text-[11px] text-slate-400">
                                              {spotOwner?.email || ''}
                                            </p>
                                          </div>
                                        )}
                                      </td>
                                      <td className="px-5 py-3.5">
                                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-800 font-bold">
                                          {b.slotId || 'Auto'}
                                        </span>
                                        {b.vehicleNumber && (
                                          <p className="font-mono text-[11px] text-slate-600 mt-1">
                                            🚗 {b.vehicleNumber}
                                          </p>
                                        )}
                                      </td>
                                      <td className="px-5 py-3.5 whitespace-nowrap">
                                        <p className="font-semibold text-slate-800">
                                          In: {formatExactRegDate(b.startTime)}
                                        </p>
                                        <p className="text-[11px] text-slate-500">
                                          Out: {formatExactRegDate(b.endTime)}
                                        </p>
                                        <p className="text-[11px] font-bold text-indigo-600 mt-0.5">
                                          {b.durationHours ? `${b.durationHours} hrs` : b.bookingType || 'Hourly'}
                                        </p>
                                      </td>
                                      <td className="px-5 py-3.5">
                                        <p className="font-black text-emerald-700 text-sm">
                                          ₹{b.totalAmount || 0}
                                        </p>
                                        <p className="text-[10px] font-bold uppercase text-slate-400">
                                          {b.paymentStatus || 'pending'}
                                        </p>
                                      </td>
                                      <td className="px-5 py-3.5">
                                        <p className="text-[11px] font-semibold text-slate-600 mb-1 whitespace-nowrap">
                                          {formatExactRegDate(b.createdAt)}
                                        </p>
                                        <StatusBadge status={b.status} />
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="space-y-6 animate-fadeIn">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl font-black text-slate-900">🆕 New Registrations &amp; Signups</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Click on any registered user to view their full Orders / Bookings &amp; Owner Parking Spots.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => fetchRegistrationsData(true)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-extrabold shadow-sm cursor-pointer shrink-0"
                      >
                        <RefreshCw className="h-3.5 w-3.5" /> Refresh Feed
                      </button>
                    </div>

                    {/* Summary Metrics */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Registered Today</p>
                        <p className="text-2xl font-black text-emerald-600 mt-1">{todayUsersCount}</p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">🚗 Vehicle Owners</p>
                        <p className="text-2xl font-black text-blue-600 mt-1">{vehicleOwnersCount}</p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">🅿️ Parking Space Owners</p>
                        <p className="text-2xl font-black text-amber-600 mt-1">{spaceOwnersCount}</p>
                      </div>
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs">
                        <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">📍 Listed Parking Spots</p>
                        <p className="text-2xl font-black text-indigo-600 mt-1">{regSpaces.length}</p>
                      </div>
                    </div>

                    {/* Filter Tabs + Search */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2">
                        {[
                          { id: 'all', label: `All Users (${regUsers.length})` },
                          { id: 'seeker', label: `🚗 Vehicle Owners (${vehicleOwnersCount})` },
                          { id: 'owner', label: `🅿️ Parking Space Owners (${spaceOwnersCount})` },
                          { id: 'spaces', label: `📍 New Parking Spots (${regSpaces.length})` },
                        ].map(tab => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setRegistrationsFilter(tab.id)}
                            className={`px-4 py-2 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                              registrationsFilter === tab.id
                                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="relative w-full md:w-80">
                        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search name, mobile, email, ID..."
                          value={registrationsSearch}
                          onChange={(e) => setRegistrationsSearch(e.target.value)}
                          className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 shadow-xs"
                        />
                      </div>
                    </div>

                    {/* Table: User Registrations OR New Parking Spots */}
                    {registrationsFilter === 'spaces' ? (
                      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase font-bold">
                              <tr>
                                <th className="px-5 py-3.5">Parking Spot</th>
                                <th className="px-5 py-3.5">Spot Address &amp; City</th>
                                <th className="px-5 py-3.5">Owner Name &amp; Mobile</th>
                                <th className="px-5 py-3.5">Rate &amp; Capacity</th>
                                <th className="px-5 py-3.5">Created Date &amp; Time</th>
                                <th className="px-5 py-3.5">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                              {filteredRegSpaces.length === 0 ? (
                                <tr>
                                  <td colSpan="6" className="text-center py-12 text-slate-400 font-bold">
                                    No parking spots found matching your search.
                                  </td>
                                </tr>
                              ) : (
                                filteredRegSpaces.map(sp => {
                                  const isNew = sp.isUnread || sessionUnreadIds.has(String(sp._id));
                                  return (
                                    <tr key={sp._id} className={`hover:bg-slate-50 transition-colors ${isNew ? 'bg-emerald-50/40' : ''}`}>
                                      <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                          {sp.image || sp.images?.[0] ? (
                                            <img
                                              src={getImageUrl ? getImageUrl(sp.images?.[0] || sp.image) : (sp.images?.[0] || sp.image)}
                                              alt={sp.title}
                                              className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                                            />
                                          ) : (
                                            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center font-black shrink-0">P</div>
                                          )}
                                          <div>
                                            <div className="flex items-center gap-1.5">
                                              <p className="font-bold text-slate-900 text-xs">{sp.title || 'Parking Spot'}</p>
                                              {isNew && (
                                                <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[9px] font-black uppercase">NEW</span>
                                              )}
                                            </div>
                                            <p className="text-[11px] text-slate-400">
                                              {sp.spaceCategory === 'commercial_vehicle_storage' ? '🏢 1+ Acre Storage Yard' : '🅿️ Standard Spot'}
                                            </p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-5 py-4 text-xs text-slate-700 max-w-xs">
                                        <p className="font-semibold text-slate-800">{sp.address || sp.location}</p>
                                        <p className="text-[11px] text-slate-400 mt-0.5">{sp.city || 'Hyderabad'} {sp.pincode ? `- ${sp.pincode}` : ''}</p>
                                      </td>
                                      <td className="px-5 py-4 text-xs">
                                        <p className="font-bold text-slate-900">{sp.ownerId?.name || 'Owner'}</p>
                                        <p className="text-slate-600 font-mono text-[11px]">{sp.ownerId?.contact || 'No phone'}</p>
                                        <p className="text-slate-400 text-[11px]">{sp.ownerId?.email || ''}</p>
                                      </td>
                                      <td className="px-5 py-4 text-xs">
                                        <p className="font-black text-emerald-700">
                                          {sp.spaceCategory === 'commercial_vehicle_storage'
                                            ? `₹${sp.monthlyStorageRate || 1500}/mo`
                                            : `₹${sp.pricePerHour || 50}/hr`}
                                        </p>
                                        <p className="text-[11px] text-slate-500">{sp.totalSlots || 5} Spots</p>
                                      </td>
                                      <td className="px-5 py-4 text-xs text-slate-600 whitespace-nowrap font-semibold">
                                        {formatExactRegDate(sp.createdAt)}
                                      </td>
                                      <td className="px-5 py-4"><StatusBadge status={sp.status} /></td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm text-left">
                            <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase font-bold">
                              <tr>
                                <th className="px-5 py-3.5">Customer Name &amp; Email</th>
                                <th className="px-5 py-3.5">Mobile Number</th>
                                <th className="px-5 py-3.5">User Category</th>
                                <th className="px-5 py-3.5">Unique ID</th>
                                <th className="px-5 py-3.5">Registration Date &amp; Time</th>
                                <th className="px-5 py-3.5">Status</th>
                                <th className="px-5 py-3.5 text-right">Orders &amp; Spots</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 font-medium">
                              {filteredRegUsers.length === 0 ? (
                                <tr>
                                  <td colSpan="7" className="text-center py-12 text-slate-400 font-bold">
                                    No registrations match your filter.
                                  </td>
                                </tr>
                              ) : (
                                filteredRegUsers.map(u => {
                                  const cat = getUserCategoryBadge(u);
                                  const isNew = u.isUnread || sessionUnreadIds.has(String(u._id));
                                  const isOwnerUser = u.role === 'owner';
                                  const ordersCount = isOwnerUser ? getOwnerOrders(u._id).length : getSeekerOrders(u._id).length;
                                  const spotsCount = isOwnerUser ? getOwnerSpacesList(u._id).length : 0;

                                  const signupExtras = [
                                    u.organizationName ? `Org: ${u.organizationName}` : '',
                                    u.landAcres > 0 ? `${u.landAcres} Acres` : '',
                                    u.fencingType ? `Fencing: ${u.fencingType}` : '',
                                    u.hasSecurityGuards ? '24/7 Guards' : '',
                                  ].filter(Boolean);

                                  return (
                                    <tr
                                      key={u._id}
                                      onClick={() => setSelectedRegUser(u)}
                                      className={`hover:bg-slate-50 transition-colors cursor-pointer ${isNew ? 'bg-emerald-50/40' : ''}`}
                                    >
                                      <td className="px-5 py-4">
                                        <div className="flex items-center gap-3">
                                          {getUserAvatar(u)}
                                          <div>
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <p className="font-bold text-slate-900">{u.name}</p>
                                              {isNew && (
                                                <span className="px-1.5 py-0.5 rounded-md bg-rose-500 text-white text-[9px] font-black uppercase">NEW</span>
                                              )}
                                            </div>
                                            <p className="text-xs text-slate-500">{u.email}</p>
                                            <p className="text-[10px] text-slate-400 uppercase font-bold mt-0.5">
                                              Via: {u.registrationMethod || 'email'}
                                            </p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-5 py-4 text-xs font-mono font-bold text-slate-800 whitespace-nowrap">
                                        {u.contact || <span className="text-slate-400 font-normal">Not provided</span>}
                                      </td>
                                      <td className="px-5 py-4">
                                        <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-extrabold border whitespace-nowrap ${cat.cls}`}>
                                          {cat.label}
                                        </span>
                                        {signupExtras.length > 0 && (
                                          <p className="text-[11px] text-slate-500 mt-1">{signupExtras.join(' • ')}</p>
                                        )}
                                      </td>
                                      <td className="px-5 py-4">
                                        <span className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold tracking-wider ${
                                          isOwnerUser
                                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                                            : 'bg-blue-50 text-blue-700 border border-blue-200'
                                        }`}>
                                          {u.uniqueId || (isOwnerUser ? 'SO000000' : 'PS000000')}
                                        </span>
                                      </td>
                                      <td className="px-5 py-4 text-xs text-slate-700 font-semibold whitespace-nowrap">
                                        {formatExactRegDate(u.createdAt)}
                                      </td>
                                      <td className="px-5 py-4">
                                        <StatusBadge status={u.status} />
                                      </td>
                                      <td className="px-5 py-4 text-right whitespace-nowrap">
                                        <button
                                          type="button"
                                          onClick={(e) => { e.stopPropagation(); setSelectedRegUser(u); }}
                                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white text-[11px] font-extrabold transition-colors cursor-pointer"
                                        >
                                          {isOwnerUser
                                            ? `${spotsCount} Spots • ${ordersCount} Orders →`
                                            : `${ordersCount} Orders →`}
                                        </button>
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ── VIEW: SPACE OWNERS (HOSTS) DIRECTORY & DETAILS ────────────────────── */}
              {currentView === 'owners' && (() => {
                const ownerUsers = users.filter(u => u.role === 'owner');
                const filteredOwners = ownerUsers.filter(o => {
                  if (!usersSearch) return true;
                  const q = usersSearch.toLowerCase();
                  return (
                    (o.name && o.name.toLowerCase().includes(q)) ||
                    (o.email && o.email.toLowerCase().includes(q)) ||
                    (o.contact && o.contact.toLowerCase().includes(q)) ||
                    (o.uniqueId && o.uniqueId.toLowerCase().includes(q))
                  );
                });

                // DETAIL VIEW FOR SELECTED SPACE OWNER
                if (selectedOwnerForDetail) {
                  const owner = selectedOwnerForDetail;
                  const ownerSpaces = spaces.filter(s => (s.ownerId?._id || s.ownerId) === owner._id);
                  const osSummary = ownerSummaries.find(os => os.ownerId === owner._id);

                  return (
                    <div className="space-y-6 animate-fadeIn">
                      {/* Back button and quick actions */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => setSelectedOwnerForDetail(null)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                        >
                          ← Back to All Space Owners
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(owner._id, owner.name)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors shadow-sm"
                          >
                            <Trash2 className="h-4 w-4" /> Delete Owner Account
                          </button>
                        </div>
                      </div>

                      {/* Owner Profile Banner Card */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-amber-100 text-amber-800 font-black text-2xl flex items-center justify-center border border-amber-200 shrink-0">
                              {owner.name?.charAt(0)?.toUpperCase() || 'H'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <h3 className="font-black text-slate-900 text-xl">{owner.name}</h3>
                                <StatusBadge status={owner.status} />
                                <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  ID: {owner.uniqueId || 'SO000000'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                Space Owner & Host • Member since {new Date(owner.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {owner.status === 'pending' && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => { handleUserVerify(owner._id, 'verified'); setSelectedOwnerForDetail(prev => ({ ...prev, status: 'verified' })); }}
                                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                                >
                                  Approve Host
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { handleUserVerify(owner._id, 'rejected'); setSelectedOwnerForDetail(prev => ({ ...prev, status: 'rejected' })); }}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold px-3 py-1.5 rounded-xl text-xs"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setPayoutOwnerId(owner._id);
                                const pendingVal = osSummary?.walletBalance !== undefined ? osSummary.walletBalance : (osSummary ? osSummary.owedAmount : (owner.walletBalance || 0));
                                setPayoutAmount(pendingVal.toString());
                              }}
                              className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
                            >
                              <DollarSign className="h-4 w-4" /> Payout / Ledger
                            </button>
                          </div>
                        </div>

                        {/* Detailed Profile Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 text-xs">
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Email Address</span>
                            <span className="font-bold text-slate-900 break-all">{owner.email}</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Contact Phone</span>
                            <span className="font-mono font-bold text-slate-900">{owner.contact || 'Not provided'}</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Listed Spots</span>
                            <span className="font-black text-indigo-600 text-sm">{ownerSpaces.length} Parking Spaces</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Pending Payout</span>
                            <span className="font-black text-amber-600 text-sm">₹{osSummary?.walletBalance !== undefined ? osSummary.walletBalance : (osSummary?.owedAmount || owner.walletBalance || 0)}</span>
                          </div>
                        </div>

                        {/* Bank Details section */}
                        <div className="mt-4 p-4 rounded-2xl bg-amber-50/50 border border-amber-100 flex flex-wrap items-center justify-between gap-4 text-xs">
                          <div>
                            <span className="font-bold text-amber-900 block">Bank Account Settlement Details</span>
                            <div className="flex flex-wrap items-center gap-4 mt-1 text-slate-600">
                              <span><strong>Bank:</strong> {owner.bankAccountDetails?.bankName || 'Not added'}</span>
                              <span><strong>A/C:</strong> {owner.bankAccountDetails?.accountNumber || 'Not added'}</span>
                              <span><strong>IFSC:</strong> {owner.bankAccountDetails?.ifscCode || 'Not added'}</span>
                              <span><strong>Holder:</strong> {owner.bankAccountDetails?.accountName || owner.name}</span>
                            </div>
                          </div>
                          <span className="text-[11px] font-bold px-2.5 py-1 bg-white border border-amber-200 text-amber-800 rounded-lg">
                            Direct Bank Transfer Ready
                          </span>
                        </div>
                      </div>

                      {/* Listed Parking Spaces for this Owner */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-indigo-500" />
                            Listed Parking Spots by {owner.name} ({ownerSpaces.length})
                          </h4>
                        </div>

                        {ownerSpaces.length === 0 ? (
                          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 font-bold shadow-sm">
                            <MapPin className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                            No parking spaces listed yet by this owner.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {ownerSpaces.map(sp => (
                              <div key={sp._id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                                <div className="p-5">
                                  <div className="flex gap-4">
                                    <div className="w-28 h-28 rounded-2xl bg-slate-100 overflow-hidden shrink-0 relative">
                                      <img
                                        src={getImageUrl ? getImageUrl(sp.image || (sp.images && sp.images[0])) : (sp.image || '')}
                                        alt={sp.title || sp.address}
                                        className="w-full h-full object-cover"
                                        onError={(e) => { e.target.style.display = 'none'; }}
                                      />
                                      {sp.hasEvCharger && (
                                        <span className="absolute bottom-1.5 left-1.5 bg-emerald-600 text-white text-[8px] font-black px-1.5 py-0.5 rounded shadow">
                                          ⚡ EV
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-start justify-between gap-2">
                                        <h5 className="font-extrabold text-slate-900 text-sm truncate">{sp.title || sp.address}</h5>
                                        <span className="text-rose-500 font-black text-sm whitespace-nowrap">₹{sp.pricePerHour || 50}/hr</span>
                                      </div>
                                      <p className="text-slate-500 text-xs mt-1 line-clamp-2">{sp.address}</p>
                                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                                          Capacity: {sp.totalSlots || 1} slots
                                        </span>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700">
                                          Available: {sp.availableSlots ?? sp.totalSlots}
                                        </span>
                                        <StatusBadge status={sp.status} />
                                      </div>
                                    </div>
                                  </div>

                                  {/* Vehicle compatibility badges */}
                                  {sp.suitableVehicles && sp.suitableVehicles.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-3 pt-3 border-t border-slate-100">
                                      {sp.suitableVehicles.map((v, i) => (
                                        <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold uppercase">
                                          {v}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    {sp.locationLink && (
                                      <a
                                        href={sp.locationLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                                      >
                                        <MapPin className="h-3 w-3" /> Map
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSpaceActive(sp._id, sp.isActive !== false)}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                        sp.isActive !== false
                                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                      }`}
                                    >
                                      {sp.isActive !== false ? 'Set Offline' : 'Set Live'}
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSpace(sp._id, sp.title || sp.address)}
                                    className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 shadow-sm"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete Spot
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // DIRECTORY LIST VIEW FOR SPACE OWNERS
                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header Banner */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          <UserCheck className="h-6 w-6 text-amber-500" />
                          Space Owners (Hosts) Directory
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Driveway providers, residential and commercial parking lot hosts.
                        </p>
                      </div>

                      {/* Stat summary pills */}
                      <div className="flex items-center gap-3">
                        <div className="px-3.5 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                          Total Owners: {ownerUsers.length}
                        </div>
                        <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                          Verified: {ownerUsers.filter(o => o.status === 'verified').length}
                        </div>
                        {ownerUsers.some(o => o.status === 'pending') && (
                          <div className="px-3.5 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold animate-pulse">
                            Pending: {ownerUsers.filter(o => o.status === 'pending').length}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative max-w-md">
                      <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search space owners by name, email, phone, ID..."
                        value={usersSearch}
                        onChange={e => setUsersSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 shadow-sm"
                      />
                    </div>

                    {/* Owners Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredOwners.length === 0 ? (
                        <div className="col-span-full bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 font-bold">
                          No space owners found matching search.
                        </div>
                      ) : (
                        filteredOwners.map(owner => {
                          const ownerSpaces = spaces.filter(s => (s.ownerId?._id || s.ownerId) === owner._id);
                          const osSummary = ownerSummaries.find(os => os.ownerId === owner._id);

                          return (
                            <div key={owner._id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                              <div>
                                <div className="flex items-start justify-between gap-3 mb-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 font-black text-lg flex items-center justify-center border border-amber-200 shrink-0">
                                      {owner.name?.charAt(0)?.toUpperCase() || 'H'}
                                    </div>
                                    <div>
                                      <h4 className="font-extrabold text-slate-900 text-base leading-tight">{owner.name}</h4>
                                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                        ID: {owner.uniqueId || 'SO000000'}
                                      </span>
                                    </div>
                                  </div>
                                  <StatusBadge status={owner.status} />
                                </div>

                                <div className="space-y-1.5 text-xs text-slate-600 mt-4 pt-3 border-t border-slate-100">
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Email:</span>
                                    <span className="font-medium text-slate-800 truncate max-w-[180px]">{owner.email}</span>
                                  </p>
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Phone:</span>
                                    <span className="font-mono font-bold text-slate-800">{owner.contact || 'Not provided'}</span>
                                  </p>
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Listed Spots:</span>
                                    <span className="font-black text-indigo-600">{ownerSpaces.length} spots</span>
                                  </p>
                                  {osSummary && (
                                    <p className="flex items-center justify-between">
                                      <span className="text-slate-400">Pending Payout:</span>
                                      <span className="font-black text-amber-600">₹{osSummary.walletBalance !== undefined ? osSummary.walletBalance : (osSummary.owedAmount || 0)}</span>
                                    </p>
                                  )}
                                </div>

                                {/* Spaces Preview Badge List */}
                                {ownerSpaces.length > 0 && (
                                  <div className="mt-4 pt-3 border-t border-slate-100">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Listed Parking Spots:</p>
                                    <div className="flex flex-wrap gap-1.5">
                                      {ownerSpaces.slice(0, 3).map(sp => (
                                        <span key={sp._id} className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[10px] font-bold truncate max-w-[160px]">
                                          🅿️ {sp.title || sp.address} ({sp.totalSlots} slots)
                                        </span>
                                      ))}
                                      {ownerSpaces.length > 3 && (
                                        <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500 text-[10px] font-bold">
                                          +{ownerSpaces.length - 3} more
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => setSelectedOwnerForDetail(owner)}
                                    className="flex-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                                  >
                                    <MapPin className="h-3.5 w-3.5" /> View Details & Spots
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteUser(owner._id, owner.name)}
                                    className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl transition-colors"
                                    title="Delete Owner Account"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </div>

                                {owner.status === 'pending' && (
                                  <div className="flex items-center gap-2 pt-1">
                                    <button
                                      type="button"
                                      onClick={() => handleUserVerify(owner._id, 'verified')}
                                      className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-1.5 rounded-xl text-xs transition-colors"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleUserVerify(owner._id, 'rejected')}
                                      className="flex-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold py-1.5 rounded-xl text-xs transition-colors"
                                    >
                                      Reject
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* ── VIEW: VEHICLE STORAGE LAND OWNERS DIRECTORY & DETAILS (REMOVED) ───────── */}
              {false && currentView === 'storage-owners' && (() => {
                const storageOwners = users.filter(u => u.role === 'owner' && (u.accountCategory === 'vehicle_storage_owner' || (u.landAcres && u.landAcres > 0)));
                const filteredStorageOwners = storageOwners.filter(o => {
                  if (!usersSearch) return true;
                  const q = usersSearch.toLowerCase();
                  return (
                    (o.name && o.name.toLowerCase().includes(q)) ||
                    (o.email && o.email.toLowerCase().includes(q)) ||
                    (o.contact && o.contact.toLowerCase().includes(q)) ||
                    (o.uniqueId && o.uniqueId.toLowerCase().includes(q)) ||
                    (o.organizationName && o.organizationName.toLowerCase().includes(q))
                  );
                });

                // DETAIL VIEW FOR SELECTED STORAGE LAND OWNER
                if (selectedStorageOwnerForDetail) {
                  const owner = selectedStorageOwnerForDetail;
                  const ownerSpaces = spaces.filter(s => (s.ownerId?._id || s.ownerId) === owner._id);
                  const osSummary = ownerSummaries.find(os => os.ownerId === owner._id);

                  return (
                    <div className="space-y-6 animate-fadeIn">
                      {/* Back button and quick actions */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => setSelectedStorageOwnerForDetail(null)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                        >
                          ← Back to All Storage Land Owners
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(owner._id, owner.name)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors shadow-sm"
                          >
                            <Trash2 className="h-4 w-4" /> Delete Land Owner Account
                          </button>
                        </div>
                      </div>

                      {/* Storage Owner Profile Banner Card */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-800 font-black text-2xl flex items-center justify-center border border-emerald-200 shrink-0">
                              🚜
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <h3 className="font-black text-slate-900 text-xl">{owner.name}</h3>
                                <StatusBadge status={owner.status} />
                                <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  ID: {owner.uniqueId || 'SO000000'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                Vehicle Storage Land Owner • {owner.organizationName || 'Private Land Facility'} • Member since {new Date(owner.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {owner.status === 'pending' && (
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => { handleUserVerify(owner._id, 'verified'); setSelectedStorageOwnerForDetail(prev => ({ ...prev, status: 'verified' })); }}
                                  className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1.5 rounded-xl text-xs"
                                >
                                  Approve Facility
                                </button>
                                <button
                                  type="button"
                                  onClick={() => { handleUserVerify(owner._id, 'rejected'); setSelectedStorageOwnerForDetail(prev => ({ ...prev, status: 'rejected' })); }}
                                  className="bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 font-bold px-3 py-1.5 rounded-xl text-xs"
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setPayoutOwnerId(owner._id);
                                const pendingVal = osSummary?.walletBalance !== undefined ? osSummary.walletBalance : (osSummary ? osSummary.owedAmount : (owner.walletBalance || 0));
                                setPayoutAmount(pendingVal.toString());
                              }}
                              className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm"
                            >
                              <DollarSign className="h-4 w-4" /> Payout / Ledger
                            </button>
                          </div>
                        </div>

                        {/* Land & Storage Yard Specifics */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 text-xs">
                          <div className="bg-emerald-50/60 p-3.5 rounded-2xl border border-emerald-100">
                            <span className="text-emerald-700 block font-semibold mb-1">Land Area (Acres)</span>
                            <span className="font-black text-emerald-950 text-base">{owner.landAcres ? `${owner.landAcres} Acres` : 'Specified in Listings'}</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Fencing & Boundary</span>
                            <span className="font-bold text-slate-900">{owner.fencingType || 'Standard Security Fencing'}</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">24/7 Security Guards</span>
                            <span className="font-bold text-slate-900">{owner.hasSecurityGuards ? '✅ On-site Guards' : '❌ Automated / Self-lock'}</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Active Storage Yards</span>
                            <span className="font-black text-emerald-600 text-base">{ownerSpaces.length} Listed Yards</span>
                          </div>
                        </div>

                        {/* Contact & Settlement Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 text-xs">
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Direct Contact</span>
                            <p className="font-bold text-slate-900">{owner.contact || 'No phone'} • <span className="font-normal text-slate-600">{owner.email}</span></p>
                          </div>
                          <div className="bg-amber-50/50 p-3.5 rounded-2xl border border-amber-100">
                            <span className="text-amber-800 block font-semibold mb-1">Bank Settlement Account</span>
                            <p className="font-bold text-slate-900">
                              {owner.bankAccountDetails?.bankName || 'Bank on file'}: {owner.bankAccountDetails?.accountNumber || 'Pending'} ({owner.bankAccountDetails?.ifscCode || 'IFSC'})
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Listed Storage Yards for this Land Owner */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-emerald-500" />
                            Vehicle Storage Listed Yards & Spots by {owner.name} ({ownerSpaces.length})
                          </h4>
                        </div>

                        {ownerSpaces.length === 0 ? (
                          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 font-bold shadow-sm">
                            <MapPin className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                            No vehicle storage yards listed yet by this land owner.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {ownerSpaces.map(sp => (
                              <div key={sp._id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                                <div className="p-5">
                                  <div className="flex gap-4">
                                    <div className="w-28 h-28 rounded-2xl bg-slate-100 overflow-hidden shrink-0 relative">
                                      <img
                                        src={getImageUrl ? getImageUrl(sp.image || (sp.images && sp.images[0])) : (sp.image || '')}
                                        alt={sp.title || sp.address}
                                        className="w-full h-full object-cover"
                                        onError={(e) => { e.target.style.display = 'none'; }}
                                      />
                                      <span className="absolute top-1.5 left-1.5 bg-black/70 backdrop-blur-md text-white text-[8px] font-black px-1.5 py-0.5 rounded">
                                        🚜 YARD
                                      </span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                      <div className="flex items-start justify-between gap-2">
                                        <h5 className="font-extrabold text-slate-900 text-sm truncate">{sp.title || sp.address}</h5>
                                        <span className="text-emerald-600 font-black text-sm whitespace-nowrap">₹{sp.pricePerHour || 50}/hr</span>
                                      </div>
                                      <p className="text-slate-500 text-xs mt-1 line-clamp-2">{sp.address}</p>
                                      <div className="flex items-center gap-2 mt-2 flex-wrap">
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-800">
                                          Capacity: {sp.totalSlots || 10} spots
                                        </span>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                                          Available: {sp.availableSlots ?? sp.totalSlots}
                                        </span>
                                        <StatusBadge status={sp.status} />
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-2">
                                    {sp.locationLink && (
                                      <a
                                        href={sp.locationLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="px-2.5 py-1 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                                      >
                                        <MapPin className="h-3 w-3" /> Map
                                      </a>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSpaceActive(sp._id, sp.isActive !== false)}
                                      className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                                        sp.isActive !== false
                                          ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                                          : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                      }`}
                                    >
                                      {sp.isActive !== false ? 'Set Offline' : 'Set Live'}
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSpace(sp._id, sp.title || sp.address)}
                                    className="px-3 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1 shadow-sm"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" /> Delete Yard
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // DIRECTORY LIST VIEW FOR STORAGE LAND OWNERS
                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header Banner */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          <MapPin className="h-6 w-6 text-emerald-500" />
                          Vehicle Storage Land Owners Directory
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Open land, yard, warehouse, and commercial vehicle storage facility providers.
                        </p>
                      </div>

                      {/* Stat summary pills */}
                      <div className="flex items-center gap-3">
                        <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                          Total Land Owners: {storageOwners.length}
                        </div>
                        <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 text-xs font-bold">
                          Verified: {storageOwners.filter(o => o.status === 'verified').length}
                        </div>
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative max-w-md">
                      <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search storage land owners by name, phone, acres, facility..."
                        value={usersSearch}
                        onChange={e => setUsersSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-emerald-500 shadow-sm"
                      />
                    </div>

                    {/* Storage Land Owners Cards Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                      {filteredStorageOwners.length === 0 ? (
                        <div className="col-span-full bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 font-bold">
                          No vehicle storage land owners found matching search.
                        </div>
                      ) : (
                        filteredStorageOwners.map(owner => {
                          const ownerSpaces = spaces.filter(s => (s.ownerId?._id || s.ownerId) === owner._id);

                          return (
                            <div key={owner._id} className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
                              <div>
                                <div className="flex items-start justify-between gap-3 mb-3">
                                  <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-800 font-black text-lg flex items-center justify-center border border-emerald-200 shrink-0">
                                      🚜
                                    </div>
                                    <div>
                                      <h4 className="font-extrabold text-slate-900 text-base leading-tight">{owner.name}</h4>
                                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                        ID: {owner.uniqueId || 'SO000000'}
                                      </span>
                                    </div>
                                  </div>
                                  <StatusBadge status={owner.status} />
                                </div>

                                <div className="space-y-1.5 text-xs text-slate-600 mt-4 pt-3 border-t border-slate-100">
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Land Area:</span>
                                    <span className="font-black text-emerald-700">{owner.landAcres ? `${owner.landAcres} Acres` : 'Yard Listed'}</span>
                                  </p>
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Security:</span>
                                    <span className="font-medium text-slate-800">{owner.hasSecurityGuards ? '✅ 24/7 Guarded' : 'Fenced Plot'}</span>
                                  </p>
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Phone:</span>
                                    <span className="font-mono font-bold text-slate-800">{owner.contact || 'Not provided'}</span>
                                  </p>
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Email:</span>
                                    <span className="font-medium text-slate-800 truncate max-w-[180px]">{owner.email}</span>
                                  </p>
                                  <p className="flex items-center justify-between">
                                    <span className="text-slate-400">Storage Yards:</span>
                                    <span className="font-black text-indigo-600">{ownerSpaces.length} Listed Yards</span>
                                  </p>
                                </div>
                              </div>

                              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setSelectedStorageOwnerForDetail(owner)}
                                  className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 font-bold py-2 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                                >
                                  <MapPin className="h-3.5 w-3.5" /> View Details & Yards
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUser(owner._id, owner.name)}
                                  className="p-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl transition-colors"
                                  title="Delete Land Owner Account"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* ── VIEW: PARKING SEEKERS (COMMUTERS) DIRECTORY & DETAILS ─────────── */}
              {currentView === 'seekers' && (() => {
                const seekerUsers = users.filter(u => u.role === 'seeker');
                const filteredSeekers = seekerUsers.filter(s => {
                  if (!usersSearch) return true;
                  const q = usersSearch.toLowerCase();
                  return (
                    (s.name && s.name.toLowerCase().includes(q)) ||
                    (s.email && s.email.toLowerCase().includes(q)) ||
                    (s.contact && s.contact.toLowerCase().includes(q)) ||
                    (s.uniqueId && s.uniqueId.toLowerCase().includes(q))
                  );
                });

                // DETAIL VIEW FOR SELECTED SEEKER
                if (selectedSeekerForDetail) {
                  const seeker = selectedSeekerForDetail;
                  const seekerBookings = bookings.filter(b => (b.seekerId?._id || b.seekerId) === seeker._id);

                  return (
                    <div className="space-y-6 animate-fadeIn">
                      {/* Back button and quick actions */}
                      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                        <button
                          type="button"
                          onClick={() => setSelectedSeekerForDetail(null)}
                          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors shadow-sm"
                        >
                          ← Back to All Parking Seekers
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(seeker._id, seeker.name)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-colors shadow-sm"
                          >
                            <Trash2 className="h-4 w-4" /> Delete Seeker Account
                          </button>
                        </div>
                      </div>

                      {/* Seeker Profile Banner Card */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-800 font-black text-2xl flex items-center justify-center border border-blue-200 shrink-0">
                              {seeker.name?.charAt(0)?.toUpperCase() || 'D'}
                            </div>
                            <div>
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <h3 className="font-black text-slate-900 text-xl">{seeker.name}</h3>
                                <StatusBadge status={seeker.status} />
                                <span className="px-2.5 py-0.5 rounded text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                  ID: {seeker.uniqueId || 'PS000000'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-500 mt-1">
                                Parking Seeker & Commuter • Member since {new Date(seeker.createdAt || Date.now()).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="px-4 py-2 bg-emerald-50 border border-emerald-200 rounded-2xl text-right">
                              <span className="text-[10px] text-emerald-600 font-bold uppercase block">Wallet Balance</span>
                              <span className="font-black text-emerald-700 text-lg">₹{seeker.walletBalance || 0}</span>
                            </div>
                          </div>
                        </div>

                        {/* Detailed Profile Grid */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6 pt-6 border-t border-slate-100 text-xs">
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Email Address</span>
                            <span className="font-bold text-slate-900 break-all">{seeker.email}</span>
                            <span className="block mt-1 text-[10px] text-emerald-600 font-bold">
                              {seeker.isEmailVerified ? '✓ Email Verified' : 'OTP Pending'}
                            </span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Contact Phone</span>
                            <span className="font-mono font-bold text-slate-900">{seeker.contact || 'Not provided'}</span>
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Driving License</span>
                            <span className="font-mono font-bold text-slate-900">{seeker.driverLicenseNumber || 'On Record'}</span>
                            {seeker.driverLicenseImage && (
                              <a href={seeker.driverLicenseImage} target="_blank" rel="noopener noreferrer" className="block text-[10px] text-blue-600 font-bold hover:underline mt-1">
                                View License Photo ↗
                              </a>
                            )}
                          </div>
                          <div className="bg-slate-50 p-3.5 rounded-2xl">
                            <span className="text-slate-400 block font-semibold mb-1">Total Parking Bookings</span>
                            <span className="font-black text-blue-600 text-sm">{seekerBookings.length} Trips Completed</span>
                          </div>
                        </div>

                        {/* Registered Vehicles */}
                        {seeker.vehicles && seeker.vehicles.length > 0 && (
                          <div className="mt-4 pt-4 border-t border-slate-100">
                            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-2">Registered Vehicles:</span>
                            <div className="flex flex-wrap gap-2">
                              {seeker.vehicles.map((v, i) => (
                                <div key={i} className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs flex items-center gap-2">
                                  <Car className="h-3.5 w-3.5 text-blue-600" />
                                  <span className="font-mono font-bold text-slate-800">{v.plateNumber || v.vehicleNumber}</span>
                                  <span className="text-slate-500 uppercase text-[10px]">({v.vehicleType || 'Car'})</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Seeker Booking Trips History */}
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h4 className="font-extrabold text-slate-800 text-base flex items-center gap-2">
                            <ClipboardList className="h-5 w-5 text-blue-500" />
                            Parking Trips & Bookings by {seeker.name} ({seekerBookings.length})
                          </h4>
                        </div>

                        {seekerBookings.length === 0 ? (
                          <div className="bg-white border border-slate-200 rounded-3xl p-12 text-center text-slate-400 font-bold shadow-sm">
                            <Car className="h-8 w-8 mx-auto mb-2 text-slate-300" />
                            No parking trips booked yet by this commuter.
                          </div>
                        ) : (
                          <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm text-left">
                                <thead className="bg-slate-50 text-slate-400 text-xs uppercase font-semibold">
                                  <tr>
                                    <th className="px-6 py-3.5">Parking Spot</th>
                                    <th className="px-6 py-3.5">Slot ID</th>
                                    <th className="px-6 py-3.5">Vehicle</th>
                                    <th className="px-6 py-3.5">Timing</th>
                                    <th className="px-6 py-3.5">Amount</th>
                                    <th className="px-6 py-3.5">Payment</th>
                                    <th className="px-6 py-3.5">Trip Status</th>
                                    <th className="px-6 py-3.5 text-right">Invoice</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-medium text-xs">
                                  {seekerBookings.map(b => (
                                    <tr key={b._id} className="hover:bg-slate-50 transition-colors">
                                      <td className="px-6 py-4">
                                        <p className="font-bold text-slate-900">{b.spaceId?.title || b.spaceId?.address || 'Parking Location'}</p>
                                        <p className="text-[10px] text-slate-400 truncate max-w-xs">{b.spaceId?.address || 'Hyderabad'}</p>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">
                                          {b.slotId || 'A-1'}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4 font-mono font-bold text-slate-800">
                                        {b.vehicleNumber || b.vehiclePlate || 'TS09XX0000'}
                                      </td>
                                      <td className="px-6 py-4 text-slate-600">
                                        <div>{new Date(b.startTime || b.createdAt).toLocaleDateString()}</div>
                                        <div className="text-[10px] text-slate-400">
                                          {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                      </td>
                                      <td className="px-6 py-4 font-black text-slate-900">
                                        <div className="flex items-center gap-1.5 flex-wrap">
                                          <span>₹{Number(((b.totalAmount || 0) + (b.walletAmountUsed || 0)).toFixed(2))}</span>
                                          {(b.walletAmountUsed || 0) > 0 && (
                                            <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                              WALLET {b.totalAmount > 0 ? `(₹${b.walletAmountUsed})` : ''}
                                            </span>
                                          )}
                                        </div>
                                      </td>
                                      <td className="px-6 py-4">
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          b.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                                        }`}>
                                          {b.paymentStatus || 'paid'}
                                        </span>
                                      </td>
                                      <td className="px-6 py-4">
                                        <StatusBadge status={b.status} />
                                      </td>
                                      <td className="px-6 py-4 text-right">
                                        <button
                                          type="button"
                                          onClick={() => setViewingInvoiceId(b._id)}
                                          className="text-xs font-bold text-blue-600 hover:text-blue-800 hover:underline"
                                        >
                                          View Bill
                                        </button>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }

                // DIRECTORY LIST/TABLE VIEW FOR SEEKERS
                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header Banner */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          <Car className="h-6 w-6 text-blue-500" />
                          Parking Seekers (Drivers & Commuters) Directory
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Registered commuters and vehicle drivers finding parking across Hyderabad.
                        </p>
                      </div>

                      {/* Stat summary pills */}
                      <div className="flex items-center gap-3">
                        <div className="px-3.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-bold">
                          Total Commuters: {seekerUsers.length}
                        </div>
                        <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                          Verified: {seekerUsers.filter(s => s.status === 'verified').length}
                        </div>
                      </div>
                    </div>

                    {/* Search Bar */}
                    <div className="relative max-w-md">
                      <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Search seekers by name, email, phone, ID..."
                        value={usersSearch}
                        onChange={e => setUsersSearch(e.target.value)}
                        className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-blue-500 shadow-sm"
                      />
                    </div>

                    {/* Seekers Table */}
                    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50 text-slate-400 text-xs uppercase font-semibold">
                            <tr>
                              <th className="px-6 py-3.5">Commuter Name</th>
                              <th className="px-6 py-3.5">Unique ID</th>
                              <th className="px-6 py-3.5">Phone Contact</th>
                              <th className="px-6 py-3.5">Wallet Balance</th>
                              <th className="px-6 py-3.5">Total Bookings</th>
                              <th className="px-6 py-3.5">Profile Status</th>
                              <th className="px-6 py-3.5 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium">
                            {filteredSeekers.length === 0 ? (
                              <tr>
                                <td colSpan="7" className="text-center py-12 text-slate-400 font-bold">
                                  No parking seekers found matching search.
                                </td>
                              </tr>
                            ) : (
                              filteredSeekers.map(seeker => {
                                const seekerBookings = bookings.filter(b => (b.seekerId?._id || b.seekerId) === seeker._id);

                                return (
                                  <tr key={seeker._id} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-800 font-black flex items-center justify-center text-sm shrink-0 border border-blue-200">
                                          {seeker.name?.charAt(0)?.toUpperCase() || 'D'}
                                        </div>
                                        <div>
                                          <p className="font-bold text-slate-900">{seeker.name}</p>
                                          <p className="text-xs text-slate-400">{seeker.email}</p>
                                          {seeker.driverLicenseImage && (
                                            <a href={seeker.driverLicenseImage} target="_blank" rel="noopener noreferrer" className="text-[10px] text-blue-600 font-bold hover:underline mt-0.5 inline-block">
                                              View Driving License
                                            </a>
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                        {seeker.uniqueId || 'PS000000'}
                                      </span>
                                    </td>
                                    <td className="px-6 py-4 text-slate-600 text-xs font-mono">
                                      {seeker.contact || 'No phone'}
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="font-bold text-emerald-600 text-sm">
                                        ₹{seeker.walletBalance || 0}
                                      </span>
                                    </td>
                                    <td className="px-6 py-4">
                                      <span className="font-black text-slate-800 text-sm">
                                        {seekerBookings.length}
                                      </span>{' '}
                                      <span className="text-xs text-slate-400">trips</span>
                                    </td>
                                    <td className="px-6 py-4">
                                      <StatusBadge status={seeker.status} />
                                    </td>
                                    <td className="px-6 py-4 text-right">
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          type="button"
                                          onClick={() => setSelectedSeekerForDetail(seeker)}
                                          className="bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                                        >
                                          View Details
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleDeleteUser(seeker._id, seeker.name)}
                                          className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-lg transition-colors"
                                          title="Delete Seeker Account"
                                        >
                                          <Trash2 className="h-3.5 w-3.5" />
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ── VIEW: PARKING SPACES (ALL & PENDING) ─────────────────────── */}
              {currentView === 'spaces' && (() => {
                const filteredSpaces = spaces
                  .filter(sp => {
                    if (spacesTab === 'approved') return sp.status === 'approved' && sp.isActive !== false;
                    if (spacesTab === 'pending') return sp.status === 'pending';
                    if (spacesTab === 'inactive') return sp.isActive === false || sp.status === 'rejected';
                    return true;
                  })
                  .filter(sp => {
                    if (!spacesSearch) return true;
                    const q = spacesSearch.toLowerCase();
                    return (
                      (sp.title && sp.title.toLowerCase().includes(q)) ||
                      (sp.address && sp.address.toLowerCase().includes(q)) ||
                      (sp.city && sp.city.toLowerCase().includes(q)) ||
                      (sp.ownerId?.name && sp.ownerId.name.toLowerCase().includes(q)) ||
                      (sp.ownerId?.email && sp.ownerId.email.toLowerCase().includes(q))
                    );
                  });

                const totalSlotsCount = spaces.reduce((acc, s) => acc + (s.totalSlots || 0), 0);

                return (
                  <div className="space-y-6 animate-fadeIn">
                    {/* Header Banner */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          <MapPin className="h-6 w-6 text-indigo-500" />
                          Parking Spaces Directory & Approvals
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Inspect, verify, activate/disable, and monitor all active driveway and yard parking spots.
                        </p>
                      </div>

                      {/* Summary Metrics */}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700">
                          Total Spaces: <span className="text-indigo-600">{spaces.length}</span>
                        </div>
                        <div className="px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs font-bold text-emerald-700">
                          Active & Live: {spaces.filter(s => s.status === 'approved' && s.isActive !== false).length}
                        </div>
                        <div className="px-3 py-1.5 bg-blue-50 border border-blue-200 rounded-xl text-xs font-bold text-blue-700">
                          Total Slots: {totalSlotsCount}
                        </div>
                        {spaces.some(s => s.status === 'pending') && (
                          <div className="px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-xl text-xs font-bold text-amber-700 animate-pulse">
                            Needs Approval: {spaces.filter(s => s.status === 'pending').length}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Filter Tabs & Search */}
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl w-full sm:w-auto overflow-x-auto">
                        <button
                          type="button"
                          onClick={() => setSpacesTab('all')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            spacesTab === 'all'
                              ? 'bg-white text-indigo-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          All Spaces ({spaces.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpacesTab('approved')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            spacesTab === 'approved'
                              ? 'bg-white text-emerald-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Active / Live ({spaces.filter(s => s.status === 'approved' && s.isActive !== false).length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpacesTab('pending')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            spacesTab === 'pending'
                              ? 'bg-white text-amber-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Awaiting Approval ({spaces.filter(s => s.status === 'pending').length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setSpacesTab('inactive')}
                          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            spacesTab === 'inactive'
                              ? 'bg-white text-rose-700 shadow-sm font-black'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Offline ({spaces.filter(s => s.isActive === false || s.status === 'rejected').length})
                        </button>
                      </div>

                      <div className="relative w-full sm:w-72">
                        <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          placeholder="Search spot name, address, host..."
                          value={spacesSearch}
                          onChange={e => setSpacesSearch(e.target.value)}
                          className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-indigo-500 shadow-sm"
                        />
                      </div>
                    </div>

                    {/* Spaces Grid */}
                    {filteredSpaces.length === 0 ? (
                      <div className="bg-white border border-slate-200 rounded-3xl p-16 text-center shadow-sm">
                        <MapPin className="h-10 w-10 text-slate-300 mx-auto mb-3" />
                        <p className="text-slate-500 font-bold">No parking spaces found matching this filter.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                        {filteredSpaces.map(space => (
                          <div key={space._id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm flex flex-col sm:flex-row hover:shadow-md transition-shadow">
                            <div className="sm:w-48 h-48 sm:h-auto relative shrink-0 bg-slate-100">
                              <img
                                src={getImageUrl ? getImageUrl(space.image || (space.images && space.images[0])) : (space.image || '')}
                                alt={space.title || space.address}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.target.style.display = 'none'; }}
                              />
                              <span className="absolute top-3 left-3 bg-black/60 backdrop-blur-md text-white text-[10px] font-black px-2 py-0.5 rounded-full">
                                {space.city || 'Hyderabad'}
                              </span>
                              {space.hasEvCharger && (
                                <span className="absolute bottom-3 left-3 bg-emerald-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow">
                                  ⚡ EV Charging
                                </span>
                              )}
                            </div>

                            <div className="p-5 flex-1 flex flex-col justify-between">
                              <div>
                                <div className="flex justify-between items-start gap-2 mb-1.5">
                                  <h4 className="font-extrabold text-slate-900 text-base leading-snug">
                                    {space.title || space.address}
                                  </h4>
                                  <div className="text-right shrink-0">
                                    <span className="text-rose-500 font-black text-base">₹{space.pricePerHour || 50}</span>
                                    <span className="text-slate-400 text-[10px]">/hr</span>
                                  </div>
                                </div>

                                <p className="text-slate-500 text-xs line-clamp-2">{space.address}</p>

                                <div className="mt-3 pt-3 border-t border-slate-100 space-y-1 text-xs">
                                  <p className="text-slate-500">
                                    Host: <strong className="text-slate-800">{space.ownerId?.name || 'Host'}</strong> ({space.ownerId?.contact || space.ownerId?.email || 'Contact on file'})
                                  </p>
                                  <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-1">
                                    <span>Capacity: <strong className="text-slate-900">{space.totalSlots || 5} slots</strong></span>
                                    {space.availableSlots !== undefined && (
                                      <span className="text-emerald-600 font-bold">{space.availableSlots} available</span>
                                    )}
                                  </div>

                                  {/* Vehicle compatibility badges */}
                                  {space.suitableVehicles && space.suitableVehicles.length > 0 && (
                                    <div className="flex flex-wrap gap-1 mt-2">
                                      {space.suitableVehicles.map((v, i) => (
                                        <span key={i} className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[9px] font-bold uppercase">
                                          {v}
                                        </span>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <StatusBadge status={space.status} />
                                  <span className={`text-[10px] font-bold ${space.isActive !== false ? 'text-emerald-600' : 'text-slate-400'}`}>
                                    {space.isActive !== false ? '● Live' : '○ Offline'}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2">
                                  {space.locationLink && (
                                    <a
                                      href={space.locationLink}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1"
                                    >
                                      <MapPin className="h-3 w-3" /> Map
                                    </a>
                                  )}

                                  {space.status === 'pending' ? (
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        placeholder="Prefix (e.g. SPOT-)"
                                        value={slotPrefixes[space._id] || ''}
                                        onChange={e => setSlotPrefixes(p => ({ ...p, [space._id]: e.target.value }))}
                                        className="w-24 bg-slate-50 border border-slate-200 rounded-lg text-xs px-2 py-1"
                                      />
                                      <button
                                        onClick={() => handleSpaceApprove(space._id, 'approved')}
                                        className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold px-3 py-1 rounded-lg text-xs"
                                      >
                                        Approve
                                      </button>
                                      <button
                                        onClick={() => handleSpaceApprove(space._id, 'rejected')}
                                        className="bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100 font-bold px-3 py-1 rounded-lg text-xs"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() => handleToggleSpaceActive(space._id, space.isActive !== false)}
                                        className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                          space.isActive !== false
                                            ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                                            : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                        }`}
                                      >
                                        {space.isActive !== false ? 'Set Offline' : 'Set Live'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteSpace(space._id, space.title || space.address)}
                                        className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors border border-rose-200"
                                        title="Delete Parking Space"
                                      >
                                        <Trash2 className="h-4 w-4" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* ── VIEW: PLATFORM BOOKINGS ────────────────────────────────── */}
              {currentView === 'bookings' && (() => {
                const rate = commissionRate || 15;

                // 1. Build discrete financial transaction items from bookings
                const allTransactions = [];

                bookings.forEach(b => {
                  const grossAmount = Number(((b.totalAmount || 0) + (b.walletAmountUsed || 0)).toFixed(2));
                  const initialAdminFee = Number(((grossAmount * rate) / 100).toFixed(2));
                  const initialOwnerShare = Number((grossAmount - initialAdminFee).toFixed(2));
                  const isCancelled = b.status === 'cancelled';
                  const refundAmount = b.refundAmount !== undefined ? Number(b.refundAmount) : (isCancelled ? grossAmount : 0);

                  // Credit / Payment Transaction (the original booking payment)
                  if (grossAmount > 0 || b.paymentStatus === 'paid' || b.status !== 'pending') {
                    allTransactions.push({
                      _id: `${b._id}-pay`,
                      bookingId: b._id,
                      txType: 'payment',
                      booking: b,
                      seekerName: b.seekerName || 'Commuter',
                      seekerContact: b.seekerContact || '',
                      vehicleNumber: b.vehicleNumber || 'N/A',
                      spaceId: b.spaceId,
                      slotId: b.slotId,
                      hours: b.hours,
                      grossAmount: grossAmount,
                      adminFee: initialAdminFee,
                      adminRatePercent: rate,
                      ownerPayout: initialOwnerShare,
                      hostRatePercent: 100 - rate,
                      status: isCancelled ? 'paid' : b.status,
                      isCancelledOriginal: isCancelled,
                      date: b.createdAt || b.startTime,
                      isWalletPaid: (b.walletAmountUsed || 0) > 0,
                      walletAmountUsed: b.walletAmountUsed || 0,
                    });
                  }

                  // Debit / Refund Transaction (if booking was cancelled)
                  if (isCancelled) {
                    const retainedAdminFee = (b.adminCommission !== undefined && b.adminCommission !== null) ? Number(b.adminCommission) : 0;
                    const retainedOwnerShare = (b.ownerEarnings !== undefined && b.ownerEarnings !== null) ? Number(b.ownerEarnings) : 0;
                    const adminReversal = Math.max(0, Number((initialAdminFee - retainedAdminFee).toFixed(2)));
                    const ownerDebit = Math.max(0, Number((initialOwnerShare - retainedOwnerShare).toFixed(2)));

                    allTransactions.push({
                      _id: `${b._id}-refund`,
                      bookingId: b._id,
                      txType: 'refund',
                      booking: b,
                      seekerName: b.seekerName || 'Commuter',
                      seekerContact: b.seekerContact || '',
                      vehicleNumber: b.vehicleNumber || 'N/A',
                      spaceId: b.spaceId,
                      slotId: b.slotId,
                      hours: b.hours,
                      grossAmount: refundAmount > 0 ? -refundAmount : 0,
                      adminFee: adminReversal > 0 ? -adminReversal : 0,
                      adminRatePercent: rate,
                      ownerPayout: ownerDebit > 0 ? -ownerDebit : 0,
                      hostRatePercent: 100 - rate,
                      status: 'cancelled',
                      refundPolicyApplied: b.refundPolicyApplied,
                      refundStatus: b.refundStatus,
                      refundAmount: refundAmount,
                      date: b.cancellationDate || b.updatedAt || b.checkOutTime || b.createdAt,
                      isWalletPaid: false,
                    });
                  }
                });

                // Unique spaces for filter dropdown
                const uniqueSpaces = Array.from(new Map(bookings.filter(b => b.spaceId).map(b => [b.spaceId._id, b.spaceId])).values());

                // KPI Summaries based on overall bookings
                const totalGrossPaid = bookings.reduce((sum, b) => sum + ((b.totalAmount || 0) + (b.walletAmountUsed || 0)), 0);
                const totalAdminCommission = bookings.reduce((sum, b) => sum + (b.adminCommission || 0), 0);
                const totalHostPayout = bookings.reduce((sum, b) => sum + (b.ownerEarnings || 0), 0);
                const totalRefundsGiven = bookings.reduce((sum, b) => sum + (b.refundAmount || 0), 0);

                // Tab Counts
                const tabCounts = {
                  all: allTransactions.length,
                  active: allTransactions.filter(tx => tx.txType === 'payment' && !tx.isCancelledOriginal && (tx.status === 'paid' || tx.status === 'allotted')).length,
                  completed: allTransactions.filter(tx => tx.status === 'completed').length,
                  cancelled: allTransactions.filter(tx => tx.txType === 'refund' || tx.status === 'cancelled').length,
                };

                // Apply date, space, status, and search filters to transactions
                const filteredTransactions = allTransactions.filter(tx => {
                  const matchDate = filterDate ? new Date(tx.date).toISOString().split('T')[0] === filterDate : true;
                  const matchSpace = filterSpaceId ? tx.spaceId?._id === filterSpaceId : true;
                  const matchStatus = bookingStatusTab === 'all'
                    ? true
                    : bookingStatusTab === 'active'
                    ? (tx.txType === 'payment' && !tx.isCancelledOriginal && (tx.status === 'paid' || tx.status === 'allotted'))
                    : bookingStatusTab === 'completed'
                    ? tx.status === 'completed'
                    : bookingStatusTab === 'cancelled'
                    ? (tx.txType === 'refund' || tx.status === 'cancelled')
                    : true;

                  const searchLower = bookingSearchQuery.trim().toLowerCase();
                  const matchSearch = !searchLower
                    ? true
                    : (tx.seekerName && tx.seekerName.toLowerCase().includes(searchLower)) ||
                      (tx.vehicleNumber && tx.vehicleNumber.toLowerCase().includes(searchLower)) ||
                      (tx.seekerContact && tx.seekerContact.toLowerCase().includes(searchLower)) ||
                      (tx.slotId && tx.slotId.toLowerCase().includes(searchLower)) ||
                      (tx.spaceId?.address && tx.spaceId.address.toLowerCase().includes(searchLower)) ||
                      (tx.spaceId?.location && tx.spaceId.location.toLowerCase().includes(searchLower));

                  return matchDate && matchSpace && matchStatus && matchSearch;
                });

                // Sort descending by date; if same timestamp, show refund above payment
                filteredTransactions.sort((a, b) => {
                  const diff = new Date(b.date) - new Date(a.date);
                  if (diff !== 0) return diff;
                  if (a.txType === 'refund' && b.txType === 'payment') return -1;
                  if (a.txType === 'payment' && b.txType === 'refund') return 1;
                  return 0;
                });

                const hasActiveFilters = Boolean(filterDate || filterSpaceId || bookingSearchQuery || bookingStatusTab !== 'all');

                return (
                  <div className="space-y-6 animate-fadeIn">
                    
                    {/* KPI Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Total Seeker Paid */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Seeker Paid</p>
                          <h4 className="text-2xl font-black text-slate-900 mt-1">₹{totalGrossPaid.toLocaleString('en-IN')}</h4>
                          <p className="text-[11px] text-slate-400 mt-0.5">Gross fees across {bookings.length} bookings</p>
                        </div>
                        <div className="h-12 w-12 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center shrink-0">
                          <DollarSign className="h-6 w-6 text-amber-600" />
                        </div>
                      </div>

                      {/* Admin Commission Earned */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Admin Commission</p>
                          <h4 className="text-2xl font-black text-emerald-600 mt-1">₹{totalAdminCommission.toLocaleString('en-IN')}</h4>
                          <p className="text-[11px] text-emerald-600/80 font-semibold mt-0.5">Platform retained revenue</p>
                        </div>
                        <div className="h-12 w-12 rounded-2xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0">
                          <Percent className="h-6 w-6 text-emerald-600" />
                        </div>
                      </div>

                      {/* Host Payouts */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Space Owner Payouts</p>
                          <h4 className="text-2xl font-black text-indigo-600 mt-1">₹{totalHostPayout.toLocaleString('en-IN')}</h4>
                          <p className="text-[11px] text-indigo-600/80 font-semibold mt-0.5">Net host wallet earnings</p>
                        </div>
                        <div className="h-12 w-12 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                          <Landmark className="h-6 w-6 text-indigo-600" />
                        </div>
                      </div>

                      {/* Refunds Processed */}
                      <div className="bg-white border border-slate-200/80 rounded-3xl p-5 shadow-sm flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Refunds Processed</p>
                          <h4 className="text-2xl font-black text-rose-500 mt-1">₹{totalRefundsGiven.toLocaleString('en-IN')}</h4>
                          <p className="text-[11px] text-rose-400 font-semibold mt-0.5">Returned to commuter wallets</p>
                        </div>
                        <div className="h-12 w-12 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center shrink-0">
                          <TrendingUp className="h-6 w-6 text-rose-500 rotate-180" />
                        </div>
                      </div>
                    </div>

                    {/* Main Bookings Card */}
                    <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                      
                      {/* Top Header & Status Tabs */}
                      <div className="px-6 py-5 border-b border-slate-150 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between bg-white">
                        <div>
                          <h3 className="font-extrabold text-slate-800 text-lg">Platform Bookings Management</h3>
                          <p className="text-xs text-slate-400 mt-0.5">Live tracking of seeker payments, owner earnings, and admin commission splits.</p>
                        </div>

                        {/* Status Filter Tabs */}
                        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-2xl border border-slate-200/60">
                          <button
                            onClick={() => setBookingStatusTab('all')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              bookingStatusTab === 'all'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <span>All</span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                              bookingStatusTab === 'all' ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-600'
                            }`}>{tabCounts.all}</span>
                          </button>

                          <button
                            onClick={() => setBookingStatusTab('active')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              bookingStatusTab === 'active'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <span>Active / Paid</span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                              bookingStatusTab === 'active' ? 'bg-emerald-600 text-white' : 'bg-emerald-100 text-emerald-700'
                            }`}>{tabCounts.active}</span>
                          </button>

                          <button
                            onClick={() => setBookingStatusTab('completed')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              bookingStatusTab === 'completed'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <span>Completed</span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                              bookingStatusTab === 'completed' ? 'bg-indigo-600 text-white' : 'bg-indigo-100 text-indigo-700'
                            }`}>{tabCounts.completed}</span>
                          </button>

                          <button
                            onClick={() => setBookingStatusTab('cancelled')}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                              bookingStatusTab === 'cancelled'
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-500 hover:text-slate-900'
                            }`}
                          >
                            <span>Cancelled</span>
                            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                              bookingStatusTab === 'cancelled' ? 'bg-rose-600 text-white' : 'bg-rose-100 text-rose-700'
                            }`}>{tabCounts.cancelled}</span>
                          </button>
                        </div>
                      </div>

                      {/* Filter Search Controls Bar */}
                      <div className="px-6 py-4 bg-slate-50 border-b border-slate-150 flex flex-wrap gap-4 items-center justify-between">
                        <div className="flex flex-wrap gap-3 items-center flex-1">
                          {/* Search Input */}
                          <div className="relative min-w-[240px] flex-1 max-w-sm">
                            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              value={bookingSearchQuery}
                              onChange={e => setBookingSearchQuery(e.target.value)}
                              placeholder="Search commuter, plate, slot, location..."
                              className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 text-slate-700 placeholder:text-slate-400 font-medium"
                            />
                            {bookingSearchQuery && (
                              <button
                                onClick={() => setBookingSearchQuery('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>

                          {/* Filter by Date */}
                          <div className="flex items-center gap-2">
                            <Calendar className="h-4 w-4 text-slate-400 hidden sm:block" />
                            <input
                              type="date"
                              value={filterDate}
                              onChange={e => setFilterDate(e.target.value)}
                              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 cursor-pointer text-slate-700 font-medium"
                            />
                          </div>

                          {/* Filter by Parking Space */}
                          <div className="flex items-center gap-2">
                            <MapPin className="h-4 w-4 text-slate-400 hidden sm:block" />
                            <select
                              value={filterSpaceId}
                              onChange={e => setFilterSpaceId(e.target.value)}
                              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-amber-500 cursor-pointer text-slate-750 max-w-xs font-medium"
                            >
                              <option value="">All Parking Spaces</option>
                              {uniqueSpaces.map(sp => (
                                <option key={sp._id} value={sp._id}>{sp.address || sp.location || sp.title || 'Parking Space'}</option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Reset Filters & Count */}
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-bold text-slate-500 bg-white border border-slate-200 px-3 py-1.5 rounded-xl shrink-0">
                            Showing {filteredTransactions.length} of {allTransactions.length} transactions
                          </span>
                          {hasActiveFilters && (
                            <button
                              onClick={() => {
                                setFilterDate('');
                                setFilterSpaceId('');
                                setBookingSearchQuery('');
                                setBookingStatusTab('all');
                              }}
                              className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition flex items-center gap-1 shrink-0"
                            >
                              <X className="h-3.5 w-3.5" /> Reset All
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Bookings Table */}
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-slate-50/80 text-slate-400 text-[11px] uppercase tracking-wider border-b border-slate-100">
                            <tr>
                              <th className="px-6 py-3.5">Commuter Details</th>
                              <th className="px-6 py-3.5">Vehicle &amp; Parking Spot</th>
                              <th className="px-6 py-3.5">Slot</th>
                              <th className="px-6 py-3.5">Seeker Paid (Gross)</th>
                              <th className="px-6 py-3.5">Admin Commission</th>
                              <th className="px-6 py-3.5">Space Owner Payout</th>
                              <th className="px-6 py-3.5">Status</th>
                              <th className="px-6 py-3.5">Transaction Date</th>
                              <th className="px-6 py-3.5 text-right">Invoice</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                            {filteredTransactions.length === 0 ? (
                              <tr>
                                <td colSpan="9" className="text-center py-16 text-slate-400">
                                  <div className="flex flex-col items-center justify-center">
                                    <ClipboardList className="h-10 w-10 text-slate-300 mb-2" />
                                    <p className="font-bold text-slate-700 text-sm">No matching transactions found</p>
                                    <p className="text-xs text-slate-400 mt-1">Try adjusting your date, space, search keywords, or status tab.</p>
                                  </div>
                                </td>
                              </tr>
                            ) : filteredTransactions.map(tx => {
                              const isRefundTx = tx.txType === 'refund';

                              if (isRefundTx) {
                                return (
                                  <tr key={tx._id} className="bg-rose-50/25 hover:bg-rose-50/50 transition-colors border-l-4 border-l-rose-500">
                                    {/* Commuter */}
                                    <td className="px-6 py-4">
                                      <div className="flex items-center gap-3">
                                        <div className="h-9 w-9 rounded-full bg-rose-100 border border-rose-200 flex items-center justify-center text-xs font-black text-rose-700 shrink-0 shadow-xs">
                                          ↩
                                        </div>
                                        <div>
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <p className="font-bold text-slate-900 leading-tight">{tx.seekerName}</p>
                                            <span className="text-[10px] font-black uppercase tracking-wider text-rose-700 bg-rose-100 border border-rose-200 px-1.5 py-0.2 rounded-md">
                                              Refund
                                            </span>
                                          </div>
                                          <p className="text-[11px] text-slate-400 font-mono mt-0.5">{tx.seekerContact || 'No contact'}</p>
                                        </div>
                                      </div>
                                    </td>

                                    {/* Vehicle & Parking Space */}
                                    <td className="px-6 py-4">
                                      <div className="space-y-1">
                                        <span className="font-mono font-black text-slate-800 text-xs px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 uppercase inline-block">
                                          {tx.vehicleNumber}
                                        </span>
                                        <p className="font-bold text-slate-800 text-xs truncate max-w-[200px]" title={tx.spaceId?.address || 'Parking Spot'}>
                                          {tx.spaceId?.address || 'Address Deleted'}
                                        </p>
                                        <p className="text-[10px] text-slate-400 truncate max-w-[200px]">{tx.spaceId?.location || 'Location'}</p>
                                      </div>
                                    </td>

                                    {/* Slot */}
                                    <td className="px-6 py-4">
                                      {tx.slotId ? (
                                        <span className="bg-slate-100 text-slate-600 border border-slate-200 px-2.5 py-1 rounded-xl text-xs font-black font-mono shadow-xs">
                                          {tx.slotId}
                                        </span>
                                      ) : (
                                        <span className="text-amber-600 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-lg font-bold text-[11px]">
                                          Unallotted
                                        </span>
                                      )}
                                    </td>

                                    {/* Seeker Paid (Gross & Refund) */}
                                    <td className="px-6 py-4">
                                      <div>
                                        <div className="flex items-baseline gap-1.5 flex-wrap">
                                          <span className="text-sm font-black text-rose-600">
                                            {tx.grossAmount < 0 ? `-₹${Math.abs(tx.grossAmount)}` : '₹0'}
                                          </span>
                                          <span className="text-[10px] text-rose-500 font-bold uppercase">(Refund)</span>
                                        </div>
                                        <div className="mt-1">
                                          {tx.refundAmount > 0 ? (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 bg-rose-100/90 border border-rose-200 px-2 py-0.5 rounded-md">
                                              <span>₹{tx.refundAmount} to Wallet</span>
                                              {tx.refundPolicyApplied && <span className="text-rose-600">({tx.refundPolicyApplied})</span>}
                                            </span>
                                          ) : (
                                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                                              <span>No Refund (0%)</span>
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </td>

                                    {/* Admin Commission Reversal */}
                                    <td className="px-6 py-4">
                                      <div className="bg-rose-50 border border-rose-200/80 rounded-2xl px-3 py-2 inline-block min-w-[110px]">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-xs font-black text-rose-600">
                                            {tx.adminFee < 0 ? `-₹${Math.abs(tx.adminFee)}` : '₹0'}
                                          </span>
                                          <span className="text-[10px] font-black bg-rose-600 text-white px-1.5 py-0.2 rounded-md">
                                            -{tx.adminRatePercent}%
                                          </span>
                                        </div>
                                        <p className="text-[9px] font-bold text-rose-700/80 uppercase tracking-wider mt-0.5">Admin Reversal</p>
                                        <div className="mt-1 pt-1 border-t border-rose-200/60 flex items-center justify-between text-[10px]">
                                          <span className="text-slate-500 font-semibold">Retained:</span>
                                          <span className="font-mono font-black text-emerald-700">₹{(tx.booking?.adminCommission !== undefined ? Number(tx.booking.adminCommission) : 0).toFixed(2)}</span>
                                        </div>
                                      </div>
                                    </td>

                                    {/* Space Owner Debit */}
                                    <td className="px-6 py-4">
                                      <div className="bg-rose-50 border border-rose-200/80 rounded-2xl px-3 py-2 inline-block min-w-[120px]">
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-xs font-black text-rose-600">
                                            {tx.ownerPayout < 0 ? `-₹${Math.abs(tx.ownerPayout)}` : '₹0'}
                                          </span>
                                          <span className="text-[10px] font-black bg-rose-600 text-white px-1.5 py-0.2 rounded-md">
                                            -{tx.hostRatePercent}%
                                          </span>
                                        </div>
                                        <p className="text-[9px] font-bold text-rose-700/80 truncate max-w-[110px] mt-0.5" title={tx.spaceId?.ownerId?.name || 'Owner'}>
                                          {tx.spaceId?.ownerId?.name ? `Debit: ${tx.spaceId.ownerId.name}` : 'Owner Debit'}
                                        </p>
                                        <div className="mt-1 pt-1 border-t border-rose-200/60 flex items-center justify-between text-[10px]">
                                          <span className="text-slate-500 font-semibold">Retained:</span>
                                          <span className="font-mono font-black text-indigo-700">₹{(tx.booking?.ownerEarnings !== undefined ? Number(tx.booking.ownerEarnings) : 0).toFixed(2)}</span>
                                        </div>
                                      </div>
                                    </td>

                                    {/* Status */}
                                    <td className="px-6 py-4">
                                      <StatusBadge status="cancelled" />
                                    </td>

                                    {/* Transaction Date */}
                                    <td className="px-6 py-4">
                                      <p className="text-xs font-bold text-slate-700">
                                        {new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                      </p>
                                      <p className="text-[10px] text-slate-400 font-medium">
                                        {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                      </p>
                                    </td>

                                    {/* Action / Invoice */}
                                    <td className="px-6 py-4 text-right">
                                      <button
                                        onClick={() => setViewingInvoiceId(tx.bookingId)}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-rose-600 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200 px-3 py-1.5 rounded-xl transition shadow-xs active:scale-95 cursor-pointer"
                                      >
                                        <FileText className="h-3.5 w-3.5" />
                                        <span>Slip</span>
                                      </button>
                                    </td>
                                  </tr>
                                );
                              }

                              // Payment / Credit Row
                              return (
                                <tr key={tx._id} className="hover:bg-slate-50/80 transition-colors">
                                  {/* Commuter */}
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      <div className="h-9 w-9 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-xs font-black text-slate-700 shrink-0">
                                        {(tx.seekerName || 'U').charAt(0).toUpperCase()}
                                      </div>
                                      <div>
                                        <p className="font-bold text-slate-900 leading-tight">{tx.seekerName}</p>
                                        <p className="text-[11px] text-slate-400 font-mono mt-0.5">{tx.seekerContact || 'No contact'}</p>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Vehicle & Parking Space */}
                                  <td className="px-6 py-4">
                                    <div className="space-y-1">
                                      <span className="font-mono font-black text-slate-800 text-xs px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 uppercase inline-block">
                                        {tx.vehicleNumber}
                                      </span>
                                      <p className="font-bold text-slate-800 text-xs truncate max-w-[200px]" title={tx.spaceId?.address || 'Parking Spot'}>
                                        {tx.spaceId?.address || 'Address Deleted'}
                                      </p>
                                      <p className="text-[10px] text-slate-400 truncate max-w-[200px]">{tx.spaceId?.location || 'Location'}</p>
                                    </div>
                                  </td>

                                  {/* Slot */}
                                  <td className="px-6 py-4">
                                    {tx.slotId ? (
                                      <span className="bg-emerald-50 text-emerald-800 border border-emerald-200 px-2.5 py-1 rounded-xl text-xs font-black font-mono shadow-xs">
                                        {tx.slotId}
                                      </span>
                                    ) : (
                                      <span className="text-amber-600 bg-amber-50 border border-amber-200/60 px-2 py-0.5 rounded-lg font-bold text-[11px]">
                                        Unallotted
                                      </span>
                                    )}
                                  </td>

                                  {/* Seeker Paid (Gross & Duration) */}
                                  <td className="px-6 py-4">
                                    <div>
                                      <div className="flex items-baseline gap-1.5 flex-wrap">
                                        <span className="text-sm font-black text-slate-900">
                                          ₹{tx.grossAmount}
                                        </span>
                                        <span className="text-[11px] text-slate-400 font-medium">({tx.hours} hrs)</span>
                                      </div>

                                      {/* Wallet Payment Indicator Badge */}
                                      {tx.isWalletPaid && (
                                        <div className="mt-1">
                                          <span className="inline-flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-purple-50 text-purple-700 border border-purple-200 shadow-xs">
                                            <span>💳 WALLET</span>
                                            {tx.walletAmountUsed > 0 && <span className="font-semibold text-purple-600 text-[9px]">(₹{tx.walletAmountUsed})</span>}
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </td>

                                  {/* Admin Commission */}
                                  <td className="px-6 py-4">
                                    <div className="bg-emerald-50/80 border border-emerald-200/80 rounded-2xl px-3 py-2 inline-block min-w-[110px]">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-black text-emerald-700">₹{tx.adminFee}</span>
                                        <span className="text-[10px] font-black bg-emerald-600 text-white px-1.5 py-0.2 rounded-md">
                                          {tx.adminRatePercent}%
                                        </span>
                                      </div>
                                      <p className="text-[9px] font-bold text-emerald-800/70 uppercase tracking-wider mt-0.5">Admin Fee</p>
                                    </div>
                                  </td>

                                  {/* Space Owner Payout */}
                                  <td className="px-6 py-4">
                                    <div className="bg-indigo-50/80 border border-indigo-200/80 rounded-2xl px-3 py-2 inline-block min-w-[120px]">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-xs font-black text-indigo-700">₹{tx.ownerPayout}</span>
                                        <span className="text-[10px] font-black bg-indigo-600 text-white px-1.5 py-0.2 rounded-md">
                                          {tx.hostRatePercent}%
                                        </span>
                                      </div>
                                      <p className="text-[9px] font-bold text-indigo-800/70 truncate max-w-[110px] mt-0.5" title={tx.spaceId?.ownerId?.name || 'Owner'}>
                                        {tx.spaceId?.ownerId?.name ? `Host: ${tx.spaceId.ownerId.name}` : 'Host Share'}
                                      </p>
                                    </div>
                                  </td>

                                  {/* Status */}
                                  <td className="px-6 py-4">
                                    <StatusBadge status={tx.status} />
                                  </td>

                                  {/* Booking Date */}
                                  <td className="px-6 py-4">
                                    <p className="text-xs font-bold text-slate-700">
                                      {new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                                    </p>
                                    <p className="text-[10px] text-slate-400 font-medium">
                                      {new Date(tx.date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                  </td>

                                  {/* Action / Invoice */}
                                  <td className="px-6 py-4 text-right">
                                    {(tx.booking.paymentStatus === 'paid' || tx.booking.invoiceId || tx.grossAmount > 0) && (
                                      <button
                                        onClick={() => setViewingInvoiceId(tx.bookingId)}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-3 py-1.5 rounded-xl transition shadow-xs active:scale-95 cursor-pointer"
                                      >
                                        <FileText className="h-3.5 w-3.5" />
                                        <span>Invoice</span>
                                      </button>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* ── VIEW: REVENUE REPORTS ─────────────────────────────────── */}
              {currentView === 'revenue' && (
                <div className="space-y-6 animate-fadeIn">
                  
                  {/* Date Range Selector */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
                    <div className="text-left">
                      <h3 className="font-extrabold text-slate-800 text-base">Date-Filtered Revenue Report</h3>
                      <p className="text-xs text-slate-400 mt-0.5">Select a start and end date range to dynamically update platform earnings.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-slate-400 uppercase mb-1">From Date</span>
                        <input
                          type="date"
                          value={revenueStartDate}
                          onChange={(e) => setRevenueStartDate(e.target.value)}
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
                        />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-bold text-slate-400 uppercase mb-1">To Date</span>
                        <input
                          type="date"
                          value={revenueEndDate}
                          onChange={(e) => setRevenueEndDate(e.target.value)}
                          className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-emerald-500 cursor-pointer"
                        />
                      </div>
                      {(revenueStartDate || revenueEndDate) && (
                        <button
                          onClick={() => {
                            setRevenueStartDate('');
                            setRevenueEndDate('');
                          }}
                          className="mt-4 px-3 py-2 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold transition-all shadow-sm"
                        >
                          Clear Date Filters
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Summary Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-left">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Gross Transaction Volume</p>
                      <p className="text-3xl font-black text-slate-900 mt-2">
                        ₹{revenueReport ? revenueReport.summary.totalRevenue : (analytics?.finances?.totalRevenue || 0)}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Total payments processed by seekers</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm border-emerald-250 bg-emerald-50/10 text-left">
                      <p className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Admin Commission (10%)</p>
                      <p className="text-3xl font-black text-emerald-600 mt-2">
                        ₹{revenueReport ? revenueReport.summary.adminCommission : (analytics?.finances?.totalCommission || 0)}
                      </p>
                      <p className="text-xs text-emerald-500 mt-1">Net platform operating revenue</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm text-left">
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Host Share Generated ({100 - commissionRate}%)</p>
                      <p className="text-3xl font-black text-slate-800 mt-2">
                        ₹{revenueReport ? revenueReport.summary.ownerEarnings : (analytics?.finances?.totalOwnerPayout || 0)}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">Earned by driveway hosts</p>
                    </div>
                  </div>

                  {/* Owner Revenue & Payout Ledger */}
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                    <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between text-left">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg">Host Revenue &amp; Payout Ledger</h3>
                        <p className="text-xs text-slate-400 mt-0.5">Track total host earnings generated ({100 - commissionRate}%), payouts released, and pending balances owed.</p>
                      </div>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-400 text-xs uppercase border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3">Host / Owner</th>
                            <th className="px-6 py-3">Contact</th>
                            <th className="px-6 py-3">Generated Revenue ({100 - commissionRate}%)</th>
                            <th className="px-6 py-3">Paid by Admin</th>
                            <th className="px-6 py-3">Pending Balance</th>
                            <th className="px-6 py-3">Bank Info</th>
                            <th className="px-6 py-3">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                          {ownerSummaries.length === 0 ? (
                            <tr><td colSpan="6" className="text-center py-10 text-slate-400">No host accounts registered.</td></tr>
                          ) : ownerSummaries.map((os) => {
                            const pendingBal = os.walletBalance !== undefined ? os.walletBalance : os.owedAmount;
                            const genRevenue = os.walletBalance !== undefined && (os.walletBalance > 0 || os.paidAmount > 0)
                              ? Number(((os.walletBalance || 0) + (os.paidAmount || 0)).toFixed(2))
                              : os.totalEarnings;
                            return (
                              <tr key={os.ownerId} className="hover:bg-slate-50">
                                <td className="px-6 py-4">
                                  <p className="font-bold text-slate-900">{os.name}</p>
                                  <p className="text-[10px] text-slate-400">{os.email}</p>
                                </td>
                                <td className="px-6 py-4 text-xs text-slate-500">{os.contact}</td>
                                <td className="px-6 py-4 font-black text-slate-900">₹{genRevenue}</td>
                                <td className="px-6 py-4 font-semibold text-emerald-600">₹{os.paidAmount}</td>
                                <td className="px-6 py-4 font-black text-amber-600">₹{pendingBal}</td>
                                <td className="px-6 py-4 text-xs text-slate-500">
                                  {os.bankAccountDetails?.accountNumber ? (
                                    <div>
                                      <p className="font-bold text-slate-700">{os.bankAccountDetails.bankName}</p>
                                      <p className="font-mono">{os.bankAccountDetails.accountNumber}</p>
                                      <p className="font-mono text-[10px]">{os.bankAccountDetails.ifscCode}</p>
                                      <p className="text-[10px] uppercase">{os.bankAccountDetails.accountName}</p>
                                    </div>
                                  ) : (
                                    <span className="italic text-slate-400">Not provided</span>
                                  )}
                                </td>
                                <td className="px-6 py-4">
                                  <button
                                    onClick={() => {
                                      setPayoutOwnerId(os.ownerId);
                                      setPayoutAmount(pendingBal.toString());
                                    }}
                                    className="bg-slate-900 hover:bg-slate-800 text-white font-bold px-3 py-1.5 rounded-lg text-xs transition-colors"
                                  >
                                    Record Payout
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  {/* Transaction Records */}
                  <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                    <div className="px-6 py-5 border-b border-slate-100 text-left">
                      <h3 className="font-extrabold text-slate-800 text-lg">Detailed Transaction Records</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {revenueStartDate || revenueEndDate
                          ? 'Ledger records matching the selected date range filter.'
                          : 'Real-time ledger entries showing all processed seeker booking payments.'}
                      </p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-400 text-xs uppercase border-b border-slate-100">
                          <tr>
                            <th className="px-6 py-3">Reference ID</th>
                            <th className="px-6 py-3">Paid By (Commuter)</th>
                            <th className="px-6 py-3">Destination (Parking Space)</th>
                            <th className="px-6 py-3">Total Paid</th>
                            <th className="px-6 py-3">Admin Cut (10%)</th>
                            <th className="px-6 py-3">Host Share (90%)</th>
                            <th className="px-6 py-3">Transaction ID</th>
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3 text-right">Invoice</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium text-slate-700">
                          {(() => {
                            const txs = revenueReport ? revenueReport.records : bookings.filter((b) => b.status === 'paid' || b.status === 'completed');
                            if (txs.length === 0) {
                              return <tr><td colSpan="8" className="text-center py-10 text-slate-400">No payment transaction records found.</td></tr>;
                            }
                            return txs.map((b) => (
                              <tr key={b._id} className="hover:bg-slate-50">
                                <td className="px-6 py-4 font-mono text-xs text-slate-500 uppercase">{b._id.slice(-8)}</td>
                                <td className="px-6 py-4">
                                  <p className="font-bold text-slate-900">{b.seekerName}</p>
                                  <p className="text-[10px] text-slate-400">{b.seekerContact}</p>
                                </td>
                                <td className="px-6 py-4">
                                  <p className="font-bold text-slate-800 truncate max-w-[160px]">{b.spaceId?.address || 'Address Deleted'}</p>
                                  <p className="text-[10px] text-slate-400">{b.spaceId?.location || 'Location'}</p>
                                </td>
                                <td className="px-6 py-4 font-black text-slate-900">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span>₹{Number(((b.totalAmount || 0) + (b.walletAmountUsed || 0)).toFixed(2))}</span>
                                    {(b.walletAmountUsed || 0) > 0 && (
                                      <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">
                                        WALLET {b.totalAmount > 0 ? `(₹${b.walletAmountUsed})` : ''}
                                      </span>
                                    )}
                                  </div>
                                </td>
                                <td className="px-6 py-4 text-emerald-650 font-bold">₹{b.adminCommission !== undefined ? b.adminCommission : (((b.totalAmount || 0) + (b.walletAmountUsed || 0)) * 0.1).toFixed(2)}</td>
                                <td className="px-6 py-4 text-slate-650 font-bold">₹{b.ownerEarnings !== undefined ? b.ownerEarnings : (((b.totalAmount || 0) + (b.walletAmountUsed || 0)) * 0.9).toFixed(2)}</td>
                                <td className="px-6 py-4 font-mono text-[10px] text-slate-400 uppercase truncate max-w-[100px]">{b.transactionReference || ((b.walletAmountUsed || 0) > 0 && b.totalAmount === 0 ? 'wallet_balance' : 'simulated_cash')}</td>
                                <td className="px-6 py-4 text-slate-400 text-xs">{new Date(b.createdAt).toLocaleString()}</td>
                                <td className="px-6 py-4 text-right">
                                  <button onClick={() => setViewingInvoiceId(b._id)} className="text-blue-600 hover:underline font-bold text-xs bg-blue-50 px-3 py-1.5 rounded-lg border border-blue-100">
                                    View
                                  </button>
                                </td>
                              </tr>
                            ));
                          })()}
                        </tbody>
                      </table>
                    </div>
                  </div>

                </div>
              )}

              {/* ── VIEW: OWNER WITHDRAWALS & PAYOUTS ─────────────────── */}
              {currentView === 'payouts' && (
                <div className="space-y-6 animate-fadeIn">
                  {/* Top Stats & Quick Commission Card */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {/* Pending Requests Stat */}
                    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Payouts</p>
                        <h4 className="text-3xl font-black text-amber-500 mt-1">
                          {payoutRequests.filter(p => p.status === 'pending').length}
                        </h4>
                        <p className="text-xs font-semibold text-slate-500 mt-1">
                          Totaling ₹{payoutRequests.filter(p => p.status === 'pending').reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="h-14 w-14 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center">
                        <DollarSign className="h-7 w-7 text-amber-500" />
                      </div>
                    </div>

                    {/* Cleared Payouts Stat */}
                    <div className="bg-white border border-slate-200/80 rounded-3xl p-6 shadow-sm flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Cleared Payouts</p>
                        <h4 className="text-3xl font-black text-emerald-600 mt-1">
                          {payoutRequests.filter(p => p.status === 'approved').length}
                        </h4>
                        <p className="text-xs font-semibold text-slate-500 mt-1">
                          Totaling ₹{payoutRequests.filter(p => p.status === 'approved').reduce((sum, p) => sum + (p.amount || 0), 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="h-14 w-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                        <CheckCircle className="h-7 w-7 text-emerald-600" />
                      </div>
                    </div>

                    {/* Financial Rules Card with link to Settings */}
                    <div className="bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 text-white rounded-3xl p-6 shadow-md border border-slate-800 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                            <Percent className="h-3.5 w-3.5" /> Platform Fee &amp; Limits
                          </span>
                          <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/30 text-indigo-300 font-extrabold border border-indigo-400/30">
                            Fee: {commissionRate}% | Min: ₹{Number(minWithdrawalAmount).toLocaleString('en-IN')}
                          </span>
                        </div>
                        <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                          Commission is debited from each seeker booking. Minimum withdrawal determines host payout eligibility.
                        </p>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-800">
                        <button
                          type="button"
                          onClick={() => navigate('/admin/settings')}
                          className="w-full py-2 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-black rounded-xl transition shadow flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Settings className="h-3.5 w-3.5" /> Manage in Platform Settings →
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Main Payout Requests Container */}
                  <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-sm">
                    {/* Header & Tabs */}
                    <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <h3 className="font-extrabold text-slate-800 text-lg flex items-center gap-2">
                          Owner Withdrawal Requests
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Review payout requests from Space Hosts and Vehicle Storage Land Owners. Approve with UTR &amp; receipt proof screenshot.
                        </p>
                      </div>

                      {/* Filter Tabs */}
                      <div className="flex bg-slate-100 p-1 rounded-2xl gap-1 shrink-0 self-start sm:self-auto">
                        {[
                          { id: 'all', label: `All (${payoutRequests.length})` },
                          { id: 'pending', label: `Pending (${payoutRequests.filter(p => p.status === 'pending').length})` },
                          { id: 'approved', label: `Approved (${payoutRequests.filter(p => p.status === 'approved').length})` },
                          { id: 'rejected', label: `Rejected (${payoutRequests.filter(p => p.status === 'rejected').length})` },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            onClick={() => setPayoutsFilter(tab.id)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition-all ${
                              payoutsFilter === tab.id
                                ? 'bg-white text-slate-900 shadow-sm'
                                : 'text-slate-500 hover:text-slate-800'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Table View */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm border-collapse">
                        <thead>
                          <tr className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-black uppercase tracking-wider text-slate-400">
                            <th className="px-6 py-4">Owner / Host</th>
                            <th className="px-6 py-4">Amount</th>
                            <th className="px-6 py-4">Payout Method</th>
                            <th className="px-6 py-4">Transfer Details</th>
                            <th className="px-6 py-4">Date Requested</th>
                            <th className="px-6 py-4">Status</th>
                            <th className="px-6 py-4">Proof &amp; Ref</th>
                            <th className="px-6 py-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 font-medium">
                          {payoutRequests
                            .filter(p => payoutsFilter === 'all' || p.status === payoutsFilter)
                            .map((payout) => {
                              const owner = payout.ownerId || {};
                              const isPending = payout.status === 'pending';
                              const isApproved = payout.status === 'approved';
                              const isRejected = payout.status === 'rejected';

                              return (
                                <tr key={payout._id} className="hover:bg-slate-50/50 transition-colors">
                                  {/* Owner Column */}
                                  <td className="px-6 py-4">
                                    <div className="font-extrabold text-slate-800">
                                      {owner.name || 'Unknown Host'}
                                    </div>
                                    <div className="text-xs text-slate-400 font-normal">
                                      {owner.email || 'No email'} • {owner.phone || 'No phone'}
                                    </div>
                                    <div className="mt-1">
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200">
                                        Wallet: ₹{Number(owner.walletBalance || 0).toLocaleString('en-IN')}
                                      </span>
                                    </div>
                                  </td>

                                  {/* Amount */}
                                  <td className="px-6 py-4">
                                    <div className="text-base font-black text-slate-900">
                                      ₹{Number(payout.amount).toLocaleString('en-IN')}
                                    </div>
                                  </td>

                                  {/* Method */}
                                  <td className="px-6 py-4">
                                    {payout.payoutMethod === 'upi' ? (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-purple-50 text-purple-700 border border-purple-200">
                                        <Smartphone className="h-3.5 w-3.5 text-purple-600" /> UPI
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                                        <Landmark className="h-3.5 w-3.5 text-blue-600" /> Bank Transfer
                                      </span>
                                    )}
                                  </td>

                                  {/* Details */}
                                  <td className="px-6 py-4">
                                    {payout.payoutMethod === 'upi' ? (
                                      <div>
                                        <p className="text-[11px] text-slate-400 font-bold uppercase">UPI ID</p>
                                        <p className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded border border-slate-200 inline-block mt-0.5">
                                          {payout.payoutDetails?.upiId || 'Not provided'}
                                        </p>
                                      </div>
                                    ) : (
                                      <div className="text-xs space-y-0.5">
                                        <p><span className="text-slate-400 font-bold">A/C:</span> <span className="font-mono font-bold text-slate-800">{payout.payoutDetails?.accountNumber || '—'}</span></p>
                                        <p><span className="text-slate-400 font-bold">IFSC:</span> <span className="font-mono font-bold text-slate-800">{payout.payoutDetails?.ifscCode || '—'}</span></p>
                                        <p><span className="text-slate-400 font-bold">Name:</span> <span className="font-semibold text-slate-800">{payout.payoutDetails?.accountName || payout.payoutDetails?.accountHolderName || payout.ownerId?.name || '—'}</span></p>
                                        {payout.payoutDetails?.bankName && (
                                          <p><span className="text-slate-400 font-bold">Bank:</span> {payout.payoutDetails.bankName}</p>
                                        )}
                                      </div>
                                    )}
                                    {payout.ownerQrCodeImage && (
                                      <div className="mt-2">
                                        <button
                                          type="button"
                                          onClick={() => setViewingReceiptUrl(getImageUrl(payout.ownerQrCodeImage))}
                                          className="inline-flex items-center gap-1 text-[11px] font-bold text-purple-700 bg-purple-50 hover:bg-purple-100 px-2 py-0.5 rounded border border-purple-200 transition cursor-pointer"
                                        >
                                          <QrCode className="h-3 w-3 text-purple-600" />
                                          View Owner QR
                                        </button>
                                      </div>
                                    )}
                                  </td>

                                  {/* Date */}
                                  <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                                    {new Date(payout.createdAt).toLocaleDateString('en-IN', {
                                      day: 'numeric',
                                      month: 'short',
                                      year: 'numeric'
                                    })}
                                    <div className="text-[10px] text-slate-400">
                                      {new Date(payout.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </div>
                                  </td>

                                  {/* Status */}
                                  <td className="px-6 py-4">
                                    {isPending && (
                                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse"></span>
                                        Pending
                                      </span>
                                    )}
                                    {isApproved && (
                                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                        <CheckCircle className="h-3.5 w-3.5 text-emerald-600" />
                                        Approved
                                      </span>
                                    )}
                                    {isRejected && (
                                      <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 inline-flex items-center gap-1">
                                        <XCircle className="h-3.5 w-3.5 text-rose-600" />
                                        Rejected
                                      </span>
                                    )}
                                  </td>

                                  {/* Proof & Ref */}
                                  <td className="px-6 py-4">
                                    {isApproved && (
                                      <div className="space-y-1">
                                        {payout.transactionReference && (
                                          <div className="text-[11px] text-slate-600">
                                            <span className="text-slate-400 font-bold">UTR: </span>
                                            <span className="font-mono font-bold text-slate-800">{payout.transactionReference}</span>
                                          </div>
                                        )}
                                        {payout.adminReceiptImage ? (
                                          <button
                                            type="button"
                                            onClick={() => setViewingReceiptUrl(getImageUrl(payout.adminReceiptImage))}
                                            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200 cursor-pointer"
                                          >
                                            <Eye className="h-3 w-3" /> View Receipt
                                          </button>
                                        ) : (
                                          <span className="text-[10px] text-slate-400 italic">No receipt attached</span>
                                        )}
                                      </div>
                                    )}
                                    {isRejected && payout.adminNotes && (
                                      <p className="text-xs text-rose-600 italic max-w-xs truncate" title={payout.adminNotes}>
                                        "{payout.adminNotes}"
                                      </p>
                                    )}
                                    {isPending && (
                                      <span className="text-xs text-slate-400">—</span>
                                    )}
                                  </td>

                                  {/* Actions */}
                                  <td className="px-6 py-4 text-right whitespace-nowrap">
                                    {isPending ? (
                                      <div className="flex items-center justify-end gap-2">
                                        <button
                                          onClick={() => {
                                            setApprovingPayout(payout);
                                            setPayoutUtr('');
                                            setPayoutNotes('');
                                            setPayoutReceiptFile(null);
                                            setPayoutReceiptPreview('');
                                          }}
                                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-extrabold text-xs rounded-xl shadow-sm transition flex items-center gap-1.5"
                                        >
                                          <Check className="h-3.5 w-3.5" /> Approve &amp; Clear
                                        </button>
                                        <button
                                          onClick={() => handleRejectPayout(payout._id, owner.name || 'Owner', payout.amount)}
                                          className="px-2.5 py-1.5 bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-700 font-bold text-xs rounded-xl border border-rose-200 transition"
                                        >
                                          Reject
                                        </button>
                                      </div>
                                    ) : (
                                      <span className="text-xs font-semibold text-slate-400">Processed</span>
                                    )}
                                  </td>
                                </tr>
                              );
                            })}
                        </tbody>
                      </table>

                      {payoutRequests.filter(p => payoutsFilter === 'all' || p.status === payoutsFilter).length === 0 && (
                        <div className="text-center py-12">
                          <DollarSign className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                          <p className="text-slate-500 font-extrabold text-sm">No payout requests found.</p>
                          <p className="text-slate-400 text-xs mt-1">When space or land owners withdraw their wallet balance, requests will appear here.</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* ═════════════════════════════════════════════════════════════════ */}
              {/* ── VIEW: PLATFORM WALLET / TREASURY ──────────────────────────── */}
              {/* ═════════════════════════════════════════════════════════════════ */}
              {currentView === 'wallet' && (() => {
                // Compute all platform treasury transactions from bookings
                const treasuryTxs = [];
                let totalCredits = 0;
                let totalReversals = 0;

                bookings.forEach((b) => {
                  const grossAmount = Number(((b.totalAmount || 0) + (b.walletAmountUsed || 0)).toFixed(2));
                  const isCancelled = b.status === 'cancelled';
                  const isPaid = b.paymentStatus === 'paid' || b.status === 'paid' || b.status === 'checked_in' || b.status === 'completed' || isCancelled;

                  if (!isPaid && grossAmount <= 0) return;

                  const commPercent = commissionRate || 15;
                  const initialCommission = grossAmount > 0 ? Number(((grossAmount * commPercent) / 100).toFixed(2)) : 0;

                  const retainedCommission = (b.adminCommission !== undefined && b.adminCommission !== null && !isNaN(b.adminCommission))
                    ? Number(b.adminCommission)
                    : (isCancelled ? 0 : initialCommission);

                  // Credit event (when booking was confirmed/paid)
                  if (initialCommission > 0) {
                    totalCredits += initialCommission;
                    treasuryTxs.push({
                      id: `${b._id}-credit`,
                      bookingId: b._id,
                      bookingCode: b._id.toString().slice(-6).toUpperCase(),
                      type: 'credit',
                      title: `Platform Commission Credit (${commPercent}%)`,
                      commPercent,
                      grossAmount,
                      amount: initialCommission,
                      retainedAmount: initialCommission,
                      commuter: b.seekerName || b.seekerId?.name || 'Commuter',
                      spaceTitle: b.spaceId?.title || 'Parking Space',
                      ownerName: b.spaceId?.ownerId?.name || 'Host',
                      paymentMethod: b.walletAmountUsed > 0 && b.totalAmount === 0 ? 'Wallet' : (b.walletAmountUsed > 0 ? 'Split (Wallet + Razorpay)' : 'Razorpay'),
                      date: b.createdAt || b.startTime,
                      status: 'credited',
                    });
                  }

                  // Cancellation reversal event
                  if (isCancelled) {
                    const reversedAmount = Math.max(0, Number((initialCommission - retainedCommission).toFixed(2)));
                    const refundAmount = b.refundAmount !== undefined ? Number(b.refundAmount) : (grossAmount > 0 ? grossAmount : 0);
                    const refundPercent = grossAmount > 0 ? Math.round((refundAmount / grossAmount) * 100) : 0;
                    const refundPolicyLabel = b.refundPolicyApplied
                      ? b.refundPolicyApplied
                      : (b.refundStatus === 'partial_20' ? '20% Policy' : (b.refundStatus === 'full' ? '100% Policy' : (refundAmount > 0 ? `₹${refundAmount} Refund` : 'Cancellation')));

                    if (reversedAmount > 0) {
                      totalReversals += reversedAmount;
                      treasuryTxs.push({
                        id: `${b._id}-reversal`,
                        bookingId: b._id,
                        bookingCode: b._id.toString().slice(-6).toUpperCase(),
                        type: 'reversal',
                        title: `Cancellation Commission Reversal (${refundPercent > 0 ? `${refundPercent}% Refund Policy` : refundPolicyLabel})`,
                        commPercent,
                        grossAmount,
                        refundAmount,
                        refundPercent,
                        refundPolicyLabel,
                        amount: reversedAmount,
                        retainedAmount: retainedCommission,
                        commuter: b.seekerName || b.seekerId?.name || 'Commuter',
                        spaceTitle: b.spaceId?.title || 'Parking Space',
                        ownerName: b.spaceId?.ownerId?.name || 'Host',
                        paymentMethod: 'Reversed to Seeker Wallet',
                        date: b.cancellationDate || b.updatedAt || b.createdAt,
                        status: 'reversed',
                      });
                    }
                  }
                });

                // Sort descending by date
                treasuryTxs.sort((a, b) => new Date(b.date) - new Date(a.date));

                const netTreasuryBalance = Math.max(0, totalCredits - totalReversals);
                const filteredTxs = treasuryTxs.filter((tx) => {
                  if (adminWalletFilter === 'credits') return tx.type === 'credit';
                  if (adminWalletFilter === 'reversals') return tx.type === 'reversal';
                  return true;
                });

                return (
                  <div className="space-y-6 animate-fadeIn text-left">
                    {/* Header */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                      <div>
                        <h2 className="text-xl sm:text-2xl font-black text-slate-900 flex items-center gap-2">
                          Platform Wallet &amp; Treasury <span className="text-xl">💳</span>
                        </h2>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                          Direct real-time overview of platform commissions, credits, cancellation reversals, and net treasury earnings.
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={fetchData}
                          className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                          title="Refresh platform transactions"
                        >
                          <RefreshCw className="h-3.5 w-3.5 text-purple-600" /> Refresh Data
                        </button>
                        <div className="bg-purple-50 text-purple-700 border border-purple-200 px-4 py-2 rounded-2xl text-xs font-black flex items-center gap-2">
                          <Landmark className="h-4 w-4 text-purple-600" />
                          {commissionRate || 15}% Active Platform Commission
                        </div>
                      </div>
                    </div>

                    {/* KPI Summary Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      {/* Net Treasury Balance */}
                      <div className="bg-gradient-to-br from-slate-900 to-purple-950 text-white rounded-3xl p-6 shadow-md relative overflow-hidden border border-slate-800">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-purple-300 uppercase tracking-wider">Net Treasury Balance</p>
                          <Landmark className="h-4 w-4 text-purple-300" />
                        </div>
                        <p className="text-3xl font-black font-mono tracking-tight mt-3 text-white">
                          ₹{netTreasuryBalance.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-purple-200 mt-1 font-medium">Retained platform net earnings</p>
                      </div>

                      {/* Total Fees Credited */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Fees Credited</p>
                          <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
                        </div>
                        <p className="text-3xl font-black font-mono tracking-tight text-emerald-600 mt-3">
                          +₹{totalCredits.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">Across all confirmed bookings</p>
                      </div>

                      {/* Total Reversed / Refunded */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Reversed</p>
                          <ArrowUpRight className="h-4 w-4 text-rose-500" />
                        </div>
                        <p className="text-3xl font-black font-mono tracking-tight text-rose-600 mt-3">
                          -₹{totalReversals.toFixed(2)}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">Cancellation refund reversals</p>
                      </div>

                      {/* Total Treasury Transactions */}
                      <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Transactions</p>
                          <ClipboardList className="h-4 w-4 text-indigo-400" />
                        </div>
                        <p className="text-3xl font-black font-mono tracking-tight text-slate-800 mt-3">
                          {treasuryTxs.length}
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">Credits &amp; cancellation adjustments</p>
                      </div>
                    </div>

                    {/* Filter Pills */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        {[
                          { id: 'all', label: `All Transactions (${treasuryTxs.length})` },
                          { id: 'credits', label: `Commission Credits (+₹${totalCredits.toFixed(2)})` },
                          { id: 'reversals', label: `Cancellation Reversals (-₹${totalReversals.toFixed(2)})` },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setAdminWalletFilter(f.id)}
                            className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all border shrink-0 cursor-pointer ${
                              adminWalletFilter === f.id
                                ? 'bg-purple-600 text-white border-purple-600 shadow-sm'
                                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Transactions Table */}
                    <div className="bg-white border border-slate-200 rounded-3xl shadow-sm overflow-hidden">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50/80 border-b border-slate-100 text-slate-400 uppercase font-black text-[10px] tracking-wider">
                            <tr>
                              <th className="px-5 py-4">Transaction Details</th>
                              <th className="px-5 py-4">Booking &amp; Commuter</th>
                              <th className="px-5 py-4">Parking Space &amp; Host</th>
                              <th className="px-5 py-4">Gross Fee</th>
                              <th className="px-5 py-4">Commission Rate</th>
                              <th className="px-5 py-4 text-right">Net Impact</th>
                              <th className="px-5 py-4 text-right">Admin Retained</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {filteredTxs.length === 0 ? (
                              <tr>
                                <td colSpan="7" className="text-center py-12 text-slate-400">
                                  <Landmark className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                                  <p className="font-bold text-slate-600">No transactions match this filter.</p>
                                </td>
                              </tr>
                            ) : (
                              filteredTxs.map((tx) => {
                                const isCredit = tx.type === 'credit';
                                return (
                                  <tr key={tx.id} className={`transition-colors ${isCredit ? 'hover:bg-slate-50/60' : 'bg-rose-50/20 hover:bg-rose-50/40 border-l-4 border-l-rose-500'}`}>
                                    <td className="px-5 py-4">
                                      <div className="flex items-center gap-3">
                                        <div className={`h-8 w-8 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border shadow-xs ${
                                          isCredit
                                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                            : 'bg-rose-100 text-rose-700 border-rose-200'
                                        }`}>
                                          {isCredit ? '↓' : '↑'}
                                        </div>
                                        <div>
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <p className="font-extrabold text-slate-900 leading-snug">{tx.title}</p>
                                            {!isCredit && (
                                              <span className="text-[9px] font-black uppercase tracking-wider text-rose-700 bg-rose-100 border border-rose-200 px-1.5 py-0.2 rounded">
                                                Debit / Reversal
                                              </span>
                                            )}
                                          </div>
                                          <p className="text-[11px] text-slate-400 font-medium">
                                            {new Date(tx.date).toLocaleString('en-IN', {
                                              day: 'numeric',
                                              month: 'short',
                                              year: 'numeric',
                                              hour: '2-digit',
                                              minute: '2-digit',
                                            })}
                                          </p>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="px-5 py-4">
                                      <p className="font-mono font-bold text-slate-900">#{tx.bookingCode}</p>
                                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">{tx.commuter}</p>
                                    </td>
                                    <td className="px-5 py-4">
                                      <p className="font-bold text-slate-900 truncate max-w-[180px]">{tx.spaceTitle}</p>
                                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">Host: {tx.ownerName}</p>
                                    </td>
                                    <td className="px-5 py-4">
                                      {isCredit ? (
                                        <>
                                          <p className="font-mono font-bold text-slate-900">₹{tx.grossAmount}</p>
                                          <span className="text-[10px] text-slate-400 font-semibold">{tx.paymentMethod}</span>
                                        </>
                                      ) : (
                                        <>
                                          <p className="font-mono font-bold text-rose-600">-₹{tx.refundAmount || tx.grossAmount}</p>
                                          <span className="text-[10px] text-rose-600 font-bold">
                                            {tx.refundPercent > 0 ? `${tx.refundPercent}% Commuter Refund` : 'Commuter Refund'}
                                          </span>
                                        </>
                                      )}
                                    </td>
                                    <td className="px-5 py-4">
                                      {isCredit ? (
                                        <span className="bg-purple-50 text-purple-700 border border-purple-200 text-[10px] font-black px-2 py-0.5 rounded-md">
                                          {tx.commPercent}% Platform Fee
                                        </span>
                                      ) : (
                                        <div className="flex flex-col items-start gap-1">
                                          <span className="bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-black px-2 py-0.5 rounded-md">
                                            -{tx.commPercent}% Fee Reversal
                                          </span>
                                          <span className="text-[9px] font-bold text-rose-500">
                                            {tx.refundPercent > 0 ? `(${tx.refundPercent}% Policy)` : tx.refundPolicyLabel}
                                          </span>
                                        </div>
                                      )}
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                      <span className={`text-sm font-black font-mono ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
                                        {isCredit ? '+' : '-'}₹{tx.amount.toFixed(2)}
                                      </span>
                                    </td>
                                    <td className="px-5 py-4 text-right">
                                      {isCredit ? (
                                        <div>
                                          <span className="text-sm font-black font-mono text-emerald-600">
                                            ₹{tx.retainedAmount.toFixed(2)}
                                          </span>
                                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">Credited</p>
                                        </div>
                                      ) : (
                                        <div>
                                          <span className={`text-sm font-black font-mono ${tx.retainedAmount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            ₹{tx.retainedAmount.toFixed(2)}
                                          </span>
                                          <p className={`text-[10px] font-black mt-0.5 ${tx.retainedAmount > 0 ? 'text-emerald-600' : 'text-slate-400'}`}>
                                            {tx.retainedAmount > 0 ? 'Retained' : '0% Retained'}
                                          </p>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })()}

            </div>
          )}
        </main>
      </div>

      {/* ── RECORD PAYOUT MODAL ───────────────────────────────────────────── */}
      {payoutOwnerId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 relative text-left">
            <button onClick={() => setPayoutOwnerId(null)} className="absolute top-5 right-5 text-slate-400 hover:text-slate-700">
              <XCircle className="h-6 w-6" />
            </button>
            <div className="h-12 w-12 bg-emerald-50 rounded-2xl flex items-center justify-center mb-4 border">
              <DollarSign className="h-6 w-6 text-emerald-600" />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900 mb-1">Record Owner Payout</h3>
            <p className="text-slate-400 text-xs mb-5">Manually record a processed bank/cash payout. This will reduce the host's pending balance.</p>
            <form onSubmit={handlePayoutSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1.5">Payout Amount (₹)</label>
                <input
                  type="number"
                  required
                  value={payoutAmount}
                  onChange={(e) => setPayoutAmount(e.target.value)}
                  placeholder="e.g. 500"
                  className="w-full px-4 py-3 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-emerald-400 font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={payoutLoading}
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-extrabold py-3.5 rounded-xl text-sm shadow transition-colors disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {payoutLoading ? 'Recording...' : 'Record Payout'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ── APPROVE PAYOUT & UPLOAD RECEIPT MODAL ───────────────────────── */}
      {approvingPayout && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-3 sm:p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl relative text-left max-h-[92vh] flex flex-col overflow-hidden my-auto">
            {/* Modal Header (Fixed at top, never cut off) */}
            <div className="p-5 sm:p-6 pb-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-white">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 bg-emerald-50 rounded-2xl flex items-center justify-center border border-emerald-200 shrink-0">
                  <CheckCircle className="h-6 w-6 text-emerald-600" />
                </div>
                <div>
                  <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">Approve &amp; Clear Payout</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Upload payment proof screenshot and enter UTR reference.</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setApprovingPayout(null);
                  setPayoutReceiptFile(null);
                  setPayoutReceiptPreview('');
                }}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Form with Scrollable Content & Sticky Footer */}
            <form onSubmit={handleApprovePayoutSubmit} className="flex-1 flex flex-col min-h-0">
              <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
                {/* Payout Details Summary Card */}
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-2">
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                    <span className="text-xs text-slate-500 font-bold">Owner:</span>
                    <span className="text-xs font-black text-slate-800">{approvingPayout.ownerId?.name || 'Owner'}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                    <span className="text-xs text-slate-500 font-bold">Payout Amount:</span>
                    <span className="text-base font-black text-emerald-600">₹{Number(approvingPayout.amount).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between items-start pb-2 border-b border-slate-200/60">
                    <span className="text-xs text-slate-500 font-bold">Transfer Mode:</span>
                    <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                      {approvingPayout.payoutMethod === 'upi' ? 'UPI Transfer' : 'Bank NEFT/IMPS'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 uppercase font-black tracking-wider block mb-1">
                      Destination Info:
                    </span>
                    {approvingPayout.payoutMethod === 'upi' ? (
                      <div className="bg-white p-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800">
                        UPI ID: {approvingPayout.payoutDetails?.upiId || 'N/A'}
                      </div>
                    ) : (
                      <div className="bg-white p-2.5 rounded-xl border border-slate-200 text-xs space-y-0.5">
                        <p><span className="text-slate-400">A/C:</span> <strong className="font-mono">{approvingPayout.payoutDetails?.accountNumber}</strong></p>
                        <p><span className="text-slate-400">IFSC:</span> <strong className="font-mono">{approvingPayout.payoutDetails?.ifscCode}</strong></p>
                        <p><span className="text-slate-400">Holder:</span> <strong className="text-slate-800">{approvingPayout.payoutDetails?.accountName || approvingPayout.payoutDetails?.accountHolderName || approvingPayout.ownerId?.name || '—'}</strong></p>
                      </div>
                    )}
                  </div>

                  {approvingPayout.ownerQrCodeImage && (
                    <div className="mt-3 pt-3 border-t border-slate-200/60 flex items-center gap-3">
                      <div
                        className="relative group cursor-pointer shrink-0"
                        onClick={() => setViewingReceiptUrl(approvingPayout.ownerQrCodeImage.startsWith('http') ? approvingPayout.ownerQrCodeImage : `${API_URL}${approvingPayout.ownerQrCodeImage}`)}
                        title="Click to view full size"
                      >
                        <img
                          src={approvingPayout.ownerQrCodeImage.startsWith('http') ? approvingPayout.ownerQrCodeImage : `${API_URL}${approvingPayout.ownerQrCodeImage}`}
                          alt="Owner QR Code"
                          className="h-20 w-20 object-contain rounded-xl border border-purple-200 bg-white p-1 shadow-sm hover:scale-105 transition"
                        />
                        <div className="absolute inset-0 bg-black/40 rounded-xl opacity-0 group-hover:opacity-100 flex items-center justify-center transition">
                          <Eye className="h-5 w-5 text-white" />
                        </div>
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                          <QrCode className="h-3 w-3" /> Owner's Payment QR
                        </span>
                        <p className="text-[11px] text-slate-500 mt-1">
                          Scan directly with PhonePe / GPay / Paytm to pay.
                        </p>
                        <button
                          type="button"
                          onClick={() => setViewingReceiptUrl(approvingPayout.ownerQrCodeImage.startsWith('http') ? approvingPayout.ownerQrCodeImage : `${API_URL}${approvingPayout.ownerQrCodeImage}`)}
                          className="text-[11px] text-purple-600 font-bold hover:underline mt-0.5 inline-block"
                        >
                          Enlarge QR Screenshot
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* UTR / Transaction Reference Input */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    UTR / Reference Number <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={payoutUtr}
                    onChange={(e) => setPayoutUtr(e.target.value)}
                    placeholder="e.g. 427819381029 or UPI-REF-9921"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-mono font-bold focus:outline-none focus:bg-white focus:border-emerald-500"
                  />
                </div>

                {/* Upload Screenshot / Receipt */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Proof of Payment Screenshot (PhonePe / GPay / Bank Receipt)
                  </label>
                  
                  {payoutReceiptPreview ? (
                    <div className="relative border border-slate-200 rounded-2xl overflow-hidden bg-slate-100 p-2 flex items-center justify-between">
                      <img src={payoutReceiptPreview} alt="Receipt Preview" className="h-20 w-20 object-cover rounded-xl" />
                      <div className="flex-1 px-3">
                        <p className="text-xs font-bold text-slate-700 truncate">{payoutReceiptFile?.name}</p>
                        <p className="text-[10px] text-slate-400">{(payoutReceiptFile?.size / 1024).toFixed(1)} KB</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setPayoutReceiptFile(null);
                          setPayoutReceiptPreview('');
                        }}
                        className="text-rose-500 hover:text-rose-700 p-2"
                      >
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                  ) : (
                    <label className="border-2 border-dashed border-slate-200 hover:border-emerald-400 bg-slate-50 hover:bg-emerald-50/20 rounded-2xl p-5 flex flex-col items-center justify-center cursor-pointer transition">
                      <Upload className="h-7 w-7 text-slate-400 mb-1" />
                      <span className="text-xs font-bold text-slate-700">Click to upload payment screenshot</span>
                      <span className="text-[10px] text-slate-400 mt-0.5">PNG, JPG, JPEG accepted</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            setPayoutReceiptFile(file);
                            setPayoutReceiptPreview(URL.createObjectURL(file));
                          }
                        }}
                      />
                    </label>
                  )}
                </div>

                {/* Admin Notes */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    Remarks / Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={payoutNotes}
                    onChange={(e) => setPayoutNotes(e.target.value)}
                    placeholder="e.g. Cleared via PhonePe UPI transfer"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:bg-white focus:border-emerald-500"
                  />
                </div>
              </div>

              {/* Action Buttons (Fixed at bottom, never cut off) */}
              <div className="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/90 rounded-b-3xl shrink-0 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setApprovingPayout(null);
                    setPayoutReceiptFile(null);
                    setPayoutReceiptPreview('');
                  }}
                  className="flex-1 py-3 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingApproval}
                  className="flex-1 py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-95 disabled:opacity-50 text-white text-xs font-black shadow-lg shadow-emerald-600/20 transition flex items-center justify-center gap-2"
                >
                  {submittingApproval ? (
                    <span>Processing...</span>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>Confirm &amp; Clear Payout</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── FULL RECEIPT PREVIEW MODAL ────────────────────────────────────── */}
      {viewingReceiptUrl && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
          <div className="relative max-w-2xl w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl p-4 flex flex-col items-center">
            <div className="w-full flex items-center justify-between pb-3 px-2 border-b border-slate-800">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <Eye className="h-4 w-4 text-emerald-400" /> Payment Proof Receipt / QR Screenshot
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={getImageUrl ? getImageUrl(viewingReceiptUrl) : viewingReceiptUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open original
                </a>
                <button
                  onClick={() => setViewingReceiptUrl(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="p-4 flex items-center justify-center max-h-[75vh] w-full overflow-auto">
              <img
                src={getImageUrl ? getImageUrl(viewingReceiptUrl) : viewingReceiptUrl}
                alt="Receipt screenshot"
                className="max-h-[70vh] w-auto max-w-full rounded-xl object-contain shadow-lg bg-white/5"
                onError={(e) => {
                  if (!e.target.dataset.tried) {
                    e.target.dataset.tried = 'true';
                    const cur = e.target.src;
                    if (cur.includes('/api/uploads/')) {
                      e.target.src = cur.replace('/api/uploads/', '/uploads/');
                    } else if (cur.includes('/uploads/')) {
                      e.target.src = cur.replace('/uploads/', '/api/uploads/');
                    }
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

const StatusBadge = ({ status }) => {
  const styles = {
    verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    pending: 'bg-amber-50 text-amber-700 border-amber-200',
    rejected: 'bg-rose-50 text-rose-600 border-rose-200',
    paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    checked_in: 'bg-emerald-600 text-white border-emerald-700 font-extrabold shadow-xs',
    allotted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    completed: 'bg-slate-100 text-slate-500 border-slate-200',
    pending_approval: 'bg-amber-50 text-amber-700 border-amber-200',
    cancelled: 'bg-rose-50 text-rose-500 border-rose-200',
  };
  return (
    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold border capitalize ${styles[status] || 'bg-slate-100 text-slate-500'}`}>
      {status?.replace('_', ' ')}
    </span>
  );
};

export { StatusBadge };
export default AdminDashboard;
