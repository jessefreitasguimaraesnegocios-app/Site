import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import {
  Bell,
  Calendar,
  Car,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Navigation,
  RefreshCw,
  Settings,
  ShieldCheck,
  Users,
  X,
  ArrowLeft,
  ArrowUpRight,
  CircleDollarSign,
} from 'lucide-react';
import {
  auth,
  BOOTSTRAPPED_ADMIN_EMAIL,
  db,
  googleAuthProvider,
} from '../../lib/firebase.ts';
import {
  clearDevelopmentPreviewData,
  getPublicSettings,
  listCollectionAdmin,
  loadDevelopmentPreviewData,
  seedDefaultFleetIfEmpty,
} from '../../services/firestoreService.ts';
import type {
  AdminUser,
  AffiliatePartner,
  BookingRequest,
  CompanySettings,
  ContactMessage,
  Customer,
  CustomerReview,
  Driver,
  NotificationLog,
  PaymentRecord,
  Quote,
  TripExpense,
  Vehicle,
} from '../../types/index.ts';
import {
  BOOKING_STATUS_LABELS,
  formatCurrencyCents,
  formatUSDate,
  formatUSTime,
  getTodayLADateString,
} from '../../utils/format.ts';
import { BookingsPanel, QuotesPanel } from './AdminBookingsAndQuotes.tsx';
import { CustomersPanel, FinancialsPanel } from './AdminFinancialsAndCrm.tsx';
import './admin.css';
import { DriverTripsPanel } from './DriverTripsPanel.tsx';
import {
  CalendarNotificationsPanel,
  FleetExpansionPanel,
  SettingsPanel,
} from './AdminSubPanels.tsx';

type AdminTab =
  | 'overview'
  | 'bookings'
  | 'driver-trips'
  | 'quotes'
  | 'customers'
  | 'financials'
  | 'fleet'
  | 'calendar'
  | 'settings';

interface AdminDashboardProps {
  onNavigate: (path: string) => void;
  onPublicDataChanged?: () => Promise<void>;
}

export function AdminDashboard({ onNavigate, onPublicDataChanged }: AdminDashboardProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [sampleBusy, setSampleBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<BookingRequest[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [expenses, setExpenses] = useState<TripExpense[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [affiliates, setAffiliates] = useState<AffiliatePartner[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [notifications, setNotifications] = useState<NotificationLog[]>([]);
  const [admins, setAdmins] = useState<AdminUser[]>([]);
  const [settings, setSettings] = useState<CompanySettings | null>(null);

  const loadAllAdminData = useCallback(async () => {
    setLoadingData(true);
    try {
      await seedDefaultFleetIfEmpty();
      const [
        b,
        c,
        q,
        p,
        e,
        v,
        d,
        a,
        r,
        m,
        n,
        adm,
        pubSettings,
      ] = await Promise.all([
        listCollectionAdmin<BookingRequest>('booking_requests'),
        listCollectionAdmin<Customer>('customers'),
        listCollectionAdmin<Quote>('quotes'),
        listCollectionAdmin<PaymentRecord>('payments'),
        listCollectionAdmin<TripExpense>('expenses'),
        listCollectionAdmin<Vehicle>('vehicles', 'name'),
        listCollectionAdmin<Driver>('drivers', 'fullName'),
        listCollectionAdmin<AffiliatePartner>('affiliates', 'companyName'),
        listCollectionAdmin<CustomerReview>('reviews'),
        listCollectionAdmin<ContactMessage>('contact_messages'),
        listCollectionAdmin<NotificationLog>('notification_logs'),
        listCollectionAdmin<AdminUser>('admins', 'email'),
        getPublicSettings(),
      ]);

      setBookings(b);
      setCustomers(c);
      setQuotes(q);
      setPayments(p);
      setExpenses(e);
      setVehicles(v);
      setDrivers(d);
      setAffiliates(a);
      setReviews(r);
      setMessages(m);
      setNotifications(n);
      setAdmins(adm);
      setSettings(pubSettings);
      if (onPublicDataChanged) {
        await onPublicDataChanged();
      }
    } finally {
      setLoadingData(false);
    }
  }, [onPublicDataChanged]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      setAuthError(null);
      if (!firebaseUser) {
        setIsAuthorized(false);
        setAuthLoading(false);
        return;
      }

      if (!firebaseUser.emailVerified) {
        setIsAuthorized(false);
        setAuthError('Your Google account email must be verified before accessing dispatch.');
        setAuthLoading(false);
        return;
      }

      try {
        if (
          firebaseUser.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL.toLowerCase()
        ) {
          setIsAuthorized(true);
        } else {
          const admSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
          const allowed = admSnap.exists() && admSnap.data()?.active === true;
          setIsAuthorized(allowed);
          if (!allowed) {
            setAuthError(
              `Account ${firebaseUser.email} is not provisioned on the C&C Administrator roster.`
            );
          }
        }
      } catch {
        setIsAuthorized(false);
        setAuthError('Unable to verify administrator privileges.');
      } finally {
        setAuthLoading(false);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (isAuthorized) {
      void loadAllAdminData();
    }
  }, [isAuthorized, loadAllAdminData]);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const todayLA = getTodayLADateString();
  const currentMonthPrefix = todayLA.slice(0, 7);

  const kpis = useMemo(() => {
    const totalBookings = bookings.length;
    const todaysBookings = bookings.filter((b) => b.pickupDate === todayLA).length;
    const pendingQuotes = bookings.filter((b) => b.status === 'pending_review').length;
    const confirmedRes = bookings.filter(
      (b) => b.status === 'confirmed' || b.status === 'in_progress'
    ).length;
    const monthlyRevenueCents = payments
      .filter((p) => (p.paymentDate || '').startsWith(currentMonthPrefix))
      .reduce((acc, p) => acc + (p.amountPaidCents || 0), 0);
    const pendingPaymentsCents = payments.reduce(
      (acc, p) => acc + (p.outstandingBalanceCents || 0),
      0
    );

    return {
      totalBookings,
      todaysBookings,
      pendingQuotes,
      confirmedRes,
      monthlyRevenueCents,
      pendingPaymentsCents,
    };
  }, [bookings, payments, todayLA, currentMonthPrefix]);

  const hasSampleData = useMemo(
    () => bookings.some((b) => b.isSampleData) || customers.some((c) => c.isSampleData),
    [bookings, customers]
  );

  const unreadAlerts = notifications.filter((n) => !n.read).length;

  const navItems: { id: AdminTab; label: string; icon: typeof LayoutDashboard; count?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings', icon: FileText, count: kpis.pendingQuotes || undefined },
    { id: 'driver-trips', label: 'Driver Trips', icon: Navigation, count: kpis.confirmedRes || undefined },
    { id: 'quotes', label: 'Quotes', icon: FileText },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'financials', label: 'Financials', icon: CreditCard },
    { id: 'fleet', label: 'Fleet & Partners', icon: Car },
    {
      id: 'calendar',
      label: 'Calendar & Alerts',
      icon: Calendar,
      count: unreadAlerts || undefined,
    },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleLoadSample = async () => {
    setSampleBusy(true);
    setActionError(null);
    try {
      await loadDevelopmentPreviewData();
      await loadAllAdminData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to load preview sample data.'
      );
    } finally {
      setSampleBusy(false);
    }
  };

  const handleClearSample = async () => {
    setSampleBusy(true);
    setActionError(null);
    try {
      await clearDevelopmentPreviewData();
      await loadAllAdminData();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to clear preview sample data.'
      );
    } finally {
      setSampleBusy(false);
    }
  };

  if (authLoading) {
    return (
      <div className="dispatch-login min-h-screen flex items-center justify-center">
        <p className="text-sm text-[#435a54]">Verifying administrator session...</p>
      </div>
    );
  }

  if (!user || !isAuthorized) {
    return (
      <div className="dispatch-login min-h-screen flex flex-col items-center justify-center px-6 py-16">
        <div className="dispatch-login-card w-full max-w-md">
          <div className="flex items-center gap-2.5 text-[#C5A059] mb-4">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs uppercase tracking-[0.2em]">Restricted Dispatch Access</span>
          </div>

          <h1 className="text-3xl font-bold tracking-tight text-white mb-3">
            C&amp;C Administrator Portal
          </h1>
          <p className="text-sm text-[#dbe8e1] leading-relaxed mb-8">
            Sign in with your authorized Google administrator account to manage reservations,
            quotes, client profiles, fleet availability, and Chase Business financials.
          </p>

          {authError && (
            <div className="mb-6 bg-red-950/50 border border-red-400/40 px-4 py-3 text-xs text-red-200 leading-relaxed">
              {authError}
            </div>
          )}

          {!user ? (
            <button
              type="button"
              onClick={() => void handleGoogleLogin()}
              className="dispatch-primary w-full"
            >
              Sign In with Google
            </button>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-neutral-400">
                Signed in as <strong className="text-white">{user.email}</strong>
              </p>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full py-3 border border-white/20 text-white text-sm font-medium hover:bg-white/5"
              >
                Sign Out &amp; Switch Account
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="mt-6 inline-flex items-center gap-1.5 text-xs text-neutral-400 hover:text-white"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Public Website</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="dispatch-admin min-h-screen flex">
      {/* Desktop Obsidian Sidebar */}
      <aside className="dispatch-rail hidden lg:flex lg:w-[248px] lg:flex-col lg:fixed lg:inset-y-0 text-white">
        <div className="px-6 py-6 border-b border-white/10">
          <p className="text-xl font-bold tracking-tight text-white">C&amp;C Dispatch</p>
          <p className="text-[11px] text-[#C5A059] mt-0.5 truncate">{user.email}</p>
        </div>

        <nav aria-label="Dispatch sections" className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`dispatch-nav-item w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-white/10 text-[#C5A059]'
                    : 'text-neutral-300 hover:bg-white/5 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="font-mono-tabular text-[11px] text-[#C5A059] font-semibold">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-neutral-300 hover:text-white hover:bg-white/5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Public Website</span>
          </button>
          <button
            type="button"
            onClick={() => void signOut(auth)}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-neutral-400 hover:text-red-300 hover:bg-white/5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="dispatch-rail w-72 max-w-[85vw] text-white flex flex-col h-full">
            <div className="px-5 py-5 border-b border-white/10 flex items-center justify-between">
              <p className="text-xl font-bold tracking-tight">C&amp;C Dispatch</p>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close dispatch menu"
                className="dispatch-icon-button inline-flex text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav aria-label="Dispatch sections" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    aria-current={active ? 'page' : undefined}
                    className={`dispatch-nav-item w-full flex items-center justify-between px-3.5 py-2.5 text-sm font-medium ${
                      active ? 'bg-white/10 text-[#C5A059]' : 'text-neutral-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10 space-y-2">
              <button
                type="button"
                onClick={() => onNavigate('/')}
                className="w-full text-left px-3 py-2 text-xs text-neutral-300"
              >
                Return to Public Website
              </button>
              <button
                type="button"
                onClick={() => void signOut(auth)}
                className="w-full text-left px-3 py-2 text-xs text-red-300"
              >
                Sign Out
              </button>
            </div>
          </div>
          <div
            className="flex-1 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-[248px] flex flex-col min-w-0">
        <header className="dispatch-header px-4 sm:px-7 h-16 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="dispatch-icon-button inline-flex lg:hidden text-[#152723]"
              aria-label="Open dispatch menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-[#152723]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('calendar')}
              className="dispatch-icon-button relative inline-flex text-[#152723]"
              aria-label="Dispatch alerts"
            >
              <Bell className="w-4 h-4" />
              {unreadAlerts > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#C5A059] text-[#0B0B0D] text-[10px] font-bold flex items-center justify-center">
                  {unreadAlerts}
                </span>
              )}
            </button>

            <button
              type="button"
              disabled={loadingData}
              aria-label="Refresh dashboard"
              onClick={() => void loadAllAdminData()}
              className="dispatch-icon-button inline-flex items-center gap-2 px-3 text-sm font-semibold text-[#152723]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
          </div>
        </header>

        <nav aria-label="Quick access" className="dispatch-quick-access grid grid-cols-4 gap-1 p-2 lg:hidden">
          {navItems.filter(({ id }) => ['overview', 'bookings', 'driver-trips', 'quotes'].includes(id)).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={activeTab === id ? 'page' : undefined}
              className="dispatch-quick-item"
              onClick={() => {
                setActiveTab(id);
                window.scrollTo(0, 0);
              }}
            >
              <Icon size={17} aria-hidden="true" />
              <span>{id === 'driver-trips' ? 'Trips' : label}</span>
            </button>
          ))}
        </nav>

        <main className={`p-4 sm:p-7 xl:p-9 max-w-7xl w-full mx-auto space-y-7 ${activeTab === 'settings' ? '' : 'dispatch-workspace'}`}>
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <section aria-label="Dispatch at a glance" className="grid gap-4 xl:grid-cols-12">
                <div className="dispatch-feature xl:col-span-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="dispatch-feature-icon"><Navigation size={20} aria-hidden="true" /></span>
                    <span className="text-sm text-[#dbe8e1]">{formatUSDate(getTodayLADateString())} · Pacific</span>
                  </div>
                  <div className="my-6">
                    <h2 className="text-sm font-semibold text-[#dbe8e1]">Today's bookings</h2>
                    <p className="dispatch-feature-value">{kpis.todaysBookings}</p>
                    <p className="mt-2 text-sm text-[#dbe8e1]">{kpis.confirmedRes} confirmed or in progress across all dates</p>
                  </div>
                  <button type="button" className="dispatch-primary" onClick={() => setActiveTab('driver-trips')}>
                    Open driver trips <ArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 xl:col-span-5">
                  {[
                    { label: 'Total bookings', value: kpis.totalBookings, icon: FileText, tab: 'bookings' as const },
                    { label: 'Pending quote requests', value: kpis.pendingQuotes, icon: Calendar, tab: 'bookings' as const },
                    { label: 'Monthly revenue', value: formatCurrencyCents(kpis.monthlyRevenueCents), icon: CircleDollarSign, tab: 'financials' as const },
                    { label: 'Pending payments', value: formatCurrencyCents(kpis.pendingPaymentsCents), icon: CreditCard, tab: 'financials' as const },
                  ].map(({ label, value, icon: Icon, tab }) => (
                    <button key={label} type="button" className="dispatch-metric" onClick={() => setActiveTab(tab)}>
                      <span className="flex items-center justify-between gap-2"><Icon size={18} aria-hidden="true" /><ArrowUpRight size={14} aria-hidden="true" /></span>
                      <span className="block mt-3 text-sm leading-tight">{label}</span>
                      <strong className="block mt-1 text-xl sm:text-2xl tabular-nums tracking-tight break-words">{value}</strong>
                    </button>
                  ))}
                </div>
              </section>

              {/* Recent Requests & Alerts Split */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-neutral-200">
                  <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap gap-2 items-center justify-between">
                    <h2 className="text-sm font-semibold text-[#111216]">
                      Recent requests
                    </h2>
                    <button
                      type="button"
                      onClick={() => setActiveTab('bookings')}
                      className="text-sm text-[#254541] font-semibold hover:underline"
                    >
                      View bookings
                    </button>
                  </div>

                  {bookings.length === 0 ? (
                    <div className="p-10 text-center text-xs text-neutral-500">
                      No live booking requests yet. Requests submitted via `/book` or `/quote` appear
                      here immediately.
                    </div>
                  ) : (
                    <div className="divide-y divide-neutral-100">
                      {bookings.slice(0, 6).map((b) => (
                        <div
                          key={b.id}
                          className="px-5 py-3.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111216] truncate">
                              {b.fullName} ·{' '}
                              <span className="font-mono-tabular text-neutral-500">
                                {b.referenceCode}
                              </span>
                            </p>
                            <p className="text-neutral-500 truncate mt-0.5">
                              {formatUSDate(b.pickupDate)} {formatUSTime(b.pickupTime)} ·{' '}
                              {b.serviceType}
                            </p>
                          </div>
                          <span
                            className={`dispatch-status font-semibold shrink-0 ${
                              b.status === 'pending_review'
                                ? 'text-amber-700'
                                : b.status === 'confirmed'
                                  ? 'text-emerald-700'
                                  : 'text-neutral-600'
                            }`}
                          >
                            {BOOKING_STATUS_LABELS[b.status]}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 space-y-6">
                  <div className="bg-white border border-neutral-200">
                    <div className="px-5 py-4 border-b border-neutral-200 flex flex-wrap gap-2 items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#111216]">Dispatch Alerts</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('calendar')}
                        className="text-sm text-[#254541] font-semibold hover:underline"
                      >
                        View All
                      </button>
                    </div>
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-xs text-neutral-500">
                        No dispatch notifications logged yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-neutral-100">
                        {notifications.slice(0, 4).map((n) => (
                          <div key={n.id} className="px-5 py-3 text-xs">
                            <p className="font-medium text-[#111216]">{n.title}</p>
                            <p className="text-neutral-500 mt-0.5 line-clamp-2">{n.summary}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Explicit Development Preview Sample Toggle */}
                  <details className="bg-white border border-neutral-200 p-5 space-y-3">
                    <summary className="cursor-pointer text-sm font-semibold text-neutral-700">
                      Development Preview Data
                    </summary>
                    <p className="text-xs text-neutral-500 leading-relaxed">
                      Optionally populate sample records flagged with{' '}
                      <code className="font-mono-tabular">isSampleData: true</code> to test quotes,
                      bookings, and financial reporting workflows. Clear anytime before live launch.
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={sampleBusy}
                        onClick={() => void handleLoadSample()}
                        className="px-3.5 py-2 border border-neutral-300 bg-white text-xs font-semibold text-[#111216] hover:bg-neutral-50"
                      >
                        {sampleBusy
                          ? 'Working...'
                          : hasSampleData
                            ? 'Refresh Sample Preview'
                            : 'Load Sample Preview'}
                      </button>
                      {hasSampleData && (
                        <button
                          type="button"
                          disabled={sampleBusy}
                          onClick={() => void handleClearSample()}
                          className="px-3.5 py-2 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-50"
                        >
                          Clear Sample Data
                        </button>
                      )}
                    </div>
                    {actionError && (
                      <p className="text-xs text-red-700 pt-1 break-words">{actionError}</p>
                    )}
                  </details>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bookings' && (
            <BookingsPanel
              bookings={bookings}
              vehicles={vehicles}
              drivers={drivers}
              affiliates={affiliates}
              onRefresh={loadAllAdminData}
              onJumpToQuotes={() => setActiveTab('quotes')}
            />
          )}

          {activeTab === 'driver-trips' && <DriverTripsPanel bookings={bookings} />}

          {activeTab === 'quotes' && (
            <QuotesPanel
              quotes={quotes}
              vehicles={vehicles}
              onRefresh={loadAllAdminData}
            />
          )}

          {activeTab === 'customers' && (
            <CustomersPanel
              customers={customers}
              bookings={bookings}
              onRefresh={loadAllAdminData}
            />
          )}

          {activeTab === 'financials' && (
            <FinancialsPanel
              payments={payments}
              expenses={expenses}
              bookings={bookings}
              onRefresh={loadAllAdminData}
            />
          )}

          {activeTab === 'fleet' && (
            <FleetExpansionPanel
              vehicles={vehicles}
              drivers={drivers}
              affiliates={affiliates}
              onRefresh={loadAllAdminData}
            />
          )}

          {activeTab === 'calendar' && (
            <CalendarNotificationsPanel
              bookings={bookings}
              notifications={notifications}
              messages={messages}
              reviews={reviews}
              onRefresh={loadAllAdminData}
            />
          )}

          {activeTab === 'settings' && settings && (
            <SettingsPanel
              settings={settings}
              admins={admins}
              onRefresh={loadAllAdminData}
            />
          )}
        </main>
      </div>
    </div>
  );
}
