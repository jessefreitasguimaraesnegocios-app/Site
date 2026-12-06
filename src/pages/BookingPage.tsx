import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Moon, Plus, ShieldCheck, Sun, Trash2 } from 'lucide-react';
import { submitBookingRequest } from '../services/firestoreService.ts';
import type { RouteMetrics, ServiceType, Vehicle } from '../types/index.ts';
import {
  formatDurationMinutes,
  formatUSDate,
  formatUSTime,
  getTodayLADateString,
} from '../utils/format.ts';
import { FreeAddressInput } from '../components/maps/FreeAddressInput.tsx';
import { AddressAutocompleteInput } from '../components/maps/AddressAutocompleteInput.tsx';
import { RoutePreviewMap } from '../components/maps/RoutePreviewMap.tsx';

interface BookingPageProps {
  mode: 'booking' | 'quote';
  vehicles: Vehicle[];
  mapsEnabled: boolean;
  initialService?: string;
  initialVehicleCategory?: string;
  initialVehicleId?: string;
  onNavigate: (path: string) => void;
}

const SERVICE_TYPES: ServiceType[] = [
  'Airport Transfer',
  'Point-to-Point',
  'Hourly Chauffeur',
  'Corporate Transportation',
  'Private Aviation',
  'Special Events',
  'Long Distance',
];

export function BookingPage({
  mode,
  vehicles,
  mapsEnabled,
  initialService,
  initialVehicleCategory,
  initialVehicleId,
  onNavigate,
}: BookingPageProps) {
  const validInitialService = SERVICE_TYPES.includes(initialService as ServiceType)
    ? (initialService as ServiceType)
    : 'Airport Transfer';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pickupAddress, setPickupAddress] = useState('');
  const [destinationAddress, setDestinationAddress] = useState('');
  const [pickupLatLng, setPickupLatLng] = useState<{ lat: number; lng: number } | undefined>();
  const [destinationLatLng, setDestinationLatLng] = useState<{ lat: number; lng: number } | undefined>();
  const [pickupDate, setPickupDate] = useState(getTodayLADateString());
  const [pickupTime, setPickupTime] = useState('09:00');
  const [passengers, setPassengers] = useState(2);
  const [luggage, setLuggage] = useState(2);
  const [serviceType, setServiceType] = useState<ServiceType>(validInitialService);
  const [preferredVehicleCategory, setPreferredVehicleCategory] = useState(
    initialVehicleCategory || 'sedan'
  );
  const [selectedVehicleId, setSelectedVehicleId] = useState(initialVehicleId || '');
  const [airline, setAirline] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [additionalStops, setAdditionalStops] = useState<string[]>([]);
  const [tripMode, setTripMode] = useState<'one_way' | 'round_trip'>('one_way');
  const [returnDate, setReturnDate] = useState('');
  const [returnTime, setReturnTime] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [routeMetrics, setRouteMetrics] = useState<RouteMetrics | null>(null);
  const [embeddedDirections, setEmbeddedDirections] = useState('');
  const [darkMap, setDarkMap] = useState(false);
  const origin = pickupAddress.trim();
  const destination = destinationAddress.trim();
  const hasAddresses = origin.length >= 3 && destination.length >= 3;
  const stopAddresses = additionalStops.map((stop) => stop.trim()).filter(Boolean);

  useEffect(() => {
    if (mapsEnabled || !hasAddresses) {
      setEmbeddedDirections('');
      return;
    }
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams({
        saddr: origin,
        daddr: destination,
        dirflg: 'd',
        output: 'embed',
        hl: 'en',
      });
      setEmbeddedDirections('https://www.google.com/maps?' + params);
    }, 800);
    return () => window.clearTimeout(timer);
  }, [mapsEnabled, hasAddresses, origin, destination]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    fullName: string;
    pickupDate: string;
    pickupTime: string;
    pickupAddress: string;
    destinationAddress: string;
    serviceType: ServiceType;
    estimatedMiles?: number;
    estimatedMinutes?: number;
  } | null>(null);

  const isAviationOrAirport =
    serviceType === 'Airport Transfer' || serviceType === 'Private Aviation';

  const selectedVehicle = useMemo(
    () =>
      vehicles.find((v) => v.id === selectedVehicleId) ||
      vehicles.find((v) => v.category === preferredVehicleCategory),
    [vehicles, selectedVehicleId, preferredVehicleCategory]
  );

  const addStop = () => {
    if (additionalStops.length < 5) {
      setAdditionalStops((prev) => [...prev, '']);
    }
  };

  const updateStop = (index: number, value: string) => {
    setAdditionalStops((prev) => prev.map((s, i) => (i === index ? value : s)));
  };

  const removeStop = (index: number) => {
    setAdditionalStops((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please enter a valid phone number.');
      return;
    }
    if (pickupAddress.trim().length < 3 || destinationAddress.trim().length < 3) {
      setError('Please enter both pickup and destination addresses.');
      return;
    }
    if (!pickupDate || !pickupTime) {
      setError('Please choose a pickup date and time.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await submitBookingRequest({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        pickupAddress: pickupAddress.trim(),
        destinationAddress: destinationAddress.trim(),
        pickupDate,
        pickupTime,
        passengers,
        luggage,
        serviceType,
        preferredVehicleCategory,
        vehicleId: selectedVehicle?.id,
        airline: airline.trim() || undefined,
        flightNumber: flightNumber.trim() || undefined,
        additionalStops: additionalStops.map((s) => s.trim()).filter(Boolean),
        tripMode,
        returnDate: tripMode === 'round_trip' ? returnDate : undefined,
        returnTime: tripMode === 'round_trip' ? returnTime : undefined,
        specialInstructions: specialInstructions.trim() || undefined,
        estimatedMiles: routeMetrics?.miles,
        estimatedMinutes: routeMetrics?.minutes,
        source: mode === 'quote' ? 'web_quote' : 'web_booking',
      });

      setConfirmation({
        referenceCode: result.referenceCode,
        fullName: fullName.trim(),
        pickupDate,
        pickupTime,
        pickupAddress: pickupAddress.trim(),
        destinationAddress: destinationAddress.trim(),
        serviceType,
        estimatedMiles: routeMetrics?.miles,
        estimatedMinutes: routeMetrics?.minutes,
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setError('We could not submit your request at this moment. Please check your entries and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmation) {
    return (
      <div className="bg-[#0B0B0D] text-white min-h-screen py-20 px-6">
        <div className="max-w-2xl mx-auto bg-[#121317] border border-[#C5A059]/40 p-8 md:p-12">
          <div className="flex items-center gap-3 text-[#C5A059] mb-4">
            <CheckCircle2 className="w-6 h-6" />
            <span className="text-xs uppercase tracking-[0.2em] font-semibold">
              Request Submitted for Dispatch Review
            </span>
          </div>

          <h1 className="font-display text-4xl font-semibold text-white mb-3">
            Thank You, {confirmation.fullName}
          </h1>
          <p className="text-sm text-neutral-300 leading-relaxed mb-8">
            Your {mode === 'quote' ? 'quote' : 'reservation'} request has been logged with our Los
            Angeles dispatch team. Reservations are not auto-confirmed—an administrator will review
            route timing, vehicle availability, and send your finalized confirmation or custom quote
            shortly.
          </p>

          <div className="bg-[#0B0B0D] border border-white/10 p-6 space-y-3 text-sm mb-8">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-neutral-400">Booking Reference</span>
              <span className="font-mono-tabular text-lg font-semibold text-[#C5A059]">
                {confirmation.referenceCode}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Service Type</span>
              <span className="text-white">{confirmation.serviceType}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-neutral-400">Scheduled Pickup</span>
              <span className="font-mono-tabular text-white">
                {formatUSDate(confirmation.pickupDate)} at {formatUSTime(confirmation.pickupTime)} PT
              </span>
            </div>
            <div className="pt-2 border-t border-white/10">
              <span className="block text-xs text-neutral-400 mb-1">Route</span>
              <p className="text-neutral-200">{confirmation.pickupAddress}</p>
              <p className="text-[#C5A059] text-xs my-1">to</p>
              <p className="text-neutral-200">{confirmation.destinationAddress}</p>
            </div>
            {typeof confirmation.estimatedMiles === 'number' && (
              <div className="flex items-center justify-between pt-2 border-t border-white/10 text-xs">
                <span className="text-neutral-400">Estimated Distance &amp; Drive Time</span>
                <span className="font-mono-tabular text-white">
                  {confirmation.estimatedMiles.toFixed(1)} miles ·{' '}
                  {formatDurationMinutes(confirmation.estimatedMinutes)}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="px-6 py-3 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors"
            >
              Submit Another Request
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-6 py-3 border border-white/20 text-white text-sm font-medium hover:bg-white/5 transition-colors"
            >
              Return Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#0B0B0D] text-white min-h-screen">
      <section className="max-w-7xl mx-auto px-6 py-16 md:py-20">
        <div className="max-w-3xl pb-10 border-b border-white/10">
          <p className="text-xs uppercase tracking-[0.22em] text-[#C5A059] mb-3">
            {mode === 'quote' ? 'Custom Rate Proposal' : 'Private Chauffeur Reservation'}
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-white leading-tight mb-3">
            {mode === 'quote' ? 'Request a Custom Quote' : 'Book Your Chauffeur'}
          </h1>
          <p className="text-sm sm:text-base text-neutral-300 leading-relaxed">
            No account required. Submit your trip itinerary below—every request is personally
            reviewed by C&amp;C Transportation dispatch before confirmation.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-10">
          {/* Left Column: Complete Reservation Form */}
          <div className="lg:col-span-7 space-y-8">
            {/* Passenger Contact */}
            <div className="bg-[#121317] border border-white/10 p-6 md:p-8 space-y-5">
              <h2 className="font-display text-2xl text-white">01. Passenger Details</h2>
              <div>
                <label htmlFor="b-name" className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Full Name <span className="text-[#C5A059]">*</span>
                </label>
                <input
                  id="b-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="First and last name"
                  className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="b-email" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Email Address <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="b-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div>
                  <label htmlFor="b-phone" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Phone Number <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="b-phone"
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(310) 555-0199"
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
              </div>
            </div>

            {/* Service & Route */}
            <div className="bg-[#121317] border border-white/10 p-6 md:p-8 space-y-5">
              <h2 className="font-display text-2xl text-white">02. Route &amp; Schedule</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="b-service" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Service Type <span className="text-[#C5A059]">*</span>
                  </label>
                  <select
                    id="b-service"
                    value={serviceType}
                    onChange={(e) => setServiceType(e.target.value as ServiceType)}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  >
                    {SERVICE_TYPES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Trip Type
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-[#0B0B0D] p-1 border border-white/15">
                    <button
                      type="button"
                      onClick={() => setTripMode('one_way')}
                      className={`py-2 text-xs font-medium transition-colors ${
                        tripMode === 'one_way'
                          ? 'bg-[#C5A059] text-[#0B0B0D]'
                          : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      One-Way
                    </button>
                    <button
                      type="button"
                      onClick={() => setTripMode('round_trip')}
                      className={`py-2 text-xs font-medium transition-colors ${
                        tripMode === 'round_trip'
                          ? 'bg-[#C5A059] text-[#0B0B0D]'
                          : 'text-neutral-300 hover:text-white'
                      }`}
                    >
                      Round Trip
                    </button>
                  </div>
                </div>
              </div>

              {mapsEnabled ? (
                <>
                  <AddressAutocompleteInput
                    id="b-pickup"
                    label="Pickup Address"
                    required
                    value={pickupAddress}
                    placeholder="LAX Terminal, hotel, or Los Angeles street address"
                    onChange={(val) => {
                      setPickupAddress(val);
                      setPickupLatLng(undefined);
                    }}
                    onSelectLocation={({ address, latLng }) => {
                      setPickupAddress(address);
                      setPickupLatLng(latLng);
                    }}
                  />

                  <AddressAutocompleteInput
                    id="b-destination"
                    label="Destination Address"
                    required
                    value={destinationAddress}
                    placeholder="Destination address, airport, or FBO terminal"
                    onChange={(val) => {
                      setDestinationAddress(val);
                      setDestinationLatLng(undefined);
                    }}
                    onSelectLocation={({ address, latLng }) => {
                      setDestinationAddress(address);
                      setDestinationLatLng(latLng);
                    }}
                  />
                </>
              ) : (
                <>
                  <FreeAddressInput
                    id="b-pickup"
                    label="Pickup Address"
                    required
                    value={pickupAddress}
                    placeholder="LAX Terminal, hotel, or Los Angeles street address"
                    onChange={setPickupAddress}
                  />
                  <FreeAddressInput
                    id="b-destination"
                    label="Destination Address"
                    required
                    value={destinationAddress}
                    placeholder="Destination address, airport, or FBO terminal"
                    onChange={setDestinationAddress}
                  />
                </>
              )}

              {/* Additional Stops */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-neutral-300">
                    Additional Stops (Optional)
                  </span>
                  {additionalStops.length < 5 && (
                    <button
                      type="button"
                      onClick={addStop}
                      className="inline-flex items-center gap-1 text-xs text-[#C5A059] hover:text-[#D6B676]"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Stop</span>
                    </button>
                  )}
                </div>
                {additionalStops.length > 0 && (
                  <div className="space-y-2.5">
                    {additionalStops.map((stop, idx) => (
                      <div key={idx} className="flex items-end gap-2">
                        <div className="flex-1 min-w-0">
                          <FreeAddressInput
                            id={`b-stop-${idx}`}
                            label={`Stop ${idx + 1}`}
                            value={stop}
                            placeholder="Street address, hotel, or terminal"
                            onChange={(value) => updateStop(idx, value)}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => removeStop(idx)}
                          className="p-2.5 border border-white/15 text-neutral-400 hover:text-red-400"
                          aria-label={`Remove stop ${idx + 1}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="b-date" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Pickup Date (MM/DD/YYYY) <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="b-date"
                    type="date"
                    required
                    value={pickupDate}
                    onChange={(e) => setPickupDate(e.target.value)}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div>
                  <label htmlFor="b-time" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Pickup Time (Pacific) <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="b-time"
                    type="time"
                    required
                    value={pickupTime}
                    onChange={(e) => setPickupTime(e.target.value)}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
              </div>

              {tripMode === 'round_trip' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/10">
                  <div>
                    <label htmlFor="b-ret-date" className="block text-xs font-medium text-neutral-300 mb-1.5">
                      Return Date
                    </label>
                    <input
                      id="b-ret-date"
                      type="date"
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                  <div>
                    <label htmlFor="b-ret-time" className="block text-xs font-medium text-neutral-300 mb-1.5">
                      Return Time
                    </label>
                    <input
                      id="b-ret-time"
                      type="time"
                      value={returnTime}
                      onChange={(e) => setReturnTime(e.target.value)}
                      className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Flight, Passengers & Vehicle */}
            <div className="bg-[#121317] border border-white/10 p-6 md:p-8 space-y-5">
              <h2 className="font-display text-2xl text-white">
                03. Capacity, Flight &amp; Vehicle Class
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="b-pax" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Passengers <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="b-pax"
                    type="number"
                    min={1}
                    max={24}
                    required
                    value={passengers}
                    onChange={(e) => setPassengers(Number(e.target.value))}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white font-mono-tabular focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div>
                  <label htmlFor="b-luggage" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Luggage Items <span className="text-[#C5A059]">*</span>
                  </label>
                  <input
                    id="b-luggage"
                    type="number"
                    min={0}
                    max={30}
                    required
                    value={luggage}
                    onChange={(e) => setLuggage(Number(e.target.value))}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white font-mono-tabular focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div>
                  <label htmlFor="b-veh" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Preferred Vehicle
                  </label>
                  <select
                    id="b-veh"
                    value={selectedVehicle?.id || ''}
                    onChange={(e) => {
                      const v = vehicles.find((item) => item.id === e.target.value);
                      setSelectedVehicleId(e.target.value);
                      if (v) setPreferredVehicleCategory(v.category);
                    }}
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  >
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.passengerCapacity} pax)
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="b-airline" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Airline / FBO Operator {isAviationOrAirport ? '(Recommended)' : '(Optional)'}
                  </label>
                  <input
                    id="b-airline"
                    type="text"
                    value={airline}
                    onChange={(e) => setAirline(e.target.value)}
                    placeholder="e.g., Delta, American, Clay Lacy, Signature"
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
                <div>
                  <label htmlFor="b-flight" className="block text-xs font-medium text-neutral-300 mb-1.5">
                    Flight or Tail Number {isAviationOrAirport ? '(Recommended)' : '(Optional)'}
                  </label>
                  <input
                    id="b-flight"
                    type="text"
                    value={flightNumber}
                    onChange={(e) => setFlightNumber(e.target.value)}
                    placeholder="e.g., DL 402 or N800CC"
                    className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="b-notes" className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Special Instructions
                </label>
                <textarea
                  id="b-notes"
                  rows={3}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder="Meet & greet signage, child car seat requirements, gate codes, or multi-hour itinerary notes..."
                  className="w-full bg-[#0B0B0D] border border-white/15 px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#C5A059]"
                />
              </div>
            </div>

            {error && (
              <div className="border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 bg-[#C5A059] text-[#0B0B0D] text-sm font-semibold hover:bg-[#D6B676] transition-colors disabled:opacity-50"
            >
              {submitting
                ? 'Submitting Request...'
                : mode === 'quote'
                  ? 'Submit Quote Request'
                  : 'Submit Reservation Request'}
            </button>
          </div>

          {/* Right Column: Live Google Maps Route Preview & Trip Summary */}
          <div className="lg:col-span-5 space-y-6">
            <div className="lg:sticky lg:top-24 space-y-6">
              {mapsEnabled ? (
                <RoutePreviewMap
                  origin={pickupAddress}
                  destination={destinationAddress}
                  originLatLng={pickupLatLng}
                  destinationLatLng={destinationLatLng}
                  onRouteCalculated={setRouteMetrics}
                />
              ) : (
                <div className="border border-white/10 bg-[#121317]">
                  <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
                    <span className="text-xs font-medium text-neutral-300">Map appearance</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={darkMap}
                      aria-label="Dark map"
                      onClick={() => setDarkMap((current) => !current)}
                      className="inline-flex items-center gap-1.5 rounded border border-white/15 px-2.5 py-1.5 text-xs text-neutral-200 hover:border-[#C5A059] focus-visible:outline-2 focus-visible:outline-[#C5A059]"
                    >
                      {darkMap ? <Moon size={14} aria-hidden="true" /> : <Sun size={14} aria-hidden="true" />}
                      {darkMap ? 'Dark' : 'Light'}
                    </button>
                  </div>
                  <iframe
                    title={hasAddresses && embeddedDirections ? 'Driving route in Google Maps' : 'Google Maps of Los Angeles'}
                    src={(hasAddresses && embeddedDirections) || 'https://www.google.com/maps?q=Los+Angeles,+CA&z=11&output=embed&hl=en'}
                    loading="lazy"
                    allowFullScreen
                    className={`block h-64 w-full border-0 sm:h-72 ${
                      darkMap ? '[filter:invert(0.88)_hue-rotate(180deg)_saturate(0.85)_contrast(1.08)]' : ''
                    }`}
                  />
                  <div className="border-t border-white/10 p-4 text-xs text-neutral-300">
                    {hasAddresses ? (
                      <a
                        href={`https://www.google.com/maps/dir/?${new URLSearchParams({
                          api: '1',
                          origin,
                          destination,
                          travelmode: 'driving',
                          ...(stopAddresses.length ? { waypoints: stopAddresses.join('|') } : {}),
                        })}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#C5A059] hover:underline"
                      >
                        View driving directions in Google Maps
                      </a>
                    ) : (
                      <p>Enter pickup and destination addresses to preview the route.</p>
                    )}
                  </div>
                </div>
              )}

              <div className="bg-[#121317] border border-white/10 p-6 space-y-4">
                <div className="flex items-center gap-2 text-[#C5A059]">
                  <ShieldCheck className="w-4 h-4" />
                  <span className="text-xs font-semibold uppercase tracking-wider">
                    Reservation Review Process
                  </span>
                </div>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  All reservation and quote requests undergo manual review by C&amp;C Transportation
                  dispatch to verify vehicle allocation, airport staging, and exact rate terms.
                </p>
                <div className="border-t border-white/10 pt-4 space-y-2 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Selected Service</span>
                    <span className="text-white">{serviceType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Vehicle Class</span>
                    <span className="text-white">{selectedVehicle?.name ?? 'To Be Assigned'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Date &amp; Time</span>
                    <span className="font-mono-tabular text-white">
                      {formatUSDate(pickupDate)} · {formatUSTime(pickupTime)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-400">Estimated Route</span>
                    <span className="font-mono-tabular text-white">
                      {routeMetrics
                        ? `${routeMetrics.miles.toFixed(1)} mi (${formatDurationMinutes(routeMetrics.minutes)})`
                        : !mapsEnabled && hasAddresses
                          ? 'See route map'
                          : 'Pending addresses'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      </section>
    </div>
  );
}
