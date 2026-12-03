import { ArrowRight, Check } from 'lucide-react';
import type { ServiceDetailContent } from '../data/services.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';

interface ServicePageProps {
  service: ServiceDetailContent;
  onNavigate: (path: string) => void;
}

export function ServicePage({ service, onNavigate }: ServicePageProps) {
  return (
    <div className="bg-[#0B0B0D] text-white">
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059] mb-4">
              C&amp;C Service Division
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold text-white leading-tight mb-5 text-balance">
              {service.title}
            </h1>
            <p className="text-lg text-neutral-200 leading-relaxed mb-6">{service.subtitle}</p>
            <p className="text-sm sm:text-base text-neutral-400 leading-relaxed mb-8">
              {service.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-4">
            <button
              type="button"
              onClick={() =>
                onNavigate(`/book?service=${encodeURIComponent(service.serviceType)}`)
              }
              className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors whitespace-nowrap"
            >
              <span>Book {service.title}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                onNavigate(`/quote?service=${encodeURIComponent(service.serviceType)}`)
              }
              className="px-6 py-3.5 border border-white/20 text-white text-sm font-medium hover:bg-white/5 transition-colors whitespace-nowrap"
            >
              Request a Quote
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 min-h-[340px]">
          <div className="h-full border border-white/10 overflow-hidden">
            <ResilientImage
              src={service.imageUrl}
              alt={service.imageAlt}
              className="w-full h-full object-cover"
              fallbackTitle={service.title}
            />
          </div>
        </div>
      </section>

      <section className="bg-[#F8F7F4] text-[#111216] py-20">
        <div className="max-w-7xl mx-auto px-6 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D32] font-semibold mb-3">
              Service Highlights
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#111216] mb-8">
              Included With Every {service.title} Booking
            </h2>
            <ul className="space-y-4">
              {service.highlights.map((item) => (
                <li
                  key={item}
                  className="bg-white border border-neutral-200 p-5 flex items-start gap-3.5"
                >
                  <Check className="w-4 h-4 text-[#8C6D32] shrink-0 mt-1" />
                  <span className="text-sm text-neutral-800 leading-relaxed">{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-5 space-y-8">
            <div className="bg-white border border-neutral-200 p-8">
              <p className="text-xs uppercase tracking-[0.2em] text-[#8C6D32] font-semibold mb-4">
                Execution Protocol
              </p>
              <div className="space-y-6">
                {service.protocols.map((proto, index) => (
                  <div key={proto.title} className="border-b border-neutral-100 last:border-0 pb-4 last:pb-0">
                    <p className="text-xs font-mono-tabular text-[#8C6D32] mb-1">0{index + 1}.</p>
                    <h3 className="font-sans text-sm font-semibold text-[#111216] mb-1">
                      {proto.title}
                    </h3>
                    <p className="text-xs text-neutral-600 leading-relaxed">{proto.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#121317] text-white p-8">
              <p className="text-xs uppercase tracking-[0.2em] text-[#C5A059] mb-3">Ideal For</p>
              <ul className="space-y-2.5 text-sm text-neutral-300 mb-6">
                {service.idealFor.map((useCase) => (
                  <li key={useCase} className="flex items-start gap-2.5">
                    <span className="text-[#C5A059]">·</span>
                    <span>{useCase}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() =>
                  onNavigate(`/book?service=${encodeURIComponent(service.serviceType)}`)
                }
                className="w-full py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors"
              >
                Reserve This Service
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
