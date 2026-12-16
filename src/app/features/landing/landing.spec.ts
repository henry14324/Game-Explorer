import { ComponentFixture, TestBed } from '@angular/core/testing';
import { WritableSignal, signal } from '@angular/core';
import { Router, provideRouter } from '@angular/router';
import { NEVER, of, throwError } from 'rxjs';
import { vi } from 'vitest';
import { RawgGame } from '../../core/models/game.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { RawgApiService } from '../../core/services/rawg-api.service';
import { SearchQuery } from '../../core/services/search-query';
import { GameCollection, UserSessionService } from '../../core/services/user-session.service';
import { Landing } from './landing';
import { PAGE_SIZE } from '../top-rated/models/top-rated-query';

const page = (games: RawgGame[]) => {games};
const game = (id: number, name: string) =>
  ({ id, name, rating: 4.2, metacritic: null, released: '2026-12-10', background_image: null }) as unknown as RawgGame;

describe('Landing', () => {
  let fixture: ComponentFixture<Landing>;
  let el: HTMLElement;
  let api: { searchGamesRanked: ReturnType<typeof vi.fn> };
  let lookup: { get: ReturnType<typeof vi.fn> };
  let collections: WritableSignal<GameCollection[]>;
  let loggedIn: WritableSignal<boolean>;

  beforeEach(async () => {
    api = { searchGamesRanked: vi.fn().mockReturnValue(of(page([]))) };
    lookup = { get: vi.fn().mockImplementation((id: number) => of(game(id, `Saved ${id}`))) };
    collections = signal<GameCollection[]>([]);
    loggedIn = signal(false);

    await TestBed.configureTestingModule({
      imports: [Landing],
      providers: [
        provideRouter([]),
        { provide: RawgApiService, useValue: api },
        { provide: GameLookupService, useValue: lookup },
        {
          provide: UserSessionService,
          useValue: { getUserCollections: () => collections(), isLoggedIn: loggedIn.asReadonly() },
        },
      ],
    }).compileComponents();
  });

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(Landing);
    el = fixture.nativeElement;
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const carousels = () => Array.from(el.querySelectorAll('app-game-carousel')) as HTMLElement[];
  const cardTitles = (carousel: HTMLElement) =>
    Array.from(carousel.querySelectorAll('app-game-card h3')).map((h) => h.textContent?.trim());
  
  function submitSearch(text: string): void {
    el.querySelector<HTMLInputElement>('input[type="search"]')!.value = text;
    el.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
  }

  it('should create', async () => {
    await render();
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should show video banner, carousel headings and carousels linking to pages', async () => {
    await render();
    expect(el.querySelector('h1')?.textContent).toContain('Find something new');

    const headings = Array.from(el.querySelectorAll('h2')).map((h) => h.textContent?.trim())
    expect(headings).toEqual(['Top of the month', 'Your library', 'New releases']);

    const links = Array.from(el.querySelectorAll('h2 a')).map((a) => a.getAttribute('href'));
    expect(links).toEqual(['/top-rated?period=monthly', '/library', '/top-rated?view=new&period=weekly']);

  }) 

  it("requests for 'top of the month' and 'newest' games.", async () => {
    await render();
    const dates = expect.stringMatching(/^\d{4}-\d{2}-\d{2},\d{4}-\d{2}-\d{2}$/);

    expect(api.searchGamesRanked).toHaveBeenCalledTimes(2);
    expect(api.searchGamesRanked).toHaveBeenCalledWith('', expect.objectContaining({ ordering: '-added', pageSize: 12, dates },), {backfill: true, limit: 12});
    expect(api.searchGamesRanked).toHaveBeenCalledWith('', expect.objectContaining({ ordering: '-released', pageSize: 12, dates }), {backfill: true, limit: 12});
  });

  it('shows placeholders while the API is loading', async () => {
    api.searchGamesRanked.mockReturnValue(NEVER);
    await render();

    expect(el.querySelectorAll('app-game-card').length).toBe(0);
    expect(el.querySelectorAll('.animate-pulse').length).toBeGreaterThan(0);
  });

  it('shows an error in the API-backed carousels when the request fails', async () => {
    api.searchGamesRanked.mockReturnValue(throwError(() => new Error('network')));
    await render();

    const alerts = Array.from(el.querySelectorAll('[role="alert"]'));
    expect(alerts.length).toBe(2); // top of the week + new releases; the library carousel isn't API-backed
    expect(alerts[0].textContent).toContain('load games');
  });

  it('prompts logged-out users to log in from the library carousel', async () => {
    await render();
    expect(carousels()[1].textContent).toContain('Log in to start');
  });

  it('shows a hint to logged-in users to add games to their library', async () => {
    loggedIn.set(true);
    await render();
    expect(carousels()[1].textContent).toContain('will appear here');
  });

  it('lists saved games in the library carousel, newest first', async () => {
    loggedIn.set(true);
    collections.set([{ name: 'Played', game_ids: [1, 2] },{ name: 'Favourites', game_ids: [3, 4] }]);
    await render();

    expect(lookup.get).toHaveBeenCalledWith(1);
    expect(lookup.get).toHaveBeenCalledWith(2);
    expect(lookup.get).toHaveBeenCalledWith(3);
    expect(lookup.get).toHaveBeenCalledWith(4);
    expect(cardTitles(carousels()[1])).toEqual(['Saved 4', 'Saved 3', 'Saved 2', 'Saved 1']);
  });

  it('saves the query and goes to the results page when searching', async () => {
    await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    submitSearch('  zelda ');

    expect(TestBed.inject(SearchQuery).queryString()).toBe('zelda');
    expect(navigate).toHaveBeenCalledWith('/search-result');
  });

  it('does nothing when the search box is empty', async () => {
    await render();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);

    submitSearch('   ');

    expect(TestBed.inject(SearchQuery).queryString()).toBe('');
    expect(navigate).not.toHaveBeenCalled();
  });

});
