// this is the class for the top-rated page, it owns the filter state, makes the one RAWG request and hands the mapped games to the child components
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, filter, forkJoin, from, map, mergeMap, Observable, of, startWith, switchMap } from 'rxjs';
import { RawgGame, RawgGenre, SearchGamesOptions } from '../../../../core/models/game.model';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { GameRankCard } from '../../components/game-rank-card/game-rank-card';
import { GotyBanner } from '../../components/goty-banner/goty-banner';
import { RankingsPagination } from '../../components/rankings-pagination/rankings-pagination';
import { TopRatedFilters } from '../../components/top-rated-filters/top-rated-filters';
import { RankedGame, toRankedGame } from '../../models/ranked-game';
import {
  DEFAULT_FILTERS,
  MAX_RANKED,
  PAGE_SIZE,
  RANKING_NOTE,
  TopRatedFilterState,
  normalizeFilters,
  periodNote,
  toSearchOptions,
} from '../../models/top-rated-query';
import { filtersFromQuery, filtersToQuery } from '../../models/top-rated-url';

// one union rather then three boolean (isLoading, hasError, data) so the page can never be in a contradictory state like "loading and failed"
type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; ranked: RawgGame[] };

const LOADING: PageState = { status: 'loading' };

// how many game detail requests (for the descriptions) can be in flight at once
const DESCRIPTION_CONCURRENCY = 4;

function friendlyError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Could not reach the game service. Check your connection and try again.';
    if (err.status === 401 || err.status === 403) return 'The game service rejected our request. The API key may be missing or invalid.';
    if (err.status === 429) return 'Too many requests were sent to the game service. Wait a moment and try again.';
    if (err.status >= 500) return 'The game service is having problems right now. Please try again shortly.';
  }
  return 'Something went wrong while loading the rankings. Please try again.';
}


@Component({
  imports: [TopRatedFilters, GotyBanner, GameRankCard, RankingsPagination],
  selector: 'app-top-rated-page',
  styleUrl: './top-rated-page.css',
  templateUrl: './top-rated-page.html',
})
export class TopRatedPage {
 private readonly rawg = inject(RawgApiService);
 private readonly route = inject(ActivatedRoute); 
 private readonly router = inject(Router);

  // Genres for the filter dropdown. If this request fails we fall back to an
  // empty list. The filter still works with "All genres", and the rankings
  // themselves should never be blocked by a dropdown that could not load
  protected readonly genres  = toSignal(
    this.rawg.getGenres().pipe(catchError(() => of<RawgGenre[]>([]))),
    { initialValue: [] as RawgGenre[] },
  );

  // The filters are read from the URL, the URL is the single source of truth.
  // The dropdowns and the nav links never set this directly, they change the
  // URL (see updateUrl below) and this signal follows. That way the page, the
  // address bar, the back button and shared links can never disagree.
  // queryParamMap emits right away on subscribe, so requireSync is safe, and it
  // also means opening /top-rated?genre=action fetches the right games on the very first request.
  protected readonly filters = toSignal(
    this.route.queryParamMap.pipe(map(filtersFromQuery)),
    { requireSync: true },
  );
  protected readonly currentPage = signal(1);

  // bumping this re-runs the request with identical filters (the Try again button)
  private readonly attempt = signal(0);

  // this everything the request depends on in one value. toObervable then 
  // switchMap cancels the in-flight request when filters change quickly, so an
  // old slow respone can never overwrite a newer one
  private readonly request = computed(() => ({
    options: toSearchOptions(this.filters()), 
    attempt: this.attempt(),
  })); 

  protected readonly state = toSignal(
    toObservable(this.request).pipe(
      switchMap(({ options }) =>
        // searchGamesRanked gets the candidate games and orders them by the weighted score,
        // so a 5.0 from a handful of ratings can not beat a 4.6 from thousands
        this.rawg.searchGamesRanked('', options, { limit: MAX_RANKED }).pipe(
          map((ranked): PageState => ({ status: 'ready', ranked })),
          catchError((err) => of<PageState>({ status: 'error', message: friendlyError(err) })),
          startWith(LOADING), // shows the skeleton the moment a request starts
        ),
      ),
    ),
    { initialValue: LOADING },
  );

  protected readonly skeletonRows = [1, 2, 3];
  protected readonly note = computed(() =>
    [RANKING_NOTE, periodNote(this.filters())].filter(Boolean).join(' '),
  );

  // Rank of the first game on this page, so page 2 starts at 11 and not back at 1
  protected readonly startRank = computed(() => (this.currentPage() - 1) * PAGE_SIZE + 1);

  // The list response has no descr., only the game details do, so tje descriptions are
  // fetched for the games on screen and cached by id, which means going back to a page
  // that was already seen costs no requests. A game whose request failed is cached as null,
  // it card then simply shows no descr.
  private readonly descriptions = signal<ReadonlyMap<number, string | null>>(new Map());

  // the ids of the games on the current page
  private readonly pageGameIds = computed<number[]>(() => {
    const s = this.state();
    if (s.status !== 'ready') return [];
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    return s.ranked.slice(start, start + PAGE_SIZE).map((g) => g.id);
  });

  // the componets never see the raw API shape, only RankedGame
  protected readonly visibleGames = computed<RankedGame[]>(() => {
    const s = this.state();
    if (s.status !== 'ready') return [];
    const start = (this.currentPage() - 1) * PAGE_SIZE;
    const descriptions = this.descriptions();
    return s.ranked
      .slice(start, start + PAGE_SIZE)
      .map((g) => toRankedGame(g, descriptions.get(g.id) ?? null));
  });

  // only the top MAX_RANKED are ever offered, see the note in top-rated-qurey.ts
  protected readonly totalPages = computed(() => {
    const s = this.state();
    return s.status === 'ready' ? Math.max(1, Math.ceil(s.ranked.length / PAGE_SIZE)) : 1;
  });

  // goty banner, the rank 1 game of a picked calendar year. It only shows for a year that is already over
  // (the current year is still being played, so it has no winner yet), and it only makes sense for the
  // overall winner, so it hides on later pages, for a single month and when a genre or platfrom filter is on.
  // The rolling "Past year" view never gets one, since it is not a calendar year.
  protected readonly gotyGame = computed<RankedGame | null>(() => {
    const f = this.filters();
    const games = this.visibleGames();
    const finishedYear = f.period === 'calendar-year' && !f.month && Number(f.year) < new Date().getFullYear();
    const eligible = finishedYear && this.currentPage() === 1 && !f.genre && !f.platform;
    return eligible && games.length > 0 ? games[0] : null;
  });


  // the year in the banner title, only for a picked year (the rolling past year has no single year)
  protected readonly gotyYear = computed<number | null>(() => {
    const f = this.filters();
    return f.period === 'calendar-year' ? Number(f.year) : null;
  });

  constructor() {
    // Any change to the URL filters (a dropdown, a nav link, the back button)
    // goes back to page 1, otherwise page 7 of one filter may not exist under the next one.
    this.route.queryParamMap
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.currentPage.set(1));

    // Loads the descriptions of the games on the current page that are not cached yet.
    // switchMap drops the unfinished requests when the page changes, and mergeMap with a
    // limit keeps it to a few requests at a time, each description shows up as soon as it arrives.
    toObservable(this.pageGameIds)
      .pipe(
        map((ids) => ids.filter((id) => !this.descriptions().has(id))),
        filter((ids) => ids.length > 0),
        switchMap((ids) =>
          from(ids).pipe(
            mergeMap(
              (id) =>
                this.rawg.getGameDetails(id).pipe(
                  map((res) => [id, res.body?.description_raw?.trim() || null] as const),
                  catchError(() => of([id, null] as const)),
                ),
              DESCRIPTION_CONCURRENCY,
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(([id, text]) => this.descriptions.update((prev) => new Map(prev).set(id, text)));
  }

  // // Fetches the candidate pool: page 1 first, then the remaining pages only if
  // // the filters really have that many games. Asking for a page past the end
  // // makes RAWG answer 404, which would fail the whole page for a small window
  // // like "Past week", so we read the total count from page 1 before asking.
  // private fetchPool(options: SearchGamesOptions): Observable<RawgGame[]> {
  //   const page = (n: number) => this.rawg.searchGames('', { ...options, page: n, pageSize: POOL_PAGE_SIZE });

  //   return page(1).pipe(
  //     switchMap((first) => {
  //       const firstGames = first.body?.results ?? [];
  //       const total = first.body?.count ?? 0;
  //       const pages = Math.min(POOL_PAGES, Math.ceil(total / POOL_PAGE_SIZE));
  //       if (pages <= 1) return of(firstGames);

  //       const rest = Array.from({ length: pages - 1 }, (_, i) => page(i + 2));
  //       return forkJoin(rest).pipe(
  //         map((responses) => [...firstGames, ...responses.flatMap((r) => r.body?.results ?? [])]),
  //       );
  //     }),
  //   );
  // }

  // Writes the filters into the URL, staying on the same route with new qurey 
  // params means the browser history gets an entry per change, so the back
  // button steps through the filters. The filters signal above then follows the URL.
  private updateUrl(next: TopRatedFilterState): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: filtersToQuery(next) });
  }

  // normalizeFilters keeps the combo valid before it reaches the URL
  protected onFiltersChange(patch: Partial<TopRatedFilterState>): void {
    this.updateUrl(normalizeFilters({ ...this.filters(), ...patch }));
  }

  protected onPageChange(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);

    // now the list is long, so we send the user back to the top when they change pages.
    window.scroll({ top: 0, behavior: 'smooth' });
  }

  protected retry(): void {
    this.attempt.update((n) => n + 1);
  }

  // the default filters are an empty query string, so this goes back to plain /top-rated
  protected reset(): void {
    this.updateUrl(DEFAULT_FILTERS);
  }
}
