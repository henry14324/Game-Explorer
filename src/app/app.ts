import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { RawgApiService } from './core/services/rawg-api.service';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('game-app');
  private readonly rawgApi = inject(RawgApiService);

  // used to test out rawg api
  // ngOnInit(): void {
  //   this.rawgApi.getGames().subscribe({
  //     next: (data) => console.log('RAWG response:', data),
  //     error: (err) => console.error('RAWG error:', err),
  //   });
  // }
}
