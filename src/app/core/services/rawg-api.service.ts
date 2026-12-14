import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { RAWG_CONFIG } from '../config/api.config';
import { RawgGamesResponse, SearchGamesOptions } from '../models/game.model';
import { RawgDeveloperDetail, RawgDevelopersResponse, SearchDevelopersOptions } from '../models/developer.model';
import { RawgGameDetail } from '../models/game-detail.model';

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
    let params = new HttpParams();
    const search = query.trim();

    if (search) {
      params = params.set('search', search);
    }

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
    if (options.developers !== undefined && String(options.developers).trim() !== '') {
      params = params.set('developers', String(options.developers).trim());
    }
    if (options.ordering) {
      params = params.set('ordering', options.ordering);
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

  getGameDetails(id: number | string): Observable<HttpResponse<RawgGameDetail>> {
    return this.http.get<RawgGameDetail>(`${this.baseUrl}/games/${id}`, {
      observe: 'response',
    });
  }

  getDeveloperDetails(id: number | string): Observable<HttpResponse<RawgDeveloperDetail>> {
    return this.http.get<RawgDeveloperDetail>(`${this.baseUrl}/developers/${id}`, {
      observe: 'response',
    });
  }
}