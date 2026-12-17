import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { RankedGame } from '../../models/ranked-game';
import { DatePipe, DecimalPipe } from '@angular/common';
import { GameActions } from '../../../../shared/game-actions/game-actions'; // I am reusing  instead of rebuilding the library button, ty siji

// how many charcters of the description the card shows before the "..."
export const DESCRIPTION_LIMIT = 160;

// This funs cuts the text to about `limit charcaters and adds "..."
// It backs up to the last whole word when that does not lose too much content, so a word is not cut in half.
export function truncateText(text: string | null, limit: number): string {
  if (!text) return '';
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= limit) return clean;

  const cut = clean.slice(0, limit);
  const lastSpace = cut.lastIndexOf(' ');
  const base = lastSpace > limit * 0.6 ? cut.slice(0, lastSpace) : cut;
  return base.replace(/[\s,;:.\-]+$/, '') + '...';
}
@Component({
  imports: [DatePipe, DecimalPipe, RouterLink, GameActions],
  selector: 'app-game-rank-card',
  styleUrl: './game-rank-card.css',
  templateUrl: './game-rank-card.html',
})
export class GameRankCard {
  // the game to show and its place in the full ranking (not just on this page)
  readonly game = input.required<RankedGame>();
  readonly rank = input.required<number>();

  // genre format: action, rpg,... joining the genres from the string[] from  RankedGame type stored in game variable 
  protected readonly genreText = computed(() => this.game().genres.join(', '));

  // the short version of the description, empty when the game has none
  protected readonly shortDescription = computed(() => truncateText(this.game().description, DESCRIPTION_LIMIT)); 
}
