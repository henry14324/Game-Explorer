import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'home' },
  { path: 'login', loadComponent: () => import('./pages/auth/auth').then(m => m.Auth) },
  { path: 'landing', loadComponent: () => import('./pages/landing/landing').then(m => m.Landing) },
  { path: '**', redirectTo: 'login' },
];