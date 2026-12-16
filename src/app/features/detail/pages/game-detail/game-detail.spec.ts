import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpResponse } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { RawgGameDetail } from '../../../../core/models/game-detail.model';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { Review, ReviewService } from '../../../../core/services/review.service';
import { UserSessionService } from '../../../../core/services/user-session.service';
import { GameDetail } from './game-detail';

describe('GameDetail', () => {
  let component: GameDetail;
  let fixture: ComponentFixture<GameDetail>;
  const game: RawgGameDetail = {
    id: 7,
    name: 'The Legend of Zelda',
    slug: 'the-legend-of-zelda',
    released: '1986-02-21',
    rating: 4.5,
    ratings_count: 100,
    metacritic: 90,
    background_image: null,
    description_raw: 'Explore a vast kingdom.',
    description: '',
    website: '',
    playtime: 12,
    background_image_additional: null,
    genres: [{ id: 1, name: 'Adventure', slug: 'adventure' }],
    platforms: [
      {
        platform: { id: 4, name: 'PC', slug: 'pc' },
        released_at: null,
      },
    ],
    developers: [{ id: 42, name: 'Nintendo', slug: 'nintendo' }],
    publishers: [{ id: 43, name: 'Nintendo', slug: 'nintendo' }],
  };
  const review: Review = {
    gameId: 7,
    gameName: 'The Legend of Zelda',
    username: 'player-one',
    review: 'A timeless adventure.',
    rating: 4,
  };
  const apiResponse = new HttpResponse<RawgGameDetail>({ body: game });
  const rawgApi = {
    getGameDetails: vi.fn(() => of(apiResponse)),
  };
  const reviewService = {
    getReviewsByGame: vi.fn(() => [review]),
    updateReview: vi.fn(() => true),
    deleteReview: vi.fn(() => true),
  };
  const session = {
    isLoggedIn: () => false,
    user: () => null,
    getUserFavourites: () => ({ name: 'Favourites', game_ids: [] }),
    getUserCollections: () => [],
  };

  beforeEach(async () => {
    rawgApi.getGameDetails.mockClear();
    reviewService.getReviewsByGame.mockClear();

    await TestBed.configureTestingModule({
      imports: [GameDetail],
      providers: [
        provideRouter([]),
        { provide: RawgApiService, useValue: rawgApi },
        { provide: ReviewService, useValue: reviewService },
        { provide: UserSessionService, useValue: session },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GameDetail);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('id', '7');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads game details and renders the description and review components together', () => {
    const element = fixture.nativeElement as HTMLElement;
    const text = element.textContent ?? '';

    expect(rawgApi.getGameDetails).toHaveBeenCalledWith(7);
    expect(component.gameDetail()?.name).toBe('The Legend of Zelda');
    expect(text).toContain('The Legend of Zelda');
    expect(text).toContain('Explore a vast kingdom.');
    expect(text).toContain('Adventure');
    expect(text).toContain('A timeless adventure.');
    expect(element.querySelector('app-game-description')).not.toBeNull();
    expect(element.querySelector('app-game-review-container')).not.toBeNull();
    expect(element.querySelector('app-game-review')).not.toBeNull();
  });
});
