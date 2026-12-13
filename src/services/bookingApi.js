import { db, recomputeHotelMinPrices } from '../data/seedData.js';
import { ApiError, apiRequest } from './apiClient.js';
import { enumerateNights, todayISO } from './dateUtils.js';
import { calculateDynamicPrice, getAvailableUnits } from './pricingEngine.js';

const HOLD_DURATION_MS = 15 * 60 * 1000;

function releaseReservedInventory(booking) {
  const nights = enumerateNights(booking.checkInDate, booking.checkOutDate);
  const today = todayISO();
  const room = db.rooms.find((r) => r.id === booking.roomId);
  for (const night of nights) {
    const inv = db.inventory.find(
      (i) => i.roomId === booking.roomId && i.date === night
    );
    if (inv) {
      inv.reservedCount = Math.max(0, inv.reservedCount - booking.roomsCount);
      if (room) {
        inv.price = calculateDynamicPrice(inv, room.basePrice, today).finalPrice;
      }
    }
  }
  recomputeHotelMinPrices(db, booking.hotelId);
}

function checkAndExpireIfNeeded(booking) {
  if (
    ['RESERVED', 'GUESTS_ADDED', 'PAYMENT_PENDING'].includes(booking.status) &&
    booking.holdExpiresAt &&
    Date.now() > booking.holdExpiresAt
  ) {
    releaseReservedInventory(booking);
    booking.status = 'EXPIRED';
    booking.holdExpiresAt = null;
    return true;
  }
  return false;
}

export const bookingApi = {
  initBooking({
    hotelId,
    roomId,
    checkInDate,
    checkOutDate,
    roomsCount = 1,
    simulateConcurrencyConflict = false,
  }) {
    return apiRequest({
      method: 'POST',
      endpoint: '/bookings/init',
      body: { hotelId, roomId, checkInDate, checkOutDate, roomsCount },
      requiresAuth: true,
      allowedRoles: ['USER', 'GUEST', 'HOTEL_MANAGER', 'PENDING_HOTEL_MANAGER', 'ADMIN'],
      patternNote: 'Pessimistic Row Lock (FOR UPDATE) -> State: RESERVED',
      handler: ({ claims }) => {
        if (simulateConcurrencyConflict) {
          throw new ApiError(
            409,
            'Concurrency Lock Contention (SELECT ... FOR UPDATE): Another guest reserved the remaining unit just before your transaction committed. Please refresh availability.'
          );
        }

        const hotel = db.hotels.find((h) => h.id === hotelId && h.active);
        if (!hotel) {
          throw new ApiError(404, 'Active hotel not found.');
        }
        const room = db.rooms.find((r) => r.id === roomId && r.hotelId === hotelId);
        if (!room) {
          throw new ApiError(404, 'Room type not found for this hotel.');
        }

        const nights = enumerateNights(checkInDate, checkOutDate);
        if (nights.length <= 0) {
          throw new ApiError(400, 'Check-out date must be after check-in date.');
        }

        const reqRooms = Number(roomsCount || 1);
        const today = todayISO();
        const invRows = [];
        let baseTotal = 0;

        for (const night of nights) {
          const inv = db.inventory.find(
            (i) => i.roomId === roomId && i.date === night
          );
          if (!inv || getAvailableUnits(inv) < reqRooms) {
            throw new ApiError(
              400,
              `Insufficient inventory on ${night}. Requested ${reqRooms} room(s).`
            );
          }
          const pricing = calculateDynamicPrice(inv, room.basePrice, today);
          baseTotal += pricing.finalPrice * reqRooms;
          invRows.push(inv);
        }

        // Apply pessimistic hold lock
        for (const inv of invRows) {
          inv.reservedCount += reqRooms;
          inv.price = calculateDynamicPrice(inv, room.basePrice, today).finalPrice;
        }
        recomputeHotelMinPrices(db, hotelId);

        // Indian GST slab: 12% if nightly avg <= 7500 else 18%
        const avgPerRoomNight = baseTotal / (nights.length * reqRooms);
        const gstRate = avgPerRoomNight <= 7500 ? 0.12 : 0.18;
        const taxes = Math.round(baseTotal * gstRate);
        const amount = baseTotal + taxes;

        const booking = {
          id: `BKG-2026-${Math.floor(1100 + Math.random() * 8800)}`,
          userId: claims.sub,
          hotelId,
          roomId,
          checkInDate,
          checkOutDate,
          roomsCount: reqRooms,
          status: 'RESERVED',
          baseTotal,
          taxes,
          gstRate,
          amount,
          paymentId: null,
          refundId: null,
          stripeSessionId: null,
          holdExpiresAt: Date.now() + HOLD_DURATION_MS,
          guests: [],
          createdAt: today,
          reviewed: false,
        };

        db.bookings.unshift(booking);

        return {
          msg: 'Room locked for 15 minutes (RESERVED)',
          data: booking,
        };
      },
    });
  },

  getBooking(bookingId) {
    return apiRequest({
      method: 'GET',
      endpoint: `/bookings/${bookingId}`,
      requiresAuth: true,
      latencyMs: 140,
      patternNote: 'Booking State Machine Snapshot',
      handler: ({ claims }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) {
          throw new ApiError(404, `Booking ${bookingId} not found.`);
        }
        if (booking.userId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'You do not have access to this booking.');
        }
        checkAndExpireIfNeeded(booking);
        const hotel = db.hotels.find((h) => h.id === booking.hotelId);
        const room = db.rooms.find((r) => r.id === booking.roomId);
        return {
          msg: 'Booking fetched',
          data: { booking, hotel, room },
        };
      },
    });
  },

  addGuests(bookingId, guestsList) {
    return apiRequest({
      method: 'POST',
      endpoint: `/bookings/${bookingId}/addGuests`,
      body: { guests: guestsList },
      requiresAuth: true,
      patternNote: 'Booking State Transition: RESERVED -> GUESTS_ADDED',
      handler: ({ claims, body }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) {
          throw new ApiError(404, `Booking ${bookingId} not found.`);
        }
        if (booking.userId !== claims.sub) {
          throw new ApiError(403, 'Forbidden: Not booking owner.');
        }
        if (checkAndExpireIfNeeded(booking) || booking.status === 'EXPIRED') {
          throw new ApiError(
            400,
            'Your 15-minute reservation hold has expired. Please start a fresh reservation.'
          );
        }
        if (!['RESERVED', 'GUESTS_ADDED', 'PAYMENT_PENDING'].includes(booking.status)) {
          throw new ApiError(
            400,
            `Cannot modify guests when booking is in ${booking.status} state.`
          );
        }

        const list = body.guests || [];
        if (list.length === 0) {
          throw new ApiError(400, 'Please attach at least one guest to continue.');
        }

        const seen = new Set();
        for (const g of list) {
          if (!g.name || !String(g.name).trim()) {
            throw new ApiError(400, 'Every guest must have a full name.');
          }
          const normalized = String(g.name).trim().toLowerCase();
          if (seen.has(normalized)) {
            throw new ApiError(
              400,
              `Duplicate guest name "${g.name.trim()}" is not permitted on the same booking.`
            );
          }
          seen.add(normalized);
        }

        booking.guests = list.map((g, idx) => ({
          id: g.id || `bg-${Date.now()}-${idx}`,
          name: String(g.name).trim(),
          age: Number(g.age || 30),
          gender: g.gender || 'Prefer not to say',
        }));
        booking.status = 'GUESTS_ADDED';

        return {
          msg: 'Guests attached (GUESTS_ADDED)',
          data: booking,
        };
      },
    });
  },

  initiatePayment(bookingId) {
    return apiRequest({
      method: 'POST',
      endpoint: `/bookings/${bookingId}/payments`,
      requiresAuth: true,
      patternNote: 'Booking State Transition: GUESTS_ADDED -> PAYMENT_PENDING',
      handler: ({ claims }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) throw new ApiError(404, `Booking ${bookingId} not found.`);
        if (booking.userId !== claims.sub) {
          throw new ApiError(403, 'Forbidden: Not booking owner.');
        }
        if (checkAndExpireIfNeeded(booking) || booking.status === 'EXPIRED') {
          throw new ApiError(
            400,
            'Hold expired before payment checkout could start.'
          );
        }
        if (!booking.guests || booking.guests.length === 0) {
          throw new ApiError(400, 'Add at least one guest before initiating payment.');
        }

        booking.status = 'PAYMENT_PENDING';
        booking.stripeSessionId = `cs_test_${Math.random().toString(36).slice(2, 12)}`;

        return {
          msg: 'Stripe Checkout session initiated (PAYMENT_PENDING)',
          data: {
            booking,
            stripeSessionId: booking.stripeSessionId,
          },
        };
      },
    });
  },

  completeStripeCheckout(bookingId, { outcome = 'PAID' } = {}) {
    return apiRequest({
      method: 'POST',
      endpoint: `/webhooks/stripe/simulate`,
      body: { bookingId, outcome },
      requiresAuth: true,
      patternNote: 'Authoritative Stripe Webhook Handler',
      handler: () => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) throw new ApiError(404, `Booking ${bookingId} not found.`);

        if (outcome === 'CANCELLED') {
          return {
            msg: 'Checkout cancelled by user; hold remains active until timer expires',
            data: { booking, event: 'checkout.session.cancelled' },
          };
        }

        // Simulate late payment arriving after 15-min hold expired
        const alreadyExpired =
          booking.status === 'EXPIRED' || checkAndExpireIfNeeded(booking);
        if (outcome === 'LATE_PAYMENT' || alreadyExpired) {
          if (booking.status !== 'EXPIRED') {
            releaseReservedInventory(booking);
            booking.status = 'EXPIRED';
            booking.holdExpiresAt = null;
          }
          booking.paymentId = `pi_stripe_late_${Date.now().toString(36)}`;
          booking.refundId = `re_stripe_auto_${Date.now().toString(36)}`;
          return {
            msg: 'Late payment detected for EXPIRED hold — automatic refund issued via Stripe',
            data: { booking, event: 'payment_intent.late_refunded' },
          };
        }

        // Happy path PAID: commit reservedCount -> bookedCount
        const nights = enumerateNights(booking.checkInDate, booking.checkOutDate);
        const room = db.rooms.find((r) => r.id === booking.roomId);
        const today = todayISO();

        for (const night of nights) {
          const inv = db.inventory.find(
            (i) => i.roomId === booking.roomId && i.date === night
          );
          if (inv) {
            inv.reservedCount = Math.max(0, inv.reservedCount - booking.roomsCount);
            inv.bookedCount = Math.min(
              inv.totalCount,
              inv.bookedCount + booking.roomsCount
            );
            if (room) {
              inv.price = calculateDynamicPrice(inv, room.basePrice, today).finalPrice;
            }
          }
        }
        recomputeHotelMinPrices(db, booking.hotelId);

        booking.status = 'CONFIRMED';
        booking.holdExpiresAt = null;
        booking.paymentId = `pi_stripe_${Math.random().toString(36).slice(2, 11)}`;

        return {
          msg: 'Payment captured and booking CONFIRMED',
          data: { booking, event: 'checkout.session.completed' },
        };
      },
    });
  },

  /**
   * Authoritative status query used by PaymentStatusPage.
   * Never trusts URL query parameters (Assignment 2 Section 4.2 & Ch. 11).
   */
  getStatus(bookingId) {
    return apiRequest({
      method: 'GET',
      endpoint: `/bookings/${bookingId}/status`,
      requiresAuth: true,
      patternNote: 'Server-Authoritative Payment Status Check (No Query Param Trust)',
      handler: ({ claims }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) {
          throw new ApiError(404, `Booking ${bookingId} not found.`);
        }
        if (booking.userId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden: Cannot inspect another user’s payment status.');
        }
        checkAndExpireIfNeeded(booking);
        const hotel = db.hotels.find((h) => h.id === booking.hotelId);
        const room = db.rooms.find((r) => r.id === booking.roomId);
        return {
          msg: `Authoritative status: ${booking.status}`,
          data: {
            bookingId: booking.id,
            status: booking.status,
            amount: booking.amount,
            baseTotal: booking.baseTotal,
            taxes: booking.taxes,
            paymentId: booking.paymentId,
            refundId: booking.refundId,
            holdExpiresAt: booking.holdExpiresAt,
            checkInDate: booking.checkInDate,
            checkOutDate: booking.checkOutDate,
            roomsCount: booking.roomsCount,
            guests: booking.guests,
            hotel,
            room,
          },
        };
      },
    });
  },

  simulateExpiry(bookingId) {
    return apiRequest({
      method: 'POST',
      endpoint: `/bookings/${bookingId}/simulate-expiry`,
      requiresAuth: true,
      latencyMs: 150,
      patternNote: '15-Minute Hold Timeout -> EXPIRED & Inventory Release',
      handler: ({ claims }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) throw new ApiError(404, `Booking ${bookingId} not found.`);
        if (booking.userId !== claims.sub) {
          throw new ApiError(403, 'Forbidden');
        }
        if (booking.status === 'CONFIRMED' || booking.status === 'CANCELLED') {
          throw new ApiError(400, `Booking is already ${booking.status}.`);
        }
        if (booking.status !== 'EXPIRED') {
          releaseReservedInventory(booking);
          booking.status = 'EXPIRED';
          booking.holdExpiresAt = null;
        }
        return {
          msg: '15-minute hold expired; reserved inventory released',
          data: booking,
        };
      },
    });
  },

  cancelBooking(bookingId) {
    return apiRequest({
      method: 'POST',
      endpoint: `/bookings/${bookingId}/cancel`,
      requiresAuth: true,
      patternNote: 'Booking Cancellation + Refund + Inventory Release',
      handler: ({ claims }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) throw new ApiError(404, `Booking ${bookingId} not found.`);
        if (booking.userId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden');
        }
        if (booking.status !== 'CONFIRMED') {
          throw new ApiError(
            400,
            `Only CONFIRMED bookings can be cancelled for refund (current: ${booking.status}).`
          );
        }

        const nights = enumerateNights(booking.checkInDate, booking.checkOutDate);
        const room = db.rooms.find((r) => r.id === booking.roomId);
        const today = todayISO();

        for (const night of nights) {
          const inv = db.inventory.find(
            (i) => i.roomId === booking.roomId && i.date === night
          );
          if (inv) {
            inv.bookedCount = Math.max(0, inv.bookedCount - booking.roomsCount);
            if (room) {
              inv.price = calculateDynamicPrice(inv, room.basePrice, today).finalPrice;
            }
          }
        }
        recomputeHotelMinPrices(db, booking.hotelId);

        booking.status = 'CANCELLED';
        booking.refundId = `re_stripe_${Math.random().toString(36).slice(2, 11)}`;

        return {
          msg: 'Booking cancelled and refund initiated',
          data: booking,
        };
      },
    });
  },
};
