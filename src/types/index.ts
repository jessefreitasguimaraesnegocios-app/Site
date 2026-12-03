export type ServiceType =
  | 'Airport Transfer'
  | 'Point-to-Point'
  | 'Hourly Chauffeur'
  | 'Corporate Transportation'
  | 'Private Aviation'
  | 'Special Events'
  | 'Long Distance';

export type VehicleCategory = 'sedan' | 'suv' | 'sprinter' | 'specialty';

export type BookingStatus =
  | 'pending_review'
  | 'quoted'
  | 'confirmed'
  | 'in_progress'
  | 'completed'
  | 'cancelled'
  | 'rejected';

export type QuoteStatus =
  | 'draft'
  | 'sent'
  | 'accepted'
  | 'declined'
  | 'expired'
  | 'converted';

export type PaymentMethod =
  | 'chase_ach'
  | 'chase_wire'
  | 'chase_zelle'
  | 'check'
  | 'corporate_invoice'
  | 'terminal';

export type PaymentStatus = 'paid' | 'partial' | 'pending' | 'refunded';

export type ExpenseCategory =
  | 'fuel'
  | 'airport_fee'
  | 'toll'
  | 'driver_payout'
  | 'affiliate_payout'
  | 'maintenance'
  | 'other';

export interface Vehicle {
  id: string;
  name: string;
  category: VehicleCategory;
  passengerCapacity: number;
  luggageCapacity: number;
  hourlyRateCents: number;
  baseTransferRateCents: number;
  perMileRateCents: number;
  minimumHours?: number;
  description: string;
  amenities?: string[];
  imageUrl: string;
  availabilityStatus: 'available' | 'assigned' | 'maintenance';
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BookingRequest {
  id: string;
  referenceCode: string;
  customerId?: string;
  fullName: string;
  email: string;
  phone: string;
  pickupAddress: string;
  destinationAddress: string;
  pickupDate: string; // YYYY-MM-DD
  pickupTime: string; // HH:mm
  passengers: number;
  luggage: number;
  serviceType: ServiceType;
  preferredVehicleCategory?: string;
  vehicleId?: string;
  driverId?: string;
  affiliateId?: string;
  airline?: string;
  flightNumber?: string;
  additionalStops?: string[];
  tripMode: 'one_way' | 'round_trip';
  returnDate?: string;
  returnTime?: string;
  specialInstructions?: string;
  estimatedMiles?: number;
  estimatedMinutes?: number;
  quotedTotalCents?: number;
  status: BookingStatus;
  source: 'web_booking' | 'web_quote' | 'admin_manual' | 'preview_sample';
  adminNotes?: string;
  isSampleData?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  company?: string;
  notes?: string;
  totalSpentCents: number;
  bookingCount: number;
  isSampleData?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Quote {
  id: string;
  quoteNumber: string;
  bookingRequestId?: string;
  shareToken: string;
  customerName: string;
  customerEmail: string;
  serviceType: string;
  vehicleName?: string;
  pickupSummary: string;
  destinationSummary: string;
  pickupDate: string;
  pickupTime: string;
  baseFareCents: number;
  extraStopsCents: number;
  additionalFeesCents: number;
  additionalFeesLabel?: string;
  totalCents: number;
  clientNotes?: string;
  internalNotes?: string;
  expiresAt: string;
  status: QuoteStatus;
  isSampleData?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PublicQuote {
  id: string; // shareToken
  quoteId: string;
  quoteNumber: string;
  customerFirstName: string;
  serviceType: string;
  vehicleName?: string;
  serviceDescription?: string;
  pickupArea: string;
  destinationArea: string;
  pickupDate: string;
  pickupTime: string;
  baseFareCents: number;
  extraStopsCents: number;
  additionalFeesCents: number;
  additionalFeesLabel?: string;
  totalCents: number;
  clientNotes?: string;
  expiresAt: string;
  status: 'sent' | 'accepted' | 'declined' | 'expired' | 'converted';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PaymentRecord {
  id: string;
  bookingId?: string;
  referenceCode: string;
  customerName: string;
  invoiceReference: string;
  amountPaidCents: number;
  outstandingBalanceCents: number;
  paymentMethod: PaymentMethod;
  status: PaymentStatus;
  paymentDate: string;
  notes?: string;
  isSampleData?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TripExpense {
  id: string;
  bookingId?: string;
  referenceCode?: string;
  category: ExpenseCategory;
  amountCents: number;
  description: string;
  expenseDate: string;
  isSampleData?: boolean;
  createdAt?: unknown;
}

export interface Driver {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  licenseClass?: string;
  commissionPercent: number;
  assignedVehicleId?: string;
  availabilityStatus: 'available' | 'on_trip' | 'off_duty';
  active: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AffiliatePartner {
  id: string;
  companyName: string;
  contactName: string;
  email: string;
  phone: string;
  serviceRegion: string;
  revenueSharePercent: number;
  active: boolean;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CustomerReview {
  id: string;
  clientName: string;
  clientRole?: string;
  serviceType: string;
  quote: string;
  rating: number;
  approved: boolean;
  createdAt?: unknown;
}

export interface ContactMessage {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: 'new' | 'replied' | 'archived';
  createdAt?: unknown;
}

export interface NotificationLog {
  id: string;
  eventType:
    | 'new_booking'
    | 'new_quote'
    | 'booking_approved'
    | 'booking_cancelled'
    | 'upcoming_trip'
    | 'pending_payment';
  channel: 'dashboard' | 'email' | 'sms' | 'whatsapp' | 'google_calendar';
  title: string;
  summary: string;
  relatedId?: string;
  read: boolean;
  createdAt?: unknown;
}

export interface CompanySettings {
  companyName: string;
  phone: string;
  dispatchEmail: string;
  city: string;
  serviceAreas?: string[];
  operatingHours: string;
  chasePaymentInstructions?: string;
  emailNotificationsEnabled?: boolean;
  smsNotificationsEnabled?: boolean;
  whatsappNotificationsEnabled?: boolean;
  googleCalendarSyncEnabled?: boolean;
  ga4MeasurementId?: string;
  metaPixelId?: string;
  updatedAt?: unknown;
}

export interface AdminUser {
  id: string;
  uid: string;
  email: string;
  fullName: string;
  role: 'super_admin' | 'dispatcher' | 'finance';
  active: boolean;
  createdAt?: unknown;
}

export interface RouteMetrics {
  miles: number;
  minutes: number;
  originLatLng?: { lat: number; lng: number };
  destinationLatLng?: { lat: number; lng: number };
}
