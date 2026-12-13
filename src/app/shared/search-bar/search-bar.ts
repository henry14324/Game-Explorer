import { Component, inject, output, signal } from '@angular/core';
import { SearchQuery } from '../../core/services/search-query';
import { Router } from '@angular/router';

@Component({
  imports: [],
  selector: 'app-search-bar',
  styleUrl: './search-bar.css',
  templateUrl: './search-bar.html',
})
export class SearchBar {
  readonly queryService = inject(SearchQuery);
  readonly router = inject(Router);

  // I need to change this for the nav bar
  // this lets a parent (like nav bar) react after a search, for ex to close a mobile search row
  readonly searched = output<void>();

  onSubmit(event: Event, rawValue: string): void {
    event.preventDefault();
    this.queryService.setQuery(rawValue.trim());
    void this.router.navigate(['/search-result']);
    this.searched.emit();  
  }
}
