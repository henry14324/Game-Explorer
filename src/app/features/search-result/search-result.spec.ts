import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RawgDeveloper, RawgDevelopersResponse } from '../../core/models/developer.model';
import { RawgGame, RawgGamesResponse } from '../../core/models/game.model';
import { RawgApiService } from '../../core/services/rawg-api.service';
import { SearchQuery } from '../../core/services/search-query';
import { UserSessionService } from '../../core/services/user-session.service';
import { SearchResult } from './search-result';

describe('SearchResult', () => {
  let component: SearchResult;
  let fixture: ComponentFixture<SearchResult>;
  const queryService = { queryString: signal('zelda') };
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
  const developer: RawgDeveloper = {
    id: 42,
    name: 'Nintendo',
    slug: 'nintendo',
    games_count: 12,
    image_background: null,
  };
  const gamesResponse = new HttpResponse<RawgGamesResponse>({
    body: { count: 11, next: 'next-page', previous: null, results: [game] },
  });
  const developersResponse = new HttpResponse<RawgDevelopersResponse>({
    body: { count: 1, next: null, previous: null, results: [developer] },
  });
  const rawgApi = {
    searchGames: vi.fn(() => of(gamesResponse)),
    searchDevelopers: vi.fn(() => of(developersResponse)),
  };

  beforeEach(async () => {
    queryService.queryString.set('zelda');
    rawgApi.searchGames.mockClear();
    rawgApi.searchDevelopers.mockClear();

    await TestBed.configureTestingModule({
      imports: [SearchResult],
      providers: [
        provideRouter([]),
        { provide: SearchQuery, useValue: queryService },
        { provide: RawgApiService, useValue: rawgApi },
        {
          provide: UserSessionService,
          useValue: {
            isLoggedIn: () => false,
            getUserFavourites: () => ({ name: 'Favourites', game_ids: [] }),
            getUserCollections: () => [],
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchResult);
    component = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('renders game and developer results together', () => {
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent ?? '';

    expect(component).toBeTruthy();
    expect(text).toContain('Search results for "zelda"');
    expect(text).toContain('Games');
    expect(text).toContain('Developers');
    expect(text).toContain('The Legend of Zelda');
    expect(text).toContain('Nintendo');
    expect(element.querySelector('app-game-card a')?.getAttribute('href')).toBe('/game/7');
    expect(element.querySelector('app-dev-card a')?.getAttribute('href')).toBe('/developer/42');
    expect(rawgApi.searchGames).toHaveBeenCalledWith(
      'zelda',
      expect.objectContaining({ page: 1, pageSize: 10 }),
    );
    expect(rawgApi.searchDevelopers).toHaveBeenCalledWith('zelda', {
      page: 1,
      pageSize: 10,
    });
  });

});
