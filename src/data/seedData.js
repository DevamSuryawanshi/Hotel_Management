import { addDaysISO, parseISODate, todayISO } from '../services/dateUtils.js';
import { calculateDynamicPrice, getAvailableUnits } from '../services/pricingEngine.js';

const BASE_TODAY = todayISO();

const initialUsers = [
  {
    id: 'u-guest-1',
    name: 'Aarav Kulkarni',
    email: 'aarav.kulkarni@example.in',
    phone: '+91 98220 41289',
    city: 'Pune',
    passwordHash: 'Demo@123',
    createdAt: addDaysISO(BASE_TODAY, -120),
  },
  {
    id: 'u-guest-2',
    name: 'Meera Deshmukh',
    email: 'meera.deshmukh@example.in',
    phone: '+91 98192 77310',
    city: 'Mumbai',
    passwordHash: 'Demo@123',
    createdAt: addDaysISO(BASE_TODAY, -90),
  },
  {
    id: 'u-pending-1',
    name: 'Rohan Malhotra',
    email: 'rohan.malhotra@heritagehospitality.in',
    phone: '+91 98290 55421',
    city: 'Jaipur',
    passwordHash: 'Demo@123',
    createdAt: addDaysISO(BASE_TODAY, -14),
  },
  {
    id: 'u-manager-1',
    name: 'Ananya Iyer',
    email: 'ananya.iyer@deccanhospitality.in',
    phone: '+91 97654 20198',
    city: 'Pune',
    passwordHash: 'Demo@123',
    createdAt: addDaysISO(BASE_TODAY, -240),
  },
  {
    id: 'u-manager-2',
    name: 'Vikramaditya Singhania',
    email: 'vikram.singhania@rajputanastays.in',
    phone: '+91 98281 64009',
    city: 'Jaipur',
    passwordHash: 'Demo@123',
    createdAt: addDaysISO(BASE_TODAY, -210),
  },
  {
    id: 'u-admin-1',
    name: 'Priya Nair',
    email: 'priya.nair@atithya.in',
    phone: '+91 98450 11223',
    city: 'Mumbai',
    passwordHash: 'Demo@123',
    createdAt: addDaysISO(BASE_TODAY, -365),
  },
];

const initialUserRoles = [
  { userId: 'u-guest-1', role: 'USER' },
  { userId: 'u-guest-1', role: 'GUEST' },
  { userId: 'u-guest-2', role: 'USER' },
  { userId: 'u-guest-2', role: 'GUEST' },
  { userId: 'u-pending-1', role: 'USER' },
  { userId: 'u-pending-1', role: 'PENDING_HOTEL_MANAGER' },
  { userId: 'u-manager-1', role: 'USER' },
  { userId: 'u-manager-1', role: 'HOTEL_MANAGER' },
  { userId: 'u-manager-2', role: 'USER' },
  { userId: 'u-manager-2', role: 'HOTEL_MANAGER' },
  { userId: 'u-admin-1', role: 'USER' },
  { userId: 'u-admin-1', role: 'ADMIN' },
];

const initialGuests = [
  {
    id: 'g-1',
    userId: 'u-guest-1',
    name: 'Aarav Kulkarni',
    age: 34,
    gender: 'Male',
    idType: 'Aadhaar / Passport',
  },
  {
    id: 'g-2',
    userId: 'u-guest-1',
    name: 'Kavya Kulkarni',
    age: 31,
    gender: 'Female',
    idType: 'Passport',
  },
  {
    id: 'g-3',
    userId: 'u-guest-1',
    name: 'Siddharth Rao',
    age: 36,
    gender: 'Male',
    idType: 'Driving License',
  },
  {
    id: 'g-4',
    userId: 'u-guest-2',
    name: 'Meera Deshmukh',
    age: 29,
    gender: 'Female',
    idType: 'Passport',
  },
];

const initialHotels = [
  {
    id: 'h-1',
    name: 'The Deccan Heritage',
    city: 'Pune',
    address: 'Lane 7, Koregaon Park, Pune, Maharashtra 411001',
    starCategory: 5,
    active: true,
    rating: 4.8,
    reviewCount: 2,
    ownerId: 'u-manager-1',
    contactEmail: 'concierge@deccanheritage.in',
    contactPhone: '+91 20 6604 8100',
    description:
      'A teak-and-basalt sanctuary tucked under century-old banyans in Koregaon Park, pairing Pune architectural restraint with serene courtyard suites.',
    amenities: [
      'Complimentary Breakfast',
      'Courtyard Pool',
      'Ayurvedic Spa',
      'High-Speed Wi-Fi',
      'Valet Parking',
      'Airport Transfer',
    ],
    photos: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-2',
    name: 'Sahyadri Courtyard',
    city: 'Pune',
    address: '42 Baner-Pashan Link Road, Pune, Maharashtra 411021',
    starCategory: 4,
    active: true,
    rating: 4.5,
    reviewCount: 1,
    ownerId: 'u-manager-1',
    contactEmail: 'reservations@sahyadricourtyard.in',
    contactPhone: '+91 20 6721 4400',
    description:
      'Warm terracotta verandahs and shaded stone courtyards designed for business travellers and weekend retreats overlooking the Pashan hills.',
    amenities: [
      'Complimentary Breakfast',
      'High-Speed Wi-Fi',
      'Co-working Lounge',
      'Fitness Studio',
      'All-Day Dining',
    ],
    photos: [
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1590490360182-c33d57733427?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-3',
    name: 'Colaba Seafront Residency',
    city: 'Mumbai',
    address: '18 Apollo Bunder Marg, Colaba, Mumbai, Maharashtra 400001',
    starCategory: 5,
    active: true,
    rating: 4.9,
    reviewCount: 1,
    ownerId: 'u-manager-1',
    contactEmail: 'stay@colabaseafront.in',
    contactPhone: '+91 22 6639 9000',
    description:
      'Restored Indo-Saracenic seafront chambers overlooking the Arabian Sea harbour, steps from Kala Ghoda galleries and heritage walks.',
    amenities: [
      'Harbour View',
      'Complimentary Breakfast',
      'Rooftop Lounge',
      'Ayurvedic Spa',
      'Airport Transfer',
      'Concierge Desk',
    ],
    photos: [
      'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-4',
    name: 'Bandra Verandah Suites',
    city: 'Mumbai',
    address: '11 Pali Hill Road, Bandra West, Mumbai, Maharashtra 400050',
    starCategory: 4,
    active: true,
    rating: 4.4,
    reviewCount: 1,
    ownerId: 'u-manager-1',
    contactEmail: 'hello@bandraverandah.in',
    contactPhone: '+91 22 2600 7120',
    description:
      'Quiet residential-style suites with timber louvers, artisanal coffee bar, and leafy balconies in the heart of Pali Hill.',
    amenities: [
      'Complimentary Breakfast',
      'High-Speed Wi-Fi',
      'Artisanal Cafe',
      'Laundry Service',
      '24x7 Front Desk',
    ],
    photos: [
      'https://images.unsplash.com/photo-1596394516093-501ba68a0ba6?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-5',
    name: 'Hawa Mahal Haveli',
    city: 'Jaipur',
    address: 'Johari Bazaar Heritage Precinct, Jaipur, Rajasthan 302003',
    starCategory: 5,
    active: true,
    rating: 4.7,
    reviewCount: 1,
    ownerId: 'u-manager-2',
    contactEmail: 'durbar@hawamahalhaveli.in',
    contactPhone: '+91 141 256 8800',
    description:
      'Hand-carved pink sandstone jharokhas, lime-plaster cool chambers, and candlelit rooftop thali service facing the Jaipur skyline.',
    amenities: [
      'Heritage Dining',
      'Courtyard Pool',
      'Complimentary Breakfast',
      'Cultural Walks',
      'Airport Transfer',
    ],
    photos: [
      'https://images.unsplash.com/photo-1564501049412-61c2a3083791?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1631049307264-da0ec9d70304?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-6',
    name: 'Amber Ridge Retreat',
    city: 'Jaipur',
    address: 'Kukas Amer Road, Jaipur, Rajasthan 302028',
    starCategory: 4,
    active: true,
    rating: 4.3,
    reviewCount: 1,
    ownerId: 'u-manager-2',
    contactEmail: 'stay@amberridge.in',
    contactPhone: '+91 141 510 3900',
    description:
      'Low-slung sandstone pavilions framed by Aravalli ridges, offering quiet stepwell pools and spacious family suites near Amer Fort.',
    amenities: [
      'Courtyard Pool',
      'Complimentary Breakfast',
      'High-Speed Wi-Fi',
      'Garden Lawns',
      'Valet Parking',
    ],
    photos: [
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1584132967334-10e028bd69f7?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-7',
    name: 'Mandovi Palms Boutique',
    city: 'Goa',
    address: 'Rua 31 de Janeiro, Fontainhas, Panaji, Goa 403001',
    starCategory: 4,
    active: true,
    rating: 4.6,
    reviewCount: 1,
    ownerId: 'u-manager-1',
    contactEmail: 'ola@mandovipalms.in',
    contactPhone: '+91 832 242 6190',
    description:
      'Restored Indo-Portuguese mansion in Panaji’s Latin Quarter with azulejo tile verandahs, laterite archways, and shaded plunge pool.',
    amenities: [
      'Courtyard Pool',
      'Complimentary Breakfast',
      'High-Speed Wi-Fi',
      'Heritage Bakery',
      'Airport Transfer',
    ],
    photos: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1540541338287-41700207dee6?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-8',
    name: 'Vagator Cliff House',
    city: 'Goa',
    address: 'Chapora Fort Ridge, Vagator, North Goa 403509',
    starCategory: 5,
    active: true,
    rating: 4.8,
    reviewCount: 1,
    ownerId: 'u-manager-2',
    contactEmail: 'reservations@vagatorcliff.in',
    contactPhone: '+91 832 674 1100',
    description:
      'Laterite and teak oceanfront pavilions perched above the Vagator coastline with private sit-outs and coastal Konkan kitchen.',
    amenities: [
      'Ocean View',
      'Infinity Pool',
      'Ayurvedic Spa',
      'Complimentary Breakfast',
      'Airport Transfer',
    ],
    photos: [
      'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1566665797739-1674de7a421a?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-9',
    name: 'Pichola Grand Palace',
    city: 'Udaipur',
    address: 'Lal Ghat Shore, Lake Pichola, Udaipur, Rajasthan 313001',
    starCategory: 5,
    active: true,
    rating: 4.9,
    reviewCount: 1,
    ownerId: 'u-manager-2',
    contactEmail: 'royal@picholagrand.in',
    contactPhone: '+91 294 243 8800',
    description:
      'White marble chhatris and lake-facing Mewari suites connected by private jetty launches across Lake Pichola.',
    amenities: [
      'Lakefront Jetty',
      'Complimentary Breakfast',
      'Courtyard Pool',
      'Ayurvedic Spa',
      'Heritage Dining',
    ],
    photos: [
      'https://images.unsplash.com/photo-1561501900-3701fa6a0864?auto=format&fit=crop&w=1200&q=80',
      'https://images.unsplash.com/photo-1591088398332-8a7791972843?auto=format&fit=crop&w=1200&q=80',
    ],
  },
  {
    id: 'h-10',
    name: 'Aravalli Stone Manor',
    city: 'Udaipur',
    address: '19 Fateh Sagar Enclave, Udaipur, Rajasthan 313004',
    starCategory: 3,
    active: false,
    rating: 0.0,
    reviewCount: 0,
    ownerId: 'u-manager-1',
    contactEmail: 'desk@aravallistone.in',
    contactPhone: '+91 294 245 0900',
    description:
      'Newly restored limestone manor awaiting final Admin catalog approval before opening 365-day guest inventory.',
    amenities: ['Complimentary Breakfast', 'High-Speed Wi-Fi', 'Rooftop Terrace'],
    photos: [
      'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1200&q=80',
    ],
  },
];

const initialRooms = [
  // The Deccan Heritage (Pune)
  {
    id: 'r-101',
    hotelId: 'h-1',
    type: 'Courtyard Deluxe King',
    basePrice: 8200,
    totalCount: 10,
    capacity: 2,
    amenities: ['King Bed', 'Teak Balcony', 'Rain Shower', 'Breakfast Included'],
  },
  {
    id: 'r-102',
    hotelId: 'h-1',
    type: 'Banyan Heritage Suite',
    basePrice: 14500,
    totalCount: 5,
    capacity: 3,
    amenities: ['Separate Living Room', 'Soaking Tub', 'Butler Pantry', 'Breakfast Included'],
  },
  // Sahyadri Courtyard (Pune)
  {
    id: 'r-201',
    hotelId: 'h-2',
    type: 'Executive Stone Room',
    basePrice: 5400,
    totalCount: 12,
    capacity: 2,
    amenities: ['Queen Bed', 'Ergonomic Desk', 'High-Speed Wi-Fi'],
  },
  {
    id: 'r-202',
    hotelId: 'h-2',
    type: 'Verandah Garden Studio',
    basePrice: 7800,
    totalCount: 6,
    capacity: 3,
    amenities: ['Private Sit-out', 'King Bed', 'Breakfast Included'],
  },
  // Colaba Seafront Residency (Mumbai)
  {
    id: 'r-301',
    hotelId: 'h-3',
    type: 'Heritage Superior Room',
    basePrice: 12500,
    totalCount: 10,
    capacity: 2,
    amenities: ['King Bed', 'City Heritage View', 'Espresso Machine'],
  },
  {
    id: 'r-302',
    hotelId: 'h-3',
    type: 'Arabian Sea Harbour Suite',
    basePrice: 21500,
    totalCount: 4,
    capacity: 3,
    amenities: ['Panoramic Sea View', 'Airport Transfer', 'Lounge Access'],
  },
  // Bandra Verandah Suites (Mumbai)
  {
    id: 'r-401',
    hotelId: 'h-4',
    type: 'Pali Hill Loft',
    basePrice: 6900,
    totalCount: 8,
    capacity: 2,
    amenities: ['Timber Balcony', 'Queen Bed', 'Artisanal Coffee'],
  },
  {
    id: 'r-402',
    hotelId: 'h-4',
    type: 'Two-Room Residential Suite',
    basePrice: 11200,
    totalCount: 4,
    capacity: 4,
    amenities: ['Kitchenette', 'Living Lounge', 'Breakfast Included'],
  },
  // Hawa Mahal Haveli (Jaipur)
  {
    id: 'r-501',
    hotelId: 'h-5',
    type: 'Sandstone Jharokha Room',
    basePrice: 9800,
    totalCount: 8,
    capacity: 2,
    amenities: ['Carved Jharokha', 'Four-Poster Bed', 'Breakfast Included'],
  },
  {
    id: 'r-502',
    hotelId: 'h-5',
    type: 'Maharaja Durbar Suite',
    basePrice: 18500,
    totalCount: 4,
    capacity: 3,
    amenities: ['Private Terrace', 'Plunge Alcove', 'Thali Welcome Dinner'],
  },
  // Amber Ridge Retreat (Jaipur)
  {
    id: 'r-601',
    hotelId: 'h-6',
    type: 'Aravalli Pavilion',
    basePrice: 6200,
    totalCount: 10,
    capacity: 2,
    amenities: ['Garden Patio', 'King Bed', 'High-Speed Wi-Fi'],
  },
  {
    id: 'r-602',
    hotelId: 'h-6',
    type: 'Stepwell Family Chamber',
    basePrice: 9400,
    totalCount: 5,
    capacity: 4,
    amenities: ['Twin + King', 'Poolside Access', 'Breakfast Included'],
  },
  // Mandovi Palms Boutique (Goa)
  {
    id: 'r-701',
    hotelId: 'h-7',
    type: 'Fontainhas Azulejo Room',
    basePrice: 6800,
    totalCount: 8,
    capacity: 2,
    amenities: ['Juliet Balcony', 'Queen Bed', 'Breakfast Included'],
  },
  {
    id: 'r-702',
    hotelId: 'h-7',
    type: 'Portuguese Manor Suite',
    basePrice: 10800,
    totalCount: 4,
    capacity: 3,
    amenities: ['Four-Poster Bed', 'Courtyard Verandah', 'Soaking Tub'],
  },
  // Vagator Cliff House (Goa)
  {
    id: 'r-801',
    hotelId: 'h-8',
    type: 'Laterite Sea-Breeze Villa',
    basePrice: 13800,
    totalCount: 8,
    capacity: 2,
    amenities: ['Ocean Deck', 'Outdoor Shower', 'Breakfast Included'],
  },
  {
    id: 'r-802',
    hotelId: 'h-8',
    type: 'Chapora Sunset Pavilion',
    basePrice: 22400,
    totalCount: 4,
    capacity: 3,
    amenities: ['Private Plunge Pool', 'Cliffside Terrace', 'Airport Transfer'],
  },
  // Pichola Grand Palace (Udaipur)
  {
    id: 'r-901',
    hotelId: 'h-9',
    type: 'Mewar Lakeview Chamber',
    basePrice: 15200,
    totalCount: 8,
    capacity: 2,
    amenities: ['Lake Pichola View', 'Marble Bath', 'Jetty Arrival'],
  },
  {
    id: 'r-902',
    hotelId: 'h-9',
    type: 'Chhatri Royal Suite',
    basePrice: 28500,
    totalCount: 3,
    capacity: 3,
    amenities: ['Private Marble Jharokha', 'Personal Butler', 'Lake Sunset Cruise'],
  },
  // Aravalli Stone Manor (Udaipur - Inactive pending admin approval)
  {
    id: 'r-1001',
    hotelId: 'h-10',
    type: 'Limestone Courtyard Room',
    basePrice: 4800,
    totalCount: 8,
    capacity: 2,
    amenities: ['Queen Bed', 'Breakfast Included'],
  },
];

/**
 * Deterministically generate inventory rows for a room over [-15, +370] days.
 * Includes seeded high-occupancy (>80%) weekends and surge factors so dynamic pricing is observable.
 */
export function buildInventoryForRoom(room, hotelActive, startOffset = -15, endOffset = 370) {
  if (!hotelActive) return [];
  const rows = [];
  const roomNum = parseInt(room.id.replace(/\D/g, ''), 10) || 1;

  for (let offset = startOffset; offset <= endOffset; offset += 1) {
    const date = addDaysISO(BASE_TODAY, offset);
    const dt = parseISODate(date);
    const dayOfWeek = dt ? dt.getDay() : 0; // 5=Fri, 6=Sat

    // Deterministic seeded occupancy
    let bookedCount = 0;
    const hash = (roomNum * 31 + Math.abs(offset) * 17) % 10;

    if (offset >= 0 && offset <= 12) {
      if (dayOfWeek === 5 || dayOfWeek === 6) {
        // Make >80% booked on select near-term weekend dates to demonstrate o_d = 1.2
        bookedCount = Math.max(0, Math.ceil(room.totalCount * 0.85));
      } else if (hash >= 7) {
        bookedCount = Math.floor(room.totalCount * 0.5);
      } else {
        bookedCount = Math.floor(room.totalCount * 0.2);
      }
    } else if (offset > 12) {
      if ((dayOfWeek === 5 || dayOfWeek === 6) && hash >= 8) {
        bookedCount = Math.ceil(room.totalCount * 0.85);
      } else if (hash >= 8) {
        bookedCount = Math.floor(room.totalCount * 0.35);
      }
    }

    // Seed an occasional surge factor (1.15 on Fri/Sat for select suites)
    const surgeFactor =
      (dayOfWeek === 5 || dayOfWeek === 6) && roomNum % 2 === 0 ? 1.15 : 1.0;

    // Close one specific room date (+18 days) on r-202 so manager toggle/unavailable state is easy to inspect
    const closed = room.id === 'r-202' && offset === 18;

    const invRow = {
      id: `inv-${room.id}-${date}`,
      hotelId: room.hotelId,
      roomId: room.id,
      date,
      totalCount: room.totalCount,
      bookedCount: Math.min(room.totalCount, bookedCount),
      reservedCount: 0,
      surgeFactor,
      closed,
      price: 0,
    };
    invRow.price = calculateDynamicPrice(invRow, room.basePrice, BASE_TODAY).finalPrice;
    rows.push(invRow);
  }
  return rows;
}

function buildInitialBookings() {
  const pastCheckIn1 = addDaysISO(BASE_TODAY, -10);
  const pastCheckOut1 = addDaysISO(BASE_TODAY, -8);
  const upcomingCheckIn = addDaysISO(BASE_TODAY, 14);
  const upcomingCheckOut = addDaysISO(BASE_TODAY, 16);
  const cancelledCheckIn = addDaysISO(BASE_TODAY, 21);
  const cancelledCheckOut = addDaysISO(BASE_TODAY, 23);

  return [
    {
      id: 'BKG-2026-1041',
      userId: 'u-guest-1',
      hotelId: 'h-1',
      roomId: 'r-101',
      checkInDate: pastCheckIn1,
      checkOutDate: pastCheckOut1,
      roomsCount: 1,
      status: 'CONFIRMED',
      baseTotal: 16400,
      taxes: 1968,
      amount: 18368,
      paymentId: 'pi_stripe_3Qx91aPune',
      holdExpiresAt: null,
      guests: [
        { id: 'g-1', name: 'Aarav Kulkarni', age: 34, gender: 'Male' },
        { id: 'g-2', name: 'Kavya Kulkarni', age: 31, gender: 'Female' },
      ],
      createdAt: addDaysISO(BASE_TODAY, -18),
      reviewed: true,
    },
    {
      id: 'BKG-2026-1088',
      userId: 'u-guest-1',
      hotelId: 'h-5',
      roomId: 'r-501',
      checkInDate: upcomingCheckIn,
      checkOutDate: upcomingCheckOut,
      roomsCount: 1,
      status: 'CONFIRMED',
      baseTotal: 19600,
      taxes: 2352,
      amount: 21952,
      paymentId: 'pi_stripe_9Km44bJaipur',
      holdExpiresAt: null,
      guests: [{ id: 'g-1', name: 'Aarav Kulkarni', age: 34, gender: 'Male' }],
      createdAt: addDaysISO(BASE_TODAY, -3),
      reviewed: false,
    },
    {
      id: 'BKG-2026-1092',
      userId: 'u-guest-1',
      hotelId: 'h-7',
      roomId: 'r-701',
      checkInDate: cancelledCheckIn,
      checkOutDate: cancelledCheckOut,
      roomsCount: 1,
      status: 'CANCELLED',
      baseTotal: 13600,
      taxes: 1632,
      amount: 15232,
      paymentId: 'pi_stripe_7Lp20cGoa',
      refundId: 're_stripe_7Lp20cGoa',
      holdExpiresAt: null,
      guests: [{ id: 'g-1', name: 'Aarav Kulkarni', age: 34, gender: 'Male' }],
      createdAt: addDaysISO(BASE_TODAY, -5),
      reviewed: false,
    },
    {
      id: 'BKG-2026-1055',
      userId: 'u-guest-2',
      hotelId: 'h-3',
      roomId: 'r-301',
      checkInDate: addDaysISO(BASE_TODAY, -6),
      checkOutDate: addDaysISO(BASE_TODAY, -4),
      roomsCount: 1,
      status: 'CONFIRMED',
      baseTotal: 25000,
      taxes: 4500,
      amount: 29500,
      paymentId: 'pi_stripe_2Mn88dMumbai',
      holdExpiresAt: null,
      guests: [{ id: 'g-4', name: 'Meera Deshmukh', age: 29, gender: 'Female' }],
      createdAt: addDaysISO(BASE_TODAY, -14),
      reviewed: true,
    },
    {
      id: 'BKG-2026-1099',
      userId: 'u-guest-2',
      hotelId: 'h-9',
      roomId: 'r-901',
      checkInDate: addDaysISO(BASE_TODAY, 9),
      checkOutDate: addDaysISO(BASE_TODAY, 11),
      roomsCount: 1,
      status: 'CONFIRMED',
      baseTotal: 30400,
      taxes: 5472,
      amount: 35872,
      paymentId: 'pi_stripe_5Rt11eUdaipur',
      holdExpiresAt: null,
      guests: [{ id: 'g-4', name: 'Meera Deshmukh', age: 29, gender: 'Female' }],
      createdAt: addDaysISO(BASE_TODAY, -2),
      reviewed: false,
    },
  ];
}

const initialReviews = [
  {
    id: 'rev-1',
    hotelId: 'h-1',
    bookingId: 'BKG-2026-1041',
    userId: 'u-guest-1',
    userName: 'Aarav Kulkarni',
    rating: 5,
    comment:
      'Exceptionally quiet courtyard suites despite being in the centre of Koregaon Park. Breakfast poha and filter coffee were memorable.',
    createdAt: addDaysISO(BASE_TODAY, -7),
  },
  {
    id: 'rev-2',
    hotelId: 'h-1',
    bookingId: 'BKG-2026-0980',
    userId: 'u-guest-2',
    userName: 'Meera Deshmukh',
    rating: 4.6,
    comment: 'Warm teak interiors and prompt check-in. Ayurvedic spa appointment ran right on schedule.',
    createdAt: addDaysISO(BASE_TODAY, -22),
  },
  {
    id: 'rev-3',
    hotelId: 'h-2',
    bookingId: 'BKG-2026-0950',
    userId: 'u-guest-1',
    userName: 'Aarav Kulkarni',
    rating: 4.5,
    comment: 'Ideal workspace setup and calm Baner hill views for a two-day client offsite.',
    createdAt: addDaysISO(BASE_TODAY, -30),
  },
  {
    id: 'rev-4',
    hotelId: 'h-3',
    bookingId: 'BKG-2026-1055',
    userId: 'u-guest-2',
    userName: 'Meera Deshmukh',
    rating: 4.9,
    comment: 'Unmatched harbour views at dawn and seamless airport pickup.',
    createdAt: addDaysISO(BASE_TODAY, -3),
  },
  {
    id: 'rev-5',
    hotelId: 'h-4',
    bookingId: 'BKG-2026-0912',
    userId: 'u-guest-1',
    userName: 'Aarav Kulkarni',
    rating: 4.4,
    comment: 'Quiet Pali Hill lane, great espresso counter, clean residential suites.',
    createdAt: addDaysISO(BASE_TODAY, -40),
  },
  {
    id: 'rev-6',
    hotelId: 'h-5',
    bookingId: 'BKG-2026-0891',
    userId: 'u-guest-2',
    userName: 'Meera Deshmukh',
    rating: 4.7,
    comment: 'Authentic sandstone jharokha architecture and attentive concierge.',
    createdAt: addDaysISO(BASE_TODAY, -35),
  },
  {
    id: 'rev-7',
    hotelId: 'h-6',
    bookingId: 'BKG-2026-0870',
    userId: 'u-guest-1',
    userName: 'Aarav Kulkarni',
    rating: 4.3,
    comment: 'Peaceful lawns near Amer Fort; great value for family stays.',
    createdAt: addDaysISO(BASE_TODAY, -45),
  },
  {
    id: 'rev-8',
    hotelId: 'h-7',
    bookingId: 'BKG-2026-0840',
    userId: 'u-guest-2',
    userName: 'Meera Deshmukh',
    rating: 4.6,
    comment: 'Walking distance to Panaji cafés with serene heritage tiled rooms.',
    createdAt: addDaysISO(BASE_TODAY, -28),
  },
  {
    id: 'rev-9',
    hotelId: 'h-8',
    bookingId: 'BKG-2026-0811',
    userId: 'u-guest-1',
    userName: 'Aarav Kulkarni',
    rating: 4.8,
    comment: 'Dramatic cliffside sunsets and spotless laterite villas.',
    createdAt: addDaysISO(BASE_TODAY, -19),
  },
  {
    id: 'rev-10',
    hotelId: 'h-9',
    bookingId: 'BKG-2026-0802',
    userId: 'u-guest-2',
    userName: 'Meera Deshmukh',
    rating: 4.9,
    comment: 'Private boat arrival at sunset across Lake Pichola was unforgettable.',
    createdAt: addDaysISO(BASE_TODAY, -16),
  },
];

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Precompute `hotel_min_price` rows for the <90 day fast-path lookup.
 */
export function recomputeHotelMinPrices(dbState, targetHotelId = null) {
  const start = BASE_TODAY;
  const end = addDaysISO(BASE_TODAY, 89);

  if (targetHotelId) {
    dbState.hotelMinPrices = dbState.hotelMinPrices.filter(
      (p) => p.hotelId !== targetHotelId
    );
  } else {
    dbState.hotelMinPrices = [];
  }

  const hotelsToProcess = targetHotelId
    ? dbState.hotels.filter((h) => h.id === targetHotelId)
    : dbState.hotels;

  for (const hotel of hotelsToProcess) {
    if (!hotel.active) continue;
    const hotelInv = dbState.inventory.filter(
      (inv) => inv.hotelId === hotel.id && inv.date >= start && inv.date <= end
    );
    const byDate = new Map();
    for (const row of hotelInv) {
      if (getAvailableUnits(row) <= 0) continue;
      const cur = byDate.get(row.date);
      if (cur === undefined || row.price < cur) {
        byDate.set(row.date, row.price);
      }
    }
    for (const [date, minPrice] of byDate.entries()) {
      dbState.hotelMinPrices.push({
        id: `hmp-${hotel.id}-${date}`,
        hotelId: hotel.id,
        date,
        minPrice,
      });
    }
  }
}

export function recalculateHotelRating(dbState, hotelId) {
  const hotel = dbState.hotels.find((h) => h.id === hotelId);
  if (!hotel) return;
  const reviews = dbState.reviews.filter((r) => r.hotelId === hotelId);
  hotel.reviewCount = reviews.length;
  if (reviews.length === 0) {
    hotel.rating = 0.0;
  } else {
    const sum = reviews.reduce((acc, r) => acc + Number(r.rating), 0);
    hotel.rating = Number((sum / reviews.length).toFixed(1));
  }
}

export function refreshInventoryPricesForRoom(dbState, room) {
  for (const inv of dbState.inventory) {
    if (inv.roomId === room.id && inv.date >= BASE_TODAY) {
      inv.totalCount = room.totalCount;
      inv.price = calculateDynamicPrice(inv, room.basePrice, BASE_TODAY).finalPrice;
    }
  }
  recomputeHotelMinPrices(dbState, room.hotelId);
}

function createInitialDb() {
  const hotels = clone(initialHotels);
  const rooms = clone(initialRooms);
  const inventory = [];

  for (const room of rooms) {
    const hotel = hotels.find((h) => h.id === room.hotelId);
    if (hotel && hotel.active) {
      inventory.push(...buildInventoryForRoom(room, true));
    }
  }

  const state = {
    appUsers: clone(initialUsers),
    userRoles: clone(initialUserRoles),
    guests: clone(initialGuests),
    hotels,
    rooms,
    inventory,
    hotelMinPrices: [],
    bookings: buildInitialBookings(),
    reviews: clone(initialReviews),
  };

  for (const hotel of state.hotels) {
    if (hotel.active) {
      recalculateHotelRating(state, hotel.id);
    }
  }
  recomputeHotelMinPrices(state);
  return state;
}

export const db = createInitialDb();

export function resetDb() {
  const fresh = createInitialDb();
  db.appUsers = fresh.appUsers;
  db.userRoles = fresh.userRoles;
  db.guests = fresh.guests;
  db.hotels = fresh.hotels;
  db.rooms = fresh.rooms;
  db.inventory = fresh.inventory;
  db.hotelMinPrices = fresh.hotelMinPrices;
  db.bookings = fresh.bookings;
  db.reviews = fresh.reviews;
}

export function getUserRoles(userId) {
  return db.userRoles.filter((ur) => ur.userId === userId).map((ur) => ur.role);
}
