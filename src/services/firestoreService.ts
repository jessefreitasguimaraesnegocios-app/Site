import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_COMPANY_SETTINGS, DEFAULT_VEHICLES, GENERATED_IMAGES } from '../data/services.ts';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import type {
  AdminUser,
  AffiliatePartner,
  BookingRequest,
  CompanySettings,
  ContactMessage,
  Customer,
  CustomerReview,
  Driver,
  NotificationLog,
  PaymentRecord,
  PublicQuote,
  Quote,
  ServiceType,
  TripExpense,
  Vehicle,
} from '../types/index.ts';
import {
  generateBookingReference,
  generateDocumentId,
  generateQuoteNumber,
  generateShareToken,
  getTodayLADateString,
} from '../utils/format.ts';

function clip(value: string | undefined, max: number): string {
  return (value ?? '').trim().slice(0, max);
}

const LEGACY_CAR_IMAGE_MAP: Record<string, string> = {
  '/src/assets/images/hero_los_angeles_sedan_1796269190516.jpg': GENERATED_IMAGES.heroSedan,
  '/src/assets/images/fleet_executive_sedan_1796269190415.jpg': GENERATED_IMAGES.fleetSedan,
  '/src/assets/images/fleet_luxury_suv_1796269191097.jpg': GENERATED_IMAGES.fleetSuv,
  '/src/assets/images/fleet_sprinter_van_1796269190877.jpg': GENERATED_IMAGES.fleetSprinter,
  '/src/assets/images/service_private_aviation_1796269191933.jpg': GENERATED_IMAGES.privateAviation,
  '/src/assets/images/service_airport_chauffeur_1796269192864.jpg': GENERATED_IMAGES.airportChauffeur,
};

function normalizeVehicleImage(imageUrl: string): string {
  return LEGACY_CAR_IMAGE_MAP[imageUrl] ?? imageUrl;
}

// ============================================================================
// PUBLIC DATA QUERIES & SUBMISSIONS
// ============================================================================

export async function getActiveVehicles(): Promise<Vehicle[]> {
  try {
    const snap = await getDocs(collection(db, 'vehicles'));
    if (snap.empty) {
      return DEFAULT_VEHICLES;
    }
    const allDocs = snap.docs.map((d) => {
      const data = d.data() as Omit<Vehicle, 'id'>;
      return {
        id: d.id,
        ...data,
        imageUrl: normalizeVehicleImage(data.imageUrl),
      };
    });
    const activeDocs = allDocs.filter((v) => v.active);
    const hasKiaInDb = allDocs.some((v) => v.id === 'veh_kia_ev9_black');
    const kiaDefault = DEFAULT_VEHICLES.find((v) => v.id === 'veh_kia_ev9_black');
    if (!hasKiaInDb && kiaDefault) {
      return [kiaDefault, ...activeDocs];
    }
    return activeDocs;
  } catch (error) {
    console.warn('Falling back to default fleet catalog:', error);
    return DEFAULT_VEHICLES;
  }
}

export async function getApprovedReviews(): Promise<CustomerReview[]> {
  try {
    const q = query(collection(db, 'reviews'), where('approved', '==', true));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CustomerReview, 'id'>) }));
  } catch (error) {
    console.warn('Could not load approved reviews:', error);
    return [];
  }
}

export async function getPublicSettings(): Promise<CompanySettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'public'));
    if (!snap.exists()) {
      return DEFAULT_COMPANY_SETTINGS;
    }
    const settings = { ...DEFAULT_COMPANY_SETTINGS, ...(snap.data() as CompanySettings) };
    if (settings.phone === '(310) 555-0194') {
      settings.phone = DEFAULT_COMPANY_SETTINGS.phone;
    }
    return settings;
  } catch {
    return DEFAULT_COMPANY_SETTINGS;
  }
}

export interface CreatePublicBookingInput {
  fullName: string;
  email: string;
  phone: string;
  pickupAddress: string;
  destinationAddress: string;
  pickupDate: string;
  pickupTime: string;
  passengers: number;
  luggage: number;
  serviceType: ServiceType;
  preferredVehicleCategory?: string;
  vehicleId?: string;
  airline?: string;
  flightNumber?: string;
  additionalStops?: string[];
  tripMode: 'one_way' | 'round_trip';
  returnDate?: string;
  returnTime?: string;
  specialInstructions?: string;
  estimatedMiles?: number;
  estimatedMinutes?: number;
  source: 'web_booking' | 'web_quote';
}

export async function submitBookingRequest(
  input: CreatePublicBookingInput
): Promise<{ id: string; referenceCode: string }> {
  const id = generateDocumentId('req');
  const referenceCode = generateBookingReference();

  const payload: Record<string, unknown> = {
    referenceCode,
    fullName: clip(input.fullName, 120),
    email: clip(input.email, 200),
    phone: clip(input.phone, 40),
    pickupAddress: clip(input.pickupAddress, 300),
    destinationAddress: clip(input.destinationAddress, 300),
    pickupDate: clip(input.pickupDate, 20),
    pickupTime: clip(input.pickupTime, 20),
    passengers: Math.max(1, Math.min(24, Math.round(input.passengers))),
    luggage: Math.max(0, Math.min(30, Math.round(input.luggage))),
    serviceType: input.serviceType,
    tripMode: input.tripMode,
    status: 'pending_review',
    source: input.source,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (input.preferredVehicleCategory?.trim()) {
    payload.preferredVehicleCategory = clip(input.preferredVehicleCategory, 60);
  }
  if (input.vehicleId?.trim()) {
    payload.vehicleId = clip(input.vehicleId, 128);
  }
  if (input.airline?.trim()) {
    payload.airline = clip(input.airline, 80);
  }
  if (input.flightNumber?.trim()) {
    payload.flightNumber = clip(input.flightNumber, 40);
  }
  const cleanStops = (input.additionalStops ?? [])
    .map((s) => clip(s, 200))
    .filter(Boolean)
    .slice(0, 5);
  if (cleanStops.length > 0) {
    payload.additionalStops = cleanStops;
  }
  if (input.tripMode === 'round_trip' && input.returnDate?.trim()) {
    payload.returnDate = clip(input.returnDate, 20);
  }
  if (input.tripMode === 'round_trip' && input.returnTime?.trim()) {
    payload.returnTime = clip(input.returnTime, 20);
  }
  if (input.specialInstructions?.trim()) {
    payload.specialInstructions = clip(input.specialInstructions, 1500);
  }
  if (typeof input.estimatedMiles === 'number' && !Number.isNaN(input.estimatedMiles) && input.estimatedMiles >= 0) {
    payload.estimatedMiles = Math.round(input.estimatedMiles * 10) / 10;
  }
  if (typeof input.estimatedMinutes === 'number' && !Number.isNaN(input.estimatedMinutes) && input.estimatedMinutes >= 0) {
    payload.estimatedMinutes = Math.round(input.estimatedMinutes);
  }

  try {
    await setDoc(doc(db, 'booking_requests', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `booking_requests/${id}`);
  }

  // Record admin dashboard alert (best-effort)
  const logId = generateDocumentId('notif');
  try {
    await setDoc(doc(db, 'notification_logs', logId), {
      eventType: input.source === 'web_quote' ? 'new_quote' : 'new_booking',
      channel: 'dashboard',
      title: clip(`${input.source === 'web_quote' ? 'Quote Request' : 'Reservation Request'}: ${referenceCode}`, 160),
      summary: clip(
        `${input.fullName} requested ${input.serviceType} on ${input.pickupDate} (${input.pickupAddress} → ${input.destinationAddress})`,
        500
      ),
      relatedId: id,
      read: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Notification log creation skipped:', err);
  }

  return { id, referenceCode };
}

export async function submitReview(input: {
  clientName: string;
  clientRole?: string;
  serviceType: string;
  quote: string;
  rating: number;
}): Promise<string> {
  const id = generateDocumentId('rev');
  const payload: Record<string, unknown> = {
    clientName: clip(input.clientName, 100),
    serviceType: clip(input.serviceType, 80),
    quote: clip(input.quote, 1000),
    rating: Math.max(1, Math.min(5, Math.round(input.rating))),
    approved: false,
    createdAt: serverTimestamp(),
  };
  if (input.clientRole?.trim()) {
    payload.clientRole = clip(input.clientRole, 120);
  }
  try {
    await setDoc(doc(db, 'reviews', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reviews/${id}`);
  }
}

export async function submitContactMessage(input: {
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
}): Promise<string> {
  const id = generateDocumentId('msg');
  const payload: Record<string, unknown> = {
    fullName: clip(input.fullName, 120),
    email: clip(input.email, 200),
    subject: clip(input.subject, 160),
    message: clip(input.message, 2000),
    status: 'new',
    createdAt: serverTimestamp(),
  };
  if (input.phone?.trim()) {
    payload.phone = clip(input.phone, 40);
  }
  try {
    await setDoc(doc(db, 'contact_messages', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `contact_messages/${id}`);
  }
}

export async function getPublicQuoteByToken(shareToken: string): Promise<PublicQuote | null> {
  try {
    const snap = await getDoc(doc(db, 'public_quotes', shareToken));
    if (!snap.exists()) return null;
    return { id: snap.id, ...(snap.data() as Omit<PublicQuote, 'id'>) };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `public_quotes/${shareToken}`);
  }
}

export async function respondToPublicQuote(
  shareToken: string,
  decision: 'accepted' | 'declined'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'public_quotes', shareToken), {
      status: decision,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `public_quotes/${shareToken}`);
  }
}

// ============================================================================
// ADMIN DATA OPERATIONS
// ============================================================================

export async function listCollectionAdmin<T>(colName: string, orderField = 'createdAt'): Promise<(T & { id: string })[]> {
  try {
    const q = query(collection(db, colName), orderBy(orderField, 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
  } catch (error) {
    // Fallback without orderBy if index or missing field
    try {
      const snap = await getDocs(collection(db, colName));
      return snap.docs.map((d) => ({ id: d.id, ...(d.data() as T) }));
    } catch (innerErr) {
      handleFirestoreError(innerErr, OperationType.LIST, colName);
    }
    throw error;
  }
}

export async function upsertCustomerFromBooking(booking: {
  fullName: string;
  email: string;
  phone: string;
  amountCents?: number;
  isSampleData?: boolean;
}): Promise<string> {
  try {
    const q = query(collection(db, 'customers'), where('email', '==', clip(booking.email, 200)));
    const existingSnap = await getDocs(q);
    if (!existingSnap.empty) {
      const existingDoc = existingSnap.docs[0];
      const existingData = existingDoc.data() as Customer;
      await updateDoc(doc(db, 'customers', existingDoc.id), {
        fullName: clip(booking.fullName, 120),
        phone: clip(booking.phone, 40),
        bookingCount: (existingData.bookingCount || 0) + 1,
        totalSpentCents: (existingData.totalSpentCents || 0) + (booking.amountCents || 0),
        updatedAt: serverTimestamp(),
      });
      return existingDoc.id;
    }

    const id = generateDocumentId('cust');
    const payload: Record<string, unknown> = {
      fullName: clip(booking.fullName, 120),
      email: clip(booking.email, 200),
      phone: clip(booking.phone, 40),
      totalSpentCents: booking.amountCents || 0,
      bookingCount: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (booking.isSampleData) {
      payload.isSampleData = true;
    }
    await setDoc(doc(db, 'customers', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'customers');
  }
}

export async function saveBookingAdmin(
  bookingId: string | null,
  data: Omit<BookingRequest, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = bookingId || generateDocumentId('req');
  const payload: Record<string, unknown> = {
    referenceCode: clip(data.referenceCode || generateBookingReference(), 24),
    fullName: clip(data.fullName, 120),
    email: clip(data.email, 200),
    phone: clip(data.phone, 40),
    pickupAddress: clip(data.pickupAddress, 300),
    destinationAddress: clip(data.destinationAddress, 300),
    pickupDate: clip(data.pickupDate, 20),
    pickupTime: clip(data.pickupTime, 20),
    passengers: Math.max(1, Math.min(24, Math.round(data.passengers))),
    luggage: Math.max(0, Math.min(30, Math.round(data.luggage))),
    serviceType: data.serviceType,
    tripMode: data.tripMode,
    status: data.status,
    source: data.source,
    updatedAt: serverTimestamp(),
  };

  if (data.customerId) payload.customerId = clip(data.customerId, 128);
  if (data.preferredVehicleCategory) payload.preferredVehicleCategory = clip(data.preferredVehicleCategory, 60);
  if (data.vehicleId) payload.vehicleId = clip(data.vehicleId, 128);
  if (data.driverId) payload.driverId = clip(data.driverId, 128);
  if (data.affiliateId) payload.affiliateId = clip(data.affiliateId, 128);
  if (data.airline) payload.airline = clip(data.airline, 80);
  if (data.flightNumber) payload.flightNumber = clip(data.flightNumber, 40);
  if (data.additionalStops && data.additionalStops.length > 0) {
    payload.additionalStops = data.additionalStops.map((s) => clip(s, 200)).slice(0, 5);
  }
  if (data.returnDate) payload.returnDate = clip(data.returnDate, 20);
  if (data.returnTime) payload.returnTime = clip(data.returnTime, 20);
  if (data.specialInstructions) payload.specialInstructions = clip(data.specialInstructions, 1500);
  if (typeof data.estimatedMiles === 'number') payload.estimatedMiles = data.estimatedMiles;
  if (typeof data.estimatedMinutes === 'number') payload.estimatedMinutes = Math.round(data.estimatedMinutes);
  if (typeof data.quotedTotalCents === 'number') payload.quotedTotalCents = Math.round(data.quotedTotalCents);
  if (data.adminNotes) payload.adminNotes = clip(data.adminNotes, 2000);
  if (data.isSampleData) payload.isSampleData = true;

  try {
    if (bookingId) {
      await updateDoc(doc(db, 'booking_requests', id), payload);
    } else {
      await setDoc(doc(db, 'booking_requests', id), {
        ...payload,
        createdAt: serverTimestamp(),
      });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, bookingId ? OperationType.UPDATE : OperationType.CREATE, `booking_requests/${id}`);
  }
}

export async function createOrUpdateQuoteAdmin(
  existingQuoteId: string | null,
  input: Omit<Quote, 'id' | 'quoteNumber' | 'shareToken' | 'createdAt' | 'updatedAt'> & {
    quoteNumber?: string;
    shareToken?: string;
  }
): Promise<{ quoteId: string; shareToken: string; quoteNumber: string }> {
  const quoteId = existingQuoteId || generateDocumentId('qt');
  const shareToken = input.shareToken || generateShareToken();
  const quoteNumber = input.quoteNumber || generateQuoteNumber();
  const totalCents =
    Math.round(input.baseFareCents) + Math.round(input.extraStopsCents) + Math.round(input.additionalFeesCents);

  const quotePayload: Record<string, unknown> = {
    quoteNumber: clip(quoteNumber, 32),
    shareToken,
    customerName: clip(input.customerName, 120),
    customerEmail: clip(input.customerEmail, 200),
    serviceType: clip(input.serviceType, 80),
    pickupSummary: clip(input.pickupSummary, 300),
    destinationSummary: clip(input.destinationSummary, 300),
    pickupDate: clip(input.pickupDate, 20),
    pickupTime: clip(input.pickupTime, 20),
    baseFareCents: Math.round(input.baseFareCents),
    extraStopsCents: Math.round(input.extraStopsCents),
    additionalFeesCents: Math.round(input.additionalFeesCents),
    totalCents,
    expiresAt: clip(input.expiresAt, 40),
    status: input.status,
    updatedAt: serverTimestamp(),
  };

  if (input.bookingRequestId) quotePayload.bookingRequestId = clip(input.bookingRequestId, 128);
  if (input.vehicleName) quotePayload.vehicleName = clip(input.vehicleName, 120);
  if (input.additionalFeesLabel) quotePayload.additionalFeesLabel = clip(input.additionalFeesLabel, 200);
  if (input.clientNotes) quotePayload.clientNotes = clip(input.clientNotes, 1500);
  if (input.internalNotes) quotePayload.internalNotes = clip(input.internalNotes, 1500);
  if (input.isSampleData) quotePayload.isSampleData = true;

  const firstName = clip(input.customerName.split(' ')[0] || 'Client', 80);
  const publicQuotePayload: Record<string, unknown> = {
    quoteId,
    quoteNumber: clip(quoteNumber, 32),
    customerFirstName: firstName,
    serviceType: clip(input.serviceType, 80),
    pickupArea: clip(input.pickupSummary, 200),
    destinationArea: clip(input.destinationSummary, 200),
    pickupDate: clip(input.pickupDate, 20),
    pickupTime: clip(input.pickupTime, 20),
    baseFareCents: Math.round(input.baseFareCents),
    extraStopsCents: Math.round(input.extraStopsCents),
    additionalFeesCents: Math.round(input.additionalFeesCents),
    totalCents,
    expiresAt: clip(input.expiresAt, 40),
    status: input.status === 'draft' ? 'sent' : input.status,
    updatedAt: serverTimestamp(),
  };

  if (input.vehicleName) publicQuotePayload.vehicleName = clip(input.vehicleName, 120);
  if (input.additionalFeesLabel) publicQuotePayload.additionalFeesLabel = clip(input.additionalFeesLabel, 200);
  if (input.clientNotes) publicQuotePayload.clientNotes = clip(input.clientNotes, 1500);

  try {
    const batch = writeBatch(db);
    if (existingQuoteId) {
      batch.update(doc(db, 'quotes', quoteId), quotePayload);
      const existingPub = await getDoc(doc(db, 'public_quotes', shareToken));
      if (existingPub.exists()) {
        batch.update(doc(db, 'public_quotes', shareToken), publicQuotePayload);
      } else {
        batch.set(doc(db, 'public_quotes', shareToken), {
          ...publicQuotePayload,
          createdAt: serverTimestamp(),
        });
      }
    } else {
      batch.set(doc(db, 'quotes', quoteId), {
        ...quotePayload,
        createdAt: serverTimestamp(),
      });
      batch.set(doc(db, 'public_quotes', shareToken), {
        ...publicQuotePayload,
        createdAt: serverTimestamp(),
      });
    }

    if (input.bookingRequestId) {
      batch.update(doc(db, 'booking_requests', input.bookingRequestId), {
        status: 'quoted',
        quotedTotalCents: totalCents,
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return { quoteId, shareToken, quoteNumber };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `quotes/${quoteId}`);
  }
}

export async function convertQuoteToReservation(quote: Quote): Promise<void> {
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'quotes', quote.id), {
      status: 'converted',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'public_quotes', quote.shareToken), {
      status: 'converted',
      updatedAt: serverTimestamp(),
    });

    if (quote.bookingRequestId) {
      batch.update(doc(db, 'booking_requests', quote.bookingRequestId), {
        status: 'confirmed',
        quotedTotalCents: quote.totalCents,
        updatedAt: serverTimestamp(),
      });
    } else {
      const newReqId = generateDocumentId('req');
      batch.set(doc(db, 'booking_requests', newReqId), {
        referenceCode: generateBookingReference(),
        fullName: clip(quote.customerName, 120),
        email: clip(quote.customerEmail, 200),
        phone: 'On File',
        pickupAddress: clip(quote.pickupSummary, 300),
        destinationAddress: clip(quote.destinationSummary, 300),
        pickupDate: clip(quote.pickupDate, 20),
        pickupTime: clip(quote.pickupTime, 20),
        passengers: 1,
        luggage: 0,
        serviceType: (quote.serviceType as ServiceType) || 'Point-to-Point',
        tripMode: 'one_way',
        quotedTotalCents: quote.totalCents,
        status: 'confirmed',
        source: 'admin_manual',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `quotes/${quote.id}`);
  }
}

export async function saveCustomerAdmin(
  customerId: string | null,
  data: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = customerId || generateDocumentId('cust');
  const payload: Record<string, unknown> = {
    fullName: clip(data.fullName, 120),
    email: clip(data.email, 200),
    phone: clip(data.phone, 40),
    totalSpentCents: Math.max(0, Math.round(data.totalSpentCents)),
    bookingCount: Math.max(0, Math.round(data.bookingCount)),
    updatedAt: serverTimestamp(),
  };
  if (data.company) payload.company = clip(data.company, 120);
  if (data.notes) payload.notes = clip(data.notes, 2000);
  if (data.isSampleData) payload.isSampleData = true;

  try {
    if (customerId) {
      await updateDoc(doc(db, 'customers', id), payload);
    } else {
      await setDoc(doc(db, 'customers', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, customerId ? OperationType.UPDATE : OperationType.CREATE, `customers/${id}`);
  }
}

export async function savePaymentAdmin(
  paymentId: string | null,
  data: Omit<PaymentRecord, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = paymentId || generateDocumentId('pay');
  const payload: Record<string, unknown> = {
    referenceCode: clip(data.referenceCode, 32),
    customerName: clip(data.customerName, 120),
    invoiceReference: clip(data.invoiceReference, 80),
    amountPaidCents: Math.max(0, Math.round(data.amountPaidCents)),
    outstandingBalanceCents: Math.max(0, Math.round(data.outstandingBalanceCents)),
    paymentMethod: data.paymentMethod,
    status: data.status,
    paymentDate: clip(data.paymentDate, 30),
    updatedAt: serverTimestamp(),
  };
  if (data.bookingId) payload.bookingId = clip(data.bookingId, 128);
  if (data.notes) payload.notes = clip(data.notes, 1000);
  if (data.isSampleData) payload.isSampleData = true;

  try {
    if (paymentId) {
      await updateDoc(doc(db, 'payments', id), payload);
    } else {
      await setDoc(doc(db, 'payments', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, paymentId ? OperationType.UPDATE : OperationType.CREATE, `payments/${id}`);
  }
}

export async function saveExpenseAdmin(
  data: Omit<TripExpense, 'id' | 'createdAt'>
): Promise<string> {
  const id = generateDocumentId('exp');
  const payload: Record<string, unknown> = {
    category: data.category,
    amountCents: Math.max(0, Math.round(data.amountCents)),
    description: clip(data.description, 300),
    expenseDate: clip(data.expenseDate, 30),
    createdAt: serverTimestamp(),
  };
  if (data.bookingId) payload.bookingId = clip(data.bookingId, 128);
  if (data.referenceCode) payload.referenceCode = clip(data.referenceCode, 32);
  if (data.isSampleData) payload.isSampleData = true;

  try {
    await setDoc(doc(db, 'expenses', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `expenses/${id}`);
  }
}

export async function saveVehicleAdmin(
  vehicleId: string | null,
  data: Omit<Vehicle, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = vehicleId || generateDocumentId('veh');
  const payload: Record<string, unknown> = {
    name: clip(data.name, 120),
    category: data.category,
    passengerCapacity: Math.max(1, Math.min(24, Math.round(data.passengerCapacity))),
    luggageCapacity: Math.max(0, Math.min(30, Math.round(data.luggageCapacity))),
    hourlyRateCents: Math.max(0, Math.round(data.hourlyRateCents)),
    baseTransferRateCents: Math.max(0, Math.round(data.baseTransferRateCents)),
    perMileRateCents: Math.max(0, Math.round(data.perMileRateCents)),
    description: clip(data.description, 1000),
    imageUrl: clip(data.imageUrl, 500),
    availabilityStatus: data.availabilityStatus,
    active: data.active,
    updatedAt: serverTimestamp(),
  };
  if (typeof data.minimumHours === 'number') payload.minimumHours = Math.max(1, Math.min(24, Math.round(data.minimumHours)));
  if (data.amenities && data.amenities.length > 0) {
    payload.amenities = data.amenities.map((a) => clip(a, 60)).slice(0, 10);
  }

  try {
    if (vehicleId) {
      await updateDoc(doc(db, 'vehicles', id), payload);
    } else {
      await setDoc(doc(db, 'vehicles', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, vehicleId ? OperationType.UPDATE : OperationType.CREATE, `vehicles/${id}`);
  }
}

export async function saveDriverAdmin(
  driverId: string | null,
  data: Omit<Driver, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = driverId || generateDocumentId('drv');
  const payload: Record<string, unknown> = {
    fullName: clip(data.fullName, 120),
    email: clip(data.email, 200),
    phone: clip(data.phone, 40),
    commissionPercent: Math.max(0, Math.min(100, data.commissionPercent)),
    availabilityStatus: data.availabilityStatus,
    active: data.active,
    updatedAt: serverTimestamp(),
  };
  if (data.licenseClass) payload.licenseClass = clip(data.licenseClass, 60);
  if (data.assignedVehicleId) payload.assignedVehicleId = clip(data.assignedVehicleId, 128);
  if (data.notes) payload.notes = clip(data.notes, 1000);

  try {
    if (driverId) {
      await updateDoc(doc(db, 'drivers', id), payload);
    } else {
      await setDoc(doc(db, 'drivers', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, driverId ? OperationType.UPDATE : OperationType.CREATE, `drivers/${id}`);
  }
}

export async function saveAffiliateAdmin(
  affiliateId: string | null,
  data: Omit<AffiliatePartner, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = affiliateId || generateDocumentId('aff');
  const payload: Record<string, unknown> = {
    companyName: clip(data.companyName, 140),
    contactName: clip(data.contactName, 120),
    email: clip(data.email, 200),
    phone: clip(data.phone, 40),
    serviceRegion: clip(data.serviceRegion, 140),
    revenueSharePercent: Math.max(0, Math.min(100, data.revenueSharePercent)),
    active: data.active,
    updatedAt: serverTimestamp(),
  };
  if (data.notes) payload.notes = clip(data.notes, 1000);

  try {
    if (affiliateId) {
      await updateDoc(doc(db, 'affiliates', id), payload);
    } else {
      await setDoc(doc(db, 'affiliates', id), { ...payload, createdAt: serverTimestamp() });
    }
    return id;
  } catch (error) {
    handleFirestoreError(error, affiliateId ? OperationType.UPDATE : OperationType.CREATE, `affiliates/${id}`);
  }
}

export async function saveSettingsAdmin(settings: CompanySettings): Promise<void> {
  const payload: Record<string, unknown> = {
    companyName: clip(settings.companyName, 120),
    phone: clip(settings.phone, 40),
    dispatchEmail: clip(settings.dispatchEmail, 200),
    city: clip(settings.city, 120),
    operatingHours: clip(settings.operatingHours, 120),
    updatedAt: serverTimestamp(),
  };
  if (settings.serviceAreas) payload.serviceAreas = settings.serviceAreas.slice(0, 40);
  if (settings.chasePaymentInstructions) payload.chasePaymentInstructions = clip(settings.chasePaymentInstructions, 1000);
  if (typeof settings.emailNotificationsEnabled === 'boolean') payload.emailNotificationsEnabled = settings.emailNotificationsEnabled;
  if (typeof settings.smsNotificationsEnabled === 'boolean') payload.smsNotificationsEnabled = settings.smsNotificationsEnabled;
  if (typeof settings.whatsappNotificationsEnabled === 'boolean') payload.whatsappNotificationsEnabled = settings.whatsappNotificationsEnabled;
  if (typeof settings.googleCalendarSyncEnabled === 'boolean') payload.googleCalendarSyncEnabled = settings.googleCalendarSyncEnabled;
  if (settings.ga4MeasurementId !== undefined) payload.ga4MeasurementId = clip(settings.ga4MeasurementId, 60);
  if (settings.metaPixelId !== undefined) payload.metaPixelId = clip(settings.metaPixelId, 60);

  try {
    await setDoc(doc(db, 'settings', 'public'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/public');
  }
}

export async function saveAdminUser(data: Omit<AdminUser, 'id' | 'createdAt'>): Promise<void> {
  try {
    const adminRef = doc(db, 'admins', data.uid);
    const snap = await getDoc(adminRef);
    const baseFields = {
      uid: clip(data.uid, 128),
      email: clip(data.email, 200),
      fullName: clip(data.fullName, 120),
      role: data.role,
      active: data.active,
    };
    if (snap.exists()) {
      await updateDoc(adminRef, baseFields);
    } else {
      await setDoc(adminRef, {
        ...baseFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${data.uid}`);
  }
}

export async function updateReviewApproval(reviewId: string, approved: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'reviews', reviewId), { approved });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reviews/${reviewId}`);
  }
}

export async function updateContactMessageStatus(
  messageId: string,
  status: 'new' | 'replied' | 'archived'
): Promise<void> {
  try {
    await updateDoc(doc(db, 'contact_messages', messageId), { status });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `contact_messages/${messageId}`);
  }
}

export async function markNotificationRead(logId: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notification_logs', logId), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notification_logs/${logId}`);
  }
}

export async function createNotificationLog(input: Omit<NotificationLog, 'id' | 'createdAt'>): Promise<void> {
  const id = generateDocumentId('notif');
  try {
    await setDoc(doc(db, 'notification_logs', id), {
      ...input,
      title: clip(input.title, 160),
      summary: clip(input.summary, 500),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notification_logs/${id}`);
  }
}

export async function deleteDocAdmin(colName: string, docId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, colName, docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${colName}/${docId}`);
  }
}

export async function seedDefaultFleetIfEmpty(): Promise<void> {
  try {
    const snap = await getDocs(collection(db, 'vehicles'));
    const existingIds = new Set(snap.docs.map((d) => d.id));
    const missing = DEFAULT_VEHICLES.filter((v) => !existingIds.has(v.id));
    if (missing.length === 0) return;

    const batch = writeBatch(db);
    for (const v of missing) {
      batch.set(doc(db, 'vehicles', v.id), {
        name: v.name,
        category: v.category,
        passengerCapacity: v.passengerCapacity,
        luggageCapacity: v.luggageCapacity,
        hourlyRateCents: v.hourlyRateCents,
        baseTransferRateCents: v.baseTransferRateCents,
        perMileRateCents: v.perMileRateCents,
        minimumHours: v.minimumHours ?? 3,
        description: v.description,
        amenities: v.amenities ?? [],
        imageUrl: v.imageUrl,
        availabilityStatus: v.availabilityStatus,
        active: v.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    console.warn('Could not initialize default fleet in Firestore:', error);
  }
}

/**
 * Explicit development preview seed clearly flagged with `isSampleData: true`
 * so preview records are never confused with real business reservations.
 */
export async function loadDevelopmentPreviewData(): Promise<void> {
  const today = getTodayLADateString();

  const cust1Id = 'cust_preview_01';
  const cust2Id = 'cust_preview_02';
  const req1Id = 'req_preview_01';
  const req2Id = 'req_preview_02';
  const pay1Id = 'pay_preview_01';
  const exp1Id = 'exp_preview_01';

  const entries: Array<{
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
    hasUpdatedAt: boolean;
  }> = [
    {
      ref: doc(db, 'customers', cust1Id),
      hasUpdatedAt: true,
      data: {
        fullName: 'Victoria Sterling (Sample)',
        email: 'v.sterling.preview@example.com',
        phone: '(310) 555-0142',
        company: 'Pacific Capital Partners (Preview)',
        notes: 'Development preview record — prefers bottled sparkling water and quiet cabin.',
        totalSpentCents: 68500,
        bookingCount: 2,
        isSampleData: true,
      },
    },
    {
      ref: doc(db, 'customers', cust2Id),
      hasUpdatedAt: true,
      data: {
        fullName: 'Marcus Vance (Sample)',
        email: 'm.vance.preview@example.com',
        phone: '(424) 555-0188',
        company: 'Westcoast Productions (Preview)',
        notes: 'Development preview record — Van Nuys FBO regular.',
        totalSpentCents: 42000,
        bookingCount: 1,
        isSampleData: true,
      },
    },
    {
      ref: doc(db, 'booking_requests', req1Id),
      hasUpdatedAt: true,
      data: {
        referenceCode: 'CC-2026-PRV1',
        customerId: cust1Id,
        fullName: 'Victoria Sterling (Sample)',
        email: 'v.sterling.preview@example.com',
        phone: '(310) 555-0142',
        pickupAddress: 'Los Angeles International Airport (LAX), Terminal 4',
        destinationAddress: 'The Beverly Hills Hotel, 9641 Sunset Blvd, Beverly Hills, CA 90210',
        pickupDate: today,
        pickupTime: '14:30',
        passengers: 2,
        luggage: 3,
        serviceType: 'Airport Transfer',
        preferredVehicleCategory: 'suv',
        airline: 'Delta Air Lines',
        flightNumber: 'DL 402',
        tripMode: 'one_way',
        estimatedMiles: 12.8,
        estimatedMinutes: 34,
        quotedTotalCents: 28500,
        status: 'confirmed',
        source: 'preview_sample',
        adminNotes: 'Preview sample reservation for dispatch workflow testing.',
        isSampleData: true,
      },
    },
    {
      ref: doc(db, 'booking_requests', req2Id),
      hasUpdatedAt: true,
      data: {
        referenceCode: 'CC-2026-PRV2',
        customerId: cust2Id,
        fullName: 'Marcus Vance (Sample)',
        email: 'm.vance.preview@example.com',
        phone: '(424) 555-0188',
        pickupAddress: 'Van Nuys Airport (VNY), Clay Lacy Aviation',
        destinationAddress: '2000 Avenue of the Stars, Century City, CA 90067',
        pickupDate: today,
        pickupTime: '18:00',
        passengers: 1,
        luggage: 2,
        serviceType: 'Private Aviation',
        preferredVehicleCategory: 'sedan',
        tripMode: 'one_way',
        estimatedMiles: 16.4,
        estimatedMinutes: 38,
        status: 'pending_review',
        source: 'preview_sample',
        adminNotes: 'Preview sample pending quote request.',
        isSampleData: true,
      },
    },
    {
      ref: doc(db, 'payments', pay1Id),
      hasUpdatedAt: true,
      data: {
        bookingId: req1Id,
        referenceCode: 'CC-2026-PRV1',
        customerName: 'Victoria Sterling (Sample)',
        invoiceReference: 'INV-2026-PRV1',
        amountPaidCents: 28500,
        outstandingBalanceCents: 0,
        paymentMethod: 'chase_ach',
        status: 'paid',
        paymentDate: today,
        notes: 'Development preview Chase ACH ledger entry.',
        isSampleData: true,
      },
    },
    {
      ref: doc(db, 'expenses', exp1Id),
      hasUpdatedAt: false,
      data: {
        bookingId: req1Id,
        referenceCode: 'CC-2026-PRV1',
        category: 'airport_fee',
        amountCents: 2400,
        description: 'LAX Commercial Curbside Permit & Staging Fee (Sample)',
        expenseDate: today,
        isSampleData: true,
      },
    },
  ];

  try {
    const snaps = await Promise.all(entries.map((entry) => getDoc(entry.ref)));
    const batch = writeBatch(db);
    entries.forEach((entry, index) => {
      const exists = snaps[index].exists();
      if (exists) {
        batch.update(
          entry.ref,
          entry.hasUpdatedAt ? { ...entry.data, updatedAt: serverTimestamp() } : entry.data
        );
      } else {
        batch.set(
          entry.ref,
          entry.hasUpdatedAt
            ? { ...entry.data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }
            : { ...entry.data, createdAt: serverTimestamp() }
        );
      }
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'preview_seed');
  }
}

export async function clearDevelopmentPreviewData(): Promise<void> {
  const collectionsToClean = ['booking_requests', 'customers', 'quotes', 'payments', 'expenses'];
  try {
    const batch = writeBatch(db);
    for (const col of collectionsToClean) {
      const q = query(collection(db, col), where('isSampleData', '==', true));
      const snap = await getDocs(q);
      snap.docs.forEach((d) => batch.delete(d.ref));
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, 'preview_seed');
  }
}
