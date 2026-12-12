import { Component, inject } from '@angular/core';
import { GameResultContainer } from './components/game-result-container/game-result-container';
import { SearchQuery } from '../../core/services/search-query';
import { DevResultContainer } from './components/dev-result-container/dev-result-container';
import { SearchBar } from '../../shared/search-bar/search-bar';

@Component({
  imports: [GameResultContainer,DevResultContainer,SearchBar],
  selector: 'app-search-result',
  styleUrl: './search-result.css',
  templateUrl: './search-result.html',
})
export class SearchResult {
  readonly queryService = inject(SearchQuery);
  constructor(){
    this.queryService.setQuery("john");
  }
}
