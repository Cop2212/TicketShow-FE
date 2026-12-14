import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

export const IS_AUTH_RETRY = new HttpContextToken<boolean>(() => false);

export class HttpAppError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly errors: string[] = []
  ) {
    super(message);
    this.name = 'HttpAppError';
  }
}

function extractValidationErrors(body: unknown): string[] {
  if (!body || typeof body !== 'object' || !('errors' in body)) {
    return [];
  }

  const rawErrors = (body as { errors?: unknown }).errors;
  if (Array.isArray(rawErrors)) {
    return rawErrors
      .filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }

  if (rawErrors && typeof rawErrors === 'object') {
    const flattened: string[] = [];
    for (const value of Object.values(rawErrors as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        for (const msg of value) {
          if (typeof msg === 'string' && msg.trim().length > 0) {
            flattened.push(msg);
          }
        }
      } else if (typeof value === 'string' && value.trim().length > 0) {
        flattened.push(value);
      }
    }
    return flattened;
  }

  return [];
}

function toHttpAppError(error: HttpErrorResponse): HttpAppError {
  const body = error.error;
  const validationErrors = extractValidationErrors(body);

  let errorMessage: string;
  if (validationErrors.length > 0) {
    errorMessage = validationErrors.join(' • ');
  } else if (body && typeof body === 'object' && 'message' in body && typeof (body as { message?: unknown }).message === 'string' && (body as { message: string }).message.trim()) {
    errorMessage = (body as { message: string }).message;
  } else if (error.status === 429) {
    errorMessage = 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.';
  } else if (body && typeof body === 'object' && 'title' in body && typeof (body as { title?: unknown }).title === 'string' && (body as { title: string }).title.trim()) {
    errorMessage = (body as { title: string }).title;
  } else if (error.status === 0) {
    errorMessage = 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng.';
  } else {
    errorMessage = error.statusText || 'Đã xảy ra lỗi kết nối đến máy chủ.';
  }

  return new HttpAppError(errorMessage, error.status, validationErrors);
}

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const authService = inject(AuthService);

  const expireSessionAndRedirect = () => {
    if (!authService.isAuthenticated()) {
      return;
    }
    const currentUrl = router.url;
    const isAlreadyOnAuthPage = currentUrl.startsWith('/auth/');
    authService.clearSession();
    if (!isAlreadyOnAuthPage) {
      router.navigate(['/auth/login'], { queryParams: { returnUrl: currentUrl } });
    }
  };

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const isAuthEndpoint =
        req.url.includes('/auth/login') ||
        req.url.includes('/auth/register') ||
        req.url.includes('/auth/refresh') ||
        req.url.includes('/auth/logout');

      const isAlreadyRetried = req.context.get(IS_AUTH_RETRY);

      if (error.status === 401 && !isAuthEndpoint) {
        if (!isAlreadyRetried && authService.isAuthenticated() && authService.getRefreshToken()) {
          return authService.refreshAccessToken().pipe(
            catchError(refreshErr => {
              expireSessionAndRedirect();
              if (refreshErr instanceof HttpAppError) {
                return throwError(() => refreshErr);
              }
              if (refreshErr instanceof HttpErrorResponse) {
                return throwError(() => toHttpAppError(refreshErr));
              }
              return throwError(() => toHttpAppError(error));
            }),
            switchMap(newToken => {
              const retriedReq = req.clone({
                setHeaders: { Authorization: `Bearer ${newToken}` },
                context: req.context.set(IS_AUTH_RETRY, true)
              });
              return next(retriedReq).pipe(
                catchError((retryErr: unknown) => {
                  if (retryErr instanceof HttpErrorResponse) {
                    if (retryErr.status === 401 && authService.isAuthenticated()) {
                      expireSessionAndRedirect();
                    }
                    return throwError(() => toHttpAppError(retryErr));
                  }
                  if (retryErr instanceof HttpAppError) {
                    if (retryErr.status === 401 && authService.isAuthenticated()) {
                      expireSessionAndRedirect();
                    }
                    return throwError(() => retryErr);
                  }
                  return throwError(() => retryErr);
                })
              );
            })
          );
        }

        if (authService.isAuthenticated()) {
          expireSessionAndRedirect();
        }
      }

      return throwError(() => toHttpAppError(error));
    })
  );
};
