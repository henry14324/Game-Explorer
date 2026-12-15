import { Component, computed, input, output } from '@angular/core';
import { RawgGenre } from '../../../../core/models/game.model';
import {
  PLATFORM_OPTIONS,
  TopRatedFilterState,
  TopRatedPeriod,
  periodOptionsFor,
} from '../../models/top-rated-query';

// this is presentational since it receives the current filters and only reports
// what the user changed. The page owns the state and makes the API request, so
// one change always means exactly one request, and this componet stays easy to test and reuse
@Component({
  imports: [],
  selector: 'app-top-rated-filters',
  styleUrl: './top-rated-filters.css',
  templateUrl: './top-rated-filters.html',
})
export class TopRatedFilters {
  readonly filters = input.required<TopRatedFilterState>();

  // this is every RAWG genre, loaded by the page, it is empty until the request finshes
  readonly genres  = input<RawgGenre[]>([]);

  // the release-date caveat, computed by the page from the selected period
  readonly note = input<string | null>(null);

  // Not named "change" or "reset" since those will collide with native DOM events
  readonly filtersChange = output<Partial<TopRatedFilterState>>();
  readonly resetFilters = output<void>();

  protected readonly platforms = PLATFORM_OPTIONS;

  // "New releases only" removes the long periods, so the list depends on scope.
  protected readonly periods = computed(() => periodOptionsFor(this.filters().scope));
  protected readonly newOnly = computed(() => this.filters().scope === 'new');

  protected onPeriod(value: string): void {
    this.filtersChange.emit({ period: value as TopRatedPeriod });
  }

  protected onGenre(value: string): void {
    this.filtersChange.emit({ genre: value });
  }
  protected onPlatform(value: string): void {
    this.filtersChange.emit({ platform: value });
  }
  protected onNewOnly(checked: boolean): void {
    this.filtersChange.emit({ scope: checked ? 'new' : 'all' });
  }
  protected onReset(): void {
    this.resetFilters.emit();
  }
}
