// ABOUTME: API client — thin wrappers around fetch for all backend endpoints
// ABOUTME: All requests include credentials (cookie auth)

const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw Object.assign(new Error(err.error || 'Request failed'), { status: res.status, code: err.code });
  }
  return res.json();
}

export const api = {
  auth: {
    google: (idToken) => request('/auth/google', { method: 'POST', body: { idToken } }),
    me: () => request('/auth/me'),
    logout: () => request('/auth/logout', { method: 'POST' }),
    updateMe: (data) => request('/auth/me', { method: 'PUT', body: data }),
  },
  trips: {
    list: () => request('/trips'),
    create: (data) => request('/trips', { method: 'POST', body: data }),
    get: (id) => request(`/trips/${id}`),
    update: (id, data) => request(`/trips/${id}`, { method: 'PATCH', body: data }),
    delete: (id) => request(`/trips/${id}`, { method: 'DELETE' }),
  },
  chat: {
    messages: (tripId) => request(`/trips/${tripId}/messages`),
    send: (tripId, message) => request(`/trips/${tripId}/chat`, { method: 'POST', body: { message } }),
  },
  flights: {
    list: (tripId) => request(`/trips/${tripId}/flights`),
    pin: (tripId, flightId, pinned) => request(`/trips/${tripId}/flights/${flightId}`, { method: 'PATCH', body: { pinned } }),
    delete: (tripId, flightId) => request(`/trips/${tripId}/flights/${flightId}`, { method: 'DELETE' }),
  },
};
