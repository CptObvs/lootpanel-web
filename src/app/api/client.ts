import createClient, { type Middleware } from 'openapi-fetch';
import type { paths } from './schema';
import { API_BASE_URL } from './config';
import { connectionFound, connectionLost } from './connection';
import { clearSession, loadToken, onLogoutElsewhere } from './session';

export const HTTP_UNAUTHORIZED = 401;
const AUTH_HEADER = 'Authorization';
const bearer = (token: string) => `Bearer ${token}`;

const openLogin = () => (window.location.href = '/login');

const authMiddleware: Middleware = {
  onRequest({ request }) {
    const token = loadToken();
    if (token) request.headers.set(AUTH_HEADER, bearer(token));
    return request;
  },
  onResponse({ request, response }) {
    connectionFound();
    const token = loadToken();
    // A new password replaces the token while requests with the old one may still be running.
    const isCurrent = token !== null && request.headers.get(AUTH_HEADER) === bearer(token);
    if (response.status === HTTP_UNAUTHORIZED && isCurrent) {
      clearSession();
      openLogin();
    }
    return response;
  },
  onError({ error }) {
    // Cancelled by the app itself
    if ((error as Error).name !== 'AbortError') connectionLost();
  },
};

export const api = createClient<paths>({ baseUrl: API_BASE_URL });
api.use(authMiddleware);
onLogoutElsewhere(openLogin);
