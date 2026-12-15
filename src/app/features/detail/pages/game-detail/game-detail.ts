import { Component, computed, effect, inject, input, numberAttribute, signal } from '@angular/core';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { HttpResponse } from '@angular/common/http';
import { RawgGameDetail } from '../../../../core/models/game-detail.model';
import { finalize } from 'rxjs';
import { GameCard } from '../../../../shared/game-card/game-card';
import { GameDescription } from '../../components/game-description/game-description';
import { GameActions } from '../../../../shared/game-actions/game-actions';
import { GameReviewContainer } from '../../components/game-review-container/game-review-container';

@Component({
  imports: [GameDescription, GameReviewContainer, GameActions],
  selector: 'app-game-detail',
  styleUrl: './game-detail.css',
  templateUrl: './game-detail.html',
})
export class GameDetail {
  private readonly rawgApi = inject(RawgApiService);
  readonly id = input.required<number, string | number>({
    transform: numberAttribute, //converts route parameter to a number
  });
  //reviewFlag "1" means open review editor and "0" is default no input
  readonly review = input<string>("0");
  
  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly detailResponse = signal<HttpResponse<RawgGameDetail> | null>(null);
  readonly gameDetail = computed<RawgGameDetail | null>(() => this.detailResponse()?.body ?? null);

  constructor(){
    effect(() => {
      this.loading.set(true);
      this.errorMessage.set(null);

      this.rawgApi
        .getGameDetails(this.id())
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (response) => {
            this.detailResponse.set(response)
          },
          error: () => {
            this.errorMessage.set('Could not load game details from RAWG.');
          },
        });
    });
  }
}
