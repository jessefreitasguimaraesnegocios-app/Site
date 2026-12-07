import { LA_SERVICE_AREAS, SERVICE_PAGES } from '../data/services.ts';
import type { CompanySettings } from '../types/index.ts';

interface FooterProps {
  settings: CompanySettings;
  onNavigate: (path: string) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-[#08080A] border-t border-white/10 text-neutral-300">
      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12">
        <div>
          <p className="font-display text-2xl font-semibold text-white mb-3">
            C&amp;C Transportation
          </p>
          <p className="text-sm text-neutral-400 leading-relaxed mb-5">
            Private executive transportation, airport transfers, and bespoke chauffeur service
            across Los Angeles, Beverly Hills, and Southern California.
          </p>
          <div className="space-y-1.5 text-sm">
            <a
              href={`tel:${settings.phone.replace(/[^+\d]/g, '')}`}
              className="block w-fit font-medium text-white hover:underline"
            >
              {settings.phone}
            </a>
            <p className="text-neutral-400">{settings.dispatchEmail}</p>
            <p className="text-neutral-400">{settings.city}</p>
            <p className="text-xs text-neutral-500 pt-1">{settings.operatingHours}</p>
          </div>
        </div>

        <div>
          <h3 className="font-sans text-xs font-semibold tracking-wider uppercase text-[#C5A059] mb-4">
            Chauffeur Services
          </h3>
          <ul className="space-y-2.5 text-sm">
            {SERVICE_PAGES.map((svc) => (
              <li key={svc.slug}>
                <a
                  href={svc.route}
                  onClick={(e) => go(e, svc.route)}
                  className="text-neutral-400 hover:text-white transition-colors"
                >
                  {svc.title}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-sans text-xs font-semibold tracking-wider uppercase text-[#C5A059] mb-4">
            Company &amp; Reservations
          </h3>
          <ul className="space-y-2.5 text-sm">
            <li>
              <a href="/about" onClick={(e) => go(e, '/about')} className="text-neutral-400 hover:text-white transition-colors">
                About Us
              </a>
            </li>
            <li>
              <a href="/fleet" onClick={(e) => go(e, '/fleet')} className="text-neutral-400 hover:text-white transition-colors">
                Our Fleet
              </a>
            </li>
            <li>
              <a href="/reviews" onClick={(e) => go(e, '/reviews')} className="text-neutral-400 hover:text-white transition-colors">
                Customer Reviews
              </a>
            </li>
            <li>
              <a href="/quote" onClick={(e) => go(e, '/quote')} className="text-neutral-400 hover:text-white transition-colors">
                Request a Quote
              </a>
            </li>
            <li>
              <a href="/book" onClick={(e) => go(e, '/book')} className="text-neutral-400 hover:text-white transition-colors">
                Book Reservation
              </a>
            </li>
            <li>
              <a href="/contact" onClick={(e) => go(e, '/contact')} className="text-neutral-400 hover:text-white transition-colors">
                Contact Us
              </a>
            </li>
            <li>
              <a href="/admin" onClick={(e) => go(e, '/admin')} className="text-neutral-400 hover:text-[#C5A059] transition-colors">
                Administrator Portal
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-sans text-xs font-semibold tracking-wider uppercase text-[#C5A059] mb-4">
            Primary Service Areas
          </h3>
          <p className="text-sm text-neutral-400 leading-relaxed">
            {(settings.serviceAreas?.length ? settings.serviceAreas : LA_SERVICE_AREAS)
              .slice(0, 12)
              .join(' · ')}
          </p>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <p>&copy; {new Date().getFullYear()} C&amp;C Transportation. Los Angeles, California.</p>
          <div className="flex items-center gap-6">
            <span>All-USD Billing (Chase Business)</span>
            <span>Time Zone: America/Los_Angeles</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
