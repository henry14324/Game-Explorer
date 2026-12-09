import { HttpInterceptorFn } from '@angular/common/http';
import { RAWG_CONFIG } from '../config/api.config';

export const rawgApiKeyInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(RAWG_CONFIG.baseUrl) || !RAWG_CONFIG.apiKey) {
    return next(req);
  }

  const reqWithKey = req.clone({
    params: req.params.set('key', RAWG_CONFIG.apiKey),
  });

  return next(reqWithKey);
};