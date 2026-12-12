import { Service, signal } from '@angular/core';

@Service()
export class SearchQuery {
    queryString = signal("");

    setQuery(newQuery: string){
        this.queryString.set(newQuery.trim());
    }
}
