import { MessageSquare, Navigation } from 'lucide-react';
import type { BookingRequest } from '../../types/index.ts';
import { formatUSDate, formatUSTime } from '../../utils/format.ts';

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

  const smsSeparator = /iPad|iPhone|iPod/i.test(navigator.userAgent) ? '&' : '?';

  return (
    <section className="space-y-4">
      <p className="text-sm text-neutral-600">
        Open directions on your phone or choose an update to open a prefilled text message. Tap Send in Messages to notify the passenger.
      </p>
      {trips.length === 0 && (
        <p className="border border-neutral-200 bg-white p-5 text-sm text-neutral-600">
          Confirmed and in-progress bookings will appear here.
        </p>
      )}
      {trips.map(({ id, booking, date, time, pickup, dropoff, stops, returnTrip }) => {
        const recipient = booking.isSampleData ? '' : smsRecipient(booking.phone ?? '');
        const prefix = 'C&C Transportation: ';
        const updates = [
          { label: 'Driver on the way', body: 'Your driver is on the way to ' + pickup + '.' },
          { label: 'Driver arrived', body: 'Your driver has arrived at ' + pickup + '.' },
          { label: 'Ready to board', body: 'Your driver is ready for you. Please proceed to the vehicle at ' + pickup + '.' },
          { label: 'Share drop-off', body: 'Your drop-off address is ' + dropoff + '.' },
        ];
        return (
          <article key={id} className="space-y-4 border border-neutral-200 bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold tracking-tight text-[#182a28]">{booking.fullName}</h3>
                <p className="text-sm text-neutral-600">{formatUSDate(date)} · {formatUSTime(time)} Pacific</p>
              </div>
              <p className="dispatch-status text-xs font-semibold text-[#254541]">
                {booking.referenceCode} · {booking.status === 'in_progress' ? 'In progress' : 'Confirmed'}
                {returnTrip ? ' · Return trip' : booking.tripMode === 'round_trip' ? ' · Outbound' : ''}
                {booking.isSampleData ? ' · Sample' : ''}
              </p>
            </div>
            <dl className="dispatch-trip-route grid gap-3 text-sm sm:grid-cols-2">
              <div><dt className="text-neutral-600">Pickup</dt><dd className="break-words text-[#182a28]">{pickup}</dd></div>
              <div><dt className="text-neutral-600">Drop-off</dt><dd className="break-words text-[#182a28]">{dropoff}</dd></div>
              {stops.length > 0 && <div className="sm:col-span-2"><dt className="text-neutral-600">Stops</dt><dd className="break-words text-[#182a28]">{stops.join(' → ')}</dd></div>}
            </dl>
            <div className="flex flex-wrap gap-2">
              <a className={actionClass + ' dispatch-trip-navigation'} href={navigationUrl(pickup)} target="_blank" rel="noopener noreferrer">
                <Navigation size={16} aria-hidden="true" /> Navigate to pickup
              </a>
              <a className={actionClass + ' dispatch-trip-navigation'} href={navigationUrl(dropoff, stops)} target="_blank" rel="noopener noreferrer">
                <Navigation size={16} aria-hidden="true" /> Navigate to drop-off
              </a>
            </div>
            <div className="space-y-2 border-t border-neutral-200 pt-3">
              <p className="text-xs text-neutral-600">{recipient ? 'Text passenger · ' + booking.phone : booking.isSampleData ? 'Texts are disabled for sample bookings.' : 'A valid mobile number is needed to text the passenger.'}</p>
              {recipient && (
                <div className="flex flex-wrap gap-2">
                  {updates.map(({ label, body }) => (
                    <a
                      key={label}
                      className={actionClass + ' text-[#182a28]'}
                      href={`sms:${recipient}${smsSeparator}body=${encodeURIComponent(prefix + body)}`}
                    >
                      <MessageSquare size={16} aria-hidden="true" /> {label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
