import { useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { SERVICE_PAGES } from '../data/services.ts';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPath, onNavigate }: NavbarProps) {
  const [servicesOpen, setServicesOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (path: string) => {
    setServicesOpen(false);
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#0B0B0D]/95 backdrop-blur-md border-b border-white/10">
      <div className="max-w-7xl mx-auto px-6 h-16 md:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            handleLink('/');
          }}
          className="font-display text-2xl font-semibold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059]"
        >
          C&amp;C Transportation
        </a>

        {/* Zone 2: 5 concise single-line text navigation links */}
        <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-neutral-300">
          <div
            className="relative"
            onMouseEnter={() => setServicesOpen(true)}
            onMouseLeave={() => setServicesOpen(false)}
          >
            <button
              type="button"
              onClick={() => setServicesOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 py-2 hover:text-white transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A059] ${
                SERVICE_PAGES.some((s) => s.route === currentPath) ? 'text-[#C5A059]' : ''
              }`}
              aria-expanded={servicesOpen}
            >
              <span>Services</span>
              <ChevronDown className="w-3.5 h-3.5" />
            </button>

            {servicesOpen && (
              <div className="absolute left-0 top-full pt-2 w-72">
                <div className="bg-[#121317] border border-white/15 py-2 shadow-2xl">
                  {SERVICE_PAGES.map((svc) => (
                    <a
                      key={svc.slug}
                      href={svc.route}
                      onClick={(e) => {
                        e.preventDefault();
                        handleLink(svc.route);
                      }}
                      className={`block px-4 py-2.5 text-sm transition-colors ${
                        currentPath === svc.route
                          ? 'text-[#C5A059] bg-white/5'
                          : 'text-neutral-200 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {svc.title}
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          <a
            href="/fleet"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/fleet');
            }}
            className={`py-2 hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/fleet' ? 'text-[#C5A059]' : ''
            }`}
          >
            Fleet
          </a>

          <a
            href="/about"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/about');
            }}
            className={`py-2 hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/about' ? 'text-[#C5A059]' : ''
            }`}
          >
            About
          </a>

          <a
            href="/reviews"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/reviews');
            }}
            className={`py-2 hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/reviews' ? 'text-[#C5A059]' : ''
            }`}
          >
            Reviews
          </a>

          <a
            href="/contact"
            onClick={(e) => {
              e.preventDefault();
              handleLink('/contact');
            }}
            className={`py-2 hover:text-white transition-colors whitespace-nowrap shrink-0 ${
              currentPath === '/contact' ? 'text-[#C5A059]' : ''
            }`}
          >
            Contact
          </a>
        </nav>

        {/* Zone 3: 1 primary CTA + Mobile Drawer Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleLink('/book')}
            className="hidden sm:inline-flex items-center justify-center px-5 py-2.5 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Book Now
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-11 h-11 text-white border border-white/15 hover:bg-white/5"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-[#101115] border-t border-white/10 max-h-[82vh] overflow-y-auto px-6 py-6 space-y-5">
          <div className="space-y-1">
            <p className="text-xs text-neutral-400 pb-2">Chauffeur Services</p>
            {SERVICE_PAGES.map((svc) => (
              <a
                key={svc.slug}
                href={svc.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(svc.route);
                }}
                className="block py-2.5 text-base text-neutral-200 hover:text-[#C5A059]"
              >
                {svc.title}
              </a>
            ))}
          </div>

          <div className="border-t border-white/10 pt-4 space-y-1">
            {[
              { label: 'Our Fleet', path: '/fleet' },
              { label: 'About Us', path: '/about' },
              { label: 'Customer Reviews', path: '/reviews' },
              { label: 'Request a Quote', path: '/quote' },
              { label: 'Contact Us', path: '/contact' },
              { label: 'Admin Portal', path: '/admin' },
            ].map((item) => (
              <a
                key={item.path}
                href={item.path}
                onClick={(e) => {
                  e.preventDefault();
                  handleLink(item.path);
                }}
                className="block py-2.5 text-base text-neutral-200 hover:text-[#C5A059]"
              >
                {item.label}
              </a>
            ))}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => handleLink('/book')}
              className="w-full py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors"
            >
              Book Now
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
