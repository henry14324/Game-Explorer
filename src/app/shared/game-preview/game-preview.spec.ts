import { Signal, signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RawgGame } from '../../core/models/game.model';
import { RawgGameDetail } from '../../core/models/game-detail.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { ReviewService } from '../../core/services/review.service';
import { FAVOURITES, GameCollection, UserSession, UserSessionService } from '../../core/services/user-session.service';
import { GameActions } from '../game-actions/game-actions';
import { GamePreview } from './game-preview';

const GAME: RawgGame = {
  id: 42,
  name: 'Test Game',
  slug: 'test-game',
  released: '2024-01-01',
  rating: 4.5,
  ratings_count: 10,
  metacritic: 90,
  background_image: null,
};

const DETAIL: RawgGameDetail = {
  ...GAME,
  description_raw: '  An exciting test game.  ',
  description: '',
  website: '',
  playtime: 0,
  background_image_additional: null,
  genres: [
    { id: 1, name: 'Action', slug: 'action' },
    { id: 2, name: 'Adventure', slug: 'adventure' },
  ],
  platforms: [
    { platform: { id: 1, name: 'PC', slug: 'pc' }, released_at: null },
    { platform: { id: 2, name: 'Console', slug: 'console' }, released_at: null },
  ],
  developers: [],
  publishers: [],
};

describe('GamePreview', () => {
  let fixture: ComponentFixture<GamePreview>;
  let lookup: { get: ReturnType<typeof vi.fn> };
  let session: {
    user: Signal<UserSession | null>;
    isLoggedIn: Signal<boolean>;
    getUserCollections: ReturnType<typeof vi.fn>;
    getUserFavourites: ReturnType<typeof vi.fn>;
    updateUserFavourites: ReturnType<typeof vi.fn>;
    updateUserCollection: ReturnType<typeof vi.fn>;
  };
  let loggedIn: WritableSignal<boolean>;
  let user: WritableSignal<UserSession | null>;

  beforeEach(async () => {
    lookup = { get: vi.fn().mockReturnValue(of(DETAIL)) };
    loggedIn = signal(false);
    user = signal<UserSession | null>(null);
    session = {
      user: user.asReadonly(),
      isLoggedIn: loggedIn.asReadonly(),
      getUserCollections: vi.fn((): GameCollection[] => []),
      getUserFavourites: vi.fn(() => ({ name: FAVOURITES, game_ids: [] })),
      updateUserFavourites: vi.fn(),
      updateUserCollection: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [GamePreview],
      providers: [
        provideRouter([]),
        { provide: GameLookupService, useValue: lookup },
        { provide: UserSessionService, useValue: session },
        { provide: ReviewService, useValue: { getReview: vi.fn().mockReturnValue(null) } },
      ],
    }).compileComponents();
  });

  afterEach(() => fixture?.destroy());

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(GamePreview);
    fixture.componentRef.setInput('game', GAME);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('renders the game description, genres, platforms, and rating', async () => {
    const element = await render();

    expect(lookup.get).toHaveBeenCalledWith(GAME.id);
    expect(element.querySelector('h3')?.textContent).toContain(GAME.name);
    expect(element.textContent).toContain('An exciting test game.');
    expect(element.textContent).toContain('Action, Adventure');
    expect(Array.from(element.querySelectorAll('[aria-label="Platforms"] li')).map((item) => item.textContent?.trim()))
      .toEqual(['PC', 'Console']);
    expect(element.textContent).toContain('4.5');
    expect(element.textContent).toContain('90');
  });

  it('shows an unavailable message when the game lookup fails', async () => {
    lookup.get.mockReturnValue(throwError(() => new Error('lookup failed')));

    const element = await render();

    expect(element.textContent).toContain('Description unavailable.');
  });

  it('passes the game ID to GameActions and applies its favourite action to that game', async () => {
    loggedIn.set(true);
    user.set({ username: 'test-user', firstname: 'Test', lastname: 'User' });
    const element = await render();
    const actions = fixture.debugElement.query(By.directive(GameActions));
    const favouriteButton = element.querySelector<HTMLButtonElement>('button[aria-label="Add to favourites"]');

    expect(actions.componentInstance.gameId()).toBe(GAME.id);
    expect(favouriteButton).toBeTruthy();

    favouriteButton!.click();

    expect(session.updateUserFavourites).toHaveBeenCalledWith({
      name: FAVOURITES,
      game_ids: [GAME.id],
    });
  });
});
