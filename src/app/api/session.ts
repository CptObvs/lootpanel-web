import type { components } from './schema';

export type User = components['schemas']['UserResponse'];
/** What the UI has to know about the user before the first request. */
type SavedUser = Pick<User, 'id' | 'username' | 'permissions'>;
export type Permission = User['permissions'][number];
export type SessionUser = SavedUser & Partial<User>;

const TOKEN_KEY = 'token';
const USER_KEY = 'user';
/** The last state of the mine, see mine-game.ts. */
export const GAME_KEY = 'mine';

export const loadToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const saveToken = (token: string): void => localStorage.setItem(TOKEN_KEY, token);

export function loadUser(): SessionUser | null {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY) ?? 'null') as SessionUser | null;
  } catch {
    return null;
  }
}

export const saveUser = ({ id, username, permissions }: SavedUser): void =>
  localStorage.setItem(USER_KEY, JSON.stringify({ id, username, permissions }));

/** Tell when the user logs out in another tab. */
export function onLogoutElsewhere(action: () => void): void {
  window.addEventListener('storage', ({ key, newValue }) => {
    if (key === TOKEN_KEY && newValue === null) action();
  });
}

export const clearGame = (): void => localStorage.removeItem(GAME_KEY);

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}
