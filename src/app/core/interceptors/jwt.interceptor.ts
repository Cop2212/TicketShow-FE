import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { OrderApiService } from '../services/api/order-api.service';

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const orderApi = inject(OrderApiService);
  const headers: Record<string, string> = {};

  const isRefreshRequest = req.url.includes('/auth/refresh');
  const token = authService.getToken();
  if (token && !isRefreshRequest && !req.headers.has('Authorization')) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const orderCode = resolveOrderCodeForRequest(req, orderApi);
  if (orderCode) {
    const orderToken = orderApi.getOrderAccessToken(orderCode);
    if (orderToken) {
      headers['X-Order-Token'] = orderToken;
    }
  }

  if (Object.keys(headers).length > 0) {
    req = req.clone({ setHeaders: headers });
  }

  return next(req);
};

function resolveOrderCodeForRequest(req: { url: string; body: unknown; params: { get(param: string): string | null } }, orderApi: OrderApiService): string | null {
  const url = req.url;

  if (url.includes('/orders/my-tickets')) {
    return req.params.get('orderCode') || orderApi.getLastOrderCode();
  }

  const cancelMatch = /\/orders\/([^/?]+)\/cancel(?:\?|$)/.exec(url);
  if (cancelMatch) {
    return decodeURIComponent(cancelMatch[1]);
  }

  const orderMatch = /\/orders\/([^/?]+)(?:\?|$)/.exec(url);
  if (orderMatch && orderMatch[1] !== 'reserve-seats') {
    return decodeURIComponent(orderMatch[1]);
  }

  if (url.includes('/payments/simulate') && req.body && typeof req.body === 'object' && 'orderCode' in req.body) {
    const code = (req.body as { orderCode?: unknown }).orderCode;
    return typeof code === 'string' && code.trim() ? code.trim() : null;
  }

  return null;
}
