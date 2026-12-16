import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'login', loadComponent: () => import('./features/auth/auth').then(m => m.Auth) },
  { path: 'home', loadComponent: () => import('./features/landing/landing').then(m => m.Landing) },
  { path: 'top-rated', loadComponent: () => import('./features/top-rated/pages/top-rated-page/top-rated-page').then(m => m.TopRatedPage)},
  { path: 'search-result' , loadComponent: () => import('./features/search-result/search-result').then(m=>m.SearchResult)},
  { path: 'game/:id', loadComponent: () => import('./features/detail/pages/game-detail/game-detail').then(m=>m.GameDetail)},
  { path: 'developer/:id', loadComponent: () => import('./features/detail/pages/dev-detail/dev-detail').then(m=>m.DevDetail)},
  {
    path: '',
    canActivate: [authGuard],
    children: [
      //library, profile, allat
      { path: 'profile', loadComponent: () => import('./features/profile/profile').then(m=>m.UserProfile)},
      { path: 'library', loadComponent: () => import('./features/library/library').then(m => m.Library )},
    ],
  },
  { path: '**', redirectTo: 'home' },
];