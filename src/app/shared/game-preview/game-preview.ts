import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { RawgGame } from '../../core/models/game.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { FAVOURITES, GameCollection, UserSessionService } from '../../core/services/user-session.service';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';

interface PreviewState {
  status: 'loading' | 'ready' | 'error';
  description: string;
  genres: string[];
  platforms: string[];
}

const LOADING: PreviewState = { status: 'loading', description: '', genres: [], platforms: [] };
const FAILED: PreviewState = { ...LOADING, status: 'error' };

@Component({
  imports: [RouterLink, DatePipe, DecimalPipe],
  selector: 'app-game-preview',
  templateUrl: './game-preview.html',
  host: {
    '(document:click)': 'onDocumentClick($event)',
    '(document:keydown.escape)': 'closeMenu()',
  },
})
export class GamePreview {
  readonly game = input.required<RawgGame>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly lookup = inject(GameLookupService);
  protected readonly session = inject(UserSessionService);
  protected readonly menuOpen = signal(false);
  protected readonly genreText = computed(() => this.state().genres.slice(0, 3).join(', '));
  protected readonly shownPlatforms = computed(() => this.state().platforms.slice(0, 3));
  protected readonly extraPlatforms = computed(() => Math.max(0, this.state().platforms.length - 3));
  protected readonly hasReview = computed(() => !!this.session.getReview(this.game().id));

  protected readonly state = toSignal(
    toObservable(this.game).pipe(
      switchMap((g) => 
        this.lookup.get(g.id).pipe(
          map((d): PreviewState => ({
            status: 'ready',
            description: (d.description_raw ?? '').trim(),
            genres: (d.genres ?? []).map((g) => g.name),
            platforms: (d.platforms ?? []).map((p) => p.platform.name),
          })),
          catchError(() => of(FAILED)),
          startWith(LOADING),
        )
      )
    ),
    { initialValue: LOADING},
  );

  protected readonly collections = computed(() =>
    this.session.getUserCollections().filter((c) => c.name.toLowerCase() !== FAVOURITES.toLowerCase()),
  );

  protected readonly isFavourite = computed(() =>
    this.session.getUserFavourites().game_ids.includes(this.game().id),
  );

  protected has(collection: GameCollection): boolean {
    return collection.game_ids.includes(this.game().id);
  }

  protected toggleFavourite(): void {
    const fav = this.session.getUserFavourites();
    const id = this.game().id;
    const ids = fav.game_ids.includes(id) ? fav.game_ids.filter((x) => x !== id) : [...fav.game_ids, id];
    this.session.updateUserFavourites({ ...fav, game_ids: ids });
  }

  protected addTo(collection: GameCollection): void {
    if (this.has(collection)) return;
    this.session.updateUserCollection({ ...collection, game_ids: [...collection.game_ids, this.game().id] });
    this.closeMenu();
  }
protected create(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const name = input.value.trim();
    if (!name || name.toLowerCase() === FAVOURITES.toLowerCase()) return;
    this.addTo(this.session.getUserCollection(name)); // returns an empty collection if new
    input.value = '';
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
