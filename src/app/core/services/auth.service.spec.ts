import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeHashing, USERS_KEY } from '../../testing/test-helpers';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  const alice = { username: 'alice', firstname: 'Alice', lastname: 'Smith', password: 'password1' };
  const bob =  { username: 'bob', firstname: 'Bob', lastname: 'Smyte', password: 'password2' };

  beforeEach(() => {
    localStorage.clear();
    auth = TestBed.inject(AuthService);
    fakeHashing(auth);
  });
  afterEach(() => vi.restoreAllMocks());

  describe('registration', () => {
    it('properly hashes and stores hashed password', async () => {
      expect(await auth.register(alice)).toEqual({ ok: true });
      const stored = JSON.parse(localStorage.getItem(USERS_KEY)!)[0];
      expect(stored).not.toHaveProperty('password');
      expect(stored.passwordHash).not.toBe('password1');
    });

    it('allows alternate username casing', async () => {
      await auth.register(alice);
      const result = await auth.register({ ...alice, username: 'ALICE' });
      expect(result.ok).toBe(true);
    });

    it('reports when storage is unavailable', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('full');
      });
      expect((await auth.register(alice)).ok).toBe(false);
    });
  });

  describe('usernameTaken', () => {
    it('is false when nobody is registered', () => {
      expect(auth.usernameTaken('alice')).toBe(false);
    });

    it('respects case and ignores spaces', async () => {
      await auth.register(alice);
      expect(auth.usernameTaken('alice')).toBe(true);
      expect(auth.usernameTaken('  alice')).toBe(true);
      expect(auth.usernameTaken('ALICE')).toBe(false);
    });

    it('treats corrupted storage as empty', () => {
      localStorage.setItem(USERS_KEY, 'not json');
      expect(auth.usernameTaken('alice')).toBe(false);
    });
  });

  describe('login', () => {
    beforeEach(() => auth.register(alice));

    it('accepts the right password', async () => {
      expect((await auth.login('alice', 'password1')).ok).toBe(true);
    });

    it('enforces strict username casing', async () => {
      expect((await auth.login('Alice', 'password1')).ok).toBe(false);
    });

    it('rejects a wrong password', async () => {
      const result = await auth.login('alice', 'nope');
      expect(result.ok).toBe(false);
      expect(result.error).toBeTruthy();
    });

    it('rejects an unknown user', async () => {
      const result = await auth.login('ghost', 'password1');
      expect(result.ok).toBe(false);
      expect(result.error).toBeTruthy();
    });
  });

  describe('getProfile', () => {

    it('returns null for unknown users', () => {
      expect(auth.getProfile('ghost')).toBeNull();
    });
    
  });

  it('correctly hashes with bcrypt', async () => {
    vi.restoreAllMocks(); // undo the fake hashing for this one test
    const hash = await auth.hashPassword('s3cret!');
    expect(hash).toMatch(/^\$2[aby]\$/);
    expect(hash).not.toContain('s3cret');
    expect(await auth.verifyPassword('s3cret!', hash)).toBe(true);
    expect(await auth.verifyPassword('wrong', hash)).toBe(false);
  }, 20_000);

  describe('updateUser', () => {
    beforeEach(async () => {
      await auth.register(alice);
      await auth.register(bob);
    });

    it('fails for an unknown account', async () => {
      expect((await auth.updateUser('nobody', { firstname: 'X' })).ok).toBe(false);
    });

    it('updates names and leaves everything else alone', async () => {
      expect((await auth.updateUser('alice', { firstname: ' Alicia ', lastname: '' })).ok).toBe(true);
      expect(auth.getProfile('alice')).toEqual({ username: 'alice', firstname: 'Alicia', lastname: '' });
      expect((await auth.login('alice', 'password1')).ok).toBe(true);
    });

    it('rejects a username that belongs to someone else', async () => {
      const result = await auth.updateUser('alice', { username: 'bob' });
      expect(result.ok).toBe(false);
      expect(result.error).toMatch(/taken/i);
    });

    it('rejects blank usernames and first names', async () => {
      expect((await auth.updateUser('alice', { username: '  ' })).ok).toBe(false);
      expect((await auth.updateUser('alice', { firstname: '' })).ok).toBe(false);
    });

    describe('changing the password', () => {
      it('requires the current password', async () => {
        expect((await auth.updateUser('alice', { newPassword: 'newpassword1' })).ok).toBe(false);
        expect((await auth.login('alice', 'password1')).ok).toBe(true);
      });

      it('rejects a wrong current password', async () => {
        const result = await auth.updateUser('alice', { oldPassword: 'wrong', newPassword: 'newpassword1' });
        expect(result.ok).toBe(false);
        expect((await auth.login('alice', 'password1')).ok).toBe(true);
      });

      it('rejects a new password under 8 characters', async () => {
        const result = await auth.updateUser('alice', { oldPassword: 'password1', newPassword: 'short' });
        expect(result.ok).toBe(false);
      });

      it('rejects a new password with whitespace characters', async () => {
        const result = await auth.updateUser('alice', { oldPassword: 'password1', newPassword: ' s p a c e y ' });
        expect(result.ok).toBe(false);
      });

      
      it('switches to the new password', async () => {
        const result = await auth.updateUser('alice', { oldPassword: 'password1', newPassword: 'newpassword1' });
        expect(result.ok).toBe(true);
        expect((await auth.login('alice', 'newpassword1')).ok).toBe(true);
        expect((await auth.login('alice', 'password1')).ok).toBe(false);
      });

      it('applies nothing when any part is invalid', async () => {
        const result = await auth.updateUser('alice', {
          firstname: 'Changed',
          oldPassword: 'password1',
          newPassword: 'short',
        });
        expect(result.ok).toBe(false);
        expect(auth.getProfile('alice')?.firstname).toBe('Alice');
      });
    });
  });
});