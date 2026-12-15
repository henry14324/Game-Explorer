import { Component, inject, input } from '@angular/core';
import { Review, ReviewService } from '../../../../core/services/review.service';

@Component({
  imports: [],
  selector: 'app-game-review',
  styleUrl: './game-review.css',
  templateUrl: './game-review.html',
})
export class GameReview {
  readonly review = input.required<Review>();

}
