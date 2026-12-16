import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RawgDeveloperDetail } from '../../../../core/models/developer.model';
import { RawgGamesResponse } from '../../../../core/models/game.model';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { SearchQuery } from '../../../../core/services/search-query';
import { UserSessionService } from '../../../../core/services/user-session.service';
import { DevDetail } from './dev-detail';

describe('DevDetail', () => {
  let component: DevDetail;
  let fixture: ComponentFixture<DevDetail>;
  const developer: RawgDeveloperDetail = {
    id: 42,
    name: 'Nintendo',
    slug: 'nintendo',
    games_count: 12,
    image_background: null,
    description_raw: '<p>A creative studio.</p>',
  };
  const game = {
    id: 7,
    name: 'The Legend of Zelda',
    slug: 'the-legend-of-zelda',
    released: '1986-02-21',
    rating: 4.5,
    ratings_count: 100,
    metacritic: 90,
    background_image: null,
  };
  const developerResponse = new HttpResponse<RawgDeveloperDetail>({ body: developer });
  const gamesResponse = new HttpResponse<RawgGamesResponse>({
    body: { count: 1, next: null, previous: null, results: [game] },
  });
  const rawgApi = {
    getDeveloperDetails: vi.fn(() => of(developerResponse)),
    searchGames: vi.fn(() => of(gamesResponse)),
  };
  const queryService = { queryString: signal('') };
  const session = {
    isLoggedIn: () => false,
    user: () => null,
    getUserFavourites: () => ({ name: 'Favourites', game_ids: [] }),
    getUserCollections: () => [],
  };

  beforeEach(async () => {
    queryService.queryString.set('');
    rawgApi.getDeveloperDetails.mockClear();
    rawgApi.searchGames.mockClear();

    await TestBed.configureTestingModule({
      imports: [DevDetail],
      providers: [
        provideRouter([]),
        { provide: RawgApiService, useValue: rawgApi },
        { provide: SearchQuery, useValue: queryService },
        { provide: UserSessionService, useValue: session },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DevDetail);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', '42');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads developer details and their games through the child components', () => {
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent ?? '';

    expect(rawgApi.getDeveloperDetails).toHaveBeenCalledWith(42);
    expect(rawgApi.searchGames).toHaveBeenCalledWith(
      '',
      expect.objectContaining({ page: 1, pageSize: 10, developers: 42 }),
    );
    expect(component.developerDetail()?.name).toBe('Nintendo');
    expect(text).toContain('A creative studio.');
    expect(text).toContain('Games by Nintendo');
    expect(text).toContain('The Legend of Zelda');
    expect(element.querySelector('app-dev-description')).not.toBeNull();
    expect(element.querySelector('app-game-result-container')).not.toBeNull();
    expect(element.querySelector('app-game-card')).not.toBeNull();
  });
});
