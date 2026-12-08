import { useState } from 'react';
import { Mail, MapPin, MessageSquare, Navigation } from 'lucide-react';
import type { BookingRequest } from '../../types/index.ts';
import { formatUSDate, formatUSTime } from '../../utils/format.ts';

import { useLiveTripLocation } from './LiveTripLocation.tsx';

interface Trip {
  id: string;
  booking: BookingRequest;
  date: string;
  time: string;
  pickup: string;
  dropoff: string;
  stops: string[];
  returnTrip?: boolean;
}

function navigationUrl(destination: string, stops: string[] = []) {
  const params = new URLSearchParams({
    api: '1',
    destination,
    travelmode: 'driving',
    dir_action: 'navigate',
  });
  if (stops.length) params.set('waypoints', stops.join('|'));
  return 'https://www.google.com/maps/dir/?' + params;
}

function smsRecipient(phone: string) {
  const digits = phone.replace(/\D/g, '');
  if (phone.trim().startsWith('+') && digits.length >= 8 && digits.length <= 15) return '+' + digits;
  if (digits.length === 10) return '+1' + digits;
  if (digits.length === 11 && digits.startsWith('1')) return '+' + digits;
  return '';
}

const actionClass = 'inline-flex min-h-11 items-center gap-2 rounded border border-neutral-200 px-3 py-2 text-sm font-medium hover:border-[#C5A059] focus-visible:outline-2 focus-visible:outline-[#C5A059]';

export function DriverTripsPanel({ bookings }: { bookings: BookingRequest[] }) {
  const trips = bookings.flatMap<Trip>((booking) => {
    if (booking.status !== 'confirmed' && booking.status !== 'in_progress') return [];
    const stops = (booking.additionalStops ?? []).map((stop) => stop.trim()).filter(Boolean);
    const outbound = {
      id: booking.id,
      booking,
      date: booking.pickupDate,
      time: booking.pickupTime,
      pickup: booking.pickupAddress,
      dropoff: booking.destinationAddress,
      stops,
    };
    if (booking.tripMode !== 'round_trip' || !booking.returnDate || !booking.returnTime) {
      return [outbound];
    }
    return [outbound, {
      ...outbound,
      id: booking.id + '-return',
      date: booking.returnDate,
      time: booking.returnTime,
      pickup: outbound.dropoff,
      dropoff: outbound.pickup,
      stops: [],
      returnTrip: true,
    }];
  }).sort((first, second) => {
    const statusOrder = Number(second.booking.status === 'in_progress') - Number(first.booking.status === 'in_progress');
    return statusOrder || (first.date + first.time).localeCompare(second.date + second.time);
  });

  const [selectedId, setSelectedId] = useState('');
  const selected = trips.find((trip) => trip.id === selectedId) ?? trips.find((trip) => !trip.booking.isSampleData) ?? trips[0];
  if (!selected) {
    return <p className="border border-neutral-200 bg-white p-5">Confirmed and in-progress bookings will appear here.</p>;
  }

  return (
    <section className="grid items-start gap-4 xl:grid-cols-[minmax(15rem,1fr)_minmax(0,2fr)]">
      <div className="space-y-2" aria-label="Select a trip">
        <h2 className="mb-3 text-lg font-bold">Ready to drive</h2>
        {trips.map((trip) => (
          <button key={trip.id} type="button" aria-pressed={selected.id === trip.id}
            onClick={() => setSelectedId(trip.id)}
            className="block w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-left hover:border-[#54816c] aria-pressed:bg-[#dce9c0]">
            <span className="block break-words font-semibold">{trip.booking.fullName}</span>
            <span className="block text-sm text-neutral-700">
              {formatUSDate(trip.date)} · {formatUSTime(trip.time)} Pacific
              {trip.returnTrip ? ' · Return' : ''}{trip.booking.isSampleData ? ' · Sample' : ''}
            </span>
          </button>
        ))}
      </div>
      <TripConsole key={selected.id} trip={selected} />
    </section>
  );
}

function TripConsole({ trip }: { trip: Trip }) {
  const { booking, pickup, dropoff, stops } = trip;
  const [step, setStep] = useState(0);
  const tracking = useLiveTripLocation();
  const recipient = smsRecipient(booking.phone ?? '');
  const email = booking.email?.trim();
  const smsSeparator = /iPad|iPhone|iPod/i.test(navigator.userAgent) ? '&' : '?';
  const updates = [
    { label: 'On the way', body: 'Your driver is on the way to ' + pickup + '.' },
    { label: 'Driver arrived', body: 'Your driver has arrived at ' + pickup + '.' },
    { label: 'Please board', body: 'Your driver is ready. Please proceed to the vehicle at ' + pickup + '.' },
    { label: 'Drop-off address', body: 'Your drop-off address is ' + dropoff + '.' },
  ];
  const update = updates[step];
  const message = 'C&C Transportation: ' + update.body +
    (step === 0 && tracking.link ? '\n\nFollow your driver: ' + tracking.link : '');
  const body = encodeURIComponent(message);
  const canMessage = !booking.isSampleData && (step !== 0 || Boolean(tracking.link));

  return (
    <article className="min-w-0 space-y-5 border border-neutral-200 bg-white p-4 sm:p-6">
      <header className="dispatch-feature space-y-2">
        <p className="text-sm text-[#dbe8e1]">{booking.referenceCode} · {booking.status === 'in_progress' ? 'In progress' : 'Confirmed'}</p>
        <h2 className="break-words text-2xl font-bold tracking-tight">{booking.fullName}</h2>
        <p className="text-sm text-[#dbe8e1]">{formatUSDate(trip.date)} · {formatUSTime(trip.time)} Pacific</p>
      </header>
      <div className="space-y-3">
        <h3 className="text-lg font-bold">Passenger updates</h3>
        <div className="grid grid-cols-2 gap-2">
          {updates.map(({ label }, index) => (
            <button key={label} type="button" aria-pressed={step === index} onClick={() => setStep(index)}
              className="min-h-11 rounded-xl border border-neutral-200 px-3 py-2 text-sm font-semibold aria-pressed:bg-[#dce9c0]">
              {label}
            </button>
          ))}
        </div>
        <p className="whitespace-pre-wrap break-words rounded-xl bg-[#eef3eb] p-4 text-sm">{message}</p>
        {step === 0 && !booking.isSampleData && !tracking.link && (
          <button type="button" className="dispatch-primary" onClick={tracking.start} disabled={tracking.busy}>
            <MapPin size={16} aria-hidden="true" /> {tracking.busy ? 'Getting location…' : 'Share live location'}
          </button>
        )}
        {tracking.link && <button type="button" className={actionClass} onClick={tracking.stop}>Stop updating location</button>}
        {tracking.status && <p role="status" className="text-sm text-neutral-600">{tracking.status}</p>}
        {booking.isSampleData ? <p className="text-sm text-neutral-600">Passenger messages are disabled for sample trips.</p> : (
          <>
            {canMessage && (
              <div className="flex flex-wrap gap-2">
                {email && <a className={actionClass} href={`mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('C&C Transportation — ' + update.label)}&body=${body}`}><Mail size={16} aria-hidden="true" /> Email</a>}
                {recipient && <a className={actionClass} href={`sms:${recipient}${smsSeparator}body=${body}`}><MessageSquare size={16} aria-hidden="true" /> SMS</a>}
                {recipient && <a className={actionClass} href={`https://wa.me/${recipient.slice(1)}?text=${body}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                {!recipient && !email && <p className="text-sm text-neutral-600">This booking has no usable contact details.</p>}
              </div>
            )}
            <p className="text-xs text-neutral-600">Choose a channel, then confirm Send in that app. Use WhatsApp if the passenger uses it.</p>
          </>
        )}
      </div>
      <div className="space-y-3 border-t border-neutral-200 pt-4">
        <h3 className="text-lg font-bold">Trip directions</h3>
        <dl className="dispatch-trip-route grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="text-neutral-600">Pickup</dt><dd className="break-words">{pickup}</dd></div>
          <div><dt className="text-neutral-600">Drop-off</dt><dd className="break-words">{dropoff}</dd></div>
          {stops.length > 0 && <div className="sm:col-span-2"><dt className="text-neutral-600">Stops</dt><dd className="break-words">{stops.join(' → ')}</dd></div>}
        </dl>
        <div className="flex flex-wrap gap-2">
          <a className={actionClass} href={navigationUrl(pickup)} target="_blank" rel="noopener noreferrer"><Navigation size={16} aria-hidden="true" /> Navigate to pickup</a>
          <a className={actionClass} href={navigationUrl(dropoff, stops)} target="_blank" rel="noopener noreferrer"><Navigation size={16} aria-hidden="true" /> Navigate to drop-off</a>
        </div>
      </div>
    </article>
  );
}
