import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { Review, ReviewService } from '../../../../core/services/review.service';
import { UserSessionService } from '../../../../core/services/user-session.service';
import { GameReviewContainer } from './game-review-container';

describe('GameReviewContainer', () => {
  let component: GameReviewContainer;
  let fixture: ComponentFixture<GameReviewContainer>;
  const review: Review = {
    gameId: 7,
    gameName: 'The Legend of Zelda',
    username: 'player-one',
    review: 'A timeless adventure.',
    rating: 4,
  };
  const session = {
    isLoggedIn: signal(false),
    user: signal<{ username: string; firstname: string; lastname: string } | null>(null),
    getUserFavourites: () => ({ name: 'Favourites', game_ids: [] }),
    getUserCollections: () => [],
  };
  const reviewService = {
    getReviewsByGame: vi.fn(() => [review]),
    getReviewsByUsername: vi.fn(() => [review]),
    updateReview: vi.fn(() => true),
    deleteReview: vi.fn(() => true),
  };

  beforeEach(async () => {
    session.isLoggedIn.set(false);
    session.user.set(null);
    reviewService.getReviewsByGame.mockClear();
    reviewService.getReviewsByUsername.mockClear();
    reviewService.updateReview.mockClear();

    await TestBed.configureTestingModule({
      imports: [GameReviewContainer],
      providers: [
        provideRouter([]),
        { provide: UserSessionService, useValue: session },
        { provide: ReviewService, useValue: reviewService },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(GameReviewContainer);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('gameId', 7);
    fixture.componentRef.setInput('gameName', 'The Legend of Zelda');
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('loads game reviews and explains that sign-in is required to write one', () => {
    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';

    expect(reviewService.getReviewsByGame).toHaveBeenCalledWith(7);
    expect(text).toContain('A timeless adventure.');
    expect(text).toContain('Sign in to write a review for this game.');
    expect(fixture.nativeElement.querySelector('button')?.disabled).toBe(true);
  });

  it('submits a review for the signed-in user', () => {
    session.isLoggedIn.set(true);
    session.user.set({ username: 'player-one', firstname: 'Player', lastname: 'One' });
    fixture.detectChanges();

    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();
    fixture.detectChanges();
    component.ratingDraft.set(5);
    component.reviewTextDraft.set('  Wonderful game.  ');
    component.submitReview(new Event('submit', { cancelable: true }));

    expect(reviewService.updateReview).toHaveBeenCalledWith({
      gameId: 7,
      gameName: 'The Legend of Zelda',
      username: 'player-one',
      review: 'Wonderful game.',
      rating: 5,
    });
    expect(component.isWriting()).toBe(false);
  });

  it('labels the action Edit Review when the user has reviewed this game', () => {
    session.isLoggedIn.set(true);
    session.user.set({ username: 'player-one', firstname: 'Player', lastname: 'One' });
    fixture.detectChanges();

    expect(component.currentUserReview()).toEqual(review);
    expect((fixture.nativeElement as HTMLElement).querySelector('button')?.textContent)
      .toContain('Edit Review');
  });

  it('does not show the write-review action in user mode', () => {
    fixture.componentRef.setInput('mode', 'USER_MODE');
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).querySelector('button')).toBeNull();
  });

  it('opens the editor automatically when reviewFlag is set for a signed-in user', async () => {
    session.isLoggedIn.set(true);
    session.user.set({ username: 'player-one', firstname: 'Player', lastname: 'One' });

    const flaggedFixture = TestBed.createComponent(GameReviewContainer);
    flaggedFixture.componentRef.setInput('gameId', 7);
    flaggedFixture.componentRef.setInput('gameName', 'The Legend of Zelda');
    flaggedFixture.componentRef.setInput('reviewFlag', '1');
    flaggedFixture.detectChanges();
    await flaggedFixture.whenStable();

    const flaggedComponent = flaggedFixture.componentInstance;
    expect(flaggedComponent.isWriting()).toBe(true);
    expect(flaggedComponent.reviewTextDraft()).toBe(review.review);
    expect(flaggedComponent.ratingDraft()).toBe(review.rating);
    expect((flaggedFixture.nativeElement as HTMLElement).querySelector('form')).not.toBeNull();

    flaggedFixture.destroy();
  });
});
