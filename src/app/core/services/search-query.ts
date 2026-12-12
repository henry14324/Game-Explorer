import { Service } from '@angular/core';

@Service()
export class SearchQuery {
    private queryString = "";

    setQuery(newQuery: string){
        this.queryString = newQuery.trim();
    }
    getQuery(){
        return this.queryString;
    }
}
