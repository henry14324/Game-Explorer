import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { forkJoin, map, Observable, of, shareReplay, switchMap } from 'rxjs';
import { RAWG_CONFIG } from '../config/api.config';
import { RawgGame, RawgGamesResponse, RawgGenre, RawgGenresResponse, SearchGamesOptions } from '../models/game.model';
import { RawgDeveloperDetail, RawgDevelopersResponse, SearchDevelopersOptions } from '../models/developer.model';
import { RawgGameDetail } from '../models/game-detail.model';
import { POOL_PAGE_SIZE, rankByWeightedRating, RankOptions } from '../utils/weighted-rating';

@Service()
export class RawgApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = RAWG_CONFIG.baseUrl;

  // this is kept on the service so every page that needs genres shares one request
  private genres$?: Observable<RawgGenre[]>;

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

    // Written by Meetkumar-P
    // This is for the platfrom families for the top-rated pg
    if (options.parentPlatforms) {
      params = params.set('parent_platforms', options.parentPlatforms);
    }

    if (options.developers !== undefined && String(options.developers).trim() !== '') {
      params = params.set('developers', String(options.developers).trim());
    }
    if (options.ordering) {
      params = params.set('ordering', options.ordering);
    }

    // Written by mp
    // this is for hiding dlc and special editions so they do not duplicate the base game
    if (options.excludeAdditions !== undefined) {
      params = params.set('exclude_additions', String(options.excludeAdditions));
    }

    return this.http.get<RawgGamesResponse>(`${this.baseUrl}/games`, {
      params,
      observe: 'response',
    });
  }

  /**
   * Same filters as searchGames, but instead of one page it returns a ranked, filtered list of games.
   *
   * It fetches a pool of candidates (up to 3 pages of 40 = 120 games, set rank.poolPages for fewer),
   * then rankByWeightedRating filters out the games nobody rated and, unless rank.sort is false, orders the
   * rest by a weighted score so a 5.0 from 3 votes does not beat a 4.6 from thousands.
   *
   *   searchGamesRanked('', { genres: 'action' })                 best rated action games from the pool
   *   searchGamesRanked('mario', {}, { sort: false })             keep RAWG's relevance order, drop unrated games
   *   searchGamesRanked('', options, { limit: 12, poolPages: 1 }) a short list from one request
   *
   * The result is one flat list (no RAWG page numbers), so callers page through it themselves.
   * Which games end up in the pool depends on options.ordering, e.g. '-added' fills it with popular games.
   *
   * Page 1 is read first for the total count, because asking RAWG for a page past the end answers 404,
   * which would fail the whole request for a small result set.
   */
  searchGamesRanked(
    query: string,
    options: SearchGamesOptions = {},
    rank: RankOptions = {},
  ): Observable<RawgGame[]> {
    const maxPages = Math.min(Math.max(rank.poolPages ?? 3, 1), 3);
    const page = (n: number) => this.searchGames(query, { ...options, page: n, pageSize: POOL_PAGE_SIZE });

    return page(1).pipe(
      switchMap((first) => {
        const firstGames = first.body?.results ?? [];
        const total = first.body?.count ?? 0;
        const pages = Math.min(maxPages, Math.ceil(total / POOL_PAGE_SIZE));
        if (pages <= 1) return of(firstGames);

        const rest = Array.from({ length: pages - 1 }, (_, i) => page(i + 2));
        return forkJoin(rest).pipe(
          map((responses) => [...firstGames, ...responses.flatMap((r) => r.body?.results ?? [])]),
        );
      }),
      map((pool) => rankByWeightedRating(pool, rank)),
    );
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

  // THIS IS KEY
  // this get's every genre RAWG has, sorted by name, for filter dropdowns, 
  // it caches with shareReplay. Genres almost never chage, so one request per app session is enough, And 
  // in case of a failed request it does not caches, so the next subscriber simply tries again.
  getGenres(): Observable<RawgGenre[]> {
    this.genres$ ??= this.http
      // RAWG has fewer than 20 generes, so page_size 40 just guarantees one page.
      .get<RawgGenresResponse>(`${this.baseUrl}/genres`, { params: new HttpParams().set('page_size', 40) })
      .pipe(
        map((res) => [...res.results].sort((a, b) => a.name.localeCompare(b.name))),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
    return this.genres$;
  }
}