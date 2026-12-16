import { Component, inject, input, output } from '@angular/core';
import { Review, ReviewService } from '../../../../core/services/review.service';
import { RouterLink } from '@angular/router';
import { ReviewContainerMode } from '../game-review-container/game-review-container';

@Component({
  imports: [RouterLink],
  selector: 'app-game-review',
  styleUrl: './game-review.css',
  templateUrl: './game-review.html',
})
export class GameReview {
  readonly review = input.required<Review>();
  readonly canDelete = input<boolean>(false);
  readonly deleteClick = output<Review>();
  readonly mode = input<ReviewContainerMode>('GAME_MODE');

  onDelete(): void {
    this.deleteClick.emit(this.review());
  }
}
