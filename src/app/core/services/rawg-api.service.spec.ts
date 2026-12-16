import { HttpResponse, provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { RawgDeveloperDetail, RawgDevelopersResponse } from '../models/developer.model';
import { RawgGame, RawgGamesResponse, RawgGenre } from '../models/game.model';
import { RawgGameDetail } from '../models/game-detail.model';
import { RawgApiService } from './rawg-api.service';

const BASE_URL = 'https://api.rawg.io/api';

describe('RawgApiService', () => {
  let service: RawgApiService;
  let httpMock: HttpTestingController;

  const game: RawgGame = {
    id: 7,
    name: 'The Legend of Zelda',
    slug: 'the-legend-of-zelda',
    released: '1986-02-21',
    rating: 4.5,
    ratings_count: 100,
    metacritic: 90,
    background_image: null,
  };
  const gamesResponse: RawgGamesResponse = {
    count: 1,
    next: null,
    previous: null,
    results: [game],
  };
  const developer: RawgDeveloperDetail = {
    id: 42,
    name: 'Nintendo',
    slug: 'nintendo',
    games_count: 12,
    image_background: null,
    description_raw: 'A creative studio.',
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        RawgApiService,
      ],
    });

    service = TestBed.inject(RawgApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('gets games using the default page size', () => {
    let response: unknown;
    service.getGames().subscribe((value) => (response = value));

    const request = httpMock.expectOne(
      (candidate) => candidate.url === `${BASE_URL}/games`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page_size')).toBe('3');
    request.flush(gamesResponse);

    expect(response).toEqual(gamesResponse);
  });

  it('searches games with trimmed query and all supported options', () => {
    let response: HttpResponse<RawgGamesResponse> | undefined;
    service
      .searchGames('  Zelda  ', {
        page: 2,
        pageSize: 15,
        searchPrecise: false,
        searchExact: true,
        dates: '1986-01-01,1986-12-31',
        genres: 'adventure',
        platforms: '4',
        parentPlatforms: '1,2',
        developers: 42,
        ordering: '-rating',
        excludeAdditions: false,
      })
      .subscribe((value) => (response = value));

    const request = httpMock.expectOne(
      (candidate) => candidate.url === `${BASE_URL}/games`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('search')).toBe('Zelda');
    expect(request.request.params.get('page')).toBe('2');
    expect(request.request.params.get('page_size')).toBe('15');
    expect(request.request.params.get('search_precise')).toBe('false');
    expect(request.request.params.get('search_exact')).toBe('true');
    expect(request.request.params.get('dates')).toBe('1986-01-01,1986-12-31');
    expect(request.request.params.get('genres')).toBe('adventure');
    expect(request.request.params.get('platforms')).toBe('4');
    expect(request.request.params.get('parent_platforms')).toBe('1,2');
    expect(request.request.params.get('developers')).toBe('42');
    expect(request.request.params.get('ordering')).toBe('-rating');
    expect(request.request.params.get('exclude_additions')).toBe('false');
    request.flush(gamesResponse);

    expect(response?.body).toEqual(gamesResponse);
  });

  it('searches developers with trimmed query and pagination options', () => {
    const responseBody: RawgDevelopersResponse = {
      count: 1,
      next: null,
      previous: null,
      results: [developer],
    };
    let response: HttpResponse<RawgDevelopersResponse> | undefined;
    service.searchDevelopers('  Nintendo  ', { page: 3, pageSize: 10 })
      .subscribe((value) => (response = value));

    const request = httpMock.expectOne(
      (candidate) => candidate.url === `${BASE_URL}/developers`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('search')).toBe('Nintendo');
    expect(request.request.params.get('page')).toBe('3');
    expect(request.request.params.get('page_size')).toBe('10');
    request.flush(responseBody);

    expect(response?.body).toEqual(responseBody);
  });

  it('gets game details by ID', () => {
    const details: RawgGameDetail = {
      ...game,
      description_raw: 'Explore a vast kingdom.',
      description: '',
      website: '',
      playtime: 12,
      background_image_additional: null,
      genres: [],
      platforms: [],
      developers: [],
      publishers: [],
    };
    let response: HttpResponse<RawgGameDetail> | undefined;
    service.getGameDetails(7).subscribe((value) => (response = value));

    const request = httpMock.expectOne(`${BASE_URL}/games/7`);
    expect(request.request.method).toBe('GET');
    request.flush(details);

    expect(response?.body).toEqual(details);
  });

  it('gets developer details by ID', () => {
    let response: HttpResponse<RawgDeveloperDetail> | undefined;
    service.getDeveloperDetails('42').subscribe((value) => (response = value));

    const request = httpMock.expectOne(`${BASE_URL}/developers/42`);
    expect(request.request.method).toBe('GET');
    request.flush(developer);

    expect(response?.body).toEqual(developer);
  });

  it('loads and caches genres in alphabetical order', () => {
    const genres: RawgGenre[] = [
      { id: 2, name: 'RPG', slug: 'rpg' },
      { id: 1, name: 'Action', slug: 'action' },
    ];
    let firstResult: RawgGenre[] | undefined;
    let secondResult: RawgGenre[] | undefined;
    service.getGenres().subscribe((value) => (firstResult = value));
    service.getGenres().subscribe((value) => (secondResult = value));

    const request = httpMock.expectOne(
      (candidate) => candidate.url === `${BASE_URL}/genres`,
    );
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('page_size')).toBe('40');
    request.flush({ count: 2, next: null, previous: null, results: genres });

    const sorted = [genres[1], genres[0]];
    expect(firstResult).toEqual(sorted);
    expect(secondResult).toEqual(sorted);

    let replayedResult: RawgGenre[] | undefined;
    service.getGenres().subscribe((value) => (replayedResult = value));
    expect(replayedResult).toEqual(sorted);
    httpMock.expectNone(
      (candidate) => candidate.url === `${BASE_URL}/genres`,
    );
  });

  it('fetches and ranks a multi-page game pool', () => {
    const secondGame: RawgGame = {
      ...game,
      id: 8,
      name: 'The Legend of Zelda: The Adventure',
      slug: 'zelda-adventure',
      rating: 4,
      ratings_count: 50,
    };
    let results: RawgGame[] | undefined;
    service.searchGamesRanked(
      'Zelda',
      { genres: 'adventure' },
      { poolPages: 2, sort: false },
    ).subscribe((value) => (results = value));

    const firstPage = httpMock.expectOne(
      (request) => request.url === `${BASE_URL}/games`
        && request.params.get('page') === '1',
    );
    expect(firstPage.request.params.get('page_size')).toBe('40');
    expect(firstPage.request.params.get('search')).toBe('Zelda');
    expect(firstPage.request.params.get('genres')).toBe('adventure');
    firstPage.flush({
      count: 41,
      next: `${BASE_URL}/games?page=2`,
      previous: null,
      results: [game],
    });

    const secondPage = httpMock.expectOne(
      (request) => request.url === `${BASE_URL}/games`
        && request.params.get('page') === '2',
    );
    expect(secondPage.request.params.get('page_size')).toBe('40');
    secondPage.flush({
      count: 41,
      next: null,
      previous: `${BASE_URL}/games?page=1`,
      results: [secondGame],
    });

    expect(results).toEqual([game, secondGame]);
  });
});
