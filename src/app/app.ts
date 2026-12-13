import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { RawgApiService } from './core/services/rawg-api.service';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { AppNav } from './shared/app-nav/app-nav';

// this is for pages that should not have a nav bar (login for now)
const ROUTES_WITHOUT_NAV = ['/login'];

@Component({
  imports: [RouterOutlet, AppNav],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected readonly title = signal('game-app');
  private readonly rawgApi = inject(RawgApiService);
  private readonly router = inject(Router); 

  // this makes it so that until the first navigation finishes it stays null, this is to keep thje nav for flashing on the login page while the redirect runs
  private readonly currentUrl = toSignal(
    this.router.events.pipe(
      filter((event): event is NavigationEnd  => event instanceof NavigationEnd), 
      map((event) => event.urlAfterRedirects),
      
    ), 
    {  initialValue: null },
  );

  protected readonly showNav = computed(() => {
    const url = this.currentUrl();
    return url !== null && !ROUTES_WITHOUT_NAV.some((route) => url.startsWith(route));
  });

  // used to test out rawg api
  // ngOnInit(): void {
  //   this.rawgApi.getGames().subscribe({
  //     next: (data) => console.log('RAWG response:', data),
  //     error: (err) => console.error('RAWG error:', err),
  //   });
  // }
}
