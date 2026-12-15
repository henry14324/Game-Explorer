import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Review, ReviewService } from '../../../../core/services/review.service';
import { UserSessionService } from '../../../../core/services/user-session.service';
import { FormsModule } from '@angular/forms';
import { GameReview } from '../game-review/game-review';

@Component({
  imports: [FormsModule, GameReview],
  selector: 'app-game-review-container',
  styleUrl: './game-review-container.css',
  templateUrl: './game-review-container.html',
})
export class GameReviewContainer {
  private readonly reviewService = inject(ReviewService);
  private readonly userSessionService = inject(UserSessionService);

  readonly gameId = input.required<number>();
  readonly reviewFlag = input.required<string>();
  readonly reviews = computed(() => 
    //newest review on top. 
    this.reviewService.getReviewsByGame(this.gameId()).slice().reverse()
  );
  readonly isWriting = signal(false);
  readonly ratingDraft = signal<number>(5);
  readonly reviewTextDraft = signal<string>('');

  readonly isLoggedIn = this.userSessionService.isLoggedIn;
  readonly username = this.userSessionService.user()?.username;

  readonly currentUserReview = computed<Review | null>(() => {
    if (!this.username) {
      return null;
    }

    return (
      this.reviews().find(
        (item) => item.username === this.username && item.gameId === this.gameId(),
      ) ?? null
    );
  });

  readonly hasExistingReview = computed(() => this.currentUserReview() !== null);

  readonly actionButtonLabel = computed(() => {
    if (this.isWriting()) {
      return 'Close Editor';
    }
    return this.hasExistingReview() ? 'Edit Review' : 'Write a Review';
  });

  ngOnInit(): void{
    if(this.reviewFlag() === "1"){
      this.isWriting.set(true);
      this.populateDraftFromExistingReview();
    }
    else
      this.isWriting.set(false);
  }

  toggleWriteForm(): void {
    const nextOpen = !this.isWriting();
    this.isWriting.set(nextOpen);

    if (nextOpen) {
      this.populateDraftFromExistingReview();
    }
  }

  submitReview(event: Event): void {
    event.preventDefault();

    if (!this.username) {
      console.error('Undefined username when attempting to submit form');
      return;
    }

    const trimmedReview = this.reviewTextDraft().trim();

    const payload: Review = {
      gameId: this.gameId(),
      username: this.username,
      review: trimmedReview,
      rating: this.ratingDraft(),
    };

    const saved = this.reviewService.updateReview(payload);
    if (!saved) {
      console.error('reviewService failed to save the review');
      return;
    }

    this.isWriting.set(false);
    this.reviewTextDraft.set('');
    this.ratingDraft.set(5);
  }

  cancelReview(): void {
    this.isWriting.set(false);
  }

  private populateDraftFromExistingReview(): void {
    const existing =
      this.currentUserReview() ??
      (this.username
        ? this.reviewService.getReview(this.username!, this.gameId())
        : null);

    this.ratingDraft.set(existing?.rating ?? 5);
    this.reviewTextDraft.set(existing?.review ?? '');
  }
}

