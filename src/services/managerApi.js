import {
  buildInventoryForRoom,
  db,
  recomputeHotelMinPrices,
  refreshInventoryPricesForRoom,
} from '../data/seedData.js';
import { ApiError, apiRequest } from './apiClient.js';
import { addDaysISO, todayISO } from './dateUtils.js';
import { calculateDynamicPrice, getAvailableUnits } from './pricingEngine.js';

export const managerApi = {
  getMyHotels() {
    return apiRequest({
      method: 'GET',
      endpoint: '/admin/hotels',
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      patternNote: 'Manager-Scoped Hotel Catalog',
      handler: ({ claims }) => {
        const isAdmin = claims.roles.includes('ADMIN');
        const hotels = isAdmin
          ? db.hotels
          : db.hotels.filter((h) => h.ownerId === claims.sub);

        const enriched = hotels.map((h) => {
          const rooms = db.rooms.filter((r) => r.hotelId === h.id);
          const bookings = db.bookings.filter((b) => b.hotelId === h.id);
          return {
            ...h,
            roomsCount: rooms.length,
            bookingsCount: bookings.length,
          };
        });
        return { msg: 'Manager hotels loaded', data: enriched };
      },
    });
  },

  createHotel({ name, city, address, starCategory, contactEmail, contactPhone, description, amenities }) {
    return apiRequest({
      method: 'POST',
      endpoint: '/admin/hotels',
      body: { name, city, address, starCategory },
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      patternNote: 'Hotel Onboarding (Starts INACTIVE Pending Admin Approval)',
      handler: ({ claims, body }) => {
        if (!body.name?.trim() || !body.city?.trim() || !body.address?.trim()) {
          throw new ApiError(400, 'Hotel name, city, and address are required.');
        }
        const newHotel = {
          id: `h-${Date.now()}`,
          name: body.name.trim(),
          city: body.city.trim(),
          address: body.address.trim(),
          starCategory: Number(body.starCategory || 4),
          active: false,
          rating: 0.0,
          reviewCount: 0,
          ownerId: claims.sub,
          contactEmail: contactEmail?.trim() || claims.email,
          contactPhone: contactPhone?.trim() || '+91 20 6600 0000',
          description:
            description?.trim() ||
            'Newly onboarded property awaiting Admin activation and 365-day inventory provisioning.',
          amenities:
            Array.isArray(amenities) && amenities.length > 0
              ? amenities
              : ['Complimentary Breakfast', 'High-Speed Wi-Fi'],
          photos: [
            'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=1200&q=80',
          ],
        };
        db.hotels.push(newHotel);
        return {
          msg: 'Hotel created with INACTIVE status (awaiting Admin approval)',
          data: newHotel,
        };
      },
    });
  },

  getHotelRooms(hotelId) {
    return apiRequest({
      method: 'GET',
      endpoint: `/admin/hotels/${hotelId}/rooms`,
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      latencyMs: 140,
      patternNote: 'Hotel Room Types & Capacity',
      handler: ({ claims }) => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden: Not hotel owner.');
        }
        const rooms = db.rooms.filter((r) => r.hotelId === hotelId);
        return { msg: 'Rooms loaded', data: { hotel, rooms } };
      },
    });
  },

  addRoom(hotelId, { type, basePrice, totalCount, capacity, amenities }) {
    return apiRequest({
      method: 'POST',
      endpoint: `/admin/hotels/${hotelId}/rooms`,
      body: { type, basePrice, totalCount, capacity },
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      patternNote: 'Room Creation + Future Inventory Provisioning',
      handler: ({ claims, body }) => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden: Not hotel owner.');
        }
        if (!body.type?.trim() || Number(body.basePrice) <= 0 || Number(body.totalCount) <= 0) {
          throw new ApiError(400, 'Valid room type, base price (>0), and total count (>0) required.');
        }

        const room = {
          id: `r-${Date.now()}`,
          hotelId,
          type: body.type.trim(),
          basePrice: Number(body.basePrice),
          totalCount: Number(body.totalCount),
          capacity: Number(body.capacity || 2),
          amenities:
            Array.isArray(amenities) && amenities.length > 0
              ? amenities
              : ['High-Speed Wi-Fi', 'Breakfast Included'],
        };
        db.rooms.push(room);

        if (hotel.active) {
          const rows = buildInventoryForRoom(room, true, 0, 365);
          db.inventory.push(...rows);
          recomputeHotelMinPrices(db, hotelId);
        }

        return { msg: 'Room type created', data: room };
      },
    });
  },

  updateRoom(hotelId, roomId, { type, basePrice, totalCount, capacity, amenities }) {
    return apiRequest({
      method: 'PUT',
      endpoint: `/admin/hotels/${hotelId}/rooms/${roomId}`,
      body: { type, basePrice, totalCount, capacity },
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      patternNote: 'Room Update -> Propagates Base Price & Count to Future Inventory',
      handler: ({ claims, body }) => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden: Not hotel owner.');
        }
        const room = db.rooms.find((r) => r.id === roomId && r.hotelId === hotelId);
        if (!room) throw new ApiError(404, 'Room not found.');

        if (!body.type?.trim() || Number(body.basePrice) <= 0 || Number(body.totalCount) <= 0) {
          throw new ApiError(400, 'Room type, basePrice (>0), and totalCount (>0) are required.');
        }

        room.type = body.type.trim();
        room.basePrice = Number(body.basePrice);
        room.totalCount = Number(body.totalCount);
        room.capacity = Number(body.capacity || room.capacity);
        if (Array.isArray(amenities)) {
          room.amenities = amenities;
        }

        if (hotel.active) {
          refreshInventoryPricesForRoom(db, room);
        }

        return { msg: 'Room updated and future inventory recalculated', data: room };
      },
    });
  },

  getRoomInventory(roomId, { startDate, days = 14 } = {}) {
    return apiRequest({
      method: 'GET',
      endpoint: `/admin/inventory/rooms/${roomId}`,
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      latencyMs: 140,
      patternNote: 'Day-Wise Inventory Calendar Query',
      handler: ({ claims }) => {
        const room = db.rooms.find((r) => r.id === roomId);
        if (!room) throw new ApiError(404, 'Room not found.');
        const hotel = db.hotels.find((h) => h.id === room.hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden');
        }
        const today = todayISO();
        const start = startDate || today;
        const end = addDaysISO(start, days - 1);

        const rows = db.inventory
          .filter((i) => i.roomId === roomId && i.date >= start && i.date <= end)
          .sort((a, b) => (a.date < b.date ? -1 : 1))
          .map((row) => {
            const pricing = calculateDynamicPrice(row, room.basePrice, today);
            return {
              ...row,
              available: getAvailableUnits(row),
              price: pricing.finalPrice,
              pricing,
            };
          });

        return {
          msg: 'Inventory calendar loaded',
          data: { hotel, room, rows },
        };
      },
    });
  },

  updateInventoryDay(roomId, date, { surgeFactor, closed }) {
    return apiRequest({
      method: 'PATCH',
      endpoint: `/admin/inventory/rooms/${roomId}/${date}`,
      body: { surgeFactor, closed },
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      latencyMs: 140,
      patternNote: 'Inventory Override (Surge s_d / Closed) + MinPrice Sync',
      handler: ({ claims, body }) => {
        const room = db.rooms.find((r) => r.id === roomId);
        if (!room) throw new ApiError(404, 'Room not found.');
        const hotel = db.hotels.find((h) => h.id === room.hotelId);
        if (!hotel || (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN'))) {
          throw new ApiError(403, 'Forbidden');
        }
        const inv = db.inventory.find((i) => i.roomId === roomId && i.date === date);
        if (!inv) {
          throw new ApiError(
            404,
            `No inventory row found for ${date}. Ensure hotel is ACTIVE.`
          );
        }

        if (body.surgeFactor !== undefined) {
          const sf = Number(body.surgeFactor);
          if (Number.isNaN(sf) || sf < 0.5 || sf > 3.0) {
            throw new ApiError(400, 'Surge factor must be between 0.50 and 3.00.');
          }
          inv.surgeFactor = Number(sf.toFixed(2));
        }
        if (body.closed !== undefined) {
          inv.closed = Boolean(body.closed);
        }

        const pricing = calculateDynamicPrice(inv, room.basePrice, todayISO());
        inv.price = pricing.finalPrice;
        recomputeHotelMinPrices(db, hotel.id);

        return {
          msg: 'Inventory day updated',
          data: {
            ...inv,
            available: getAvailableUnits(inv),
            pricing,
          },
        };
      },
    });
  },

  getHotelBookings(hotelId) {
    return apiRequest({
      method: 'GET',
      endpoint: `/admin/hotels/${hotelId}/bookings`,
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      latencyMs: 160,
      patternNote: 'Hotel Bookings & Guest Ledger',
      handler: ({ claims }) => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden');
        }
        const bookings = db.bookings
          .filter((b) => b.hotelId === hotelId)
          .map((b) => {
            const room = db.rooms.find((r) => r.id === b.roomId);
            const user = db.appUsers.find((u) => u.id === b.userId);
            return {
              ...b,
              roomType: room?.type || 'Room',
              bookedByName: user?.name || 'Guest',
              bookedByEmail: user?.email || '',
            };
          });
        return { msg: 'Hotel bookings loaded', data: bookings };
      },
    });
  },

  getRevenueReport(hotelId, { startDate, endDate }) {
    return apiRequest({
      method: 'GET',
      endpoint: `/admin/hotels/${hotelId}/reports`,
      body: { startDate, endDate },
      requiresAuth: true,
      allowedRoles: ['HOTEL_MANAGER', 'ADMIN'],
      patternNote: 'Hotel Date-Range Revenue Aggregation',
      handler: ({ claims, body }) => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.ownerId !== claims.sub && !claims.roles.includes('ADMIN')) {
          throw new ApiError(403, 'Forbidden');
        }
        if (!body.startDate || !body.endDate || body.endDate < body.startDate) {
          throw new ApiError(400, 'Please provide a valid report start and end date.');
        }

        const inRange = db.bookings.filter(
          (b) =>
            b.hotelId === hotelId &&
            b.status === 'CONFIRMED' &&
            b.checkInDate >= body.startDate &&
            b.checkInDate <= body.endDate
        );

        const confirmedCount = inRange.length;
        const totalRevenue = inRange.reduce((acc, b) => acc + Number(b.amount || 0), 0);
        const avgBookingValue =
          confirmedCount > 0 ? Math.round(totalRevenue / confirmedCount) : 0;

        return {
          msg: 'Revenue report generated',
          data: {
            hotelId,
            hotelName: hotel.name,
            startDate: body.startDate,
            endDate: body.endDate,
            confirmedCount,
            totalRevenue,
            avgBookingValue,
            bookings: inRange,
          },
        };
      },
    });
  },
};
