import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'login' },
  { path: 'login', loadComponent: () => import('./pages/auth/auth').then(m => m.Auth) },
  { path: '**', redirectTo: 'login' },
];