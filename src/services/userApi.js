import { db, getUserRoles, recalculateHotelRating } from '../data/seedData.js';
import { ApiError, apiRequest } from './apiClient.js';
import { todayISO } from './dateUtils.js';

export const userApi = {
  getProfile() {
    return apiRequest({
      method: 'GET',
      endpoint: '/users/profile',
      requiresAuth: true,
      latencyMs: 150,
      patternNote: 'Authenticated User Profile DTO',
      handler: ({ claims }) => {
        const user = db.appUsers.find((u) => u.id === claims.sub);
        if (!user) throw new ApiError(404, 'User not found.');
        return {
          msg: 'Profile loaded',
          data: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            city: user.city,
            roles: getUserRoles(user.id),
            createdAt: user.createdAt,
          },
        };
      },
    });
  },

  updateProfile({ name, phone, city }) {
    return apiRequest({
      method: 'PATCH',
      endpoint: '/users/profile',
      body: { name, phone, city },
      requiresAuth: true,
      patternNote: 'Profile Update',
      handler: ({ claims, body }) => {
        const user = db.appUsers.find((u) => u.id === claims.sub);
        if (!user) throw new ApiError(404, 'User not found.');
        if (!body.name?.trim()) {
          throw new ApiError(400, 'Name cannot be empty.');
        }
        user.name = body.name.trim();
        user.phone = body.phone?.trim() || user.phone;
        user.city = body.city?.trim() || user.city;
        return {
          msg: 'Profile updated',
          data: {
            id: user.id,
            name: user.name,
            email: user.email,
            phone: user.phone,
            city: user.city,
            roles: getUserRoles(user.id),
          },
        };
      },
    });
  },

  requestManagerRole() {
    return apiRequest({
      method: 'POST',
      endpoint: '/users/request-manager',
      requiresAuth: true,
      patternNote: 'Role Upgrade Request -> PENDING_HOTEL_MANAGER',
      handler: ({ claims }) => {
        const roles = getUserRoles(claims.sub);
        if (roles.includes('HOTEL_MANAGER')) {
          throw new ApiError(400, 'You are already an approved Hotel Manager.');
        }
        if (roles.includes('PENDING_HOTEL_MANAGER')) {
          throw new ApiError(400, 'Your Hotel Manager request is already pending admin review.');
        }
        db.userRoles.push({ userId: claims.sub, role: 'PENDING_HOTEL_MANAGER' });
        return {
          msg: 'Hotel Manager role requested (PENDING_HOTEL_MANAGER)',
          data: { roles: getUserRoles(claims.sub) },
        };
      },
    });
  },

  getMyBookings({ page = 1, size = 5 } = {}) {
    return apiRequest({
      method: 'GET',
      endpoint: '/users/myBookings',
      requiresAuth: true,
      patternNote: 'Paginated User Booking History',
      handler: ({ claims }) => {
        const userBookings = db.bookings
          .filter((b) => b.userId === claims.sub)
          .map((b) => ({
            ...b,
            hotel: db.hotels.find((h) => h.id === b.hotelId) || null,
            room: db.rooms.find((r) => r.id === b.roomId) || null,
          }));
        const totalItems = userBookings.length;
        const totalPages = Math.max(1, Math.ceil(totalItems / size));
        const safePage = Math.min(Math.max(1, page), totalPages);
        const items = userBookings.slice((safePage - 1) * size, safePage * size);
        return {
          msg: 'Bookings loaded',
          data: {
            items,
            totalItems,
            page: safePage,
            size,
            totalPages,
          },
        };
      },
    });
  },

  getSavedGuests() {
    return apiRequest({
      method: 'GET',
      endpoint: '/users/guests',
      requiresAuth: true,
      latencyMs: 120,
      patternNote: 'Saved Guest Companions Lookup',
      handler: ({ claims }) => {
        const list = db.guests.filter((g) => g.userId === claims.sub);
        return { msg: 'Saved guests loaded', data: list };
      },
    });
  },

  addSavedGuest({ name, age, gender, idType }) {
    return apiRequest({
      method: 'POST',
      endpoint: '/users/guests',
      body: { name, age, gender, idType },
      requiresAuth: true,
      patternNote: 'Guest Companion Creation (Duplicate-Name Guard)',
      handler: ({ claims, body }) => {
        const cleanName = String(body.name || '').trim();
        if (!cleanName) {
          throw new ApiError(400, 'Guest full name is required.');
        }
        const duplicate = db.guests.some(
          (g) => g.userId === claims.sub && g.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (duplicate) {
          throw new ApiError(
            400,
            `HTTP 400: A saved guest named "${cleanName}" already exists on your profile.`
          );
        }
        const guest = {
          id: `g-${Date.now()}`,
          userId: claims.sub,
          name: cleanName,
          age: Number(body.age || 30),
          gender: body.gender || 'Prefer not to say',
          idType: body.idType || 'Aadhaar / Passport',
        };
        db.guests.push(guest);
        return { msg: 'Guest saved', data: guest };
      },
    });
  },

  updateSavedGuest(guestId, { name, age, gender, idType }) {
    return apiRequest({
      method: 'PUT',
      endpoint: `/users/guests/${guestId}`,
      body: { name, age, gender, idType },
      requiresAuth: true,
      patternNote: 'Guest Companion Update',
      handler: ({ claims, body }) => {
        const guest = db.guests.find((g) => g.id === guestId);
        if (!guest) throw new ApiError(404, 'Guest record not found.');
        if (guest.userId !== claims.sub) throw new ApiError(403, 'Forbidden.');

        const cleanName = String(body.name || '').trim();
        if (!cleanName) throw new ApiError(400, 'Guest full name is required.');

        const duplicate = db.guests.some(
          (g) =>
            g.userId === claims.sub &&
            g.id !== guestId &&
            g.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (duplicate) {
          throw new ApiError(
            400,
            `HTTP 400: Another saved guest named "${cleanName}" already exists.`
          );
        }

        guest.name = cleanName;
        guest.age = Number(body.age || guest.age);
        guest.gender = body.gender || guest.gender;
        guest.idType = body.idType || guest.idType;

        return { msg: 'Guest updated', data: guest };
      },
    });
  },

  deleteSavedGuest(guestId) {
    return apiRequest({
      method: 'DELETE',
      endpoint: `/users/guests/${guestId}`,
      requiresAuth: true,
      patternNote: 'Guest Companion Deletion',
      handler: ({ claims }) => {
        const idx = db.guests.findIndex((g) => g.id === guestId);
        if (idx === -1) throw new ApiError(404, 'Guest record not found.');
        if (db.guests[idx].userId !== claims.sub) throw new ApiError(403, 'Forbidden.');
        db.guests.splice(idx, 1);
        return { msg: 'Guest removed', data: { id: guestId } };
      },
    });
  },

  submitReview({ bookingId, rating, comment }) {
    return apiRequest({
      method: 'POST',
      endpoint: `/hotels/reviews`,
      body: { bookingId, rating, comment },
      requiresAuth: true,
      patternNote: '1-Time Verified Review -> Immediate Rating Recalculation',
      handler: ({ claims, body }) => {
        const booking = db.bookings.find((b) => b.id === bookingId);
        if (!booking) throw new ApiError(404, 'Booking not found.');
        if (booking.userId !== claims.sub) throw new ApiError(403, 'Forbidden.');
        if (booking.status !== 'CONFIRMED') {
          throw new ApiError(400, 'Only CONFIRMED bookings can be reviewed.');
        }
        if (booking.reviewed) {
          throw new ApiError(400, 'You have already submitted a review for this booking.');
        }

        const numRating = Number(body.rating);
        if (Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
          throw new ApiError(400, 'Rating must be between 1 and 5.');
        }
        if (!body.comment?.trim()) {
          throw new ApiError(400, 'Please write a brief review comment.');
        }

        const user = db.appUsers.find((u) => u.id === claims.sub);
        const review = {
          id: `rev-${Date.now()}`,
          hotelId: booking.hotelId,
          bookingId,
          userId: claims.sub,
          userName: user ? user.name : 'Verified Guest',
          rating: numRating,
          comment: body.comment.trim(),
          createdAt: todayISO(),
        };

        db.reviews.unshift(review);
        booking.reviewed = true;
        recalculateHotelRating(db, booking.hotelId);

        const updatedHotel = db.hotels.find((h) => h.id === booking.hotelId);
        return {
          msg: 'Review recorded & hotel rating recalculated',
          data: { review, hotel: updatedHotel },
        };
      },
    });
  },
};
