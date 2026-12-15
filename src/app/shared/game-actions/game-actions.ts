import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { FAVOURITES, GameCollection, UserSessionService } from '../../core/services/user-session.service';

@Component({
  selector: 'app-game-actions',
  templateUrl: './game-actions.html',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeMenu()',
  },
})
export class GameActions {
  readonly gameId = input.required<number>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly session = inject(UserSessionService);
  protected readonly menuOpen = signal(false);

  // Favourites has its own star, so it's not listed as a collection
  protected readonly collections = computed(() =>
    this.session.getUserCollections().filter((c) => c.name.toLowerCase() !== FAVOURITES.toLowerCase()),
  );

  protected readonly isFavourite = computed(() =>
    this.session.getUserFavourites().game_ids.includes(this.gameId()),
  );

  protected has(collection: GameCollection): boolean {
    return collection.game_ids.includes(this.gameId());
  }

  protected toggleFavourite(): void {
    const fav = this.session.getUserFavourites();
    const id = this.gameId();
    const ids = fav.game_ids.includes(id) ? fav.game_ids.filter((x) => x !== id) : [...fav.game_ids, id];
    this.session.updateUserFavourites({ ...fav, game_ids: ids });
  }

  protected toggleIn(collection: GameCollection): void {
    const id = this.gameId();
    const ids = this.has(collection)
      ? collection.game_ids.filter((x) => x !== id)
      : [...collection.game_ids, id];
    this.session.updateUserCollection({ ...collection, game_ids: ids });
    this.closeMenu();
  }

  protected create(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const name = input.value.trim();
    if (!name || name.toLowerCase() === FAVOURITES.toLowerCase()) return;
    const existing = this.session.getUserCollection(name); // empty if new
    const id = this.gameId();
    if (!existing.game_ids.includes(id)) {
      this.session.updateUserCollection({ ...existing, game_ids: [...existing.game_ids, id] });
    }
    input.value = '';
    this.closeMenu();
    }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected onDocumentClick(event: MouseEvent): void {
    if (!this.host.nativeElement.contains(event.target as Node)) this.closeMenu();
  }
}