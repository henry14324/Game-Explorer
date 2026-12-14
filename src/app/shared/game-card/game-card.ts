import { Component, input, signal } from '@angular/core';
import { RawgGame } from '../../core/models/game.model';
import { RouterLink } from '@angular/router';
import { GamePreview } from '../game-preview/game-preview';
import { GameActions } from '../game-actions/game-actions';

@Component({
  imports: [RouterLink, GamePreview, GameActions],
  selector: 'app-game-card',
  styleUrl: './game-card.css',
  templateUrl: './game-card.html',
  host: { class: 'block' },
})
export class GameCard {
  readonly game = input.required<RawgGame>();
  protected readonly active = signal(false);
  readonly expandable = input(false);
  protected readonly loaded = signal(false);

  protected activate(): void {
    this.active.set(true);
    this.loaded.set(true);
  }

  // Ignore touch: a tap should just open the game
  protected onPointerEnter(event: PointerEvent): void {
    if (event.pointerType === 'mouse') this.activate();
  }
  protected onFocusOut(event: FocusEvent, card: HTMLElement): void {
    if (!card.contains(event.relatedTarget as Node | null)) this.active.set(false);
  }
}
