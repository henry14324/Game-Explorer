import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Review, ReviewService } from './review.service';

const KEY = 'gameexplorer_reviews';
const review = (over: Partial<Review> = {}): Review => ({
  gameId: 1,
  gameName: 'Nier',
  username: 'alice',
  review: 'Great',
  rating: 4,
  ...over,
});

describe('ReviewService', () => {
  let reviews: ReviewService;

  beforeEach(() => {
    localStorage.clear();
    reviews = TestBed.inject(ReviewService);
  });
  afterEach(() => vi.restoreAllMocks());

  it('starts empty', () => {
    expect(reviews.getReviewsByUsername('alice')).toEqual([]);
    expect(reviews.getReviewsByGame(1)).toEqual([]);
    expect(reviews.getReview('alice', 1)).toBeNull();
  });

  it('creates a review', () => {
    expect(reviews.updateReview(review())).toBe(true);
    expect(reviews.getReview('alice', 1)).toEqual(review());
  });

  it('replaces the review for the same user and game instead of duplicating it', () => {
    reviews.updateReview(review({ review: 'First', rating: 2 }));
    reviews.updateReview(review({ review: 'Second', rating: 5 }));
    expect(reviews.getReviewsByUsername('alice')).toEqual([review({ review: 'Second', rating: 5 })]);
  });

  it('keeps different user reviews of the same game separate', () => {
    reviews.updateReview(review({ username: 'alice' }));
    reviews.updateReview(review({ username: 'bob', rating: 1 }));
    expect(reviews.getReviewsByGame(1).map((r) => r.username).sort()).toEqual(['alice', 'bob']);
    expect(reviews.getReview('bob', 1)?.rating).toBe(1);
  });

  it('filters by user and by game', () => {
    reviews.updateReview(review({ gameId: 1 }));
    reviews.updateReview(review({ gameId: 2 }));
    reviews.updateReview(review({ gameId: 2, username: 'bob' }));
    expect(reviews.getReviewsByUsername('alice').map((r) => r.gameId)).toEqual([1, 2]);
    expect(reviews.getReviewsByGame(2)).toHaveLength(2);
  });

  describe('cleaning', () => {
    it('trims text and username', () => {
      reviews.updateReview(review({ username: ' alice ', review: '  nice  ' }));
      expect(reviews.getReview('alice', 1)).toMatchObject({ username: 'alice', review: 'nice' });
    });

    it('clamps ratings to 0-5 and treats junk as 0', () => {
      reviews.updateReview(review({ gameId: 1, rating: 9 }));
      reviews.updateReview(review({ gameId: 2, rating: -3 }));
      reviews.updateReview(review({ gameId: 3, rating: NaN }));
      expect(reviews.getReview('alice', 1)?.rating).toBe(5);
      expect(reviews.getReview('alice', 2)?.rating).toBe(0);
      expect(reviews.getReview('alice', 3)?.rating).toBe(0);
    });

    it('refuses a review with no username', () => {
      expect(reviews.updateReview(review({ username: '  ' }))).toBe(false);
      expect(reviews.getReviewsByGame(1)).toEqual([]);
    });

  });

  describe('deleteReview', () => {
    beforeEach(() => {
      reviews.updateReview(review({ username: 'alice' }));
      reviews.updateReview(review({ username: 'bob' }));
    });

    it('removes only that users review', () => {
      expect(reviews.deleteReview('alice', 1)).toBe(true);
      expect(reviews.getReview('alice', 1)).toBeNull();
      expect(reviews.getReview('bob', 1)).not.toBeNull();
    });

    it('succeeds quietly when there is nothing to delete', () => {
      expect(reviews.deleteReview('alice', 99)).toBe(true);
      expect(reviews.getReviewsByUsername('alice')).toHaveLength(1);
      expect(reviews.getReviewsByGame(1)).toHaveLength(2);
    });
  });

  describe('renameUser', () => {
    it('moves every review to the new username', () => {
      reviews.updateReview(review({ gameId: 1 }));
      reviews.updateReview(review({ gameId: 2 }));
      reviews.updateReview(review({ gameId: 3, username: 'bob' }));

      expect(reviews.renameUser('alice', 'alicia')).toBe(true);
      expect(reviews.getReviewsByUsername('alice')).toEqual([]);
      expect(reviews.getReviewsByUsername('alicia')).toHaveLength(2);
      expect(reviews.getReviewsByUsername('bob')).toHaveLength(1);
    });
  });

  describe('persistence', () => {
    it('survives a reload', () => {
      reviews.updateReview(review());
      TestBed.resetTestingModule();
      expect(TestBed.inject(ReviewService).getReview('alice', 1)).toEqual(review());
    });

    it('ignores malformed stored entries', () => {
      localStorage.setItem(KEY, JSON.stringify([review(), { gameId: 'x' }, null, 5]));
      TestBed.resetTestingModule();
      expect(TestBed.inject(ReviewService).getReviewsByGame(1)).toHaveLength(1);
    });

    it('survives corrupted storage', () => {
      localStorage.setItem(KEY, '{broken');
      TestBed.resetTestingModule();
      expect(TestBed.inject(ReviewService).getReviewsByGame(1)).toEqual([]);
    });

    it('does not change state when saving fails', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('full');
      });
      expect(reviews.updateReview(review())).toBe(false);
      expect(reviews.getReview('alice', 1)).toBeNull();
    });

    it('syncs across tabs', () => {
      localStorage.setItem(KEY, JSON.stringify([review({ username: 'bob' })]));
      window.dispatchEvent(new StorageEvent('storage', { key: KEY }));
      expect(reviews.getReview('bob', 1)).not.toBeNull();
    });
  });
});