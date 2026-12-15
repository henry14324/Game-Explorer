import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RawgApiService} from '../../../../core/services/rawg-api.service';
import { HttpResponse } from '@angular/common/http';
import { GameCard } from '../../../../shared/game-card/game-card';
import { finalize } from 'rxjs';
import { SearchQuery } from '../../../../core/services/search-query';
import { RawgGame, RawgGamesResponse } from '../../../../core/models/game.model';
import { GameFilters } from '../../../../shared/game-filter/game-filter';
import { GameFilterValues } from '../../../../core/models/filter.model';

@Component({
  imports: [GameCard, GameFilters],
  selector: 'app-game-result-container',
  styleUrl: './game-result-container.css',
  templateUrl: './game-result-container.html',
})
export class GameResultContainer {
  private readonly rawgApi = inject(RawgApiService);
  readonly queryService = inject(SearchQuery);
  readonly lastResponse = signal<HttpResponse<RawgGamesResponse> | null>(null);
  readonly games = computed<RawgGame[]>(() => this.lastResponse()?.body?.results ?? []);

  readonly errorMessage = signal<string | null>(null);
  readonly page = signal(1);
  readonly loading = signal(false);

  readonly totalCount = computed<number>(() => this.lastResponse()?.body?.count ?? 0);
  readonly totalPages = computed<number>(() => Math.max(1, Math.ceil(this.totalCount() / 10)));
  readonly hasNextPage = computed<boolean>(() => {
    const body = this.lastResponse()?.body;
    if (!body) {
      return false;
    }
    return Boolean(body.next) || this.page() < this.totalPages();
  });

  readonly filters = signal<GameFilterValues>({
    releaseYear: '',
    genre: '',
    platformId: '',
  });

  readonly devId = input<number | undefined>(undefined);
  
  constructor(){
    effect(() => {
      let currentPage = this.page();
      let currentFilters = this.filters()

      this.fetchPage(currentPage, currentFilters, this.devId());
    });
  }

  nextPage(): void {
    if (this.hasNextPage() && !this.loading()) {
      this.page.update((p) => p + 1);
    }
  }

  previousPage(): void {
    if (this.page() > 1 && !this.loading()) {
      this.page.update((p) => p - 1);
    }
  }

  onFiltersChange(nextFilters: GameFilterValues): void {
    this.filters.set(nextFilters);
    this.page.set(1);
  }

  private buildDateRange(releaseYear: string): string | undefined {
    const trimmed = releaseYear.trim();
    if (!trimmed) {
      return undefined;
    }
    return `${trimmed}-01-01,${trimmed}-12-31`;
  }

  private fetchPage(pageNumber: number, filters: GameFilterValues, devId?: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    let query = '';
    if (devId === undefined) {//devId is used for dev details page
      query = this.queryService.queryString();
    }

    this.rawgApi
      .searchGames(query,
      { page: pageNumber, 
        pageSize: 10, 
        dates: this.buildDateRange(filters.releaseYear),
        genres: filters.genre,
        platforms: filters.platformId,
        developers: devId})
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.lastResponse.set(response);
        },
        error: () => {
          this.errorMessage.set('Could not load games from RAWG. Please try again.');
        },
      });
  }
}
