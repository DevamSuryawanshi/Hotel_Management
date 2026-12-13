import { db, getUserRoles } from '../data/seedData.js';
import { ApiError, apiRequest, encodeMockJwt } from './apiClient.js';

function issueTokenForUser(user) {
  const roles = getUserRoles(user.id);
  const now = Date.now();
  return encodeMockJwt({
    sub: user.id,
    name: user.name,
    email: user.email,
    roles,
    iat: now,
    exp: now + 60 * 60 * 1000, // 60 minutes
  });
}

export const authApi = {
  login({ email, password }) {
    return apiRequest({
      method: 'POST',
      endpoint: '/auth/login',
      body: { email, password: '••••••••' },
      patternNote: 'JWT Access Token + Role Claims',
      handler: () => {
        if (!email || !password) {
          throw new ApiError(400, 'Email and password are required.');
        }
        const user = db.appUsers.find(
          (u) => u.email.toLowerCase() === String(email).trim().toLowerCase()
        );
        if (!user || user.passwordHash !== password) {
          throw new ApiError(401, 'Invalid email or password.');
        }
        const accessToken = issueTokenForUser(user);
        return {
          msg: 'Authenticated successfully',
          data: {
            accessToken,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              phone: user.phone,
              city: user.city,
              roles: getUserRoles(user.id),
            },
          },
        };
      },
    });
  },

  signup({ name, email, phone, city, password }) {
    return apiRequest({
      method: 'POST',
      endpoint: '/auth/signup',
      body: { name, email, city },
      patternNote: 'User Registration (Default USER + GUEST)',
      handler: () => {
        if (!name?.trim() || !email?.trim() || !password) {
          throw new ApiError(400, 'Name, email, and password are required.');
        }
        const exists = db.appUsers.some(
          (u) => u.email.toLowerCase() === email.trim().toLowerCase()
        );
        if (exists) {
          throw new ApiError(400, 'An account with this email already exists.');
        }
        const newUser = {
          id: `u-${Date.now()}`,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone?.trim() || '+91 98000 00000',
          city: city?.trim() || 'Pune',
          passwordHash: password,
          createdAt: new Date().toISOString().slice(0, 10),
        };
        db.appUsers.push(newUser);
        db.userRoles.push(
          { userId: newUser.id, role: 'USER' },
          { userId: newUser.id, role: 'GUEST' }
        );
        const accessToken = issueTokenForUser(newUser);
        return {
          msg: 'Account created',
          data: {
            accessToken,
            user: {
              id: newUser.id,
              name: newUser.name,
              email: newUser.email,
              phone: newUser.phone,
              city: newUser.city,
              roles: getUserRoles(newUser.id),
            },
          },
        };
      },
    });
  },

  /**
   * Demo utility: instant role switch for evaluation without manual re-login.
   */
  switchDemoUser(userId) {
    return apiRequest({
      method: 'POST',
      endpoint: '/auth/demo-switch',
      body: { userId },
      latencyMs: 120,
      patternNote: 'Evaluation Role Switcher (Re-issues JWT)',
      handler: () => {
        const user = db.appUsers.find((u) => u.id === userId);
        if (!user) {
          throw new ApiError(404, `Demo user ${userId} not found.`);
        }
        const accessToken = issueTokenForUser(user);
        return {
          msg: `Switched session to ${user.name}`,
          data: {
            accessToken,
            user: {
              id: user.id,
              name: user.name,
              email: user.email,
              phone: user.phone,
              city: user.city,
              roles: getUserRoles(user.id),
            },
          },
        };
      },
    });
  },

  refreshToken(userId) {
    return apiRequest({
      method: 'POST',
      endpoint: '/auth/refresh',
      body: { userId },
      latencyMs: 120,
      patternNote: 'Silent JWT Refresh on 401 Expiry',
      handler: () => {
        const user = db.appUsers.find((u) => u.id === userId);
        if (!user) throw new ApiError(401, 'User no longer exists.');
        return {
          msg: 'Token refreshed',
          data: { accessToken: issueTokenForUser(user) },
        };
      },
    });
  },
};
