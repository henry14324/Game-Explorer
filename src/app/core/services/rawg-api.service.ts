import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { RAWG_CONFIG } from '../config/api.config';
import { RawgGamesResponse, SearchGamesOptions } from '../models/game.model';
import { RawgDevelopersResponse, SearchDevelopersOptions } from '../../features/search-result/models/developer.model';

@Service()
export class RawgApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = RAWG_CONFIG.baseUrl;

  //for a simple test
  getGames(pageSize = 3): Observable<unknown> {
    const params = new HttpParams().set('page_size', pageSize);
    return this.http.get(`${this.baseUrl}/games`, { params });
  }

  searchGames(query: string, options: SearchGamesOptions = {},): Observable<HttpResponse<RawgGamesResponse>> {
    let params = new HttpParams()
      .set('search', query.trim());

    if (options.page !== undefined) {
      params = params.set('page', options.page.toString());
    }
    if (options.pageSize !== undefined) {
      params = params.set('page_size', options.pageSize.toString());
    }
    if (options.searchPrecise !== undefined) {
      params = params.set('search_precise', String(options.searchPrecise));
    }
    if (options.searchExact !== undefined) {
      params = params.set('search_exact', String(options.searchExact));
    }
    if (options.dates) {
      params = params.set('dates', options.dates);
    }
    if (options.genres) {
      params = params.set('genres', options.genres);
    }
    if (options.platforms) {
      params = params.set('platforms', options.platforms);
    }

    return this.http.get<RawgGamesResponse>(`${this.baseUrl}/games`, {
      params,
      observe: 'response',
    });
  }

  searchDevelopers(
    query: string,
    options: SearchDevelopersOptions = {},
  ): Observable<HttpResponse<RawgDevelopersResponse>> {
    let params = new HttpParams()
      .set('search', query.trim());

    if (options.page !== undefined) {
      params = params.set('page', options.page.toString());
    }
    if (options.pageSize !== undefined) {
      params = params.set('page_size', options.pageSize.toString());
    }

    return this.http.get<RawgDevelopersResponse>(`${this.baseUrl}/developers`, {
      params,
      observe: 'response',
    });
  }
}