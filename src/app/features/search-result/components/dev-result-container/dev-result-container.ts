import { Component, computed, effect, inject, signal } from '@angular/core';
import { RawgApiService} from '../../../../core/services/rawg-api.service';
import { SearchQuery } from '../../../../core/services/search-query';
import { HttpResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { DevCard } from '../dev-card/dev-card';
import { RawgDeveloper, RawgDevelopersResponse } from '../../../../core/models/developer.model';

@Component({
  imports: [DevCard],
  selector: 'app-dev-result-container',
  styleUrl: './dev-result-container.css',
  templateUrl: './dev-result-container.html',
})
export class DevResultContainer {
  private readonly rawgApi = inject(RawgApiService);
  readonly queryService = inject(SearchQuery)
  
  readonly page = signal(1);
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly lastResponse = signal<HttpResponse<RawgDevelopersResponse> | null>(null);

  readonly developers = computed<RawgDeveloper[]>(
    () => this.lastResponse()?.body?.results ?? [],
  );
  readonly totalCount = computed<number>(() => this.lastResponse()?.body?.count ?? 0);
  readonly totalPages = computed<number>(() =>
    Math.max(1, Math.ceil(this.totalCount() / 10)),
  );
  readonly hasNextPage = computed<boolean>(() => {
    const body = this.lastResponse()?.body;
    if (!body) {
      return false;
    }
    return Boolean(body.next) || this.page() < this.totalPages();
  });

  constructor() {
    effect(() => {
      let currentPage = this.page();
      this.fetchPage(currentPage);
    });
  }

  resetPage(): void {
    this.page.set(1);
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

  private fetchPage(pageNumber: number): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    this.rawgApi
      .searchDevelopers(this.queryService.queryString(), { page: pageNumber, pageSize: 10 })
      .pipe(finalize(() => this.loading.set(false)))
      .subscribe({
        next: (response) => {
          this.lastResponse.set(response);
        },
        error: () => {
          this.errorMessage.set('Could not load developers from RAWG. Please try again.');
        },
      });
  }
}
