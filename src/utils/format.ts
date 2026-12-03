import type { BookingRequest, PaymentMethod, BookingStatus } from '../types/index.ts';

export function formatCurrencyCents(cents: number | undefined | null): string {
  const value = typeof cents === 'number' && !Number.isNaN(cents) ? cents / 100 : 0;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

/**
 * Converts YYYY-MM-DD to MM/DD/YYYY (American English standard)
 */
export function formatUSDate(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return dateStr;
  return `${match[2]}/${match[3]}/${match[1]}`;
}

/**
 * Converts 24h HH:mm to 12-hour AM/PM format
 */
export function formatUSTime(timeStr: string | undefined | null): string {
  if (!timeStr) return '—';
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return timeStr;
  const hour24 = parseInt(match[1], 10);
  const minute = match[2];
  if (Number.isNaN(hour24)) return timeStr;
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${suffix}`;
}

export function getTodayLADateString(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const m = parts.find((p) => p.type === 'month')?.value ?? '01';
  const d = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${y}-${m}-${d}`;
}

export function generateBookingReference(): string {
  const year = new Date().getFullYear();
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `CC-${year}-${suffix}`;
}

export function generateQuoteNumber(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `Q-${year}-${num}`;
}

export function generateShareToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let token = '';
  for (let i = 0; i < 24; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export function generateDocumentId(prefix: string): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = `${prefix}_`;
  for (let i = 0; i < 16; i++) {
    id += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return id;
}

export function formatDurationMinutes(minutes: number | undefined | null): string {
  if (!minutes || minutes <= 0) return '—';
  const hrs = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hrs === 0) return `${mins} min`;
  if (mins === 0) return `${hrs} hr`;
  return `${hrs} hr ${mins} min`;
}

export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  pending_review: 'Pending Review',
  quoted: 'Quoted',
  confirmed: 'Confirmed',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Declined',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  chase_ach: 'Chase Business ACH',
  chase_wire: 'Chase Wire Transfer',
  chase_zelle: 'Chase Zelle Business',
  check: 'Business Check',
  corporate_invoice: 'Corporate Net Invoice',
  terminal: 'Chase Card Terminal',
};

export function buildGoogleCalendarUrl(booking: BookingRequest): string {
  const dateCompact = booking.pickupDate.replace(/-/g, '');
  const timeParts = booking.pickupTime.split(':');
  const hh = (timeParts[0] || '09').padStart(2, '0');
  const mm = (timeParts[1] || '00').padStart(2, '0');
  const startLocal = `${dateCompact}T${hh}${mm}00`;
  const durationMins = booking.estimatedMinutes && booking.estimatedMinutes > 30 ? booking.estimatedMinutes : 90;
  const startDateObj = new Date(`${booking.pickupDate}T${hh}:${mm}:00`);
  const endDateObj = new Date(startDateObj.getTime() + durationMins * 60000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const endLocal = `${endDateObj.getFullYear()}${pad(endDateObj.getMonth() + 1)}${pad(endDateObj.getDate())}T${pad(endDateObj.getHours())}${pad(endDateObj.getMinutes())}00`;

  const details = [
    `Reference: ${booking.referenceCode}`,
    `Service: ${booking.serviceType}`,
    `Client: ${booking.fullName} (${booking.phone})`,
    `Pickup: ${booking.pickupAddress}`,
    `Destination: ${booking.destinationAddress}`,
    booking.airline ? `Flight: ${booking.airline} ${booking.flightNumber || ''}` : '',
    `Passengers: ${booking.passengers} | Luggage: ${booking.luggage}`,
    booking.specialInstructions ? `Notes: ${booking.specialInstructions}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `C&C Chauffeur: ${booking.fullName} (${booking.referenceCode})`,
    dates: `${startLocal}/${endLocal}`,
    ctz: 'America/Los_Angeles',
    location: booking.pickupAddress,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadBookingIcs(booking: BookingRequest): void {
  const dateCompact = booking.pickupDate.replace(/-/g, '');
  const timeParts = booking.pickupTime.split(':');
  const hh = (timeParts[0] || '09').padStart(2, '0');
  const mm = (timeParts[1] || '00').padStart(2, '0');
  const startLocal = `${dateCompact}T${hh}${mm}00`;
  const durationMins = booking.estimatedMinutes && booking.estimatedMinutes > 30 ? booking.estimatedMinutes : 90;
  const startDateObj = new Date(`${booking.pickupDate}T${hh}:${mm}:00`);
  const endDateObj = new Date(startDateObj.getTime() + durationMins * 60000);
  const pad = (n: number) => String(n).padStart(2, '0');
  const endLocal = `${endDateObj.getFullYear()}${pad(endDateObj.getMonth() + 1)}${pad(endDateObj.getDate())}T${pad(endDateObj.getHours())}${pad(endDateObj.getMinutes())}00`;

  const description = [
    `Reference: ${booking.referenceCode}`,
    `Service: ${booking.serviceType}`,
    `Client: ${booking.fullName} | ${booking.phone} | ${booking.email}`,
    `Pickup: ${booking.pickupAddress}`,
    `Destination: ${booking.destinationAddress}`,
    booking.airline ? `Flight: ${booking.airline} ${booking.flightNumber || ''}` : '',
  ]
    .filter(Boolean)
    .join('\\n');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//C&C Transportation//Dispatch Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${booking.referenceCode}@cctransportation-la.com`,
    `DTSTART;TZID=America/Los_Angeles:${startLocal}`,
    `DTEND;TZID=America/Los_Angeles:${endLocal}`,
    `SUMMARY:C&C Dispatch - ${booking.fullName} (${booking.referenceCode})`,
    `LOCATION:${booking.pickupAddress.replace(/,/g, '\\,')}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${booking.referenceCode}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
