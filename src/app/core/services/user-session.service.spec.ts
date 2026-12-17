import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeHashing, seedLogin, SESSION_KEY } from '../../testing/test-helpers';
import { AuthService } from './auth.service';
import { ReviewService } from './review.service';
import { FAVOURITES, UserSessionService } from './user-session.service';

describe('UserSessionService', () => {
  let auth: AuthService;
  let session: UserSessionService;

  const signUp = (username = 'alice', password = 'password1') =>
    session.register({ username, firstname: 'Test', lastname: 'User', password });

  /** Same as a fresh page load: new service instances over the same storage. */
  function reload(): void {
    TestBed.resetTestingModule();
    auth = TestBed.inject(AuthService);
    fakeHashing(auth);
    session = TestBed.inject(UserSessionService);
  }

  beforeEach(() => {
    localStorage.clear();
    reload();
  });
  afterEach(() => vi.restoreAllMocks());

  describe('session', () => {
    it('starts logged out', () => {
      expect(session.isLoggedIn()).toBe(false);
      expect(session.user()).toBeNull();
    });

    it('a failed registration does not log anyone in', async () => {
      await signUp('alice');
      session.endSession();
      expect((await signUp('alice')).ok).toBe(false);
      expect(session.isLoggedIn()).toBe(false);
    });

    it('logs in with the right password only', async () => {
      await signUp();
      session.endSession();

      expect((await session.login('alice', 'wrong')).ok).toBe(false);
      expect(session.isLoggedIn()).toBe(false);

      expect((await session.login('alice', 'password1')).ok).toBe(true);
      expect(session.user()?.firstname).toBe('Test');
    });

    it('restores a saved session on startup', () => {
      localStorage.clear();
      seedLogin('alice');
      reload();
      expect(session.user()?.username).toBe('alice');
    });

    it('drops a saved session whose account no longer exists', () => {
      localStorage.clear();
      localStorage.setItem(SESSION_KEY, JSON.stringify({ username: 'ghost', firstname: 'G', lastname: '' }));
      reload();
      expect(session.isLoggedIn()).toBe(false);
      expect(localStorage.getItem(SESSION_KEY)).toBeNull();
    });

    it('endSession logs out and clears the saved session', async () => {
      await signUp();
      session.endSession();
      expect(session.user()).toBeNull();
      expect(localStorage.getItem(SESSION_KEY)).toBeNull();
      expect(session.getUserCollections()).toEqual([]);
    });

    it('syncs logouts across tabs', async () => {
      await signUp();
      localStorage.removeItem(SESSION_KEY);
      window.dispatchEvent(new StorageEvent('storage', { key: SESSION_KEY }));
      expect(session.isLoggedIn()).toBe(false);
    });
  });

  describe('collections', () => {
    beforeEach(() => signUp());

    it('returns an empty collection for an unknown name', () => {
      expect(session.getUserCollection('Backlog')).toEqual({ name: 'Backlog', game_ids: [] });
      expect(session.getUserCollections()).toEqual([]);
    });

    it('creates a collection and removes duplicate ids', () => {
      expect(session.updateUserCollection({ name: ' Backlog ', game_ids: [1, 2, 2, 1] })).toBe(true);
      expect(session.getUserCollection('Backlog').game_ids).toEqual([1, 2]);
    });

    it('replaces a collection whatever the casing', () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [1] });
      session.updateUserCollection({ name: 'BACKLOG', game_ids: [1, 2] });
      expect(session.getUserCollections()).toHaveLength(1);
      expect(session.getUserCollection('backlog').game_ids).toEqual([1, 2]);
    });

    it('rejects a blank name', () => {
      expect(session.updateUserCollection({ name: '   ', game_ids: [1] })).toBe(false);
      expect(session.getUserCollections()).toEqual([]);
    });

    it('stores favourites as a collection with the reserved name', () => {
      session.updateUserFavourites({ name: 'whatever', game_ids: [3] });
      expect(session.getUserFavourites()).toEqual({ name: FAVOURITES, game_ids: [3] });
      expect(session.getUserCollection(FAVOURITES).game_ids).toEqual([3]);
    });

    it('deletes a collection', () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [1] });
      session.updateUserCollection({ name: 'Co-op', game_ids: [2] });
      expect(session.deleteUserCollection('backlog')).toBe(true);
      expect(session.getUserCollections().map((c) => c.name)).toEqual(['Co-op']);
    });

    it('keeps each user collection private', async () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [1] });
      session.endSession();
      await signUp('bob');
      expect(session.getUserCollections()).toEqual([]);
    });

    it('brings collections back after logging out and in', async () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [1] });
      session.endSession();
      await session.login('alice', 'password1');
      expect(session.getUserCollection('Backlog').game_ids).toEqual([1]);
    });

    it('keeps collections across a reload', () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [1] });
      reload();
      expect(session.user()?.username).toBe('alice');
      expect(session.getUserCollection('Backlog').game_ids).toEqual([1]);
    });

    it('refuses to save when logged out', () => {
      session.endSession();
      expect(session.updateUserCollection({ name: 'Backlog', game_ids: [1] })).toBe(false);
      expect(session.getUserCollections()).toEqual([]);
    });

    it('does not change state when saving fails', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('full');
      });
      expect(session.updateUserCollection({ name: 'Backlog', game_ids: [1] })).toBe(false);
      expect(session.getUserCollections()).toEqual([]);
    });
  });

  describe('updateUserProfile', () => {
    beforeEach(() => signUp());

    it('requires a logged-in user', async () => {
      session.endSession();
      expect((await session.updateUserProfile({ firstname: 'X' })).ok).toBe(false);
    });

    it('updates the profile and the live session', async () => {
      expect((await session.updateUserProfile({ firstname: 'Alicia', lastname: 'Smith' })).ok).toBe(true);
      expect(session.user()).toMatchObject({ username: 'alice', firstname: 'Alicia', lastname: 'Smith' });
      expect(JSON.parse(localStorage.getItem(SESSION_KEY)!).firstname).toBe('Alicia');
    });

    it('carries collections and reviews over to a new username', async () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [5] });
      TestBed.inject(ReviewService).updateReview({ gameId: 5, gameName: 'thing' , username: 'alice', review: 'Fun', rating: 4 });

      expect((await session.updateUserProfile({ username: 'alicia' })).ok).toBe(true);

      expect(session.user()?.username).toBe('alicia');
      expect(session.getUserCollection('Backlog').game_ids).toEqual([5]);
      const reviews = TestBed.inject(ReviewService);
      expect(reviews.getReview('alicia', 5)?.review).toBe('Fun');
      expect(reviews.getReview('alice', 5)).toBeNull();

      session.endSession();
      expect((await session.login('alice', 'password1')).ok).toBe(false);
      expect((await session.login('alicia', 'password1')).ok).toBe(true);
      expect(session.getUserCollection('Backlog').game_ids).toEqual([5]);
    });

    it('rejects a username that is taken and changes nothing', async () => {
      session.endSession();
      await signUp('bob');
      session.endSession();
      await session.login('alice', 'password1');

      const result = await session.updateUserProfile({ username: 'bob', firstname: 'Changed' });
      expect(result.ok).toBe(false);
      expect(session.user()).toMatchObject({ username: 'alice', firstname: 'Test' });
    });

    it('changes the password only with the correct current one', async () => {
      const bad = await session.updateUserProfile({ oldPassword: 'wrong', newPassword: 'newpassword1' });
      expect(bad.ok).toBe(false);

      const good = await session.updateUserProfile({ oldPassword: 'password1', newPassword: 'newpassword1' });
      expect(good.ok).toBe(true);
      expect(session.isLoggedIn()).toBe(true); // still signed in

      session.endSession();
      expect((await session.login('alice', 'password1')).ok).toBe(false);
      expect((await session.login('alice', 'newpassword1')).ok).toBe(true);
    });
  });
});