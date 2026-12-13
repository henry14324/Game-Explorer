import { Component, input } from '@angular/core';
import { RawgGame } from '../../core/models/game.model';
import { RouterLink } from '@angular/router';

@Component({
  imports: [RouterLink],
  selector: 'app-game-card',
  styleUrl: './game-card.css',
  templateUrl: './game-card.html',
})
export class GameCard {
  readonly game = input.required<RawgGame>();
}
