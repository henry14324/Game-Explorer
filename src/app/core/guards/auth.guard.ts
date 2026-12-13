import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { UserSessionService } from '../services/user-session.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const session = inject(UserSessionService);
  const router = inject(Router);
  return session.isLoggedIn()
      ? true
      : router.createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};