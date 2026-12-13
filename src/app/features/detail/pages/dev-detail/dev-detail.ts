import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RawgApiService } from '../../../../core/services/rawg-api.service';
import { HttpResponse } from '@angular/common/http';
import { RawgDeveloperDetail } from '../../../../core/models/developer.model';
import { finalize } from 'rxjs';
import { DevDescription } from '../../components/dev-description/dev-description';
import { GameResultContainer } from '../../../search-result/components/game-result-container/game-result-container';

@Component({
  imports: [DevDescription, GameResultContainer],
  selector: 'app-dev-detail',
  styleUrl: './dev-detail.css',
  templateUrl: './dev-detail.html',
})
export class DevDetail {
  private readonly rawgApi = inject(RawgApiService);

  readonly devId = input.required<number | string>({ alias: 'id' });

  readonly loading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly detailResponse = signal<HttpResponse<RawgDeveloperDetail> | null>(null);

  readonly developerDetail = computed(() => this.detailResponse()?.body ?? null);
  readonly numericDevId = computed<number | null>(() => {
    const rawId = String(this.devId()).trim();
    const numericId = Number(rawId);
    return rawId && !Number.isNaN(numericId) && numericId > 0 ? numericId : null;
  });

  constructor() {
    effect(() => {
      const numericId = this.numericDevId();

      if (numericId === null) {
        this.detailResponse.set(null);
        this.errorMessage.set('Invalid developer ID.');
        return;
      }

      this.loading.set(true);
      this.errorMessage.set(null);

      this.rawgApi
        .getDeveloperDetails(numericId)
        .pipe(finalize(() => this.loading.set(false)))
        .subscribe({
          next: (response) => {
            this.detailResponse.set(response);
          },
          error: () => {
            this.errorMessage.set('Could not load developer details from RAWG.');
          },
        });
    });
  }
}
