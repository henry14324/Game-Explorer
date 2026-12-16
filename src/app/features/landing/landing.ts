import { Component, Signal, computed, inject } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { RawgGame, SearchGamesOptions } from '../../core/models/game.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { RawgApiService } from '../../core/services/rawg-api.service';
import { SearchQuery } from '../../core/services/search-query';
import { UserSessionService } from '../../core/services/user-session.service';
import { GameCarousel, Shelf } from '../../shared/game-carousel/game-carousel';

const SHELF_SIZE = 12;
const LIBRARY_SIZE = 10;
const LOADING: Shelf = { status: 'loading', games: [] };

//RAWG date filter, e.g. "2026-12-06,2026-12-13"
function dateRange(daysBack: number): string {
  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  const end = new Date();
  return `${fmt(new Date(end.getTime() - daysBack * 86_400_000))},${fmt(end)}`;
}

@Component({
  imports: [GameCarousel],
  selector: 'app-landing',
  templateUrl: './landing.html',
})
export class Landing {
  private readonly api = inject(RawgApiService);
  private readonly lookup = inject(GameLookupService);
  private readonly router = inject(Router);
  private readonly searchQuery = inject(SearchQuery);
  protected readonly session = inject(UserSessionService);

  protected readonly topMonth = this.fromApi({ dates: dateRange(30), ordering: '-added' });
  protected readonly newReleases = this.fromApi({ dates: dateRange(30), ordering: '-released' });

  private readonly libraryIds = computed(() => {
    const ids = this.session.getUserCollections().flatMap((c) => c.game_ids); //all games, all collections
    return [...new Set(ids)].reverse().slice(0, LIBRARY_SIZE);
  });

  protected readonly library = toSignal(
    toObservable(this.libraryIds).pipe(
      switchMap((ids) =>
        ids.length === 0
          ? of<Shelf>({ status: 'ready', games: [] })
          : forkJoin(ids.map((id) => this.lookup.get(id).pipe(catchError(() => of(null))))).pipe(
              map((list): Shelf => ({
                status: 'ready',
                // game details include every field the card reads
                games: list.filter((g) => g !== null) as unknown as RawgGame[],
              })),
            ),
      ),
    ),
    { initialValue: LOADING },
  );

  protected readonly libraryEmpty = computed(() =>
    this.session.isLoggedIn()
      ? 'Games you favourite or add to a collection will appear here.'
      : 'Log in to start building your library.',
  );

  protected search(event: Event, query: string): void {
    event.preventDefault();
    const q = query.trim();
    if (!q) return;
    this.searchQuery.setQuery(q);
    this.router.navigateByUrl('/search-result');
  }

  private fromApi(options: SearchGamesOptions): Signal<Shelf> {
    return toSignal(
      this.api.searchGamesRanked('', { ...options, pageSize: SHELF_SIZE }, {limit: SHELF_SIZE, backfill: false}).pipe(
        map((res): Shelf => ({ status: 'ready', games: res ?? [] })),
        catchError(() => of<Shelf>({ status: 'error', games: [] })),
      ),
      { initialValue: LOADING },
    );
  }
}
