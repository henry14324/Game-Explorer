import { WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RawgGameDetail } from '../../core/models/game-detail.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { FAVOURITES, UserSessionService } from '../../core/services/user-session.service';
import { seedLogin, settle } from '../../testing/test-helpers';
import { Library } from './library';

const game = (id: number, name: string, released: string, genres: string[], platformIds: number[]) =>
  ({
    id,
    name,
    released,
    rating: 4,
    metacritic: null,
    background_image: null,
    genres: genres.map((slug) => ({ slug })),
    platforms: platformIds.map((pid) => ({ platform: { id: pid } })),
  }) as unknown as RawgGameDetail;

const DETAILS: Record<number, RawgGameDetail> = {
  1: game(1, 'Alpha', '2024-05-01', ['action'], [4]),
  2: game(2, 'Beta', '2023-03-01', ['puzzle'], [7]),
  3: game(3, 'Gamma', '2024-09-09', ['action', 'indie'], [4, 7]),
};

describe('Library', () => {
  let fixture: ComponentFixture<Library>;
  let el: HTMLElement;
  let session: UserSessionService;
  let lookup: { get: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    localStorage.clear();
    seedLogin();
    lookup = {
      get: vi.fn((id: number) => (DETAILS[id] ? of(DETAILS[id]) : throwError(() => new Error('404')))),
    };

    await TestBed.configureTestingModule({
      imports: [Library],
      providers: [provideRouter([]), { provide: GameLookupService, useValue: lookup }],
    }).compileComponents();

    session = TestBed.inject(UserSessionService);
  });
  afterEach(() => vi.restoreAllMocks());

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(Library);
    el = fixture.nativeElement;
    await settle(fixture);
  }

  function seedLibrary(): void {
    session.updateUserFavourites({ name: FAVOURITES, game_ids: [1, 2] });
    session.updateUserCollection({ name: 'Backlog', game_ids: [3, 1] });
  }

  const carousels = () => Array.from(el.querySelectorAll('app-game-carousel')) as HTMLElement[];
  const titles = (c: HTMLElement) => Array.from(c.querySelectorAll('app-game-card h3')).map((h) => h.textContent?.trim());
  const favourites = () => carousels()[0];
  const main = () => carousels()[1];
  const buttonByText = (text: string) =>
    Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.trim() === text) as HTMLButtonElement;

  async function choose(selector: string, value: string) {
    const select = el.querySelector<HTMLSelectElement>(selector)!;
    select.value = value;
    select.dispatchEvent(new Event('change'));
    await settle(fixture);
  }

  const pickCollection = (name: string) => choose('#collection-select', name);

  it('should create', async () => {
    await render();
    expect(fixture.componentInstance).toBeTruthy();
    expect(el.querySelector('h1')?.textContent).toContain('My Library');
  });

  describe('empty library', () => {
    it('shows a message and no carousels', async () => {
      await render();
      expect(el.textContent).toContain('Your library is empty');
      expect(carousels()).toHaveLength(0);
      expect(el.querySelector('a[href="/home"]')).toBeTruthy();
    });

    it('is not shown once a collection exists, even an empty one', async () => {
      session.updateUserCollection({ name: 'Backlog', game_ids: [] });
      await render();
      expect(el.textContent).not.toContain('Your library is empty');
      expect(carousels()).toHaveLength(2);
    });
  });

  describe('with saved games', () => {
    beforeEach(seedLibrary);

    it('shows favourites newest first', async () => {
      await render();
      expect(titles(favourites())).toEqual(['Beta', 'Alpha']);
    });

    it('shows every saved game once, newest first, under "All"', async () => {
      await render();
      expect(titles(main())).toEqual(['Gamma', 'Beta', 'Alpha']);
    });

    it('lists All, Favourites, then the other collections in the dropdown', async () => {
      await render();
      const options = Array.from(el.querySelectorAll('#collection-select option')).map((o) => o.textContent?.trim());
      expect(options).toEqual(['All', 'Favourites', 'Backlog']);
    });

    it('shows only the selected collection', async () => {
      await render();
      await pickCollection('Backlog');
      expect(titles(main())).toEqual(['Alpha', 'Gamma']);

      await pickCollection('');
      expect(titles(main())).toEqual(['Gamma', 'Beta', 'Alpha']);
    });

    it('skips games that fail to load', async () => {
      session.updateUserFavourites({ name: FAVOURITES, game_ids: [1, 99] });
      await render();
      expect(titles(favourites())).toEqual(['Alpha']);
    });

    it('shows an error when none of the games can be loaded', async () => {
      lookup.get.mockReturnValue(throwError(() => new Error('offline')));
      await render();
      expect(el.querySelector('[role="alert"]')?.textContent).toContain("Couldn't load games");
    });



  describe('creating a collection', () => {
    beforeEach(async () => {
      seedLibrary();
      await render();
    });

    const nameInput = () => el.querySelector<HTMLInputElement>('#new-collection-name')!;
    const error = () => el.querySelector('#new-collection-error')?.textContent?.trim();

    async function createNamed(value: string) {
      buttonByText('New collection').click();
      await settle(fixture);
      nameInput().value = value;
      nameInput().dispatchEvent(new Event('input'));
      nameInput().form!.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle(fixture);
    }

    it('keeps the form hidden until the button is clicked', async () => {
      expect(nameInput()).toBeNull();
      buttonByText('New collection').click();
      await settle(fixture);
      expect(nameInput()).toBeTruthy();
    });

    it('creates the collection, selects it and closes the form', async () => {
      await createNamed('Wishlist');

      expect(session.getUserCollections().map((c) => c.name)).toContain('Wishlist');
      expect(el.querySelector<HTMLSelectElement>('#collection-select')!.value).toBe('Wishlist');
      expect(main().textContent).toContain('This collection is empty.');
      expect(nameInput()).toBeNull();
    });

    it('rejects a blank name', async () => {
      await createNamed('   ');
      expect(error()).toBe('Enter a name.');
    });

    it('rejects a duplicate name in any casing', async () => {
      await createNamed('BACKLOG');
      expect(error()).toContain('already have a collection');
      expect(session.getUserCollections()).toHaveLength(2);
    });

    it('rejects Favourites', async () => {
      await createNamed('favourites');
      expect(error()).toBe('Favourites already exists.');
    });

    it('closes with Cancel', async () => {
      buttonByText('New collection').click();
      await settle(fixture);
      buttonByText('Cancel').click();
      await settle(fixture);
      expect(nameInput()).toBeNull();
    });
  });
});
})