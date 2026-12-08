import { LiveTripLocation } from './pages/admin/LiveTripLocation.tsx';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';
import { AlertTriangle, X } from 'lucide-react';
import { Footer } from './components/Footer.tsx';
import { Navbar } from './components/Navbar.tsx';
import {
  DEFAULT_COMPANY_SETTINGS,
  DEFAULT_VEHICLES,
  SERVICE_PAGES,
} from './data/services.ts';
import {
  getActiveVehicles,
  getApprovedReviews,
  getPublicSettings,
} from './services/firestoreService.ts';
import type { CompanySettings, CustomerReview, Vehicle } from './types/index.ts';
import { AboutPage } from './pages/AboutPage.tsx';
import { BookingPage } from './pages/BookingPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { FleetPage } from './pages/FleetPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { PublicQuotePage } from './pages/PublicQuotePage.tsx';
import { ReviewsPage } from './pages/ReviewsPage.tsx';
import { ServicePage } from './pages/ServicePage.tsx';
import { AdminDashboard } from './pages/admin/AdminDashboard.tsx';

function updateSeoMeta(title: string, description: string) {
  document.title = title;
  const descTag = document.querySelector('meta[name="description"]');
  if (descTag) {
    descTag.setAttribute('content', description);
  }
  const ogTitle = document.querySelector('meta[property="og:title"]');
  if (ogTitle) {
    ogTitle.setAttribute('content', title);
  }
  const ogDesc = document.querySelector('meta[property="og:description"]');
  if (ogDesc) {
    ogDesc.setAttribute('content', description);
  }
}

export default function App() {
  const [fullPath, setFullPath] = useState<string>(
    () => window.location.pathname + window.location.search
  );
  const [vehicles, setVehicles] = useState<Vehicle[]>(DEFAULT_VEHICLES);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [settings, setSettings] = useState<CompanySettings>(DEFAULT_COMPANY_SETTINGS);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() || '';
  const mapsEnabled = Boolean(mapsApiKey);

  const loadPublicData = useCallback(async () => {
    const [veh, rev, pubSettings] = await Promise.all([
      getActiveVehicles(),
      getApprovedReviews(),
      getPublicSettings(),
    ]);
    setVehicles(veh);
    setReviews(rev);
    setSettings(pubSettings);
  }, []);

  useEffect(() => {
    void loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    const onPopState = () => {
      setFullPath(window.location.pathname + window.location.search);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    const onQuotaExceeded = () => setQuotaExceeded(true);

    window.addEventListener('popstate', onPopState);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  // Optional GA4 injection when measurement ID is configured by administrator
  useEffect(() => {
    const ga4Id =
      settings.ga4MeasurementId?.trim() || import.meta.env.VITE_GA4_MEASUREMENT_ID?.trim();
    if (!ga4Id || !/^G-[A-Z0-9]+$/i.test(ga4Id)) return;
    if (document.getElementById('cc-ga4-script')) return;

    const script = document.createElement('script');
    script.id = 'cc-ga4-script';
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
    document.head.appendChild(script);

    window.dataLayer = window.dataLayer || [];
    window.gtag = (...args: unknown[]) => {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4Id);
  }, [settings.ga4MeasurementId]);

  const navigate = useCallback((target: string) => {
    if (target === fullPath) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    window.history.pushState({}, '', target);
    setFullPath(target);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [fullPath]);

  const { pathname, searchParams } = useMemo(() => {
    const qIdx = fullPath.indexOf('?');
    const pathOnly = (qIdx >= 0 ? fullPath.slice(0, qIdx) : fullPath) || '/';
    const normalized = pathOnly.length > 1 && pathOnly.endsWith('/') ? pathOnly.slice(0, -1) : pathOnly;
    const params = new URLSearchParams(qIdx >= 0 ? fullPath.slice(qIdx + 1) : '');
    return { pathname: normalized, searchParams: params };
  }, [fullPath]);

  // Synchronize page title & meta description per active route
  useEffect(() => {
    const svc = SERVICE_PAGES.find((s) => s.route === pathname);
    if (svc) {
      updateSeoMeta(svc.seoTitle, svc.seoDescription);
      return;
    }
    if (pathname === '/') {
      updateSeoMeta(
        'C&C Transportation | Premium Private Transportation in Los Angeles',
        'Executive chauffeur service, LAX airport transfers, private aviation FBO transportation, and luxury hourly charters in Los Angeles.'
      );
    } else if (pathname === '/about') {
      updateSeoMeta(
        'About Us | C&C Transportation Los Angeles',
        'Learn about C&C Transportation, a Los Angeles private executive chauffeur firm dedicated to punctuality, discretion, and tailored ground travel.'
      );
    } else if (pathname === '/fleet') {
      updateSeoMeta(
        'Our Executive Fleet | C&C Transportation Los Angeles',
        'Explore C&C Transportation late-model executive sedans, Cadillac Escalade ESV SUVs, and Mercedes-Benz Sprinter vans in Los Angeles.'
      );
    } else if (pathname === '/reviews') {
      updateSeoMeta(
        'Customer Reviews | C&C Transportation Los Angeles',
        'Verified client feedback and direct review submission for C&C Transportation private chauffeur services.'
      );
    } else if (pathname === '/quote') {
      updateSeoMeta(
        'Request a Quote | C&C Transportation Los Angeles',
        'Request a customized private chauffeur quote for LAX airport transfers, corporate travel, or hourly service in Los Angeles.'
      );
    } else if (pathname === '/book') {
      updateSeoMeta(
        'Book a Reservation | C&C Transportation Los Angeles',
        'Submit a private transportation reservation request in Los Angeles with real-time route distance and duration estimates.'
      );
    } else if (pathname === '/contact') {
      updateSeoMeta(
        'Contact Dispatch | C&C Transportation Los Angeles',
        'Contact C&C Transportation dispatch in Los Angeles 24/7 for executive reservations, corporate accounts, and aviation coordination.'
      );
    } else if (pathname.startsWith('/quote/')) {
      updateSeoMeta(
        'Private Transportation Quote | C&C Transportation',
        'Review and accept your customized private transportation quote from C&C Transportation.'
      );
    } else if (pathname === '/admin') {
      updateSeoMeta(
        'Administrator Portal | C&C Transportation',
        'Private dispatch, quote management, CRM, and financial portal for C&C Transportation.'
      );
    }
  }, [pathname]);

  const trackingToken = pathname.startsWith('/track-trip/') ? pathname.slice('/track-trip/'.length) : null;
  if (trackingToken !== null) return <LiveTripLocation key={trackingToken} token={trackingToken} />;

  const isAdminRoute = pathname === '/admin';
  const isPublicQuoteRoute = pathname.startsWith('/quote/') && pathname.length > '/quote/'.length;
  const quoteToken = isPublicQuoteRoute ? pathname.slice('/quote/'.length) : '';
  const matchedService = SERVICE_PAGES.find((s) => s.route === pathname);

  const renderRouteContent = () => {
    if (isAdminRoute) {
      return (
        <AdminDashboard
          onNavigate={navigate}
          onPublicDataChanged={loadPublicData}
        />
      );
    }

    if (isPublicQuoteRoute) {
      return <PublicQuotePage shareToken={quoteToken} onNavigate={navigate} />;
    }

    if (matchedService) {
      return <ServicePage service={matchedService} onNavigate={navigate} />;
    }

    switch (pathname) {
      case '/':
        return (
          <HomePage
            vehicles={vehicles}
            reviews={reviews}
            settings={settings}
            onNavigate={navigate}
          />
        );
      case '/about':
        return <AboutPage onNavigate={navigate} />;
      case '/fleet':
        return <FleetPage vehicles={vehicles} onNavigate={navigate} />;
      case '/reviews':
        return <ReviewsPage reviews={reviews} onNavigate={navigate} />;
      case '/quote':
        return (
          <BookingPage
            mode="quote"
            vehicles={vehicles}
            mapsEnabled={mapsEnabled}
            initialService={searchParams.get('service') || undefined}
            initialVehicleCategory={
              searchParams.get('vehicleCategory') || searchParams.get('vehicle') || undefined
            }
            initialVehicleId={searchParams.get('vehicleId') || undefined}
            onNavigate={navigate}
          />
        );
      case '/book':
        return (
          <BookingPage
            mode="booking"
            vehicles={vehicles}
            mapsEnabled={mapsEnabled}
            initialService={searchParams.get('service') || undefined}
            initialVehicleCategory={
              searchParams.get('vehicleCategory') || searchParams.get('vehicle') || undefined
            }
            initialVehicleId={searchParams.get('vehicleId') || undefined}
            onNavigate={navigate}
          />
        );
      case '/contact':
        return <ContactPage settings={settings} mapsEnabled={mapsEnabled} />;
      default:
        return (
          <HomePage
            vehicles={vehicles}
            reviews={reviews}
            settings={settings}
            onNavigate={navigate}
          />
        );
    }
  };

  const innerApp = (
    <div className="min-h-screen flex flex-col bg-[#0B0B0D]">
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-950 text-amber-100 border-b border-amber-500/40 px-4 py-2.5 text-xs flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-2 max-w-7xl mx-auto">
            <AlertTriangle className="w-4 h-4 text-[#C5A059] shrink-0" />
            <span>
              Daily map preview limit reached for this demo. Click &apos;Provision with Your
              Key&apos; or try again tomorrow.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            className="text-amber-200 hover:text-white p-1"
            aria-label="Dismiss map notice"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {!isAdminRoute && !isPublicQuoteRoute && (
        <Navbar currentPath={pathname} onNavigate={navigate} />
      )}

      <main className="flex-1">{renderRouteContent()}</main>

      {!isAdminRoute && !isPublicQuoteRoute && (
        <Footer settings={settings} onNavigate={navigate} />
      )}
    </div>
  );

  if (mapsEnabled) {
    return (
      <APIProvider apiKey={mapsApiKey} language="en" region="US">
        {innerApp}
      </APIProvider>
    );
  }

  return innerApp;
}
