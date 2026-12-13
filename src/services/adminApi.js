import {
  buildInventoryForRoom,
  db,
  getUserRoles,
  recomputeHotelMinPrices,
} from '../data/seedData.js';
import { ApiError, apiRequest } from './apiClient.js';

export const adminApi = {
  getPendingManagers() {
    return apiRequest({
      method: 'GET',
      endpoint: '/platform/admin/pending-managers',
      requiresAuth: true,
      allowedRoles: ['ADMIN'],
      latencyMs: 140,
      patternNote: 'RBAC Pending Hotel Manager Queue',
      handler: () => {
        const pendingIds = new Set(
          db.userRoles
            .filter((ur) => ur.role === 'PENDING_HOTEL_MANAGER')
            .map((ur) => ur.userId)
        );
        const users = db.appUsers
          .filter((u) => pendingIds.has(u.id))
          .map((u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            phone: u.phone,
            city: u.city,
            createdAt: u.createdAt,
            roles: getUserRoles(u.id),
          }));
        return { msg: 'Pending managers loaded', data: users };
      },
    });
  },

  approveManager(userId) {
    return apiRequest({
      method: 'POST',
      endpoint: `/platform/admin/users/${userId}/approve-manager`,
      requiresAuth: true,
      allowedRoles: ['ADMIN'],
      patternNote: 'RBAC Promotion: PENDING_HOTEL_MANAGER -> HOTEL_MANAGER',
      handler: () => {
        const user = db.appUsers.find((u) => u.id === userId);
        if (!user) throw new ApiError(404, 'User not found.');
        db.userRoles = db.userRoles.filter(
          (ur) => !(ur.userId === userId && ur.role === 'PENDING_HOTEL_MANAGER')
        );
        if (!getUserRoles(userId).includes('HOTEL_MANAGER')) {
          db.userRoles.push({ userId, role: 'HOTEL_MANAGER' });
        }
        return {
          msg: `${user.name} promoted to HOTEL_MANAGER`,
          data: { userId, roles: getUserRoles(userId) },
        };
      },
    });
  },

  getAllHotelsModeration() {
    return apiRequest({
      method: 'GET',
      endpoint: '/platform/admin/hotels',
      requiresAuth: true,
      allowedRoles: ['ADMIN'],
      latencyMs: 140,
      patternNote: 'Platform Hotel Catalog Moderation',
      handler: () => {
        const list = db.hotels.map((h) => {
          const owner = db.appUsers.find((u) => u.id === h.ownerId);
          const rooms = db.rooms.filter((r) => r.hotelId === h.id);
          const invCount = db.inventory.filter((i) => i.hotelId === h.id).length;
          return {
            ...h,
            ownerName: owner?.name || 'Unknown',
            ownerEmail: owner?.email || '',
            rooms,
            inventoryRowsCount: invCount,
          };
        });
        return { msg: 'All platform hotels loaded', data: list };
      },
    });
  },

  activateHotel(hotelId) {
    return apiRequest({
      method: 'PATCH',
      endpoint: `/admin/hotels/${hotelId}/activate`,
      requiresAuth: true,
      allowedRoles: ['ADMIN'],
      patternNote: 'Hotel Activation -> Triggers 365-Day Inventory & MinPrice Build',
      handler: () => {
        const hotel = db.hotels.find((h) => h.id === hotelId);
        if (!hotel) throw new ApiError(404, 'Hotel not found.');
        if (hotel.active) {
          throw new ApiError(400, 'Hotel is already active.');
        }

        const hotelRooms = db.rooms.filter((r) => r.hotelId === hotelId);
        if (hotelRooms.length === 0) {
          // Ensure newly created hotel without rooms gets a default room or prompt
          throw new ApiError(
            400,
            'Hotel must have at least one room type before activation.'
          );
        }

        hotel.active = true;
        // Generate 365-day inventory for each room if not yet populated
        let generatedRows = 0;
        for (const room of hotelRooms) {
          const existing = db.inventory.some((i) => i.roomId === room.id);
          if (!existing) {
            const rows = buildInventoryForRoom(room, true, 0, 365);
            db.inventory.push(...rows);
            generatedRows += rows.length;
          }
        }
        recomputeHotelMinPrices(db, hotelId);

        return {
          msg: `Hotel "${hotel.name}" activated (${generatedRows} inventory rows generated)`,
          data: { hotel, generatedRows },
        };
      },
    });
  },

  deleteHotel(hotelId) {
    return apiRequest({
      method: 'DELETE',
      endpoint: `/admin/hotels/${hotelId}`,
      requiresAuth: true,
      allowedRoles: ['ADMIN'],
      patternNote: 'Cascade Delete Hotel, Rooms, Inventory & MinPrices',
      handler: () => {
        const idx = db.hotels.findIndex((h) => h.id === hotelId);
        if (idx === -1) throw new ApiError(404, 'Hotel not found.');
        const removed = db.hotels[idx];
        db.hotels.splice(idx, 1);
        db.rooms = db.rooms.filter((r) => r.hotelId !== hotelId);
        db.inventory = db.inventory.filter((i) => i.hotelId !== hotelId);
        db.hotelMinPrices = db.hotelMinPrices.filter((p) => p.hotelId !== hotelId);
        return {
          msg: `Hotel "${removed.name}" deleted from platform catalog`,
          data: { id: hotelId },
        };
      },
    });
  },

  deleteRoom(hotelId, roomId) {
    return apiRequest({
      method: 'DELETE',
      endpoint: `/admin/hotels/${hotelId}/rooms/${roomId}`,
      requiresAuth: true,
      allowedRoles: ['ADMIN', 'HOTEL_MANAGER'],
      patternNote: 'Delete Room Type & Sync MinPrices',
      handler: () => {
        const idx = db.rooms.findIndex(
          (r) => r.id === roomId && r.hotelId === hotelId
        );
        if (idx === -1) throw new ApiError(404, 'Room type not found.');
        const removed = db.rooms[idx];
        db.rooms.splice(idx, 1);
        db.inventory = db.inventory.filter((i) => i.roomId !== roomId);
        recomputeHotelMinPrices(db, hotelId);
        return {
          msg: `Room "${removed.type}" removed`,
          data: { id: roomId },
        };
      },
    });
  },
};
