import { Component, ElementRef, effect, input, signal, viewChild } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { RawgGame } from '../../core/models/game.model';
import { GameCard } from '../game-card/game-card';


export type ShelfStatus = 'loading' | 'ready' | 'error';
export interface Shelf {
  status: ShelfStatus;
  games: RawgGame[];
}

@Component({
  imports: [RouterLink, GameCard],
  selector: 'app-game-carousel',
  templateUrl: './game-carousel.html',
  host: { class: 'block', '(window:resize)': 'updateEdges()' },
})
export class GameCarousel {
  readonly title = input('');
  readonly link = input<string | null>(null);
  readonly params = input<Params | null>(null);
  readonly games = input<RawgGame[]>([]);
  readonly status = input<ShelfStatus>('ready');
  readonly emptyText = input('Nothing to show yet.');
  readonly bare = input(false);

  protected readonly skeletons = [1, 2, 3, 4, 5, 6];
  protected readonly atStart = signal(true);
  protected readonly atEnd = signal(true);
  private readonly track = viewChild<ElementRef<HTMLElement>>('track');

  constructor() {
    // After the cards render, work out whether the arrows are needed
    effect(() => {
      this.games();
      this.status();
      queueMicrotask(() => this.updateEdges());
    });
  }

  protected scroll(direction: 1 | -1): void {
    const el = this.track()?.nativeElement;
    el?.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: 'smooth' });
  }

  protected updateEdges(): void {
    const el = this.track()?.nativeElement;
    if (!el) return;
    this.atStart.set(el.scrollLeft <= 1);
    this.atEnd.set(el.scrollLeft + el.clientWidth >= el.scrollWidth - 1);
  }

  
}
