import { Component, computed, inject, input, signal, untracked } from '@angular/core';
import { Review, ReviewService } from '../../../../core/services/review.service';
import { UserSessionService } from '../../../../core/services/user-session.service';
import { FormsModule } from '@angular/forms';
import { GameReview } from '../game-review/game-review';

export type ReviewContainerMode = 'GAME_MODE' | 'USER_MODE';

@Component({
  imports: [FormsModule, GameReview],
  selector: 'app-game-review-container',
  styleUrl: './game-review-container.css',
  templateUrl: './game-review-container.html',
})
export class GameReviewContainer {
  private readonly reviewService = inject(ReviewService);
  private readonly userSessionService = inject(UserSessionService);

  readonly gameId = input<number>();
  readonly gameName = input<string>();
  readonly reviewFlag = input<string>();
  readonly mode = input<ReviewContainerMode>('GAME_MODE');

  readonly isLoggedIn = this.userSessionService.isLoggedIn;
  readonly username = computed(() => this.userSessionService.user()?.username ?? null);
  readonly reviews = computed(() => {
    const currentUser = this.username();
    if (this.mode() === 'USER_MODE') {
      return currentUser
        ? this.reviewService.getReviewsByUsername(currentUser).slice().reverse()
        : [];
    }

    const id = this.gameId();
    return id !== undefined ? this.reviewService.getReviewsByGame(id).slice().reverse() : [];
  });

  readonly isWriting = signal(false);
  readonly ratingDraft = signal<number>(5);
  readonly reviewTextDraft = signal<string>('');

  readonly currentUserReview = computed<Review | null>(() => {
    return (
      this.reviews().find((item) => item.username === this.username() && item.gameId === this.gameId()) ?? null
    );
  });

  readonly hasExistingReview = computed(() => this.currentUserReview() !== null);

  readonly actionButtonLabel = computed(() =>{
      if(this.isWriting())
        return 'CloseEditor';
      else if(this.currentUserReview())
          return 'Edit Review';
      else
        return 'Write a Review';
    }
  );

  ngOnInit(): void {
    if (this.mode() === 'GAME_MODE' && this.reviewFlag() === '1' && this.isLoggedIn()) {
      this.isWriting.set(true);
      this.populateDraftFromExistingReview();
    }
  }

  toggleWriteForm(): void {
    if (this.mode() !== 'GAME_MODE') return;
    const nextOpen = !this.isWriting();
    this.isWriting.set(nextOpen);
    if (nextOpen) {
      this.populateDraftFromExistingReview();
    }
  }

  submitReview(event: Event): void {
    event.preventDefault();

    const id = this.gameId();
    const gamename = this.gameName();
    const currentUsername = this.username()
    if (currentUsername == undefined || id == undefined || gamename == undefined) {
      console.error('Missing username or gameId when submitting review');
      return;
    }

    const payload: Review = {
      gameId: id,
      username: currentUsername,
      review: this.reviewTextDraft().trim(),
      rating: this.ratingDraft(),
      gameName: gamename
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

  deleteReview(item: Review): void {
    if (item.username !== this.username()) {
      return;
    }

    const deleted = this.reviewService.deleteReview(item.username, item.gameId);
    if (!deleted) {
      console.error('reviewService failed to delete the review');
      return;
    }

    // If the user deleted the review currently open in the editor, close and reset drafts
    if (this.isWriting() && this.gameId() === item.gameId) {
      this.isWriting.set(false);
      this.reviewTextDraft.set('');
      this.ratingDraft.set(5);
    }
  }
  
  cancelReview(): void {
    this.isWriting.set(false);
  }

  private populateDraftFromExistingReview(): void {
    const existing = this.currentUserReview();
    this.ratingDraft.set(existing?.rating ?? 5);
    this.reviewTextDraft.set(existing?.review ?? '');
  }
}

