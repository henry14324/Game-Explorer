import { Component, computed, effect, inject, signal } from '@angular/core';
import { RawgApiService} from '../../../../core/services/rawg-api.service';
import { HttpResponse } from '@angular/common/http';
import { GameCard } from '../../../../shared/game-card/game-card';
import { finalize } from 'rxjs';
import { SearchQuery } from '../../../../core/services/search-query';
import { RawgGame, RawgGamesResponse } from '../../../../core/models/game.model';

@Component({
  imports: [GameCard],
  selector: 'app-game-result-container',
  styleUrl: './game-result-container.css',
  templateUrl: './game-result-container.html',
})
export class GameResultContainer {
  private rawgApi = inject(RawgApiService);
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
  
  constructor(){
    effect(() => {
      let currentPage = this.page();

      this.fetchPage(currentPage);
    });
  }

  private fetchPage(pageNumber: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.rawgApi
      .searchGames(this.queryService.getQuery(), { page: pageNumber, pageSize: 10 })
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
