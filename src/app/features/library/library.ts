import { Component, computed, signal, effect, inject, viewChild, ElementRef } from '@angular/core';
import { RawgGameDetail } from '../../core/models/game-detail.model';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { GameFilterValues } from '../../core/models/filter.model';
import { RawgGame } from '../../core/models/game.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { FAVOURITES, UserSessionService } from '../../core/services/user-session.service';
import { GameCarousel, ShelfStatus } from '../../shared/game-carousel/game-carousel';
import { GameFilters } from '../../shared/game-filter/game-filter';

interface Loaded {
  status: ShelfStatus;
  games: RawgGame[];

}

@Component({
  imports: [RouterLink, GameCarousel, GameFilters],
  selector: 'app-library',
  templateUrl: './library.html',
})
export class Library {
  private readonly lookup = inject(GameLookupService);
  private readonly session = inject(UserSessionService);
  private readonly route = inject(ActivatedRoute);

  protected readonly filters = signal<GameFilterValues>({ releaseYear: '', genre: '', platformId: ''});
  protected readonly selected = signal(this.route.snapshot.queryParamMap.get('collection') ?? ''); //empty = all, otherwise name of a collection
  
  protected readonly favouritesName = FAVOURITES;
  protected readonly creating = signal(false);
  protected readonly createError = signal<string | null>(null);
  private readonly nameInput = viewChild<ElementRef<HTMLInputElement>>('nameInput');


  //entire library - any game added to any collection
  protected readonly allIds = computed(() => [
    ...new Set(this.session.getUserCollections().flatMap((c) => c.game_ids)),
  ]);

  constructor() {
    effect(() => this.nameInput()?.nativeElement.focus()); // focus the field when it appears
  }

  private readonly loaded = toSignal(
    toObservable(this.allIds).pipe(
      switchMap((ids) => 
      ids.length === 0
        ? of<Loaded>({status: 'ready', games: [] }) 
        : forkJoin(ids.map((id) => this.lookup.get(id).pipe(catchError(() => of(null))))).pipe(
            map((list): Loaded => {
              const games = list.filter((g): g is RawgGameDetail => g !== null);
              return {status: games.length ? 'ready' : 'error', games: games as RawgGame[] };
            }),
        ),
      ),
    ), {initialValue: {status: 'loading', games: []} as Loaded},
  )

  protected toggleCreate(): void {
    this.creating.update((v) => !v);
    this.createError.set(null);
  }

  protected createCollection(event: Event, input: HTMLInputElement): void {
    event.preventDefault();
    const name = input.value.trim();
    if (!name) return void this.createError.set('Enter a name.');

    if (this.collectionNames().some((n) => n.toLowerCase() === name.toLowerCase())) {
      return void this.createError.set(
        name.toLowerCase() === FAVOURITES.toLowerCase()
          ? 'Favourites already exists.'
          : 'You already have a collection with that name.',
      );
    }
    if (!this.session.updateUserCollection({ name, game_ids: [] })) {
      return void this.createError.set("Couldn't save the collection.");
    }
    this.selected.set(name); // jump straight to the new collection
    this.creating.set(false);
  }

  protected removeFromCollection(name: string, gameId: number): void {
    const c = this.session.getUserCollection(name);
    this.session.updateUserCollection({ ...c, game_ids: c.game_ids.filter((id) => id !== gameId) });
  }

  protected readonly status = computed(() => this.loaded().status);
  private readonly byId = computed(() => new Map(this.loaded().games.map((g) => [g.id, g] as const)));

  protected readonly favourites = computed(() => 
    this.gamesFor(this.session.getUserFavourites().game_ids)
  )

  protected readonly collectionNames = computed(() => [
    FAVOURITES,
    ...this.session
      .getUserCollections()
      .map((c) => c.name)
      .filter((n) => n.toLowerCase() !== FAVOURITES.toLowerCase()),
  ]);

  protected readonly hasFilters = computed(() => Object.values(this.filters()).some((v) => v !== ''));

  protected readonly shown = computed(() => {
    const sel = this.selected();
    const ids = sel === '' ? this.allIds() : this.session.getUserCollection(sel).game_ids;
    const f = this.filters();
    return this.gamesFor(ids).filter((g) => this.matches(g, f));
  });

  protected readonly emptyText = computed(() =>
    this.hasFilters() ? 'No games match these filters.' : 'This collection is empty.',
  );

  private gamesFor(ids: number[]): RawgGame[] {
    const map = this.byId();
    return [...ids].reverse().map((id) => map.get(id)).filter((g): g is RawgGame => !!g);
  }

  private matches(g: RawgGame, f: GameFilterValues): boolean {
    if (f.releaseYear && !(g.released ?? '').startsWith(f.releaseYear)) return false;
    if (f.genre && !(g.genres ?? []).some((x) => x.slug === f.genre)) return false;
    if (f.platformId && !(g.platforms ?? []).some((p) => String(p.platform.id) === f.platformId)) return false;
    return true;
  }

}

