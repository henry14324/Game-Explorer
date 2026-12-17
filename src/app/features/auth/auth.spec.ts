import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { UserSessionService } from '../../core/services/user-session.service';
import { settle } from '../../testing/test-helpers';
import { Auth } from './auth';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

/** Lets every pending promise callback run. */
const flush = () => new Promise<void>((r) => setTimeout(r));

describe('Auth', () => {
  let fixture: ComponentFixture<Auth>;
  let el: HTMLElement;
  let router: Router;
  let session: { login: ReturnType<typeof vi.fn>; register: ReturnType<typeof vi.fn> };
  let takenNames: Set<string>;
  let returnUrl: string | null;

  beforeEach(async () => {
    takenNames = new Set(['alice']);
    returnUrl = null;
    session = {
      login: vi.fn().mockResolvedValue({ ok: true }),
      register: vi.fn().mockResolvedValue({ ok: true }),
    };
    vi.spyOn(console, 'log').mockImplementation(() => {});

    await TestBed.configureTestingModule({
      imports: [Auth],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { usernameTaken: (name: string) => takenNames.has(name) } },
        { provide: UserSessionService, useValue: session },
        {
          // Created when the component is, so set returnUrl BEFORE render()
          provide: ActivatedRoute,
          useFactory: () => ({ snapshot: { queryParamMap: convertToParamMap(returnUrl ? { returnUrl } : {}) } }),
        },
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  });
  afterEach(() => vi.restoreAllMocks());

  // ---------- helpers ----------

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(Auth);
    el = fixture.nativeElement;
    await settle(fixture);
  }

  const q = <T extends HTMLElement = HTMLElement>(selector: string) => el.querySelector(selector) as T;
  const text = (selector: string) => el.querySelector(selector)?.textContent?.trim();
  const submitButton = () => q<HTMLButtonElement>('form button[type="submit"]');
  const banner = () => el.querySelector('[role="alert"]');

  async function type(selector: string, value: string) {
    const input = q<HTMLInputElement>(selector);
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await settle(fixture);
  }

  /** Visiting a field and leaving it is what makes its errors appear. */
  async function blur(selector: string) {
    q(selector).dispatchEvent(new Event('blur'));
    await settle(fixture);
  }

  async function typeAndLeave(selector: string, value: string) {
    await type(selector, value);
    await blur(selector);
  }

  /** Dispatches submit directly, so it also works while the button is disabled. */
  async function submit() {
    q('form').dispatchEvent(new Event('submit', { cancelable: true }));
    await flush();
    await settle(fixture);
  }

  async function openRegister() {
    q<HTMLButtonElement>('#tab-register').click();
    await settle(fixture);
  }

  async function fillLogin(username = 'alice', password = 'password1') {
    await type('#login-username', username);
    await type('#login-password', password);
  }

  async function fillRegister(
    overrides: Partial<Record<'username' | 'firstname' | 'lastname' | 'password' | 'retype', string>> = {},
  ) {
    const v = {
      username: 'newuser',
      firstname: 'New',
      lastname: 'User',
      password: 'password1',
      retype: 'password1',
      ...overrides,
    };
    await type('#register-username', v.username);
    await type('#register-firstname', v.firstname);
    await type('#register-lastname', v.lastname);
    await type('#register-password', v.password);
    await type('#register-retype-password', v.retype);
  }

  // ---------- tests ----------

  it('should create', async () => {
    await render();
    expect(fixture.componentInstance).toBeTruthy();
  });

  describe('tabs', () => {
    it('opens on the login tab', async () => {
      await render();
      expect(q('#panel-login')).toBeTruthy();
      expect(q('#panel-register')).toBeNull();
      expect(q('#tab-login').getAttribute('aria-selected')).toBe('true');
      expect(q('#tab-register').getAttribute('aria-selected')).toBe('false');
    });

    it('switches to register and back', async () => {
      await render();
      await openRegister();
      expect(q('#panel-register')).toBeTruthy();
      expect(q('#panel-login')).toBeNull();
      expect(q('#tab-register').getAttribute('aria-selected')).toBe('true');

      q<HTMLButtonElement>('#tab-login').click();
      await settle(fixture);
      expect(q('#panel-login')).toBeTruthy();
      expect(q('#panel-register')).toBeNull();
    });

    it('clears a form error when switching tabs', async () => {
      session.login.mockResolvedValue({ ok: false, error: 'Nope' });
      await render();
      await fillLogin();
      await submit();
      expect(banner()).toBeTruthy();

      await openRegister();
      expect(banner()).toBeNull();
      q<HTMLButtonElement>('#tab-login').click();
      await settle(fixture);
      expect(banner()).toBeNull();
    });
  });

  describe('login', () => {
    beforeEach(render);

    it('keeps the button disabled until both fields are filled', async () => {
      expect(submitButton().disabled).toBe(true);
      await type('#login-username', 'alice');
      expect(submitButton().disabled).toBe(true);
      await type('#login-password', 'password1');
      expect(submitButton().disabled).toBe(false);
    });

    it('signs in with the typed values and goes to /home', async () => {
      await fillLogin('alice', 'password1');
      await submit();

      expect(session.login).toHaveBeenCalledWith('alice', 'password1');
      expect(router.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
      expect(banner()).toBeNull();
    });

    it('does not submit an incomplete form', async () => {
      await type('#login-username', 'alice');
      await submit();
      expect(session.login).not.toHaveBeenCalled();
    });

    it.each(['User not found', 'Password incorrect'])(
      'shows the service error "%s" and stays on the page',
      async (message) => {
        session.login.mockResolvedValue({ ok: false, error: message });
        await fillLogin();
        await submit();

        expect(banner()?.textContent?.trim()).toBe(message);
        expect(router.navigateByUrl).not.toHaveBeenCalled();
      },
    );

    it('clears the old error when the user tries again', async () => {
      session.login.mockResolvedValueOnce({ ok: false, error: 'Nope' });
      await fillLogin();
      await submit();
      expect(banner()).toBeTruthy();

      await submit(); // the second attempt succeeds
      expect(banner()).toBeNull();
    });
    
    it('re-enables the button after a failed attempt', async () => {
      session.login.mockResolvedValue({ ok: false, error: 'Nope' });
      await fillLogin();
      await submit();
      expect(submitButton().disabled).toBe(false);
    });

    it('shows and hides the password', async () => {
      const toggle = () => q<HTMLButtonElement>('button[aria-pressed]');
      expect(q<HTMLInputElement>('#login-password').type).toBe('password');
      expect(toggle().getAttribute('aria-label')).toBe('Show password');

      toggle().click();
      await settle(fixture);
      expect(q<HTMLInputElement>('#login-password').type).toBe('text');
      expect(toggle().getAttribute('aria-label')).toBe('Hide password');
      expect(toggle().getAttribute('aria-pressed')).toBe('true');

      toggle().click();
      await settle(fixture);
      expect(q<HTMLInputElement>('#login-password').type).toBe('password');
    });
  });

  describe('after signing in or registering', () => {
    it('goes back to the page the user came from', async () => {
      returnUrl = '/library';
      await render();
      await fillLogin();
      await submit();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/library', { replaceUrl: true });
    });

    it('does the same after registering', async () => {
      returnUrl = '/library';
      await render();
      await openRegister();
      await fillRegister();
      await submit();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/library', { replaceUrl: true });
    });

    it.each(['https://evil.example', '//evil.example', 'library'])(
      'ignores the unsafe return URL "%s"',
      async (url) => {
        returnUrl = url;
        await render();
        await fillLogin();
        await submit();
        expect(router.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
      },
    );
  });

  describe('register', () => {
    beforeEach(async () => {
      await render();
      await openRegister();
    });

    const errorIds = () => el.querySelectorAll('p[id$="-error"]');

    describe('field errors', () => {
      it('shows nothing on a fresh form, and keeps the button disabled', () => {
        expect(errorIds().length).toBe(0);
        expect(submitButton().disabled).toBe(true);
      });

      it('waits until the user leaves a field before showing its error', async () => {
        await type('#register-password', 'abc');
        expect(text('#register-password-error')).toBeUndefined();
        await blur('#register-password');
        expect(text('#register-password-error')).toBeTruthy();
      });

      it('requires a username', async () => {
        await blur('#register-username');
        expect(text('#register-username-error')).toBe('Username is required.');
      });

      it('rejects a username that is already taken', async () => {
        await typeAndLeave('#register-username', 'alice');
        expect(text('#register-username-error')).toBe('That username is already taken.');
      });

      it('accepts a free username, and the error goes away when the name changes', async () => {
        await typeAndLeave('#register-username', 'alice');
        expect(text('#register-username-error')).toBeTruthy();

        await type('#register-username', 'alice2');
        expect(text('#register-username-error')).toBeUndefined();
      });

      it('requires a first name', async () => {
        await blur('#register-firstname');
        expect(text('#register-firstname-error')).toBe('First name is required.');
      });

      it('treats the last name as optional', async () => {
        await blur('#register-lastname');
        expect(q('#register-lastname-error')).toBeNull();

        await fillRegister({ lastname: '' });
        expect(submitButton().disabled).toBe(false);
      });

      it('requires a password', async () => {
        await blur('#register-password');
        expect(text('#register-password-error')).toBe('Password is required.');
      });

      it('requires at least 8 characters, and accepts exactly 8', async () => {
        await typeAndLeave('#register-password', 'passwor');
        expect(text('#register-password-error')).toBe('Password must be at least 8 characters.');

        await type('#register-password', 'password');
        expect(text('#register-password-error')).toBeUndefined();
      });

      it('asks for the password to be confirmed', async () => {
        await blur('#register-retype-password');
        expect(text('#register-retypepass-error')).toBe('Please confirm your password.');
      });

      it('shows a mismatch when the passwords differ, and clears it when they match', async () => {
        await type('#register-password', 'password1');
        await typeAndLeave('#register-retype-password', 'password2');
        expect(text('#register-retypepass-error')).toBe('Passwords do not match.');

        await type('#register-retype-password', 'password1');
        expect(text('#register-retypepass-error')).toBeUndefined();
      });

      it('rejects a password that includes whitespace', async () => {
        await typeAndLeave('#register-password', ' s p a c e y');
        expect(text('#register-password-error')).toBe('Password cannot include whitespace characters.');
      });

      it('re-checks the match when the first password changes afterwards', async () => {
        await fillRegister();
        await blur('#register-retype-password');
        expect(text('#register-retypepass-error')).toBeUndefined();

        await type('#register-password', 'password2');
        expect(text('#register-retypepass-error')).toBe('Passwords do not match.');
      });

      it('links an invalid field to its message for screen readers', async () => {
        await blur('#register-username');
        const input = q('#register-username');
        expect(input.getAttribute('aria-invalid')).toBe('true');
        expect(input.getAttribute('aria-describedby')).toBe('register-username-error');
        expect(q('#register-username-error')).toBeTruthy();
      });

      it('does not flag a valid field', async () => {
        await typeAndLeave('#register-username', 'newuser');
        const input = q('#register-username');
        expect(input.getAttribute('aria-invalid')).toBeNull();
        expect(input.getAttribute('aria-describedby')).toBeNull();
      });
    });

    describe('submit button', () => {
      it('is enabled once every field is valid', async () => {
        await fillRegister();
        expect(submitButton().disabled).toBe(false);
      });

      it.each([
        ['the username is taken', { username: 'alice' }],
        ['the first name is empty', { firstname: '' }],
        ['the password is too short', { password: 'short', retype: 'short' }],
        ['the passwords differ', { retype: 'different1' }],
      ])('stays disabled when %s', async (_label, overrides) => {
        await fillRegister(overrides);
        expect(submitButton().disabled).toBe(true);
      });
    });

    describe('submitting', () => {
      it('creates the account and goes to /home', async () => {
        await fillRegister();
        await submit();

        expect(session.register).toHaveBeenCalledWith({
          username: 'newuser',
          firstname: 'New',
          lastname: 'User',
          password: 'password1',
        });
        expect(router.navigateByUrl).toHaveBeenCalledWith('/home', { replaceUrl: true });
        expect(banner()).toBeNull();
      });

      it('does not submit an invalid form', async () => {
        await submit();
        expect(session.register).not.toHaveBeenCalled();
      });

      it.each(['Could not save user', 'That username is already taken.'])(
        'shows the service error "%s" and stays on the page',
        async (message) => {
          session.register.mockResolvedValue({ ok: false, error: message });
          await fillRegister();
          await submit();

          expect(banner()?.textContent?.trim()).toBe(message);
          expect(router.navigateByUrl).not.toHaveBeenCalled();
        },
      );

      it('falls back to a generic message when the service gives none', async () => {
        session.register.mockResolvedValue({ ok: false });
        await fillRegister();
        await submit();
        expect(banner()?.textContent?.trim()).toBe('Registration failed.');
      });

      it('ignores a second submit while the first is running', async () => {
        const pending = deferred<{ ok: boolean }>();
        session.register.mockReturnValue(pending.promise);
        await fillRegister();

        await submit();
        expect(submitButton().disabled).toBe(true);
        await submit();
        expect(session.register).toHaveBeenCalledTimes(1);

        pending.resolve({ ok: true });
        await vi.waitFor(() => expect(router.navigateByUrl).toHaveBeenCalledTimes(1));
      });
    });

    it('shows and hides each password field independently', async () => {
      const toggles = () => Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]'));
      expect(toggles()).toHaveLength(2);

      toggles()[0].click();
      await settle(fixture);
      expect(q<HTMLInputElement>('#register-password').type).toBe('text');
      expect(q<HTMLInputElement>('#register-retype-password').type).toBe('password');

      toggles()[1].click();
      await settle(fixture);
      expect(q<HTMLInputElement>('#register-retype-password').type).toBe('text');
    });

  });
});