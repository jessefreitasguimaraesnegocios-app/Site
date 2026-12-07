import type { CompanySettings, ServiceType, Vehicle } from '../types/index.ts';

export const GENERATED_IMAGES = {
  heroSedan: '/src/assets/images/kia_ev9_hero_la_1796274687218.jpg',
  fleetSedan: '/src/assets/images/kia_ev9_studio_black_1796274688611.jpg',
  fleetSuv: '/src/assets/images/kia_ev9_corporate_la_1796274690054.jpg',
  fleetSprinter: '/src/assets/images/kia_ev9_events_vip_1796274690356.jpg',
  privateAviation: '/src/assets/images/kia_ev9_private_aviation_1796274688798.jpg',
  airportChauffeur: '/src/assets/images/kia_ev9_airport_service_1796274688789.jpg',
} as const;

export interface ServiceDetailContent {
  slug: string;
  route: string;
  serviceType: ServiceType;
  title: string;
  subtitle: string;
  seoTitle: string;
  seoDescription: string;
  imageUrl: string;
  imageAlt: string;
  summary: string;
  highlights: string[];
  protocols: { title: string; detail: string }[];
  idealFor: string[];
}

export const SERVICE_PAGES: ServiceDetailContent[] = [
  {
    slug: 'airport-transportation',
    route: '/airport-transportation',
    serviceType: 'Airport Transfer',
    title: 'Airport Transportation',
    subtitle: 'Seamless arrivals and departures across LAX, Van Nuys, Burbank, and Orange County.',
    seoTitle: 'Luxury Airport Transportation LAX | C&C Transportation Los Angeles',
    seoDescription:
      'Private chauffeur airport transfers at LAX, Burbank (BUR), Van Nuys (VNY), and John Wayne (SNA) with flight monitoring and meet-and-greet service.',
    imageUrl: GENERATED_IMAGES.airportChauffeur,
    imageAlt: 'Private chauffeur opening door of black Kia EV9 SUV at Los Angeles arrival curb',
    summary:
      'Commercial air travel demands precision on the ground. C&C Transportation tracks every arrival in real time, adjusts dispatch timing automatically for early touchdowns or gate delays, and ensures your chauffeur is staged before you reach baggage claim.',
    highlights: [
      'Real-time FAA flight monitoring with automatic dispatch adjustment',
      'Curbside pickup or inside terminal Meet & Greet with luggage assistance',
      'Complimentary wait time buffer on domestic and international arrivals',
      'Direct service to LAX, Tom Bradley International, BUR, SNA, ONT, and LGB',
    ],
    protocols: [
      {
        title: 'Pre-Arrival Dispatch Confirmation',
        detail: 'Chauffeur contact and vehicle assignment are confirmed prior to your departure flight.',
      },
      {
        title: 'Terminal Staging',
        detail: 'Vehicles stage inside the LAX perimeter so curbside pickup arrives within minutes of your call.',
      },
      {
        title: 'Luggage & Cabin Readiness',
        detail: 'Climate-calibrated cabin, bottled still and sparkling water, and ample luggage capacity.',
      },
    ],
    idealFor: [
      'International and domestic commercial arrivals',
      'Visiting executives and studio leadership',
      'Family travel requiring full-size SUV luggage space',
    ],
  },
  {
    slug: 'executive-transportation',
    route: '/executive-transportation',
    serviceType: 'Point-to-Point',
    title: 'Executive Transportation',
    subtitle: 'Quiet, punctual point-to-point car service for leadership and private clients.',
    seoTitle: 'Executive Transportation Los Angeles | C&C Transportation',
    seoDescription:
      'Discreet private car service in Los Angeles and Beverly Hills for executives, founders, and high-profile engagements.',
    imageUrl: GENERATED_IMAGES.fleetSedan,
    imageAlt: 'Obsidian black Kia EV9 electric luxury SUV in minimalist studio lighting',
    summary:
      'Navigating Los Angeles corridors between Century City, Downtown, Beverly Hills, and Silicon Beach requires local route intelligence and absolute discretion. Our executive point-to-point service provides a composed, quiet mobile office.',
    highlights: [
      'Direct door-to-door transfers tailored to executive calendars',
      'Chauffeurs trained in confidentiality and formal etiquette',
      'Late-model obsidian black sedans and full-size luxury SUVs',
      'Consolidated billing and itemized receipts for expense reporting',
    ],
    protocols: [
      {
        title: 'Early Arrival Guarantee',
        detail: 'Chauffeurs arrive staged 15 minutes prior to your scheduled departure time.',
      },
      {
        title: 'Acoustic Cabin Privacy',
        detail: 'Confidential phone calls and briefing preparation in a serene, distraction-free environment.',
      },
      {
        title: 'Live Traffic Routing',
        detail: 'Active corridor selection across the 405, 10, and Sunset Boulevard to protect meeting windows.',
      },
    ],
    idealFor: [
      'C-suite board meetings and legal proceedings',
      'Private dining and Beverly Hills engagements',
      'Press days and talent appearances',
    ],
  },
  {
    slug: 'private-aviation',
    route: '/private-aviation',
    serviceType: 'Private Aviation',
    title: 'Private Aviation Transportation',
    subtitle: 'Dedicated FBO and tarmac-coordinated ground transfers across Southern California.',
    seoTitle: 'Private Aviation Transportation Los Angeles | C&C Transportation',
    seoDescription:
      'Private jet FBO ground transportation at Van Nuys (VNY), LAX Private Suite, Hawthorne, and Burbank.',
    imageUrl: GENERATED_IMAGES.privateAviation,
    imageAlt: 'Black Kia EV9 SUV staged beside a private jet on the tarmac at Van Nuys Airport',
    summary:
      'Private aviation schedules shift with weather, slots, and tail numbers. We coordinate directly with your FBO concierge, flight department, or aircraft broker across Van Nuys, LAX Private Suite, Atlantic, Signature, and Clay Lacy.',
    highlights: [
      'Tail-number tracking and direct FBO ramp coordination where permitted',
      'Service at VNY, LAX PS / Private Suite, BUR, HHR, SMO, and SNA',
      'Seamless luggage transfer from aircraft steps to vehicle cargo',
      'Flexible staging for late-night wheels-down and last-minute schedule shifts',
    ],
    protocols: [
      {
        title: 'FBO Concierge Alignment',
        detail: 'We share tail registration, passenger manifest count, and security credentials in advance.',
      },
      {
        title: 'Tarmac & Ramp Protocol',
        detail: 'Strict adherence to ramp safety, speed limits, and discreet boarding procedures.',
      },
      {
        title: 'Multi-Vehicle Convoy Support',
        detail: 'Coordinated Sedan, Escalade ESV, and Sprinter deployment for principals and security teams.',
      },
    ],
    idealFor: [
      'Van Nuys (VNY) and LAX PS private jet arrivals',
      'Entertainment tours and family office travel',
      'Flight crews and aviation management teams',
    ],
  },
  {
    slug: 'hourly-chauffeur',
    route: '/hourly-chauffeur',
    serviceType: 'Hourly Chauffeur',
    title: 'Hourly Chauffeur Service',
    subtitle: 'As-directed chauffeur and vehicle dedicated exclusively to your schedule.',
    seoTitle: 'Private Chauffeur Beverly Hills & Hourly Service | C&C Transportation',
    seoDescription:
      'Dedicated hourly private chauffeur service in Beverly Hills, Bel Air, Santa Monica, and Los Angeles with flexible multi-stop itineraries.',
    imageUrl: GENERATED_IMAGES.heroSedan,
    imageAlt: 'Obsidian black Kia EV9 parked outside a modern Beverly Hills estate at dusk',
    summary:
      'When your itinerary spans multiple meetings, gallery visits, studio lots, or evening reservations without fixed departure times, our hourly as-directed service keeps your chauffeur waiting nearby and ready to depart on your signal.',
    highlights: [
      'Unlimited stops within Greater Los Angeles during your reserved block',
      'Chauffeur remains on standby nearby—zero wait between engagements',
      'Personal items may remain safely inside the locked, attended vehicle',
      'Extendable hours managed directly through dispatch',
    ],
    protocols: [
      {
        title: 'Dedicated Vehicle Lock',
        detail: 'Your assigned vehicle serves no other client during your reserved charter window.',
      },
      {
        title: 'Dynamic Stop Adjustments',
        detail: 'Add unplanned stops or adjust evening dinner venues effortlessly in real time.',
      },
      {
        title: 'Curbside Readiness',
        detail: 'A quick message brings your chauffeur directly to the porte-cochere or exit.',
      },
    ],
    idealFor: [
      'Investor roadshows and property tours',
      'Rodeo Drive & West Hollywood appointments',
      'Multi-stop executive itineraries and private evenings',
    ],
  },
  {
    slug: 'corporate-transportation',
    route: '/corporate-transportation',
    serviceType: 'Corporate Transportation',
    title: 'Corporate Transportation',
    subtitle: 'Centralized ground logistics for law firms, studios, financial institutions, and conferences.',
    seoTitle: 'Corporate Transportation Los Angeles | C&C Transportation',
    seoDescription:
      'Corporate account car service, financial roadshows, and executive group shuttles in Los Angeles with centralized billing.',
    imageUrl: GENERATED_IMAGES.fleetSuv,
    imageAlt: 'Black Kia EV9 executive SUV waiting outside Century City corporate tower',
    summary:
      'C&C Transportation partners with executive assistants, travel managers, and corporate offices across Downtown LA, Century City, and Burbank to execute single rides and multi-vehicle roadshows with uniform standards.',
    highlights: [
      'Dedicated dispatch point of contact for executive assistants',
      'Consolidated monthly or per-trip invoicing via Chase Business',
      'Roadshow manifests with timed stop synchronization',
      'Executive Sprinter vans for leadership offsites and board retreats',
    ],
    protocols: [
      {
        title: 'Manifest Verification',
        detail: 'Every passenger manifest and pickup sequence is audited 24 hours prior to execution.',
      },
      {
        title: 'Real-Time Status Updates',
        detail: 'Coordinators receive prompt confirmation when chauffeurs are on site and passengers are on board.',
      },
      {
        title: 'Corporate Account Terms',
        detail: 'Streamlined ACH, wire, or corporate invoice settlement with clear trip references.',
      },
    ],
    idealFor: [
      'Investment banking and private equity roadshows',
      'Entertainment studio production & executive travel',
      'Law firm client & partner logistics',
    ],
  },
  {
    slug: 'special-events',
    route: '/special-events',
    serviceType: 'Special Events',
    title: 'Special Events',
    subtitle: 'Poised arrival logistics for premieres, galas, award shows, and private celebrations.',
    seoTitle: 'Special Event Chauffeur Los Angeles | C&C Transportation',
    seoDescription:
      'Luxury private chauffeur service for Los Angeles galas, red carpet premieres, weddings, and private concerts.',
    imageUrl: GENERATED_IMAGES.fleetSprinter,
    imageAlt: 'Black Kia EV9 arriving at a Beverly Hills evening gala venue',
    summary:
      'Major Los Angeles events involve road closures, security perimeters, and tight arrival slots. Our dispatch team plans credentialed drop-off lanes and staging locations in advance so your arrival and departure remain effortless.',
    highlights: [
      'Pre-planned staging for Dolby Theatre, Crypto.com Arena, Hollywood Bowl & SoFi',
      'Coordinated fleet arrivals for galas, charity dinners, and weddings',
      'Formal chauffeur attire and courteous door-to-door hospitality',
      'Dedicated standby return pickup without rideshare surges or delays',
    ],
    protocols: [
      {
        title: 'Venue Perimeter Mapping',
        detail: 'Advance review of event street closures and VIP arrival zones.',
      },
      {
        title: 'Synchronized Multi-Vehicle Staging',
        detail: 'Sedans, Escalade ESVs, and Executive Sprinters staged as a unified group.',
      },
      {
        title: 'Late-Night Standby',
        detail: 'Guaranteed post-event departure regardless of how late the evening runs.',
      },
    ],
    idealFor: [
      'Film premieres, awards ceremonies, and private afterparties',
      'Weddings and milestone family celebrations',
      'Concerts, championship games, and private charity galas',
    ],
  },
  {
    slug: 'long-distance',
    route: '/long-distance',
    serviceType: 'Long Distance',
    title: 'Long-Distance Transportation',
    subtitle: 'Private city-to-city chauffeured travel across California without airport friction.',
    seoTitle: 'Long-Distance Private Car Service from Los Angeles | C&C Transportation',
    seoDescription:
      'Private door-to-door chauffeur transfers from Los Angeles to Santa Barbara, Montecito, Palm Springs, San Diego, and Napa.',
    imageUrl: GENERATED_IMAGES.heroSedan,
    imageAlt: 'Black Kia EV9 ready for long-distance California executive travel',
    summary:
      'Skip short-haul security lines and regional flight delays. Travel directly from your Los Angeles residence or office to Montecito, Santa Barbara, Palm Springs, Laguna Beach, or San Diego in complete comfort on your own timetable.',
    highlights: [
      'Direct door-to-door transfers to Santa Barbara, Montecito, Ojai & Santa Ynez',
      'Desert corridor service to Palm Springs, Rancho Mirage & La Quinta',
      'Coastal service to Orange County, Laguna Beach, Del Mar & San Diego',
      'Same-day round-trip or multi-day chauffeur retention available',
    ],
    protocols: [
      {
        title: 'Highway Comfort Calibration',
        detail: 'Long-wheelbase seating, power outlets, Wi-Fi readiness, and tailored cabin climate.',
      },
      {
        title: 'Custom Rest & Scenic Stops',
        detail: 'Stop along the coast or desert at your discretion without rigid schedules.',
      },
      {
        title: 'Transparent Flat-Rate Quotes',
        detail: 'Clear all-inclusive route pricing reviewed and confirmed prior to departure.',
      },
    ],
    idealFor: [
      'Weekend retreats to Montecito and Palm Springs',
      'Executive day trips between Los Angeles and San Diego',
      'Families traveling with pets or extensive luggage',
    ],
  },
];

export const DEFAULT_VEHICLES: Vehicle[] = [
  {
    id: 'veh_kia_ev9_black',
    name: 'Kia EV9 GT-Line (Black)',
    category: 'suv',
    passengerCapacity: 5,
    luggageCapacity: 4,
    hourlyRateCents: 14500,
    baseTransferRateCents: 18500,
    perMileRateCents: 475,
    minimumHours: 3,
    description:
      'Obsidian black all-electric three-row executive SUV offering whisper-quiet cabin acoustics, second-row lounge captain chairs, and refined zero-emission Los Angeles travel.',
    amenities: ['All-Electric Silent Cabin', 'Executive Captain Chairs', 'Tri-Zone Climate', 'USB-C Fast Charging'],
    imageUrl: GENERATED_IMAGES.heroSedan,
    availabilityStatus: 'available',
    active: true,
  },
  {
    id: 'veh_executive_sedan',
    name: 'Mercedes-Benz S-Class Executive Sedan',
    category: 'sedan',
    passengerCapacity: 3,
    luggageCapacity: 3,
    hourlyRateCents: 13500,
    baseTransferRateCents: 16500,
    perMileRateCents: 450,
    minimumHours: 3,
    description:
      'Obsidian black long-wheelbase flagship sedan delivering whisper-quiet acoustics, rear executive lounge seating, and refined composure for solo executives or couples.',
    amenities: ['Executive Rear Seating', 'Bottled Water', 'USB-C Fast Charging', 'Rear Sunshades'],
    imageUrl: GENERATED_IMAGES.fleetSedan,
    availabilityStatus: 'available',
    active: true,
  },
  {
    id: 'veh_luxury_suv',
    name: 'Cadillac Escalade ESV Luxury SUV',
    category: 'suv',
    passengerCapacity: 6,
    luggageCapacity: 6,
    hourlyRateCents: 16500,
    baseTransferRateCents: 21500,
    perMileRateCents: 525,
    minimumHours: 3,
    description:
      'Extended-length full-size black luxury SUV featuring captain chairs, generous luggage capacity for LAX or private aviation trunks, and commanding road presence.',
    amenities: ['Captain Chairs', 'Extended Cargo Bay', 'Privacy Glass', 'Tri-Zone Climate'],
    imageUrl: GENERATED_IMAGES.fleetSuv,
    availabilityStatus: 'available',
    active: true,
  },
  {
    id: 'veh_executive_sprinter',
    name: 'Mercedes-Benz Executive Sprinter',
    category: 'sprinter',
    passengerCapacity: 12,
    luggageCapacity: 14,
    hourlyRateCents: 24500,
    baseTransferRateCents: 39500,
    perMileRateCents: 675,
    minimumHours: 4,
    description:
      'Bespoke high-roof executive passenger cabin outfitted with quilted leather captain chairs, conference seating, ambient lighting, and dedicated rear luggage compartment.',
    amenities: ['Quilted Captain Chairs', 'Conference Table', 'Presentation Display', 'Dedicated Luggage Bay'],
    imageUrl: GENERATED_IMAGES.fleetSprinter,
    availabilityStatus: 'available',
    active: true,
  },
];

export const LA_SERVICE_AREAS = [
  'Beverly Hills',
  'Bel Air',
  'Holmby Hills',
  'Beverly Crest',
  'Century City',
  'West Hollywood',
  'Brentwood',
  'Pacific Palisades',
  'Santa Monica',
  'Malibu',
  'Downtown Los Angeles',
  'Studio City & Burbank',
  'Pasadena & San Marino',
  'Manhattan Beach & South Bay',
  'LAX / Van Nuys (VNY) / BUR',
  'Orange County & Newport Coast',
  'Santa Barbara & Montecito',
  'Palm Springs & Rancho Mirage',
];

export const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  companyName: 'C&C Transportation',
  phone: '+1 (424) 240-4576',
  dispatchEmail: 'dispatch@cctransportation-la.com',
  city: 'Los Angeles, California',
  serviceAreas: LA_SERVICE_AREAS,
  operatingHours: '24 Hours · 7 Days a Week Dispatch',
  chasePaymentInstructions:
    'Payments are processed via Chase Business ACH, Wire Transfer, Chase Zelle Business, or Corporate Invoice. Invoices include your trip reference code.',
  emailNotificationsEnabled: false,
  smsNotificationsEnabled: false,
  whatsappNotificationsEnabled: false,
  googleCalendarSyncEnabled: true,
  ga4MeasurementId: '',
  metaPixelId: '',
};
