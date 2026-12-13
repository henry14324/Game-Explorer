import { Component, computed, input } from '@angular/core';
import { RankedGame } from '../../models/ranked-game';
import { DatePipe, DecimalPipe } from '@angular/common';

@Component({
  imports: [DatePipe, DecimalPipe],
  selector: 'app-game-rank-card',
  styleUrl: './game-rank-card.css',
  templateUrl: './game-rank-card.html',
})
export class GameRankCard {
  // the game to show and its place in the full ranking (not just on this page)
  readonly game = input.required<RankedGame>();
  readonly rank = input.required<number>();

  // genre format: action, rpg,... joining the genres from the string[] from  RankedGame type stored in game variable 
  protected readonly genreText = computed(() => this.game().genres.join(','));
}
