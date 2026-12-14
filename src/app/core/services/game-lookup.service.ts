import { inject, Service } from '@angular/core';
import { map, Observable, shareReplay } from 'rxjs';
import { RawgGameDetail } from '../models/game-detail.model';
import { RawgApiService } from './rawg-api.service';

@Service()
export class GameLookupService {
  private readonly api = inject(RawgApiService);
  private readonly cache = new Map<number, Observable<RawgGameDetail>>();

  get(id: number): Observable<RawgGameDetail> {
    let request = this.cache.get(id);
    if (!request) {
      request = this.api.getGameDetails(id).pipe(
        map((res) => res.body as RawgGameDetail),
        shareReplay(1)
      );
      this.cache.set(id, request);
    }
    return request;
  }
}