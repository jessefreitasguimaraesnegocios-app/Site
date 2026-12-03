import { ArrowRight, Check, Clock, Shield, Plane, MapPin } from 'lucide-react';
import {
  GENERATED_IMAGES,
  LA_SERVICE_AREAS,
  SERVICE_PAGES,
} from '../data/services.ts';
import type { CompanySettings, CustomerReview, Vehicle } from '../types/index.ts';
import { formatCurrencyCents } from '../utils/format.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';

interface HomePageProps {
  vehicles: Vehicle[];
  reviews: CustomerReview[];
  settings: CompanySettings;
  onNavigate: (path: string) => void;
}

export function HomePage({ vehicles, reviews, settings, onNavigate }: HomePageProps) {
  return (
    <div>
      {/* 1. HERO SECTION */}
      <section className="relative min-h-[620px] lg:min-h-[720px] flex items-end bg-[#0B0B0D] overflow-hidden">
        <div className="absolute inset-0">
          <ResilientImage
            src={GENERATED_IMAGES.heroSedan}
            alt="Obsidian black Kia EV9 parked outside a modern Beverly Hills estate at dusk"
            className="w-full h-full object-cover object-center"
            fallbackTitle="C&C Transportation Flagship Black Kia EV9"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/65 to-[#0B0B0D]/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0B0B0D]/90 via-[#0B0B0D]/45 to-transparent" />
        </div>

        <div className="relative z-10 max-w-7xl mx-auto w-full px-6 py-16 md:py-24">
          <div className="max-w-2xl">
            <p className="text-xs tracking-[0.22em] uppercase text-[#C5A059] mb-4">
              Los Angeles · Beverly Hills · Southern California
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[64px] font-semibold text-white leading-[1.05] tracking-tight mb-5 text-balance">
              Your Journey. Our Priority.
            </h1>
            <p className="text-base sm:text-lg text-neutral-200 leading-relaxed mb-8 max-w-xl">
              Premium Private Transportation in Los Angeles. Tailored executive transfers, LAX &amp;
              private aviation coordination, and dedicated hourly chauffeur service.
            </p>

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors whitespace-nowrap"
              >
                <span>Book Now</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/quote')}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 border border-white/25 bg-[#0B0B0D]/60 text-white text-sm font-medium hover:bg-white/10 transition-colors whitespace-nowrap"
              >
                <span>Request a Quote</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. KEY STANDARDS STRIP */}
      <section className="bg-[#121317] border-y border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="flex items-start gap-3.5">
            <Clock className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-white">24/7 Live Dispatch</p>
              <p className="text-xs text-neutral-400 mt-1">
                Direct human coordination for early flights and late-night arrivals.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <Plane className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-white">LAX &amp; FBO Specialists</p>
              <p className="text-xs text-neutral-400 mt-1">
                Real-time commercial flight tracking and private tarmac staging at VNY.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <Shield className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-white">Discreet Chauffeurs</p>
              <p className="text-xs text-neutral-400 mt-1">
                Vetted career professionals trained in executive privacy and local corridors.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <MapPin className="w-5 h-5 text-[#C5A059] shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-semibold text-white">Verified Reservations</p>
              <p className="text-xs text-neutral-400 mt-1">
                Every booking is personally reviewed and confirmed by dispatch.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. OUR SERVICES SECTION (Alabaster Editorial Contrast) */}
      <section className="bg-[#F8F7F4] text-[#111216] py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-12 border-b border-neutral-200">
            <div className="max-w-2xl">
              <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D32] font-semibold mb-3">
                Our Services
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#111216] leading-tight text-balance">
                Private Ground Logistics Built Around Your Itinerary
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/quote')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#111216] hover:text-[#8C6D32] transition-colors whitespace-nowrap"
            >
              <span>Request Custom Quote</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-px bg-neutral-200 border border-neutral-200 mt-12">
            {SERVICE_PAGES.map((svc, idx) => (
              <article
                key={svc.slug}
                className={`bg-white p-8 flex flex-col justify-between transition-colors hover:bg-[#FAF9F6] ${
                  idx === 0 ? 'lg:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="text-xs font-mono-tabular text-[#8C6D32] mb-4">
                    0{idx + 1}.
                  </div>
                  <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#111216] mb-3">
                    {svc.title}
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed mb-6">
                    {svc.subtitle}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-neutral-100">
                  <button
                    type="button"
                    onClick={() => onNavigate(svc.route)}
                    className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#111216] hover:text-[#8C6D32] transition-colors"
                  >
                    <span>Explore Service</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(`/book?service=${encodeURIComponent(svc.serviceType)}`)
                    }
                    className="text-xs text-neutral-500 hover:text-[#111216] transition-colors"
                  >
                    Reserve
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. WHY CHOOSE C&C SECTION */}
      <section className="bg-[#0B0B0D] text-white py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-3">
                Why Choose C&amp;C
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white leading-tight mb-6 text-balance">
                Disciplined Execution on Every Corridor
              </h2>
              <p className="text-sm sm:text-base text-neutral-300 leading-relaxed mb-8">
                Unlike app-based rideshare dispatch, every C&amp;C Transportation trip is vetted by
                an experienced Los Angeles dispatcher who confirms vehicle readiness, chauffeur
                staging, and flight timing before your pickup.
              </p>
            </div>

            <div className="space-y-5 border-t border-white/10 pt-8">
              {[
                {
                  num: '01.',
                  title: 'Administrator-Reviewed Reservations',
                  desc: 'No algorithmic guesswork. Every route, stop, and vehicle class is confirmed directly.',
                },
                {
                  num: '02.',
                  title: 'Transparent Quote Proposals',
                  desc: 'Receive itemized trip quotes with expiration dates and one-click online acceptance.',
                },
                {
                  num: '03.',
                  title: 'Tailored Airport & FBO Staging',
                  desc: 'Seamless arrivals across LAX, Van Nuys (VNY), Burbank (BUR), and private terminals.',
                },
                {
                  num: '04.',
                  title: 'Immaculate Late-Model Fleet',
                  desc: 'Obsidian black sedans, extended Cadillac Escalade ESVs, and custom Mercedes Sprinters.',
                },
              ].map((item) => (
                <div key={item.num} className="flex items-start gap-4">
                  <span className="font-mono-tabular text-xs text-[#C5A059] mt-1">
                    {item.num}
                  </span>
                  <div>
                    <h3 className="font-sans text-sm font-semibold text-white">{item.title}</h3>
                    <p className="text-xs text-neutral-400 mt-1 leading-relaxed">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 min-h-[380px]">
            <div className="h-full border border-white/10 overflow-hidden relative">
              <ResilientImage
                src={GENERATED_IMAGES.privateAviation}
                alt="Obsidian black Kia EV9 staged beside private jet at Van Nuys Airport"
                className="w-full h-full object-cover"
                fallbackTitle="Van Nuys Private Aviation Ground Transfer"
              />
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B0B0D]/95 via-[#0B0B0D]/60 to-transparent p-8">
                <p className="text-xs uppercase tracking-[0.18em] text-[#C5A059] mb-1">
                  Private Aviation &amp; FBO Transfers
                </p>
                <p className="font-display text-2xl text-white">
                  Direct tarmac and FBO coordination across Van Nuys, LAX PS, and Burbank.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. FLEET PRESENTATION */}
      <section className="bg-[#121317] border-y border-white/10 py-20 md:py-28">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-3">
                Our Fleet
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-white leading-tight text-balance">
                Signature Vehicles Maintained to Showroom Standard
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/fleet')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#C5A059] hover:text-[#D6B676] transition-colors whitespace-nowrap"
            >
              <span>View Full Fleet</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div
            className={`grid grid-cols-1 md:grid-cols-2 ${
              vehicles.length >= 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3'
            } gap-6`}
          >
            {vehicles.slice(0, 4).map((vehicle) => (
              <article
                key={vehicle.id}
                className="bg-[#0B0B0D] border border-white/10 flex flex-col justify-between overflow-hidden"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-[#16181D]">
                    <ResilientImage
                      src={vehicle.imageUrl}
                      alt={vehicle.name}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-500"
                      fallbackTitle={vehicle.name}
                    />
                  </div>
                  <div className="p-6">
                    <div className="flex items-center gap-2 text-xs text-neutral-400 mb-2">
                      <span className="capitalize">{vehicle.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">Up to {vehicle.passengerCapacity} Passengers</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{vehicle.luggageCapacity} Luggage</span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-white mb-3">
                      {vehicle.name}
                    </h3>
                    <p className="text-sm text-neutral-400 leading-relaxed mb-5">
                      {vehicle.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 pb-6 pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                  <div className="text-xs text-neutral-400">
                    From{' '}
                    <span className="font-mono-tabular text-sm text-white font-medium">
                      {formatCurrencyCents(vehicle.hourlyRateCents)}/hr
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onNavigate(
                        `/book?vehicle=${encodeURIComponent(vehicle.category)}&vehicleId=${encodeURIComponent(vehicle.id)}`
                      )
                    }
                    className="px-4 py-2 bg-[#C5A059] text-[#0B0B0D] text-xs font-semibold hover:bg-[#D6B676] transition-colors whitespace-nowrap"
                  >
                    Reserve Vehicle
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. CLIENT REVIEWS (Strictly Verified Firestore Data — No Invented Testimonials) */}
      <section className="bg-[#F8F7F4] text-[#111216] py-20 md:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D32] font-semibold mb-3">
                Client Feedback
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#111216] leading-tight text-balance">
                Verified Client Experiences
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/reviews')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#111216] hover:text-[#8C6D32] transition-colors whitespace-nowrap"
            >
              <span>Read &amp; Share Reviews</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <blockquote
                  key={rev.id}
                  className="bg-white border border-neutral-200 p-7 flex flex-col justify-between"
                >
                  <div>
                    <p className="text-xs text-[#8C6D32] font-medium mb-3">
                      {rev.serviceType} · {rev.rating}/5
                    </p>
                    <p className="text-sm text-neutral-700 leading-relaxed mb-6">
                      &ldquo;{rev.quote}&rdquo;
                    </p>
                  </div>
                  <footer className="pt-4 border-t border-neutral-100">
                    <p className="text-sm font-semibold text-[#111216]">{rev.clientName}</p>
                    {rev.clientRole && (
                      <p className="text-xs text-neutral-500 mt-0.5">{rev.clientRole}</p>
                    )}
                  </footer>
                </blockquote>
              ))}
            </div>
          ) : (
            <div className="bg-white border border-neutral-200 p-8 md:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <h3 className="font-display text-2xl font-semibold text-[#111216] mb-2">
                  Published Only From Verified Trips
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  C&amp;C Transportation publishes only genuine client feedback submitted after
                  completed journeys—never fabricated quotes or synthetic ratings. Recently rode with
                  us in Los Angeles? Share your experience directly on our Reviews page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/reviews')}
                className="px-6 py-3 bg-[#111216] text-white text-sm font-medium hover:bg-neutral-800 transition-colors whitespace-nowrap"
              >
                Submit Client Review
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 7. SERVICE AREAS & DIRECT CONTACT CTA */}
      <section className="bg-[#0B0B0D] text-white py-20 md:py-24">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-3">
              Service Coverage
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mb-6">
              Serving Greater Los Angeles &amp; Southern California
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-3 gap-x-6 text-sm text-neutral-300">
              {(settings.serviceAreas?.length ? settings.serviceAreas : LA_SERVICE_AREAS).map(
                (area) => (
                  <div key={area} className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#C5A059] shrink-0" />
                    <span>{area}</span>
                  </div>
                )
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#121317] border border-white/10 p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-2">
                24/7 Dispatch Desk
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-semibold text-white mb-4">
                Reserve Your Chauffeur
              </h3>
              <p className="text-sm text-neutral-400 leading-relaxed mb-6">
                Submit your itinerary online for review and confirmation, or contact our Los Angeles
                dispatch team directly for multi-vehicle roadshows and private aviation requests.
              </p>
              <div className="space-y-2 text-sm mb-8">
                <p className="text-white font-medium">{settings.phone}</p>
                <p className="text-neutral-300">{settings.dispatchEmail}</p>
                <p className="text-neutral-400">{settings.operatingHours}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="flex-1 px-5 py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors whitespace-nowrap"
              >
                Book Now
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="flex-1 px-5 py-3 border border-white/20 text-white text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap"
              >
                Contact Us
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
