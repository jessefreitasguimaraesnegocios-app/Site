import { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  Check,
  Copy,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  convertQuoteToReservation,
  createNotificationLog,
  createOrUpdateQuoteAdmin,
  deleteDocAdmin,
  saveBookingAdmin,
  upsertCustomerFromBooking,
} from '../../services/firestoreService.ts';
import type {
  AffiliatePartner,
  BookingRequest,
  BookingStatus,
  Driver,
  Quote,
  QuoteStatus,
  ServiceType,
  Vehicle,
} from '../../types/index.ts';
import {
  BOOKING_STATUS_LABELS,
  buildGoogleCalendarUrl,
  downloadBookingIcs,
  formatCurrencyCents,
  formatDurationMinutes,
  formatUSDate,
  formatUSTime,
  getTodayLADateString,
} from '../../utils/format.ts';

const SERVICE_TYPES: ServiceType[] = [
  'Airport Transfer',
  'Point-to-Point',
  'Hourly Chauffeur',
  'Corporate Transportation',
  'Private Aviation',
  'Special Events',
  'Long Distance',
];

const QUOTE_STATUS_LABELS: Record<QuoteStatus, string> = {
  draft: 'Draft',
  sent: 'Sent to Client',
  accepted: 'Accepted',
  declined: 'Declined',
  expired: 'Expired',
  converted: 'Converted to Booking',
};

function defaultExpirationDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  return d.toISOString().slice(0, 10);
}

function calcSuggestedBaseCents(booking: BookingRequest, vehicle?: Vehicle): number {
  const v = vehicle;
  if (!v) return 18500;
  if (booking.serviceType === 'Hourly Chauffeur') {
    const minHours = v.minimumHours ?? 3;
    return v.hourlyRateCents * minHours;
  }
  const miles = booking.estimatedMiles && booking.estimatedMiles > 0 ? booking.estimatedMiles : 15;
  const oneWay = v.baseTransferRateCents + Math.round(miles * v.perMileRateCents);
  return booking.tripMode === 'round_trip' ? oneWay * 2 : oneWay;
}

// ============================================================================
// BOOKINGS & DISPATCH PANEL
// ============================================================================
interface BookingsPanelProps {
  bookings: BookingRequest[];
  vehicles: Vehicle[];
  drivers: Driver[];
  affiliates: AffiliatePartner[];
  onRefresh: () => Promise<void>;
  onJumpToQuotes?: () => void;
}

export function BookingsPanel({
  bookings,
  vehicles,
  drivers,
  affiliates,
  onRefresh,
  onJumpToQuotes,
}: BookingsPanelProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [onlyToday, setOnlyToday] = useState(false);

  const [editing, setEditing] = useState<BookingRequest | null>(null);
  const [isNewManual, setIsNewManual] = useState(false);
  const [saving, setSaving] = useState(false);

  // Quick-Quote creation modal directly from a booking
  const [quotingBooking, setQuotingBooking] = useState<BookingRequest | null>(null);
  const [qVehicleName, setQVehicleName] = useState('');
  const [qBaseDollars, setQBaseDollars] = useState(185);
  const [qStopsDollars, setQStopsDollars] = useState(0);
  const [qFeesDollars, setQFeesDollars] = useState(0);
  const [qFeesLabel, setQFeesLabel] = useState('LAX Commercial Airport Fee / Wait Buffer');
  const [qExpiresAt, setQExpiresAt] = useState(defaultExpirationDate());
  const [qClientNotes, setQClientNotes] = useState('');
  const [qInternalNotes, setQInternalNotes] = useState('');

  // Editable form fields
  const [fFullName, setFFullName] = useState('');
  const [fEmail, setFEmail] = useState('');
  const [fPhone, setFPhone] = useState('');
  const [fPickup, setFPickup] = useState('');
  const [fDest, setFDest] = useState('');
  const [fDate, setFDate] = useState(getTodayLADateString());
  const [fTime, setFTime] = useState('09:00');
  const [fPax, setFPax] = useState(2);
  const [fLug, setFLug] = useState(2);
  const [fService, setFService] = useState<ServiceType>('Airport Transfer');
  const [fTripMode, setFTripMode] = useState<'one_way' | 'round_trip'>('one_way');
  const [fAirline, setFAirline] = useState('');
  const [fFlight, setFFlight] = useState('');
  const [fStatus, setFStatus] = useState<BookingStatus>('confirmed');
  const [fVehicleId, setFVehicleId] = useState('');
  const [fDriverId, setFDriverId] = useState('');
  const [fAffiliateId, setFAffiliateId] = useState('');
  const [fQuotedDollars, setFQuotedDollars] = useState('');
  const [fAdminNotes, setFAdminNotes] = useState('');
  const [fSpecialInst, setFSpecialInst] = useState('');

  const todayLA = getTodayLADateString();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (onlyToday && b.pickupDate !== todayLA) return false;
      if (dateFilter && b.pickupDate !== dateFilter) return false;
      if (q) {
        const hit =
          b.fullName.toLowerCase().includes(q) ||
          b.email.toLowerCase().includes(q) ||
          b.referenceCode.toLowerCase().includes(q) ||
          b.pickupAddress.toLowerCase().includes(q) ||
          b.destinationAddress.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [bookings, statusFilter, onlyToday, dateFilter, search, todayLA]);

  const openEditModal = (b: BookingRequest) => {
    setIsNewManual(false);
    setEditing(b);
    setFFullName(b.fullName);
    setFEmail(b.email);
    setFPhone(b.phone);
    setFPickup(b.pickupAddress);
    setFDest(b.destinationAddress);
    setFDate(b.pickupDate);
    setFTime(b.pickupTime);
    setFPax(b.passengers);
    setFLug(b.luggage);
    setFService(b.serviceType);
    setFTripMode(b.tripMode);
    setFAirline(b.airline ?? '');
    setFFlight(b.flightNumber ?? '');
    setFStatus(b.status);
    setFVehicleId(b.vehicleId ?? '');
    setFDriverId(b.driverId ?? '');
    setFAffiliateId(b.affiliateId ?? '');
    setFQuotedDollars(
      typeof b.quotedTotalCents === 'number' ? String((b.quotedTotalCents / 100).toFixed(2)) : ''
    );
    setFAdminNotes(b.adminNotes ?? '');
    setFSpecialInst(b.specialInstructions ?? '');
  };

  const openManualCreate = () => {
    setIsNewManual(true);
    setEditing(null);
    setFFullName('');
    setFEmail('');
    setFPhone('');
    setFPickup('');
    setFDest('');
    setFDate(todayLA);
    setFTime('10:00');
    setFPax(2);
    setFLug(2);
    setFService('Airport Transfer');
    setFTripMode('one_way');
    setFAirline('');
    setFFlight('');
    setFStatus('confirmed');
    setFVehicleId(vehicles[0]?.id ?? '');
    setFDriverId('');
    setFAffiliateId('');
    setFQuotedDollars('');
    setFAdminNotes('');
    setFSpecialInst('');
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const quotedCents =
        fQuotedDollars.trim() !== '' && !Number.isNaN(Number(fQuotedDollars))
          ? Math.round(Number(fQuotedDollars) * 100)
          : undefined;

      let customerId = editing?.customerId;
      if (fStatus === 'confirmed' && !customerId && fEmail.trim()) {
        customerId = await upsertCustomerFromBooking({
          fullName: fFullName,
          email: fEmail,
          phone: fPhone,
          amountCents: quotedCents,
          isSampleData: editing?.isSampleData,
        });
      }

      await saveBookingAdmin(editing ? editing.id : null, {
        referenceCode: editing?.referenceCode ?? '',
        customerId,
        fullName: fFullName,
        email: fEmail,
        phone: fPhone,
        pickupAddress: fPickup,
        destinationAddress: fDest,
        pickupDate: fDate,
        pickupTime: fTime,
        passengers: fPax,
        luggage: fLug,
        serviceType: fService,
        preferredVehicleCategory: editing?.preferredVehicleCategory,
        vehicleId: fVehicleId || undefined,
        driverId: fDriverId || undefined,
        affiliateId: fAffiliateId || undefined,
        airline: fAirline || undefined,
        flightNumber: fFlight || undefined,
        additionalStops: editing?.additionalStops,
        tripMode: fTripMode,
        returnDate: editing?.returnDate,
        returnTime: editing?.returnTime,
        specialInstructions: fSpecialInst || undefined,
        estimatedMiles: editing?.estimatedMiles,
        estimatedMinutes: editing?.estimatedMinutes,
        quotedTotalCents: quotedCents,
        status: fStatus,
        source: editing ? editing.source : 'admin_manual',
        adminNotes: fAdminNotes || undefined,
        isSampleData: editing?.isSampleData,
      });

      setEditing(null);
      setIsNewManual(false);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (b: BookingRequest, nextStatus: BookingStatus) => {
    setSaving(true);
    try {
      let customerId = b.customerId;
      if (nextStatus === 'confirmed' && !customerId && b.email) {
        customerId = await upsertCustomerFromBooking({
          fullName: b.fullName,
          email: b.email,
          phone: b.phone,
          amountCents: b.quotedTotalCents,
          isSampleData: b.isSampleData,
        });
      }

      await saveBookingAdmin(b.id, {
        ...b,
        customerId,
        status: nextStatus,
      });

      if (nextStatus === 'confirmed' || nextStatus === 'cancelled') {
        await createNotificationLog({
          eventType: nextStatus === 'confirmed' ? 'booking_approved' : 'booking_cancelled',
          channel: 'dashboard',
          title: `${nextStatus === 'confirmed' ? 'Reservation Confirmed' : 'Reservation Cancelled'}: ${b.referenceCode}`,
          summary: `${b.fullName} — ${formatUSDate(b.pickupDate)} at ${formatUSTime(b.pickupTime)}`,
          relatedId: b.id,
          read: false,
        });
      }

      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const openQuoteModal = (b: BookingRequest) => {
    const matchedVehicle =
      vehicles.find((v) => v.id === b.vehicleId) ||
      vehicles.find((v) => v.category === b.preferredVehicleCategory) ||
      vehicles[0];
    const suggestedCents = calcSuggestedBaseCents(b, matchedVehicle);
    const stopsCents = (b.additionalStops?.length ?? 0) * 3500;

    setQuotingBooking(b);
    setQVehicleName(matchedVehicle?.name ?? 'Executive Fleet Vehicle');
    setQBaseDollars(Math.round(suggestedCents / 100));
    setQStopsDollars(Math.round(stopsCents / 100));
    setQFeesDollars(b.serviceType === 'Airport Transfer' ? 25 : 0);
    setQFeesLabel(
      b.serviceType === 'Airport Transfer'
        ? 'LAX Commercial Permit & Terminal Staging'
        : 'Concierge / Wait-Time Buffer'
    );
    setQExpiresAt(defaultExpirationDate());
    setQClientNotes(
      'Rate includes professional uniformed chauffeur, flight monitoring, bottled water, and all California commercial insurance coverage.'
    );
    setQInternalNotes(b.adminNotes ?? '');
  };

  const handleSubmitQuickQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quotingBooking) return;
    setSaving(true);
    try {
      await createOrUpdateQuoteAdmin(null, {
        bookingRequestId: quotingBooking.id,
        customerName: quotingBooking.fullName,
        customerEmail: quotingBooking.email,
        serviceType: quotingBooking.serviceType,
        vehicleName: qVehicleName,
        pickupSummary: quotingBooking.pickupAddress,
        destinationSummary: quotingBooking.destinationAddress,
        pickupDate: quotingBooking.pickupDate,
        pickupTime: quotingBooking.pickupTime,
        baseFareCents: Math.round(qBaseDollars * 100),
        extraStopsCents: Math.round(qStopsDollars * 100),
        additionalFeesCents: Math.round(qFeesDollars * 100),
        additionalFeesLabel: qFeesLabel || undefined,
        totalCents: Math.round((qBaseDollars + qStopsDollars + qFeesDollars) * 100),
        clientNotes: qClientNotes || undefined,
        internalNotes: qInternalNotes || undefined,
        expiresAt: qExpiresAt,
        status: 'sent',
        isSampleData: quotingBooking.isSampleData,
      });

      setQuotingBooking(null);
      await onRefresh();
      if (onJumpToQuotes) onJumpToQuotes();
    } finally {
      setSaving(false);
    }
  };

  const vehicleNameById = (id?: string) =>
    vehicles.find((v) => v.id === id)?.name ?? undefined;
  const driverNameById = (id?: string) =>
    drivers.find((d) => d.id === id)?.fullName ?? undefined;
  const affiliateNameById = (id?: string) =>
    affiliates.find((a) => a.id === id)?.companyName ?? undefined;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[230px] max-w-md">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search client, email, ref code, address..."
              className="w-full bg-white border border-neutral-300 pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-[#0B0B0D]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | BookingStatus)}
            className="bg-white border border-neutral-300 px-3 py-2 text-xs focus:outline-none"
          >
            <option value="all">All Statuses ({bookings.length})</option>
            {Object.entries(BOOKING_STATUS_LABELS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => {
              setDateFilter(e.target.value);
              if (e.target.value) setOnlyToday(false);
            }}
            className="bg-white border border-neutral-300 px-3 py-1.5 text-xs focus:outline-none"
          />

          <button
            type="button"
            onClick={() => {
              setOnlyToday((v) => !v);
              setDateFilter('');
            }}
            className={`px-3 py-2 text-xs border transition-colors ${
              onlyToday
                ? 'bg-[#0B0B0D] text-white border-[#0B0B0D]'
                : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
            }`}
          >
            Today Only
          </button>

          {(search || statusFilter !== 'all' || dateFilter || onlyToday) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setStatusFilter('all');
                setDateFilter('');
                setOnlyToday(false);
              }}
              className="text-xs text-neutral-500 hover:text-[#111216] underline"
            >
              Reset
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={openManualCreate}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800 shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Manual Reservation</span>
        </button>
      </div>

      {/* Reservations List */}
      <div className="bg-white border border-neutral-200 divide-y divide-neutral-100">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No reservation requests match your current filter. Public customer requests from `/book`
            and `/quote` arrive here with status &ldquo;Pending Review&rdquo;.
          </div>
        ) : (
          filtered.map((b) => {
            const assignedVeh = vehicleNameById(b.vehicleId);
            const assignedDrv = driverNameById(b.driverId);
            const assignedAff = affiliateNameById(b.affiliateId);

            return (
              <div key={b.id} className="p-5 md:p-6 hover:bg-neutral-50/70 transition-colors">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-[#111216]">
                        {b.referenceCode}
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span
                        className={`font-semibold ${
                          b.status === 'pending_review'
                            ? 'text-amber-700'
                            : b.status === 'confirmed' || b.status === 'completed'
                              ? 'text-emerald-700'
                              : b.status === 'cancelled' || b.status === 'rejected'
                                ? 'text-red-700'
                                : 'text-[#8C6D32]'
                        }`}
                      >
                        {BOOKING_STATUS_LABELS[b.status]}
                      </span>
                      <span className="text-neutral-300">·</span>
                      <span className="text-neutral-600">{b.serviceType}</span>
                      <span className="text-neutral-300">·</span>
                      <span className="font-mono-tabular text-neutral-700">
                        {formatUSDate(b.pickupDate)} at {formatUSTime(b.pickupTime)}
                      </span>
                      {b.isSampleData && (
                        <>
                          <span className="text-neutral-300">·</span>
                          <span className="text-amber-700 font-medium">Sample Preview</span>
                        </>
                      )}
                    </div>

                    <div>
                      <p className="text-base font-semibold text-[#111216]">
                        {b.fullName}{' '}
                        <span className="text-xs font-normal text-neutral-500">
                          ({b.email} · {b.phone})
                        </span>
                      </p>
                      <p className="text-xs text-neutral-700 mt-1">
                        <span className="font-medium text-neutral-900">Pickup:</span> {b.pickupAddress}
                      </p>
                      <p className="text-xs text-neutral-700 mt-0.5">
                        <span className="font-medium text-neutral-900">Dropoff:</span>{' '}
                        {b.destinationAddress}
                      </p>
                      {b.additionalStops && b.additionalStops.length > 0 && (
                        <p className="text-xs text-neutral-500 mt-0.5">
                          Stops: {b.additionalStops.join(' → ')}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-neutral-500 pt-1">
                      <span className="font-mono-tabular">
                        {b.passengers} pax · {b.luggage} bags
                      </span>
                      <span className="capitalize">{b.tripMode.replace('_', ' ')}</span>
                      {typeof b.estimatedMiles === 'number' && (
                        <span className="font-mono-tabular">
                          {b.estimatedMiles} mi · {formatDurationMinutes(b.estimatedMinutes)}
                        </span>
                      )}
                      {b.airline && (
                        <span>
                          Flight: {b.airline} {b.flightNumber || ''}
                        </span>
                      )}
                      {typeof b.quotedTotalCents === 'number' && (
                        <span className="font-mono-tabular font-semibold text-[#111216]">
                          Quoted: {formatCurrencyCents(b.quotedTotalCents)}
                        </span>
                      )}
                      {assignedVeh && <span className="text-neutral-700">Vehicle: {assignedVeh}</span>}
                      {assignedDrv && <span className="text-neutral-700">Driver: {assignedDrv}</span>}
                      {assignedAff && <span className="text-neutral-700">Affiliate: {assignedAff}</span>}
                    </div>

                    {b.specialInstructions && (
                      <p className="text-xs text-neutral-600 bg-neutral-50 border border-neutral-200 px-3 py-2 mt-1">
                        Client Notes: {b.specialInstructions}
                      </p>
                    )}
                  </div>

                  {/* Dispatch Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {b.status === 'pending_review' && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => openQuoteModal(b)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#C5A059] text-[#0B0B0D] text-xs font-semibold hover:bg-[#D6B676]"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Prepare Quote</span>
                      </button>
                    )}

                    {(b.status === 'pending_review' || b.status === 'quoted') && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleQuickStatus(b, 'confirmed')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Confirm</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => openEditModal(b)}
                      className="inline-flex items-center gap-1 px-3 py-2 border border-neutral-300 bg-white text-xs font-medium text-[#111216] hover:bg-neutral-50"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit / Assign</span>
                    </button>

                    <a
                      href={buildGoogleCalendarUrl(b)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-2 border border-neutral-300 bg-white text-xs text-neutral-700 hover:bg-neutral-50"
                      title="Add to Google Calendar"
                    >
                      <CalendarIcon className="w-3.5 h-3.5 text-[#8C6D32]" />
                    </a>

                    <button
                      type="button"
                      onClick={() => downloadBookingIcs(b)}
                      className="px-2.5 py-2 border border-neutral-300 bg-white text-xs text-neutral-700 hover:bg-neutral-50"
                      title="Download .ICS Dispatch Invite"
                    >
                      .ICS
                    </button>

                    {b.status !== 'cancelled' && b.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => void handleQuickStatus(b, 'cancelled')}
                        className="px-2.5 py-2 border border-red-200 text-red-700 text-xs hover:bg-red-50"
                      >
                        Cancel
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => void deleteDocAdmin('booking_requests', b.id).then(onRefresh)}
                      className="p-2 text-neutral-400 hover:text-red-600"
                      aria-label="Delete booking"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Edit / Manual Booking Modal */}
      {(editing || isNewManual) && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveBooking}
            className="bg-white border border-neutral-300 w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#111216]">
                  {editing
                    ? `Manage Reservation ${editing.referenceCode}`
                    : 'Create Manual Reservation'}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Assign vehicle, chauffeur, affiliate partner, or update trip itinerary.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setIsNewManual(false);
                }}
                className="p-1.5 text-neutral-500 hover:text-[#111216]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Full Name</label>
                <input
                  required
                  value={fFullName}
                  onChange={(e) => setFFullName(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Email</label>
                <input
                  required
                  type="email"
                  value={fEmail}
                  onChange={(e) => setFEmail(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Phone</label>
                <input
                  required
                  value={fPhone}
                  onChange={(e) => setFPhone(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Pickup Address</label>
                <input
                  required
                  value={fPickup}
                  onChange={(e) => setFPickup(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Destination Address</label>
                <input
                  required
                  value={fDest}
                  onChange={(e) => setFDest(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Pickup Date</label>
                <input
                  type="date"
                  required
                  value={fDate}
                  onChange={(e) => setFDate(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Pickup Time</label>
                <input
                  type="time"
                  required
                  value={fTime}
                  onChange={(e) => setFTime(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Passengers</label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={fPax}
                  onChange={(e) => setFPax(Number(e.target.value))}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Luggage</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  value={fLug}
                  onChange={(e) => setFLug(Number(e.target.value))}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Service Type</label>
                <select
                  value={fService}
                  onChange={(e) => setFService(e.target.value as ServiceType)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                >
                  {SERVICE_TYPES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Trip Mode</label>
                <select
                  value={fTripMode}
                  onChange={(e) => setFTripMode(e.target.value as 'one_way' | 'round_trip')}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="one_way">One-Way</option>
                  <option value="round_trip">Round Trip</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Reservation Status</label>
                <select
                  value={fStatus}
                  onChange={(e) => setFStatus(e.target.value as BookingStatus)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-semibold"
                >
                  {Object.entries(BOOKING_STATUS_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-neutral-100 pt-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Assign Vehicle</label>
                <select
                  value={fVehicleId}
                  onChange={(e) => setFVehicleId(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.passengerCapacity} pax)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Assign Chauffeur</label>
                <select
                  value={fDriverId}
                  onChange={(e) => setFDriverId(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="">Unassigned</option>
                  {drivers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.fullName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">
                  Affiliate Partner (Overflow)
                </label>
                <select
                  value={fAffiliateId}
                  onChange={(e) => setFAffiliateId(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                >
                  <option value="">Direct C&amp;C Fleet</option>
                  {affiliates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.companyName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Airline (Optional)</label>
                <input
                  value={fAirline}
                  onChange={(e) => setFAirline(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Flight # (Optional)</label>
                <input
                  value={fFlight}
                  onChange={(e) => setFFlight(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Agreed Rate (USD)</label>
                <input
                  type="number"
                  step="0.01"
                  value={fQuotedDollars}
                  onChange={(e) => setFQuotedDollars(e.target.value)}
                  placeholder="e.g. 245.00"
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Client Special Instructions</label>
                <textarea
                  rows={2}
                  value={fSpecialInst}
                  onChange={(e) => setFSpecialInst(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Internal Dispatch Notes</label>
                <textarea
                  rows={2}
                  value={fAdminNotes}
                  onChange={(e) => setFAdminNotes(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-neutral-100">
              <button
                type="button"
                onClick={() => {
                  setEditing(null);
                  setIsNewManual(false);
                }}
                className="px-4 py-2 border border-neutral-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800"
              >
                {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Reservation'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Quick Quote Creation Modal from Booking */}
      {quotingBooking && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSubmitQuickQuote}
            className="bg-white border border-neutral-300 w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-5"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
              <div>
                <h3 className="font-display text-2xl font-semibold text-[#111216]">
                  Prepare Quote for {quotingBooking.referenceCode}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {quotingBooking.fullName} · {quotingBooking.serviceType}
                  {typeof quotingBooking.estimatedMiles === 'number'
                    ? ` · ${quotingBooking.estimatedMiles} mi est.`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuotingBooking(null)}
                className="p-1.5 text-neutral-500 hover:text-[#111216]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-neutral-50 border border-neutral-200 p-4 text-xs text-neutral-700 space-y-1">
              <p>
                <strong>Pickup:</strong> {quotingBooking.pickupAddress}
              </p>
              <p>
                <strong>Dropoff:</strong> {quotingBooking.destinationAddress}
              </p>
              <p className="font-mono-tabular">
                <strong>Schedule:</strong> {formatUSDate(quotingBooking.pickupDate)} at{' '}
                {formatUSTime(quotingBooking.pickupTime)} ({quotingBooking.tripMode.replace('_', ' ')})
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Proposed Vehicle</label>
                <select
                  value={qVehicleName}
                  onChange={(e) => {
                    const name = e.target.value;
                    setQVehicleName(name);
                    const v = vehicles.find((item) => item.name === name);
                    if (v) {
                      setQBaseDollars(Math.round(calcSuggestedBaseCents(quotingBooking, v) / 100));
                    }
                  }}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                >
                  {vehicles.map((v) => (
                    <option key={v.id} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                  <option value="Executive Fleet Vehicle">Custom Executive Vehicle</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Quote Expiration Date</label>
                <input
                  type="date"
                  required
                  value={qExpiresAt}
                  onChange={(e) => setQExpiresAt(e.target.value)}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Base Fare ($)</label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={qBaseDollars}
                  onChange={(e) => setQBaseDollars(Number(e.target.value))}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Extra Stops ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={qStopsDollars}
                  onChange={(e) => setQStopsDollars(Number(e.target.value))}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
              <div>
                <label className="block text-xs text-neutral-600 mb-1">Additional Fees ($)</label>
                <input
                  type="number"
                  step="0.01"
                  value={qFeesDollars}
                  onChange={(e) => setQFeesDollars(Number(e.target.value))}
                  className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs text-neutral-600 mb-1">Additional Fees Label</label>
              <input
                value={qFeesLabel}
                onChange={(e) => setQFeesLabel(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs text-neutral-600 mb-1">
                Client-Facing Service Notes
              </label>
              <textarea
                rows={2}
                value={qClientNotes}
                onChange={(e) => setQClientNotes(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-xs"
              />
            </div>

            <div className="flex items-center justify-between bg-[#0B0B0D] text-white px-5 py-3">
              <span className="text-xs uppercase tracking-wider text-neutral-300">
                Total Quote Amount
              </span>
              <span className="font-mono-tabular text-xl font-semibold text-[#C5A059]">
                {formatCurrencyCents(
                  Math.round((qBaseDollars + qStopsDollars + qFeesDollars) * 100)
                )}
              </span>
            </div>

            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setQuotingBooking(null)}
                className="px-4 py-2 border border-neutral-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 bg-[#C5A059] text-[#0B0B0D] text-xs font-semibold hover:bg-[#D6B676]"
              >
                {saving ? 'Generating Quote...' : 'Create & Generate Shareable Link'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// QUOTE MANAGEMENT PANEL
// ============================================================================
interface QuotesPanelProps {
  quotes: Quote[];
  vehicles: Vehicle[];
  onRefresh: () => Promise<void>;
}

export function QuotesPanel({ quotes, vehicles, onRefresh }: QuotesPanelProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingQuote, setEditingQuote] = useState<Quote | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [serviceType, setServiceType] = useState<ServiceType>('Airport Transfer');
  const [vehicleName, setVehicleName] = useState(vehicles[0]?.name ?? 'Cadillac Escalade ESV');
  const [pickupSummary, setPickupSummary] = useState('');
  const [destinationSummary, setDestinationSummary] = useState('');
  const [pickupDate, setPickupDate] = useState(getTodayLADateString());
  const [pickupTime, setPickupTime] = useState('09:00');
  const [baseDollars, setBaseDollars] = useState(220);
  const [stopsDollars, setStopsDollars] = useState(0);
  const [feesDollars, setFeesDollars] = useState(25);
  const [feesLabel, setFeesLabel] = useState('LAX Commercial Airport Fee');
  const [expiresAt, setExpiresAt] = useState(defaultExpirationDate());
  const [clientNotes, setClientNotes] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [status, setStatus] = useState<QuoteStatus>('sent');

  const openNewQuote = () => {
    setEditingQuote(null);
    setCustomerName('');
    setCustomerEmail('');
    setServiceType('Airport Transfer');
    setVehicleName(vehicles[0]?.name ?? 'Cadillac Escalade ESV');
    setPickupSummary('');
    setDestinationSummary('');
    setPickupDate(getTodayLADateString());
    setPickupTime('09:00');
    setBaseDollars(220);
    setStopsDollars(0);
    setFeesDollars(25);
    setFeesLabel('LAX Commercial Airport Fee');
    setExpiresAt(defaultExpirationDate());
    setClientNotes('');
    setInternalNotes('');
    setStatus('sent');
    setShowForm(true);
  };

  const openEditQuote = (q: Quote) => {
    setEditingQuote(q);
    setCustomerName(q.customerName);
    setCustomerEmail(q.customerEmail);
    setServiceType((q.serviceType as ServiceType) || 'Airport Transfer');
    setVehicleName(q.vehicleName || vehicles[0]?.name || '');
    setPickupSummary(q.pickupSummary);
    setDestinationSummary(q.destinationSummary);
    setPickupDate(q.pickupDate);
    setPickupTime(q.pickupTime);
    setBaseDollars(q.baseFareCents / 100);
    setStopsDollars(q.extraStopsCents / 100);
    setFeesDollars(q.additionalFeesCents / 100);
    setFeesLabel(q.additionalFeesLabel ?? '');
    setExpiresAt(q.expiresAt);
    setClientNotes(q.clientNotes ?? '');
    setInternalNotes(q.internalNotes ?? '');
    setStatus(q.status);
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await createOrUpdateQuoteAdmin(editingQuote?.id ?? null, {
        bookingRequestId: editingQuote?.bookingRequestId,
        quoteNumber: editingQuote?.quoteNumber,
        shareToken: editingQuote?.shareToken,
        customerName,
        customerEmail,
        serviceType,
        vehicleName,
        pickupSummary,
        destinationSummary,
        pickupDate,
        pickupTime,
        baseFareCents: Math.round(baseDollars * 100),
        extraStopsCents: Math.round(stopsDollars * 100),
        additionalFeesCents: Math.round(feesDollars * 100),
        additionalFeesLabel: feesLabel || undefined,
        totalCents: Math.round((baseDollars + stopsDollars + feesDollars) * 100),
        clientNotes: clientNotes || undefined,
        internalNotes: internalNotes || undefined,
        expiresAt,
        status,
        isSampleData: editingQuote?.isSampleData,
      });
      setShowForm(false);
      setEditingQuote(null);
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  const handleCopyQuoteLink = async (q: Quote) => {
    const url = `${window.location.origin}/quote/${q.shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(q.id);
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Fallback ignored in clipboard-restricted frames
    }
  };

  const handleConvert = async (q: Quote) => {
    setSaving(true);
    try {
      await convertQuoteToReservation(q);
      await upsertCustomerFromBooking({
        fullName: q.customerName,
        email: q.customerEmail,
        phone: 'On File',
        amountCents: q.totalCents,
        isSampleData: q.isSampleData,
      });
      await onRefresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs text-neutral-500">
          Create itemized quotes, share private client acceptance links, and convert approved quotes
          into confirmed reservations.
        </p>
        <button
          type="button"
          onClick={openNewQuote}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#0B0B0D] text-white text-xs font-semibold hover:bg-neutral-800"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Quote</span>
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSave} className="bg-white border border-neutral-200 p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-neutral-100 pb-3">
            <h3 className="font-display text-2xl font-semibold text-[#111216]">
              {editingQuote ? `Edit Quote ${editingQuote.quoteNumber}` : 'Create Custom Quote'}
            </h3>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-neutral-500 hover:text-[#111216]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <input
              required
              placeholder="Client Full Name"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="email"
              placeholder="Client Email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <select
              value={serviceType}
              onChange={(e) => setServiceType(e.target.value as ServiceType)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            >
              {SERVICE_TYPES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <input
              required
              placeholder="Pickup Address / Area"
              value={pickupSummary}
              onChange={(e) => setPickupSummary(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Destination Address / Area"
              value={destinationSummary}
              onChange={(e) => setDestinationSummary(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-[11px] text-neutral-500">Pickup Date</label>
              <input
                type="date"
                required
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Pickup Time</label>
              <input
                type="time"
                required
                value={pickupTime}
                onChange={(e) => setPickupTime(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Vehicle</label>
              <select
                value={vehicleName}
                onChange={(e) => setVehicleName(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.name}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Expires On</label>
              <input
                type="date"
                required
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <div>
              <label className="block text-[11px] text-neutral-500">Base Fare ($)</label>
              <input
                type="number"
                step="0.01"
                required
                value={baseDollars}
                onChange={(e) => setBaseDollars(Number(e.target.value))}
                className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Extra Stops ($)</label>
              <input
                type="number"
                step="0.01"
                value={stopsDollars}
                onChange={(e) => setStopsDollars(Number(e.target.value))}
                className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Addl. Fees ($)</label>
              <input
                type="number"
                step="0.01"
                value={feesDollars}
                onChange={(e) => setFeesDollars(Number(e.target.value))}
                className="w-full border border-neutral-300 px-3 py-2 text-sm font-mono-tabular"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Fees Label</label>
              <input
                value={feesLabel}
                onChange={(e) => setFeesLabel(e.target.value)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-[11px] text-neutral-500">Quote Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as QuoteStatus)}
                className="w-full border border-neutral-300 px-3 py-2 text-sm"
              >
                {Object.entries(QUOTE_STATUS_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <textarea
              rows={2}
              placeholder="Client-facing notes & inclusions..."
              value={clientNotes}
              onChange={(e) => setClientNotes(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Internal dispatch notes (not visible to customer)..."
              value={internalNotes}
              onChange={(e) => setInternalNotes(e.target.value)}
              className="border border-neutral-300 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex items-center justify-between pt-2">
            <p className="text-sm font-semibold text-[#111216] font-mono-tabular">
              Total:{' '}
              {formatCurrencyCents(Math.round((baseDollars + stopsDollars + feesDollars) * 100))}
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-neutral-300 text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2 bg-[#0B0B0D] text-white text-xs font-semibold"
              >
                {saving ? 'Saving...' : 'Save Quote'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="bg-white border border-neutral-200 divide-y divide-neutral-100">
        {quotes.length === 0 ? (
          <div className="p-12 text-center text-xs text-neutral-500">
            No quotes issued yet. Create a quote from any booking request or click &ldquo;Create
            Quote&rdquo;.
          </div>
        ) : (
          quotes.map((q) => {
            const shareUrl = `${window.location.origin}/quote/${q.shareToken}`;
            const mailtoHref = `mailto:${encodeURIComponent(
              q.customerEmail
            )}?subject=${encodeURIComponent(
              `C&C Transportation Quote ${q.quoteNumber}`
            )}&body=${encodeURIComponent(
              `Hello ${q.customerName},\n\nYour C&C Transportation quote (${q.quoteNumber}) for ${q.serviceType} on ${formatUSDate(q.pickupDate)} is ready for review.\n\nTotal Quoted Rate: ${formatCurrencyCents(q.totalCents)}\nView & Accept Online: ${shareUrl}\n\nThank you,\nC&C Transportation Dispatch\nLos Angeles, CA`
            )}`;

            return (
              <div
                key={q.id}
                className="p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono-tabular font-semibold text-[#111216]">
                      {q.quoteNumber}
                    </span>
                    <span className="text-neutral-300">·</span>
                    <span
                      className={`font-semibold ${
                        q.status === 'accepted' || q.status === 'converted'
                          ? 'text-emerald-700'
                          : q.status === 'declined' || q.status === 'expired'
                            ? 'text-red-700'
                            : 'text-[#8C6D32]'
                      }`}
                    >
                      {QUOTE_STATUS_LABELS[q.status]}
                    </span>
                    <span className="text-neutral-300">·</span>
                    <span className="text-neutral-600">{q.serviceType}</span>
                    <span className="text-neutral-300">·</span>
                    <span className="font-mono-tabular text-neutral-600">
                      Expires {formatUSDate(q.expiresAt)}
                    </span>
                  </div>

                  <p className="text-base font-semibold text-[#111216]">
                    {q.customerName}{' '}
                    <span className="text-xs font-normal text-neutral-500">
                      ({q.customerEmail})
                    </span>
                  </p>
                  <p className="text-xs text-neutral-600">
                    {q.pickupSummary} &rarr; {q.destinationSummary} ({formatUSDate(q.pickupDate)} at{' '}
                    {formatUSTime(q.pickupTime)})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <span className="font-mono-tabular text-lg font-semibold text-[#111216] mr-2">
                    {formatCurrencyCents(q.totalCents)}
                  </span>

                  <button
                    type="button"
                    onClick={() => void handleCopyQuoteLink(q)}
                    className="inline-flex items-center gap-1 px-3 py-2 border border-neutral-300 bg-white text-xs text-[#111216] hover:bg-neutral-50"
                  >
                    {copiedId === q.id ? (
                      <Check className="w-3.5 h-3.5 text-emerald-700" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    <span>{copiedId === q.id ? 'Copied' : 'Copy Link'}</span>
                  </button>

                  <a
                    href={mailtoHref}
                    className="inline-flex items-center gap-1 px-3 py-2 border border-neutral-300 bg-white text-xs text-[#111216] hover:bg-neutral-50"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email Client</span>
                  </a>

                  <a
                    href={`/quote/${q.shareToken}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-2 border border-neutral-300 bg-white text-xs text-neutral-600 hover:text-[#111216]"
                    title="Preview Customer Quote Page"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>

                  <button
                    type="button"
                    onClick={() => openEditQuote(q)}
                    className="px-3 py-2 border border-neutral-300 bg-white text-xs hover:bg-neutral-50"
                  >
                    Edit
                  </button>

                  {q.status !== 'converted' && (
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleConvert(q)}
                      className="px-3.5 py-2 bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800"
                    >
                      Convert to Booking
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => void deleteDocAdmin('quotes', q.id).then(onRefresh)}
                    className="p-2 text-neutral-400 hover:text-red-600"
                    aria-label="Delete quote"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
