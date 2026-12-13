import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { getUserRoles, db } from '../data/seedData';
import { decodeMockJwt, encodeMockJwt, registerAuthHooks } from '../services/apiClient';
import { authApi } from '../services/authApi';

const AuthContext = createContext(null);

function createInitialSession() {
  const user = db.appUsers.find((u) => u.id === 'u-guest-1');
  if (!user) return { token: null, claims: null };
  const now = Date.now();
  const payload = {
    sub: user.id,
    name: user.name,
    email: user.email,
    roles: getUserRoles(user.id),
    iat: now,
    exp: now + 60 * 60 * 1000,
  };
  return {
    token: encodeMockJwt(payload),
    claims: payload,
  };
}

export function AuthProvider({ children }) {
  const initial = useMemo(() => createInitialSession(), []);
  const [accessToken, setAccessToken] = useState(initial.token);
  const [claims, setClaims] = useState(initial.claims);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const tokenRef = useRef(accessToken);
  const claimsRef = useRef(claims);

  useEffect(() => {
    tokenRef.current = accessToken;
    claimsRef.current = claims;
  }, [accessToken, claims]);

  const applyToken = useCallback((token) => {
    tokenRef.current = token;
    const decoded = decodeMockJwt(token);
    claimsRef.current = decoded;
    setAccessToken(token);
    setClaims(decoded);
  }, []);

  const refreshAccessToken = useCallback(async () => {
    const sub = claimsRef.current?.sub;
    if (!sub) return null;
    setIsRefreshing(true);
    try {
      const res = await authApi.refreshToken(sub);
      applyToken(res.accessToken);
      return res.accessToken;
    } catch {
      applyToken(null);
      return null;
    } finally {
      setIsRefreshing(false);
    }
  }, [applyToken]);

  useEffect(() => {
    registerAuthHooks({
      getToken: () => tokenRef.current,
      refreshToken: refreshAccessToken,
    });
  }, [refreshAccessToken]);

  const login = useCallback(
    async (credentials) => {
      const res = await authApi.login(credentials);
      applyToken(res.accessToken);
      return res.user;
    },
    [applyToken]
  );

  const signup = useCallback(
    async (payload) => {
      const res = await authApi.signup(payload);
      applyToken(res.accessToken);
      return res.user;
    },
    [applyToken]
  );

  const switchDemoRole = useCallback(
    async (userId) => {
      const res = await authApi.switchDemoUser(userId);
      applyToken(res.accessToken);
      return res.user;
    },
    [applyToken]
  );

  /**
   * Re-issue JWT after role change (e.g., Request Manager Role or Admin Approval).
   */
  const syncRolesFromStore = useCallback(() => {
    const sub = claimsRef.current?.sub;
    if (!sub) return;
    const user = db.appUsers.find((u) => u.id === sub);
    if (!user) return;
    const now = Date.now();
    const nextToken = encodeMockJwt({
      sub: user.id,
      name: user.name,
      email: user.email,
      roles: getUserRoles(user.id),
      iat: now,
      exp: now + 60 * 60 * 1000,
    });
    applyToken(nextToken);
  }, [applyToken]);

  const simulateExpiredToken = useCallback(() => {
    if (!claimsRef.current) return;
    const expiredToken = encodeMockJwt({
      ...claimsRef.current,
      exp: Date.now() - 10_000,
    });
    applyToken(expiredToken);
  }, [applyToken]);

  const logout = useCallback(() => {
    applyToken(null);
  }, [applyToken]);

  const roles = claims?.roles || [];
  const hasRole = useCallback(
    (required) => {
      if (!required || required.length === 0) return true;
      return required.some((r) => roles.includes(r));
    },
    [roles]
  );

  const value = useMemo(
    () => ({
      accessToken,
      claims,
      user: claims
        ? {
            id: claims.sub,
            name: claims.name,
            email: claims.email,
            roles: claims.roles || [],
          }
        : null,
      roles,
      isAuthenticated: Boolean(accessToken && claims),
      isRefreshing,
      hasRole,
      login,
      signup,
      logout,
      switchDemoRole,
      syncRolesFromStore,
      simulateExpiredToken,
    }),
    [
      accessToken,
      claims,
      roles,
      isRefreshing,
      hasRole,
      login,
      signup,
      logout,
      switchDemoRole,
      syncRolesFromStore,
      simulateExpiredToken,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
