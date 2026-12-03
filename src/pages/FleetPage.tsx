import { useState } from 'react';
import { ArrowRight, Briefcase, Users } from 'lucide-react';
import type { Vehicle, VehicleCategory } from '../types/index.ts';
import { formatCurrencyCents } from '../utils/format.ts';
import { ResilientImage } from '../components/ResilientImage.tsx';

interface FleetPageProps {
  vehicles: Vehicle[];
  onNavigate: (path: string) => void;
}

export function FleetPage({ vehicles, onNavigate }: FleetPageProps) {
  const [filter, setFilter] = useState<'all' | VehicleCategory>('all');

  const filtered =
    filter === 'all' ? vehicles : vehicles.filter((v) => v.category === filter);

  return (
    <div className="bg-[#0B0B0D] text-white min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-24">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 border-b border-white/10">
          <div className="max-w-2xl">
            <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059] mb-3">Our Fleet</p>
            <h1 className="font-display text-4xl sm:text-6xl font-semibold text-white leading-tight mb-4">
              Bespoke Executive Vehicles
            </h1>
            <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
              Every vehicle in the C&amp;C Transportation fleet is uniform obsidian black,
              non-smoking, commercially insured, and prepared to showroom standard before dispatch.
            </p>
          </div>

          {/* Interactive Filter Controls */}
          <div className="flex flex-wrap items-center gap-1.5 bg-[#121317] p-1.5 border border-white/10">
            {(
              [
                { key: 'all', label: 'All Vehicles' },
                { key: 'sedan', label: 'Executive Sedans' },
                { key: 'suv', label: 'Luxury SUVs' },
                { key: 'sprinter', label: 'Sprinter Vans' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFilter(tab.key)}
                className={`px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                  filter === tab.key
                    ? 'bg-[#C5A059] text-[#0B0B0D]'
                    : 'text-neutral-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-12 space-y-10">
          {filtered.length === 0 ? (
            <div className="border border-white/10 bg-[#121317] p-12 text-center">
              <p className="text-neutral-300 mb-4">
                No vehicles match the selected category right now.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="px-5 py-2.5 bg-[#C5A059] text-[#0B0B0D] text-xs font-semibold"
              >
                Show All Fleet Vehicles
              </button>
            </div>
          ) : (
            filtered.map((vehicle) => (
              <article
                key={vehicle.id}
                className="bg-[#121317] border border-white/10 grid grid-cols-1 lg:grid-cols-12 overflow-hidden"
              >
                <div className="lg:col-span-5 aspect-[4/3] lg:aspect-auto bg-[#16181D]">
                  <ResilientImage
                    src={vehicle.imageUrl}
                    alt={vehicle.name}
                    className="w-full h-full object-cover"
                    fallbackTitle={vehicle.name}
                  />
                </div>

                <div className="lg:col-span-7 p-8 md:p-10 flex flex-col justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-neutral-400 mb-3">
                      <span className="uppercase tracking-wider text-[#C5A059] font-medium">
                        {vehicle.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Users className="w-3.5 h-3.5" />
                        Up to {vehicle.passengerCapacity} passengers
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Briefcase className="w-3.5 h-3.5" />
                        {vehicle.luggageCapacity} luggage items
                      </span>
                    </div>

                    <h2 className="font-display text-3xl sm:text-4xl font-semibold text-white mb-4">
                      {vehicle.name}
                    </h2>
                    <p className="text-sm sm:text-base text-neutral-300 leading-relaxed mb-6">
                      {vehicle.description}
                    </p>

                    {vehicle.amenities && vehicle.amenities.length > 0 && (
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-neutral-400 mb-8">
                        {vehicle.amenities.map((amenity, idx) => (
                          <span key={amenity}>
                            {amenity}
                            {idx < (vehicle.amenities?.length ?? 0) - 1 && (
                              <span className="ml-4 text-neutral-600" aria-hidden="true">
                                /
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-6 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-6 text-xs text-neutral-400">
                      <div>
                        <span className="block text-neutral-500">Hourly Rate</span>
                        <span className="font-mono-tabular text-base text-white font-medium">
                          {formatCurrencyCents(vehicle.hourlyRateCents)}/hr
                        </span>
                      </div>
                      <div>
                        <span className="block text-neutral-500">Point Transfer Base</span>
                        <span className="font-mono-tabular text-base text-white font-medium">
                          {formatCurrencyCents(vehicle.baseTransferRateCents)}
                        </span>
                      </div>
                      {vehicle.minimumHours && (
                        <div>
                          <span className="block text-neutral-500">Hourly Minimum</span>
                          <span className="font-mono-tabular text-base text-white font-medium">
                            {vehicle.minimumHours} hrs
                          </span>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(
                          `/book?vehicle=${encodeURIComponent(vehicle.category)}&vehicleId=${encodeURIComponent(vehicle.id)}`
                        )
                      }
                      className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors whitespace-nowrap"
                    >
                      <span>Book This Vehicle</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
