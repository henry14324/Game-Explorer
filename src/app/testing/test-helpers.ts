import { vi } from 'vitest';
import { AuthService } from '../core/services/auth.service';

export const USERS_KEY = 'gameexplorer_users';
export const SESSION_KEY = 'gameexplorer_session';

export function seedUser(username: string): void {
  const users = JSON.parse(localStorage.getItem(USERS_KEY) ?? '[]');
  users.push({ username, firstname: 'Test', lastname: 'User', passwordHash: 'seeded' });
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

/** Creates an account and a saved session, so the app starts logged in. Call BEFORE services are first injected. */
export function seedLogin(username = 'alice'): void {
  seedUser(username);
  localStorage.setItem(SESSION_KEY, JSON.stringify({ username, firstname: 'Test', lastname: 'User' }));
}

/** Swaps bcrypt for a faster fake */
export function fakeHashing(auth: AuthService): void {
  vi.spyOn(auth, 'hashPassword').mockImplementation(async (p) => `hash:${p}`);
  vi.spyOn(auth, 'verifyPassword').mockImplementation(async (p, h) => h === `hash:${p}`);
}

/** Waits for signals, effects and async pipes to settle, then re-renders. */
export async function settle(fixture: { detectChanges(): void; whenStable(): Promise<unknown> }): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}