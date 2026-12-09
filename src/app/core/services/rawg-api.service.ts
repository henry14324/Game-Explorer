import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { RAWG_CONFIG } from '../config/api.config';

@Service()
export class RawgApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = RAWG_CONFIG.baseUrl;

  //for a simple test
  getGames(pageSize = 3): Observable<unknown> {
    const params = new HttpParams().set('page_size', pageSize);
    return this.http.get(`${this.baseUrl}/games`, { params });
  }
}