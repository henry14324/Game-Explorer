
import { HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Component, input, output } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { ActivatedRoute, ParamMap, Router, convertToParamMap } from '@angular/router';
import { BehaviorSubject, Observable, Subject, of, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { RawgGame, RawgGenre } from '../../../../core/models/game.model';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { GameRankCard } from '../../components/game-rank-card/game-rank-card';
import { GotyBanner } from '../../components/goty-banner/goty-banner';
import { RankingsPagination } from '../../components/rankings-pagination/rankings-pagination';
import { TopRatedFilters } from '../../components/top-rated-filters/top-rated-filters';
import { RankedGame } from '../../models/ranked-game';
import {
  DEFAULT_FILTERS,
  MAX_RANKED,
  RANKING_NOTE,
  TopRatedFilterState,
  periodNote,
} from '../../models/top-rated-query';
import { TopRatedPage } from './top-rated-page';

// these are stubs for the four child components. 
// The page spec only checks what the page passes down and what it does with the events coming back, 
// the children have their own specs. The stubs also keep RouterLink and GameActions out of here.  

@Component({ selector: 'app-top-rated-filters', template: '' })
class FiltersStub {
  readonly filters = input.required<TopRatedFilterState>();
  readonly genres = input<RawgGenre[]>([]);
  readonly note = input<string | null>(null);
  readonly filtersChange = output<Partial<TopRatedFilterState>>();
  readonly resetFilters = output<void>();
}

@Component({ selector: 'app-goty-banner', template: '' })
class GotyStub {
  readonly game = input.required<RankedGame>();
  readonly year = input<number | null>(null);
}

@Component({ selector: 'app-game-rank-card', template: '' })
class CardStub {
  readonly game = input.required<RankedGame>();
  readonly rank = input.required<number>();
}

@Component({ selector: 'app-rankings-pagination', template: '' })
class PaginationStub {
  readonly currentPage = input.required<number>();
  readonly totalPages = input.required<number>();
  readonly pageChange = output<number>();
}


// Test data
const GENRES = [
  { id: 4, name: 'Action', slug: 'action' },
  { id: 5, name: 'RPG', slug: 'role-playing-games-rpg' },
] as unknown as RawgGenre[];

function makeGames(count: number, prefix = 'Game'): RawgGame[] {
  return Array.from({ length: count }, (_, i) => ({
    id: i + 1,
    name: `${prefix} ${i + 1}`,
    background_image: null,
    released: '2020-01-01',
    rating: 4.5,
    ratings_count: 100,
    metacritic: null,
    genres: [],
    platforms: [],
    parent_platforms: [],
  })) as unknown as RawgGame[];
}


// what getGameDetails answers for one game (the description only lives on the details response)
const detailsResponse = (id: number, text: string | null = `Description ${id}`) =>
  of(new HttpResponse({ body: { id, description_raw: text } }));

const range = (from: number, to: number): number[] => Array.from({ length: to - from + 1 }, (_, i) => from + i);

describe('TopRatedPage', () => {
  let fixture: ComponentFixture<TopRatedPage>;
  let params$: BehaviorSubject<ParamMap>;
  let route: { queryParamMap: Observable<ParamMap> };
  let router: { navigate: ReturnType<typeof vi.fn> };
  let rawg: {
    getGenres: ReturnType<typeof vi.fn>;
    searchGamesRanked: ReturnType<typeof vi.fn>;
    getGameDetails: ReturnType<typeof vi.fn>;
  };
  let scrollSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    // Today is pinned to 2026-06-15, which decides which years are "finished" for the GOTY banner
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0));

    scrollSpy = vi.spyOn(window, 'scroll').mockImplementation(() => undefined);

    params$ = new BehaviorSubject<ParamMap>(convertToParamMap({}));
    route = { queryParamMap: params$.asObservable() };
    router = { navigate: vi.fn().mockResolvedValue(true) };
    rawg = {
      getGenres: vi.fn().mockReturnValue(of(GENRES)),
      searchGamesRanked: vi.fn().mockReturnValue(of(makeGames(25))),
      getGameDetails: vi.fn().mockImplementation((id: number) => detailsResponse(id)),
    };

    await TestBed.configureTestingModule({
      imports: [TopRatedPage],
      providers: [
        { provide: RawgApiService, useValue: rawg },
        { provide: ActivatedRoute, useValue: route },
        { provide: Router, useValue: router },
      ],
    })
      .overrideComponent(TopRatedPage, {
        set: { imports: [FiltersStub, GotyStub, CardStub, PaginationStub] },
      })
      .compileComponents();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // helpers 
  function create(query: Record<string, string> = {}): void {
    params$.next(convertToParamMap(query));
    fixture = TestBed.createComponent(TopRatedPage);
  }

  // This detectd and let's async work settle a few times. The page chains effects (request, then page ids,
  // then descriptions), so one pass is not always enough to reach the final DOM.
  async function render(): Promise<void> {
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
    }
    fixture.detectChanges();
  }

  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const cards = (): CardStub[] =>
    fixture.debugElement.queryAll(By.directive(CardStub)).map((d) => d.componentInstance as CardStub);
  const titles = (): string[] => cards().map((c) => c.game().title);
  const ranks = (): number[] => cards().map((c) => c.rank());
  const descriptions = (): (string | null)[] => cards().map((c) => c.game().description);
  const filtersCmp = (): FiltersStub =>
    fixture.debugElement.query(By.directive(FiltersStub)).componentInstance as FiltersStub;
  const paginationCmp = (): PaginationStub | undefined =>
    fixture.debugElement.query(By.directive(PaginationStub))?.componentInstance as PaginationStub | undefined;
  const gotyCmp = (): GotyStub | undefined =>
    fixture.debugElement.query(By.directive(GotyStub))?.componentInstance as GotyStub | undefined;
  const buttonWithText = (text: string): HTMLButtonElement | undefined =>
    Array.from(el().querySelectorAll('button')).find((b) => b.textContent?.trim() === text);
  const detailIdsRequested = (): number[] => rawg.getGameDetails.mock.calls.map((call) => call[0] as number);

  async function goToPage(page: number): Promise<void> {
    (paginationCmp() as PaginationStub).pageChange.emit(page);
    await render();
  }

  // loading
  describe('loading state', () => {
    beforeEach(async () => {
      rawg.searchGamesRanked.mockReturnValue(new Subject<RawgGame[]>());
      create();
      await render();
    });

    it('shows 3 skeleton rows while the request is pending', () => {
      expect(el().querySelectorAll('[role="status"] li')).toHaveLength(3);
    });

    it('shows no cards, no pagination, no error and no empty message', () => {
      expect(cards()).toHaveLength(0);
      expect(paginationCmp()).toBeUndefined();
      expect(el().querySelector('[role="alert"]')).toBeNull();
      expect(el().textContent).not.toContain('No games match these filters');
    });

    it('does not ask for any game details yet', () => {
      expect(rawg.getGameDetails).not.toHaveBeenCalled();
    });
  });

  // ready
  describe('ready state', () => {
    it('requests the ranked list once with the default options and the MAX_RANKED limit', async () => {
      create();
      await render();

      expect(rawg.searchGamesRanked).toHaveBeenCalledTimes(1);
      expect(rawg.searchGamesRanked).toHaveBeenCalledWith(
        '',
        { ordering: '-added', excludeAdditions: true },
        { limit: MAX_RANKED },
      );
    });

    it('hides the skeleton once the games arrive', async () => {
      create();
      await render();
      expect(el().querySelector('[role="status"]')).toBeNull();
    });

    it('shows the first 10 games with ranks 1 to 10', async () => {
      create();
      await render();

      expect(cards()).toHaveLength(10);
      expect(ranks()).toEqual(range(1, 10));
      expect(titles()[0]).toBe('Game 1');
      expect(titles()[9]).toBe('Game 10');
    });

    it('hands the cards the mapped RankedGame, not the raw RAWG shape', async () => {
      create();
      await render();

      expect(cards()[0].game()).toMatchObject({ id: 1, title: 'Game 1', ratingsCount: 100 });
    });

    it('gives the pagination the current page and the total page count', async () => {
      create();
      await render();

      expect(paginationCmp()?.currentPage()).toBe(1);
      expect(paginationCmp()?.totalPages()).toBe(3);
    });

    it('reports 1 page for a short list', async () => {
      rawg.searchGamesRanked.mockReturnValue(of(makeGames(4)));
      create();
      await render();

      expect(paginationCmp()?.totalPages()).toBe(1);
      expect(cards()).toHaveLength(4);
    });
  });

  // empty 
  describe('empty state', () => {
    beforeEach(async () => {
      rawg.searchGamesRanked.mockReturnValue(of([]));
      create();
      await render();
    });

    it('explains that nothing matched and hides the list and pagination', () => {
      expect(el().textContent).toContain('No games match these filters');
      expect(cards()).toHaveLength(0);
      expect(paginationCmp()).toBeUndefined();
    });

    it('resets the filters from the Reset filters button', () => {
      buttonWithText('Reset filters')?.click();

      expect(router.navigate).toHaveBeenCalledWith([], { relativeTo: route, queryParams: {} });
    });

    it('does not ask for any game details', () => {
      expect(rawg.getGameDetails).not.toHaveBeenCalled();
    });
  });

  //error
  describe('error state', () => {
    it.each([
      [0, 'Could not reach the game service'],
      [401, 'rejected our request'],
      [403, 'rejected our request'],
      [429, 'Too many requests'],
      [500, 'having problems'],
      [503, 'having problems'],
      [404, 'Something went wrong while loading the rankings'],
    ])('shows a friendly message for HTTP %i', async (status, expected) => {
      rawg.searchGamesRanked.mockReturnValue(throwError(() => new HttpErrorResponse({ status })));
      create();
      await render();

      const alert = el().querySelector('[role="alert"]');
      expect(alert?.textContent).toContain('We could not load the rankings');
      expect(alert?.textContent).toContain(expected);
      expect(cards()).toHaveLength(0);
    });

    it('shows the generic message for an error that is not an HTTP error', async () => {
      rawg.searchGamesRanked.mockReturnValue(throwError(() => new Error('boom')));
      create();
      await render();

      const alert = el().querySelector('[role="alert"]');
      expect(alert?.textContent).toContain('Something went wrong while loading the rankings');
      expect(alert?.textContent).not.toContain('boom');
    });

    it('retries with the same filters when Try again is clicked', async () => {
      rawg.searchGamesRanked
        .mockReturnValueOnce(throwError(() => new HttpErrorResponse({ status: 500 })))
        .mockReturnValueOnce(of(makeGames(3)));
      create({ genre: 'action' });
      await render();
      expect(el().querySelector('[role="alert"]')).not.toBeNull();

      buttonWithText('Try again')?.click();
      await render();

      expect(rawg.searchGamesRanked).toHaveBeenCalledTimes(2);
      expect(rawg.searchGamesRanked.mock.calls[1][1]).toEqual(rawg.searchGamesRanked.mock.calls[0][1]);
      expect(el().querySelector('[role="alert"]')).toBeNull();
      expect(cards()).toHaveLength(3);
    });
  });

  // paging 
  describe('paging', () => {
    beforeEach(async () => {
      create();
      await render();
    });

    it('shows the next 10 games with continuing ranks on page 2', async () => {
      await goToPage(2);

      expect(paginationCmp()?.currentPage()).toBe(2);
      expect(ranks()).toEqual(range(11, 20));
      expect(titles()[0]).toBe('Game 11');
    });

    it('shows the remaining games on the last page', async () => {
      await goToPage(3);

      expect(ranks()).toEqual(range(21, 25));
      expect(titles()).toEqual(['Game 21', 'Game 22', 'Game 23', 'Game 24', 'Game 25']);
    });

    it('scrolls back to the top on a page change', async () => {
      await goToPage(2);

      expect(scrollSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
    });

    it.each([0, -1, 4, 99])('ignores the out of range page %i', async (page) => {
      await goToPage(page);

      expect(paginationCmp()?.currentPage()).toBe(1);
      expect(ranks()).toEqual(range(1, 10));
      expect(scrollSpy).not.toHaveBeenCalled();
    });
  });

  // descriptions
  describe('descriptions', () => {
    it('asks for the details of the games on the current page only', async () => {
      create();
      await render();

      expect(detailIdsRequested()).toEqual(range(1, 10));
    });

    it('puts each description on its card', async () => {
      create();
      await render();

      expect(descriptions()).toEqual(range(1, 10).map((id) => `Description ${id}`));
    });

    it('loads the descriptions of the next page when the page changes', async () => {
      create();
      await render();

      await goToPage(2);

      expect(detailIdsRequested()).toEqual(range(1, 20));
      expect(descriptions()).toEqual(range(11, 20).map((id) => `Description ${id}`));
    });

    it('does not ask again for a page that was already seen', async () => {
      create();
      await render();
      await goToPage(2);
      expect(rawg.getGameDetails).toHaveBeenCalledTimes(20);

      await goToPage(1);

      expect(rawg.getGameDetails).toHaveBeenCalledTimes(20);
      expect(descriptions()).toEqual(range(1, 10).map((id) => `Description ${id}`));
    });

    it('keeps the cached descriptions when the filters change', async () => {
      create();
      await render();

      params$.next(convertToParamMap({ genre: 'action' }));
      await render();

      // the new list holds the same game ids, so nothing needs to be fetched again
      expect(rawg.getGameDetails).toHaveBeenCalledTimes(10);
      expect(descriptions()[0]).toBe('Description 1');
    });

    it('shows the cards right away and fills the descriptions in as they arrive', async () => {
      const pending: Subject<HttpResponse<unknown>>[] = [];
      rawg.getGameDetails.mockImplementation(() => {
        const subject = new Subject<HttpResponse<unknown>>();
        pending.push(subject);
        return subject;
      });
      create();
      await render();

      expect(cards()).toHaveLength(10);
      expect(descriptions()[0]).toBeNull();

      pending[0].next(new HttpResponse({ body: { id: 1, description_raw: 'Late arrival' } }));
      pending[0].complete();
      await render();

      expect(descriptions()[0]).toBe('Late arrival');
      expect(descriptions()[1]).toBeNull();
    });

    it('asks for at most 4 details at a time', async () => {
      const pending: Subject<HttpResponse<unknown>>[] = [];
      rawg.getGameDetails.mockImplementation(() => {
        const subject = new Subject<HttpResponse<unknown>>();
        pending.push(subject);
        return subject;
      });
      create();
      await render();
      expect(rawg.getGameDetails).toHaveBeenCalledTimes(4);

      pending[0].next(new HttpResponse({ body: { id: 1, description_raw: 'One' } }));
      pending[0].complete();
      await render();

      expect(rawg.getGameDetails).toHaveBeenCalledTimes(5);
    });

    it('leaves one card without a description when its details request fails, and keeps the rest', async () => {
      rawg.getGameDetails.mockImplementation((id: number) =>
        id === 2 ? throwError(() => new HttpErrorResponse({ status: 500 })) : detailsResponse(id),
      );
      create();
      await render();

      expect(el().querySelector('[role="alert"]')).toBeNull();
      expect(cards()).toHaveLength(10);
      expect(descriptions()[0]).toBe('Description 1');
      expect(descriptions()[1]).toBeNull();
      expect(descriptions()[2]).toBe('Description 3');
    });

    it('does not retry a failed details request when the page is shown again', async () => {
      rawg.getGameDetails.mockImplementation(() => throwError(() => new HttpErrorResponse({ status: 500 })));
      create();
      await render();
      await goToPage(2);

      await goToPage(1);

      expect(rawg.getGameDetails).toHaveBeenCalledTimes(20);
    });

    it('treats an empty description as no description', async () => {
      rawg.getGameDetails.mockImplementation((id: number) => detailsResponse(id, '   '));
      create();
      await render();

      expect(descriptions().every((d) => d === null)).toBe(true);
    });

    it('treats a details response without a body as no description', async () => {
      rawg.getGameDetails.mockImplementation(() => of(new HttpResponse({ body: null })));
      create();
      await render();

      expect(cards()).toHaveLength(10);
      expect(descriptions().every((d) => d === null)).toBe(true);
    });

    it('drops the unfinished requests of a page the user has already left', async () => {
      const pending: Subject<HttpResponse<unknown>>[] = [];
      rawg.getGameDetails.mockImplementation(() => {
        const subject = new Subject<HttpResponse<unknown>>();
        pending.push(subject);
        return subject;
      });
      create();
      await render();
      // 4 requests are in flight for page 1, the user moves on before they finish
      await goToPage(2);

      // a late answer for a game on page 1 should not break page 2
      pending[0].next(new HttpResponse({ body: { id: 1, description_raw: 'Too late' } }));
      await render();

      expect(ranks()).toEqual(range(11, 20));
      expect(cards()).toHaveLength(10);
    });

    it('does not ask for any details when the games fail to load', async () => {
      rawg.searchGamesRanked.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      create();
      await render();

      expect(rawg.getGameDetails).not.toHaveBeenCalled();
    });
  });

  // filters and the URL 
  describe('filters and the URL', () => {
    it('reads the filters from the URL on the very first request', async () => {
      create({ genre: 'action', platform: '2' });
      await render();

      expect(rawg.searchGamesRanked).toHaveBeenCalledTimes(1);
      expect(rawg.searchGamesRanked.mock.calls[0][1]).toMatchObject({
        genres: 'action',
        parentPlatforms: '2',
      });
      expect(filtersCmp().filters()).toMatchObject({ genre: 'action', platform: '2' });
    });

    it('sends the date window for a time based period', async () => {
      create({ period: 'weekly' });
      await render();

      expect(rawg.searchGamesRanked.mock.calls[0][1]).toMatchObject({ dates: '2026-06-08,2026-06-15' });
    });

    it('fetches again with the new filters when the URL changes', async () => {
      create();
      await render();

      params$.next(convertToParamMap({ genre: 'action' }));
      await render();

      expect(rawg.searchGamesRanked).toHaveBeenCalledTimes(2);
      expect(rawg.searchGamesRanked.mock.calls[1][1]).toMatchObject({ genres: 'action' });
      expect(filtersCmp().filters().genre).toBe('action');
    });

    it('goes back to page 1 when the URL filters change', async () => {
      create();
      await render();
      await goToPage(2);
      expect(ranks()[0]).toBe(11);

      params$.next(convertToParamMap({ genre: 'action' }));
      await render();

      expect(paginationCmp()?.currentPage()).toBe(1);
      expect(ranks()[0]).toBe(1);
    });

    it('ignores a slow old response once newer filters are in flight', async () => {
      const slow$ = new Subject<RawgGame[]>();
      rawg.searchGamesRanked.mockReturnValueOnce(slow$).mockReturnValueOnce(of(makeGames(2, 'New')));
      create();
      await render();

      params$.next(convertToParamMap({ genre: 'action' }));
      await render();
      slow$.next(makeGames(5, 'Old'));
      await render();

      expect(titles()).toEqual(['New 1', 'New 2']);
    });

    it('passes the ranking note to the filters, and adds the period note when there is one', async () => {
      create();
      await render();
      expect(filtersCmp().note()).toBe(RANKING_NOTE);

      params$.next(convertToParamMap({ period: 'weekly' }));
      await render();
      const weekly = periodNote({ ...DEFAULT_FILTERS, period: 'weekly' });
      expect(filtersCmp().note()).toBe(`${RANKING_NOTE} ${weekly}`);
    });

    it('writes a changed filter into the URL', async () => {
      create();
      await render();

      filtersCmp().filtersChange.emit({ genre: 'action' });

      expect(router.navigate).toHaveBeenCalledWith([], { relativeTo: route, queryParams: { genre: 'action' } });
    });

    it('normalizes the combination before it reaches the URL', async () => {
      create();
      await render();

      // "New releases only" cannot keep the all-time period, so it should land on weekly
      filtersCmp().filtersChange.emit({ scope: 'new' });

      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: route,
        queryParams: { view: 'new', period: 'weekly' },
      });
    });

    it('keeps the other filters when one of them changes', async () => {
      create({ genre: 'action' });
      await render();

      filtersCmp().filtersChange.emit({ platform: '2' });

      expect(router.navigate).toHaveBeenCalledWith([], {
        relativeTo: route,
        queryParams: { genre: 'action', platform: '2' },
      });
    });

    it('clears the URL when the filters are reset', async () => {
      create({ genre: 'action' });
      await render();

      filtersCmp().resetFilters.emit();

      expect(router.navigate).toHaveBeenCalledWith([], { relativeTo: route, queryParams: {} });
    });
  });

  // genres 
  describe('genres', () => {
    it('loads the genres and hands them to the filters', async () => {
      create();
      await render();

      expect(rawg.getGenres).toHaveBeenCalledTimes(1);
      expect(filtersCmp().genres()).toEqual(GENRES);
    });

    it('falls back to an empty list when the genres fail, and still shows the rankings', async () => {
      rawg.getGenres.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 500 })));
      create();
      await render();

      expect(filtersCmp().genres()).toEqual([]);
      expect(el().querySelector('[role="alert"]')).toBeNull();
      expect(cards()).toHaveLength(10);
    });
  });

  // Game of the Year banner 
  describe('Game of the Year banner', () => {
    it('shows the rank 1 game for a finished calendar year', async () => {
      create({ period: 'calendar-year', year: '2019' });
      await render();

      expect(gotyCmp()).toBeDefined();
      expect(gotyCmp()?.game().title).toBe('Game 1');
      expect(gotyCmp()?.year()).toBe(2019);
    });

    it('stays hidden for the current year because it has no winner yet', async () => {
      create({ period: 'calendar-year', year: '2026' });
      await render();

      expect(gotyCmp()).toBeUndefined();
    });

    it('stays hidden when a single month is picked', async () => {
      create({ period: 'calendar-year', year: '2019', month: '5' });
      await render();

      expect(gotyCmp()).toBeUndefined();
    });

    it('stays hidden when a genre filter is on', async () => {
      create({ period: 'calendar-year', year: '2019', genre: 'action' });
      await render();

      expect(gotyCmp()).toBeUndefined();
    });

    it('stays hidden when a platform filter is on', async () => {
      create({ period: 'calendar-year', year: '2019', platform: '2' });
      await render();

      expect(gotyCmp()).toBeUndefined();
    });

    it('stays hidden on later pages', async () => {
      create({ period: 'calendar-year', year: '2019' });
      await render();
      expect(gotyCmp()).toBeDefined();

      await goToPage(2);

      expect(gotyCmp()).toBeUndefined();
    });

    it('comes back on page 1', async () => {
      create({ period: 'calendar-year', year: '2019' });
      await render();
      await goToPage(2);

      await goToPage(1);

      expect(gotyCmp()).toBeDefined();
    });

    it.each([
      ['the rolling past year', { period: 'yearly' }],
      ['all time', {}],
      ['the past week', { period: 'weekly' }],
    ])('never shows for %s', async (_label, query) => {
      create(query);
      await render();

      expect(gotyCmp()).toBeUndefined();
    });

    it('stays hidden when the finished year has no games', async () => {
      rawg.searchGamesRanked.mockReturnValue(of([]));
      create({ period: 'calendar-year', year: '2019' });
      await render();

      expect(gotyCmp()).toBeUndefined();
    });
  });
});