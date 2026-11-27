// Thin wrapper around fetch():
//  • adds the JSON headers, the Bearer access token and the user's local date
//  • when the API answers 401 it silently swaps the refresh token for a new pair and retries once
//  • throws ApiError with a human-readable message

import { localDate } from '../utils/date';

const BASE = '/api';
const KEY_ACCESS = 'habithub.access';
const KEY_REFRESH = 'habithub.refresh';

export const tokens = {
  get access() {
    return localStorage.getItem(KEY_ACCESS);
  },
  get refresh() {
    return localStorage.getItem(KEY_REFRESH);
  },
  set({ accessToken, refreshToken }) {
    localStorage.setItem(KEY_ACCESS, accessToken);
    localStorage.setItem(KEY_REFRESH, refreshToken);
  },
  clear() {
    localStorage.removeItem(KEY_ACCESS);
    localStorage.removeItem(KEY_REFRESH);
  },
};

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

let refreshing = null; // share one refresh request between parallel calls

async function refreshTokens() {
  if (!refreshing) {
    refreshing = fetch(`${BASE}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: tokens.refresh }),
    })
      .then(async (res) => {
        if (!res.ok) throw new ApiError(res.status, 'Session expired');
        tokens.set(await res.json());
      })
      .finally(() => {
        refreshing = null;
      });
  }
  return refreshing;
}

export async function api(path, { method = 'GET', body, auth = true } = {}) {
  const send = () =>
    fetch(`${BASE}${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Date': localDate(),
        ...(auth && tokens.access ? { Authorization: `Bearer ${tokens.access}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

  let res = await send();

  if (res.status === 401 && auth && tokens.refresh) {
    try {
      await refreshTokens();
      res = await send();
    } catch {
      tokens.clear();
      onUnauthorized();
      throw new ApiError(401, 'Your session has expired. Please sign in again.');
    }
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.message || 'Something went wrong. Please try again.');
  return data;
}
