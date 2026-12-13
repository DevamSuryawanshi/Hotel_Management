/**
 * Simulated /api/v1 REST client implementing Assignment 2 response envelope:
 *   { timestamp, data, msg }
 * Attaches Bearer JWT, simulates 250ms network latency, handles token refresh on expiry,
 * and maps HTTP 400, 401, 403, 404, 409, 500 errors.
 */

export class ApiError extends Error {
  constructor(status, message, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.timestamp = new Date().toISOString();
  }
}

let tokenProvider = () => null;
let tokenRefresher = async () => null;
const logListeners = new Set();

export function registerAuthHooks({ getToken, refreshToken }) {
  tokenProvider = getToken;
  tokenRefresher = refreshToken;
}

export function subscribeApiLogs(listener) {
  logListeners.add(listener);
  return () => logListeners.delete(listener);
}

function emitLog(entry) {
  for (const listener of logListeners) {
    try {
      listener(entry);
    } catch {
      // ignore listener errors
    }
  }
}

export function encodeMockJwt(payloadObj) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const toB64Url = (obj) => {
    const json = JSON.stringify(obj);
    return btoa(unescape(encodeURIComponent(json)))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  };
  return `${toB64Url(header)}.${toB64Url(payloadObj)}.atithya_mock_sig`;
}

export function decodeMockJwt(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const b64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(b64)));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function delay(ms = 250) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function requireAuth(roles = []) {
  const token = tokenProvider();
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please sign in to continue.');
  }
  const claims = decodeMockJwt(token);
  if (!claims) {
    throw new ApiError(401, 'Invalid access token.');
  }
  if (claims.exp && Date.now() > claims.exp) {
    throw new ApiError(401, 'TOKEN_EXPIRED');
  }
  if (roles.length > 0) {
    const userRoles = claims.roles || [];
    const allowed = roles.some((r) => userRoles.includes(r));
    if (!allowed) {
      throw new ApiError(
        403,
        `Forbidden: Requires one of [${roles.join(', ')}] role claims.`
      );
    }
  }
  return claims;
}

export async function apiRequest({
  method = 'GET',
  endpoint,
  body = null,
  requiresAuth = false,
  allowedRoles = [],
  patternNote = '',
  latencyMs = 250,
  handler,
}) {
  const start = performance.now();
  await delay(latencyMs);

  let usedToken = tokenProvider();
  let refreshed = false;

  const execute = () => {
    let claims = null;
    if (requiresAuth) {
      claims = requireAuth(allowedRoles);
    } else if (usedToken) {
      claims = decodeMockJwt(usedToken);
    }
    return handler({ claims, body });
  };

  try {
    let result;
    try {
      result = execute();
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && err.message === 'TOKEN_EXPIRED') {
        const nextToken = await tokenRefresher();
        if (!nextToken) {
          throw new ApiError(401, 'Session expired. Please sign in again.');
        }
        usedToken = nextToken;
        refreshed = true;
        result = execute();
      } else {
        throw err;
      }
    }

    const envelope = {
      timestamp: new Date().toISOString(),
      data: result?.data !== undefined ? result.data : result,
      msg: result?.msg || 'OK',
    };

    emitLog({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: envelope.timestamp,
      method,
      endpoint: `/api/v1${endpoint}`,
      status: 200,
      durationMs: Math.round(performance.now() - start),
      hasAuthHeader: Boolean(usedToken),
      tokenRefreshed: refreshed,
      patternNote,
      requestBody: body,
      envelope,
    });

    return envelope.data;
  } catch (err) {
    const status = err instanceof ApiError ? err.status : 500;
    const message =
      err instanceof ApiError
        ? err.message
        : err?.message || 'Internal server error in mock service layer.';

    const errorEnvelope = {
      timestamp: new Date().toISOString(),
      data: null,
      msg: message,
      error: {
        status,
        details: err instanceof ApiError ? err.details : null,
      },
    };

    emitLog({
      id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: errorEnvelope.timestamp,
      method,
      endpoint: `/api/v1${endpoint}`,
      status,
      durationMs: Math.round(performance.now() - start),
      hasAuthHeader: Boolean(usedToken),
      tokenRefreshed: refreshed,
      patternNote,
      requestBody: body,
      envelope: errorEnvelope,
    });

    if (err instanceof ApiError) throw err;
    throw new ApiError(500, message);
  }
}
