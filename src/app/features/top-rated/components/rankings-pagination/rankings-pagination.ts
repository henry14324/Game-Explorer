import { Component, computed, input, output } from '@angular/core';

type PageItem = number | 'ellipsis';


@Component({
  imports: [],
  selector: 'app-rankings-pagination',
  styleUrl: './rankings-pagination.css',
  templateUrl: './rankings-pagination.html',
})
export class RankingsPagination {
  readonly currentPage = input.required<number>();
  readonly totalPages = input.required<number>();

  // this shows the page number the user wants. The parent page decides what to do with it.
  readonly pageChange = output<number>();

  // this shows every page when there are 7 or fewer. Otherwise shows the first, the last, 
  // the current page and its neighbours, with an ellipsis  for each gap
  protected readonly pageItems = computed<PageItem[]>(() => {
    const total = this.totalPages();
    const current  = this.currentPage();

    if (total <= 7) {
      return Array.from({ length: total}, (_, i) => i + 1);
    }

    const pages = [...new Set([1, total, current - 1, current, current + 1])]
      .filter((p) => p >= 1 && p <= total)
      .sort((a, b) => a - b);


    const items: PageItem[] = [];
    pages.forEach((page, i) => {
      if (i > 0 && page - pages[i - 1] > 1) {
        items.push('ellipsis');
      }
      items.push(page);
    });
    return items;
  });

  protected goTo(page: number): void {
    if (page < 1 || page > this.totalPages() || page === this.currentPage()) {
      return;
    }
    this.pageChange.emit(page);
  }

}
