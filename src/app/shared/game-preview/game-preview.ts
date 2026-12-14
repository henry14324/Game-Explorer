import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { RawgGame } from '../../core/models/game.model';
import { GameLookupService } from '../../core/services/game-lookup.service';
import { UserSessionService } from '../../core/services/user-session.service';
import { RouterLink } from '@angular/router';
import { DatePipe, DecimalPipe } from '@angular/common';
import { GameActions } from '../game-actions/game-actions';
import { ReviewService } from '../../core/services/review.service';

interface PreviewState {
  status: 'loading' | 'ready' | 'error';
  description: string;
  genres: string[];
  platforms: string[];
}

const LOADING: PreviewState = { status: 'loading', description: '', genres: [], platforms: [] };
const FAILED: PreviewState = { ...LOADING, status: 'error' };

@Component({
  imports: [RouterLink, DatePipe, DecimalPipe, GameActions],
  selector: 'app-game-preview',
  templateUrl: './game-preview.html',
})
export class GamePreview {
  readonly game = input.required<RawgGame>();
  private readonly lookup = inject(GameLookupService);
  protected readonly session = inject(UserSessionService);
  protected readonly reviews = inject(ReviewService);
  protected readonly genreText = computed(() => this.state().genres.slice(0, 3).join(', '));
  protected readonly shownPlatforms = computed(() => this.state().platforms.slice(0, 3));
  protected readonly extraPlatforms = computed(() => Math.max(0, this.state().platforms.length - 3));
  protected readonly hasReview = computed(() => {
    const user = this.session.user();
    return !!user && !!this.reviews.getReview(user.username, this.game().id);
  });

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

}
