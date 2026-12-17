import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedLogin, settle } from '../../testing/test-helpers';
import { FAVOURITES, UserSessionService } from '../../core/services/user-session.service';
import { GameActions } from './game-actions';

const GAME_ID = 7;

describe('GameActions', () => {
  let fixture: ComponentFixture<GameActions>;
  let el: HTMLElement;
  let session: UserSessionService;

  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  async function render(opts: { loggedIn?: boolean; prep?: (s: UserSessionService) => void } = {}) {
    if (opts.loggedIn ?? true) seedLogin();
    session = TestBed.inject(UserSessionService);
    opts.prep?.(session);

    fixture = TestBed.createComponent(GameActions);
    fixture.componentRef.setInput('gameId', GAME_ID);
    el = fixture.nativeElement;
    await settle(fixture);
  }

  const plus = () => el.querySelector<HTMLButtonElement>('button[aria-label="Add to collection"]')!;
  const star = () => el.querySelector<HTMLButtonElement>('button[aria-label$="favourites"]')!;
  const menu = () => el.querySelector('[role="menu"]');
  const items = () => Array.from(el.querySelectorAll<HTMLButtonElement>('[role="menuitemcheckbox"]'));
  const item = (name: string) => items().find((b) => b.textContent?.includes(name))!;
  const newNameInput = () => el.querySelector<HTMLInputElement>('input[aria-label="New collection name"]')!;

  async function click(button: HTMLElement) {
    button.click();
    await settle(fixture);
  }

  async function submitNewName(value: string) {
    const input = newNameInput();
    input.value = value;
    input.form!.dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(fixture);
  }

  it('renders nothing when logged out', async () => {
    await render({ loggedIn: false });
    expect(el.querySelector('button')).toBeNull();
  });

  it('shows the + and star buttons when logged in', async () => {
    await render();
    expect(plus()).toBeTruthy();
    expect(star()).toBeTruthy();
  });

  describe('favourite star', () => {
    it('adds and removes the game from favourites', async () => {
      await render();

      await click(star());
      expect(session.getUserFavourites().game_ids).toEqual([GAME_ID]);
      expect(star().getAttribute('aria-pressed')).toBe('true');
      expect(star().getAttribute('aria-label')).toBe('Remove from favourites');

      await click(star());
      expect(session.getUserFavourites().game_ids).toEqual([]);
      expect(star().getAttribute('aria-pressed')).toBe('false');
    });

    it('starts filled when the game is already a favourite', async () => {
      await render({ prep: (s) => s.updateUserFavourites({ name: FAVOURITES, game_ids: [GAME_ID] }) });
      expect(star().getAttribute('aria-pressed')).toBe('true');
    });

    it('keeps other favourites when toggling', async () => {
      await render({ prep: (s) => s.updateUserFavourites({ name: FAVOURITES, game_ids: [1] }) });
      await click(star());
      expect(session.getUserFavourites().game_ids).toEqual([1, GAME_ID]);
    });
  });

  describe('collection menu', () => {
    it('is closed until the + is clicked', async () => {
      await render();
      expect(menu()).toBeNull();
      await click(plus());
      expect(menu()).toBeTruthy();
      expect(plus().getAttribute('aria-expanded')).toBe('true');
    });

    it('lists collections but not Favourites', async () => {
      await render({
        prep: (s) => {
          s.updateUserFavourites({ name: FAVOURITES, game_ids: [1] });
          s.updateUserCollection({ name: 'Backlog', game_ids: [] });
          s.updateUserCollection({ name: 'Co-op', game_ids: [] });
        },
      });
      await click(plus());
      expect(items().map((b) => b.textContent?.trim())).toEqual(['Backlog', 'Co-op']);
    });

    it('says so when there are no collections', async () => {
      await render();
      await click(plus());
      expect(menu()?.textContent).toContain('No collections yet.');
    });

    it('adds the game to the chosen collection and stays open', async () => {
      await render({ prep: (s) => s.updateUserCollection({ name: 'Backlog', game_ids: [3] }) });
      await click(plus());
      await click(item('Backlog'));

      expect(session.getUserCollection('Backlog').game_ids).toEqual([3, GAME_ID]);
      expect(menu()).toBeTruthy();
    });

    it('marks collections that already contain the game', async () => {
      await render({
        prep: (s) => {
          s.updateUserCollection({ name: 'Backlog', game_ids: [GAME_ID] });
          s.updateUserCollection({ name: 'Co-op', game_ids: [] });
        },
      });
      await click(plus());
      expect(item('Backlog').getAttribute('aria-checked')).toBe('true');
      expect(item('Backlog').textContent).toContain('✓');
      expect(item('Co-op').getAttribute('aria-checked')).toBe('false');
    });

    it('removes the game when its collection is clicked again, keeping the others', async () => {
      await render({ prep: (s) => s.updateUserCollection({ name: 'Backlog', game_ids: [3, GAME_ID] }) });
      await click(plus());
      await click(item('Backlog'));
      expect(session.getUserCollection('Backlog').game_ids).toEqual([3]);
    });

    describe('creating a collection', () => {
      it('creates it and adds the game', async () => {
        await render();
        await click(plus());
        await submitNewName('  Speedruns ');

        expect(session.getUserCollection('Speedruns').game_ids).toEqual([GAME_ID]);
        expect(menu()).toBeNull();
      });

      it('ignores a blank name', async () => {
        await render();
        await click(plus());
        await submitNewName('   ');
        expect(session.getUserCollections()).toEqual([]);
      });

      it('does not create a second Favourites', async () => {
        await render();
        await click(plus());
        await submitNewName('favourites');
        expect(session.getUserCollections()).toEqual([]);
        expect(session.getUserFavourites().game_ids).toEqual([]);
      });

      it('adds to an existing collection without removing the game from it', async () => {
        await render({ prep: (s) => s.updateUserCollection({ name: 'Backlog', game_ids: [GAME_ID] }) });
        await click(plus());
        await submitNewName('backlog');
        expect(session.getUserCollection('Backlog').game_ids).toEqual([GAME_ID]);
        expect(session.getUserCollections()).toHaveLength(1);
      });
    });

    it('closes on Escape', async () => {
      await render();
      await click(plus());
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      await settle(fixture);
      expect(menu()).toBeNull();
    });

    it('closes when clicking elsewhere on the page', async () => {
      await render();
      await click(plus());
      document.body.click();
      await settle(fixture);
      expect(menu()).toBeNull();
    });

    it('stays open when clicking inside the menu', async () => {
      await render();
      await click(plus());
      await click(menu()!.querySelector('p')!);
      expect(menu()).toBeTruthy();
    });
  });
});