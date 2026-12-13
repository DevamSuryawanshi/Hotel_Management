import { db } from '../data/seedData.js';
import { ApiError, apiRequest } from './apiClient.js';
import { diffDaysISO, enumerateNights, todayISO } from './dateUtils.js';
import { calculateDynamicPrice, getAvailableUnits } from './pricingEngine.js';

const ALLOWED_SEARCH_KEYS = new Set([
  'city',
  'checkInDate',
  'checkOutDate',
  'roomsCount',
  'starCategory',
  'exactRating',
  'minPrice',
  'maxPrice',
  'sortBy',
  'sortDir',
  'page',
  'size',
]);

export const hotelApi = {
  getCities() {
    return apiRequest({
      method: 'GET',
      endpoint: '/hotels/cities',
      latencyMs: 80,
      patternNote: 'Public City Catalog Lookup',
      handler: () => {
        const cities = Array.from(
          new Set(db.hotels.filter((h) => h.active).map((h) => h.city))
        );
        return { msg: 'Cities loaded', data: cities };
      },
    });
  },

  searchHotels(params = {}) {
    return apiRequest({
      method: 'GET',
      endpoint: '/hotels/search',
      body: params,
      patternNote:
        diffDaysISO(todayISO(), params.checkInDate || todayISO()) < 90
          ? 'CQRS Read Path: <90d Precomputed hotel_min_price'
          : 'CQRS Read Path: >=90d Full inventory Scan',
      handler: () => {
        // Strict Assignment 2 filter key validation -> HTTP 400 on unknown keys
        const unknownKeys = Object.keys(params).filter(
          (k) => !ALLOWED_SEARCH_KEYS.has(k) && params[k] !== undefined && params[k] !== ''
        );
        if (unknownKeys.length > 0) {
          throw new ApiError(
            400,
            `HTTP 400 Bad Request: Unknown search filter key(s): ${unknownKeys.join(', ')}.`,
            { unknownKeys }
          );
        }

        const today = todayISO();
        const checkInDate = params.checkInDate || today;
        const checkOutDate = params.checkOutDate;
        const roomsCount = Number(params.roomsCount || 1);

        if (!checkOutDate) {
          throw new ApiError(400, 'Check-out date is required.');
        }
        if (diffDaysISO(today, checkInDate) < 0) {
          throw new ApiError(400, 'Check-in date cannot be in the past.');
        }
        const nights = enumerateNights(checkInDate, checkOutDate);
        if (nights.length <= 0) {
          throw new ApiError(400, 'Check-out date must be after check-in date.');
        }
        if (roomsCount < 1 || roomsCount > 10) {
          throw new ApiError(400, 'Rooms count must be between 1 and 10.');
        }

        const daysUntilCheckIn = diffDaysISO(today, checkInDate);
        const useFastPath = daysUntilCheckIn < 90;
        const searchPath = useFastPath ? 'FAST_PATH_MIN_PRICE' : 'FULL_INVENTORY_SCAN';

        let candidates = db.hotels.filter((h) => h.active);

        if (params.city && params.city !== 'ALL') {
          const cityLower = String(params.city).trim().toLowerCase();
          candidates = candidates.filter((h) =>
            h.city.toLowerCase().includes(cityLower)
          );
        }

        if (params.starCategory && params.starCategory !== 'ALL') {
          const stars = Number(params.starCategory);
          candidates = candidates.filter((h) => h.starCategory === stars);
        }

        if (params.exactRating !== undefined && params.exactRating !== '' && params.exactRating !== 'ALL') {
          const targetRating = Number(params.exactRating);
          candidates = candidates.filter(
            (h) => Number(h.rating.toFixed(1)) === Number(targetRating.toFixed(1))
          );
        }

        // Compute average nightly price & availability across requested stay
        const enriched = [];
        for (const hotel of candidates) {
          const hotelRooms = db.rooms.filter((r) => r.hotelId === hotel.id);
          let hasAvailableRoom = false;
          let minAvgNightly = Infinity;

          for (const room of hotelRooms) {
            let roomOk = true;
            let roomStaySum = 0;

            for (const night of nights) {
              const inv = db.inventory.find(
                (i) => i.roomId === room.id && i.date === night
              );
              if (!inv || getAvailableUnits(inv) < roomsCount) {
                roomOk = false;
                break;
              }
              const pricing = calculateDynamicPrice(inv, room.basePrice, today);
              roomStaySum += pricing.finalPrice;
            }

            if (roomOk) {
              hasAvailableRoom = true;
              const avg = Math.round(roomStaySum / nights.length);
              if (avg < minAvgNightly) {
                minAvgNightly = avg;
              }
            }
          }

          if (!hasAvailableRoom) continue;

          // If < 90 days fast path, cross-reference precomputed hotel_min_price table
          let fastPathRefPrice = null;
          if (useFastPath) {
            const minPriceRows = db.hotelMinPrices.filter(
              (p) => p.hotelId === hotel.id && nights.includes(p.date)
            );
            if (minPriceRows.length > 0) {
              fastPathRefPrice = Math.round(
                minPriceRows.reduce((acc, r) => acc + r.minPrice, 0) / minPriceRows.length
              );
            }
          }

          const avgNightlyPrice =
            useFastPath && fastPathRefPrice !== null ? minAvgNightly : minAvgNightly;

          if (params.minPrice !== undefined && params.minPrice !== '' && avgNightlyPrice < Number(params.minPrice)) {
            continue;
          }
          if (params.maxPrice !== undefined && params.maxPrice !== '' && avgNightlyPrice > Number(params.maxPrice)) {
            continue;
          }

          enriched.push({
            ...hotel,
            avgNightlyPrice,
            fastPathRefPrice,
            totalRoomsTypes: hotelRooms.length,
            nightsCount: nights.length,
          });
        }

        const sortDir = params.sortDir === 'DESC' ? 'DESC' : 'ASC';
        enriched.sort((a, b) =>
          sortDir === 'ASC'
            ? a.avgNightlyPrice - b.avgNightlyPrice
            : b.avgNightlyPrice - a.avgNightlyPrice
        );

        const page = Math.max(1, Number(params.page || 1));
        const size = Math.max(1, Number(params.size || 6));
        const totalItems = enriched.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / size));
        const safePage = Math.min(page, totalPages);
        const startIdx = (safePage - 1) * size;
        const items = enriched.slice(startIdx, startIdx + size);

        return {
          msg: `Found ${totalItems} hotels via ${searchPath}`,
          data: {
            items,
            totalItems,
            page: safePage,
            size,
            totalPages,
            searchPath,
            daysUntilCheckIn,
            nightsCount: nights.length,
          },
        };
      },
    });
  },

  getHotelDetails(hotelId, { checkInDate, checkOutDate, roomsCount = 1 } = {}) {
    return apiRequest({
      method: 'GET',
      endpoint: `/hotels/${hotelId}/info`,
      body: { checkInDate, checkOutDate, roomsCount },
      patternNote: 'Decorator/Strategy Dynamic Pricing Calculation',
      handler: () => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) {
          throw new ApiError(404, `Hotel ${hotelId} not found.`);
        }

        const today = todayISO();
        const effectiveIn = checkInDate || today;
        const effectiveOut = checkOutDate || addDaysDefault(effectiveIn);
        const nights = enumerateNights(effectiveIn, effectiveOut);
        const reqRooms = Math.max(1, Number(roomsCount || 1));

        const hotelRooms = db.rooms.filter((r) => r.hotelId === hotel.id);
        const detailedRooms = hotelRooms.map((room) => {
          const nightlyBreakdown = [];
          let availableForStay = hotel.active && nights.length > 0;
          let minAvailableUnits = Infinity;
          let stayPerRoomSum = 0;

          for (const night of nights) {
            const inv = db.inventory.find(
              (i) => i.roomId === room.id && i.date === night
            );
            if (!inv) {
              availableForStay = false;
              minAvailableUnits = 0;
              nightlyBreakdown.push({
                date: night,
                available: 0,
                closed: true,
                totalCount: room.totalCount,
                bookedCount: 0,
                reservedCount: 0,
                pricing: calculateDynamicPrice(
                  { date: night, totalCount: room.totalCount, bookedCount: 0, reservedCount: 0, surgeFactor: 1 },
                  room.basePrice,
                  today
                ),
              });
              continue;
            }
            const avail = getAvailableUnits(inv);
            if (avail < minAvailableUnits) minAvailableUnits = avail;
            if (avail < reqRooms) availableForStay = false;

            const pricing = calculateDynamicPrice(inv, room.basePrice, today);
            stayPerRoomSum += pricing.finalPrice;
            nightlyBreakdown.push({
              date: night,
              available: avail,
              closed: inv.closed,
              totalCount: inv.totalCount,
              bookedCount: inv.bookedCount,
              reservedCount: inv.reservedCount,
              pricing,
            });
          }

          if (minAvailableUnits === Infinity) minAvailableUnits = 0;

          const avgNightlyPrice =
            availableForStay && nights.length > 0
              ? Math.round(stayPerRoomSum / nights.length)
              : null;

          return {
            ...room,
            availableForStay,
            minAvailableUnits,
            avgNightlyPrice,
            stayPerRoomTotal: availableForStay ? stayPerRoomSum : null,
            totalStayPrice: availableForStay ? stayPerRoomSum * reqRooms : null,
            nightsCount: nights.length,
            nightlyBreakdown,
          };
        });

        const reviews = db.reviews
          .filter((r) => r.hotelId === hotel.id)
          .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));

        return {
          msg: 'Hotel details loaded',
          data: {
            hotel,
            rooms: detailedRooms,
            reviews,
            searchWindow: {
              checkInDate: effectiveIn,
              checkOutDate: effectiveOut,
              roomsCount: reqRooms,
              nightsCount: nights.length,
            },
          },
        };
      },
    });
  },
};

function addDaysDefault(dateStr) {
  const parts = dateStr.split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2] + 2);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}
