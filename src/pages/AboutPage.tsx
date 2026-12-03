import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { GENERATED_IMAGES } from '../data/services.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';

interface AboutPageProps {
  onNavigate: (path: string) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  return (
    <div className="bg-[#0B0B0D] text-white">
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059] mb-4">About Us</p>
          <h1 className="font-display text-4xl sm:text-6xl font-semibold text-white leading-tight mb-6 text-balance">
            Built for Quiet Precision in Los Angeles
          </h1>
          <p className="text-base text-neutral-300 leading-relaxed mb-5">
            C&amp;C Transportation is a private executive transportation firm headquartered in Los
            Angeles, California. We serve corporate leaders, private aviation passengers, studio
            production teams, diplomatic visitors, and discerning families throughout Southern
            California.
          </p>
          <p className="text-base text-neutral-300 leading-relaxed mb-8">
            Our operating philosophy is intentionally straightforward: every vehicle is meticulously
            prepared, every chauffeur arrives early and dressed in formal attire, and every
            reservation is personally reviewed by our dispatch desk before confirmation.
          </p>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => onNavigate('/book')}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors"
            >
              <span>Book a Reservation</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/fleet')}
              className="px-6 py-3 border border-white/20 text-white text-sm font-medium hover:bg-white/5 transition-colors"
            >
              Explore Our Fleet
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] border border-white/10 overflow-hidden">
            <ResilientImage
              src={GENERATED_IMAGES.airportChauffeur}
              alt="C&C Transportation private chauffeur assisting executive client into a black Kia EV9 at terminal curb"
              className="w-full h-full object-cover"
              fallbackTitle="C&C Transportation Executive Chauffeur"
            />
          </div>
        </div>
      </section>

      <section className="bg-[#F8F7F4] text-[#111216] py-20">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D32] font-semibold mb-3">
            Operating Standards
          </p>
          <h2 className="font-display text-3xl sm:text-5xl font-semibold text-[#111216] mb-12">
            What Defines Every Trip
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                title: 'Confidentiality & Discretion',
                body: 'Executive conversations, travel manifests, and residential addresses remain strictly private across dispatch and in-cabin operations.',
              },
              {
                title: 'Human Dispatch Oversight',
                body: 'Reservation requests are never auto-assigned to unverified pools. Our team reviews flight tails, traffic windows, and vehicle sizing before confirming.',
              },
              {
                title: 'Dedicated Fleet Preparation',
                body: 'Interior detailing, climate calibration, and mechanical inspection are completed prior to every departure from our Los Angeles staging base.',
              },
            ].map((item) => (
              <div key={item.title} className="bg-white border border-neutral-200 p-8">
                <CheckCircle2 className="w-5 h-5 text-[#8C6D32] mb-4" strokeWidth={1.5} />
                <h3 className="font-display text-2xl font-semibold text-[#111216] mb-3">
                  {item.title}
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
