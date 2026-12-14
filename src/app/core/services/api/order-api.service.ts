import { Injectable, inject } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from '../api.service';
import { ApiResponse, OrderDetailResponse, OrderListItem, ReservationResult, UserTicket } from '../../models';

const ORDER_TOKEN_PREFIX = 'order_access_token_';
const LAST_ORDER_CODE_KEY = 'last_order_code';

@Injectable({ providedIn: 'root' })
export class OrderApiService {
  private readonly api = inject(ApiService);

  getOrders(params?: { search?: string; status?: number; eventId?: string }): Observable<ApiResponse<OrderListItem[]>> {
    return this.api.get<OrderListItem[]>('orders', params);
  }

  getOrderByCode(orderCode: string): Observable<ApiResponse<OrderDetailResponse>> {
    return this.api.get<OrderDetailResponse>(`orders/${orderCode}`);
  }

  getMyTickets(email?: string, orderCode?: string): Observable<ApiResponse<UserTicket[]>> {
    const params: Record<string, string> = {};
    if (email) params['email'] = email;
    if (orderCode) params['orderCode'] = orderCode;
    return this.api.get<UserTicket[]>('orders/my-tickets', Object.keys(params).length > 0 ? params : undefined);
  }

  reserveSeats(body: {
    eventId: string;
    seatIds: string[];
    standingTickets: Array<{ ticketTierId: string; quantity: number }>;
    customerName: string;
    customerEmail: string;
    customerPhone?: string;
  }): Observable<ApiResponse<ReservationResult>> {
    return this.api.post<ReservationResult>('orders/reserve-seats', body).pipe(
      tap(res => {
        if (res.success && res.data?.orderCode) {
          this.saveOrderAccessToken(res.data.orderCode, res.data.accessToken);
        }
      })
    );
  }

  cancelReservation(orderCode: string): Observable<ApiResponse<boolean>> {
    return this.api.delete<boolean>(`orders/${orderCode}/cancel`);
  }

  simulatePayment(body: {
    orderId: string;
    orderCode: string;
    paymentGateway: string;
    success: boolean;
  }): Observable<ApiResponse<unknown>> {
    return this.api.post('payments/simulate', body);
  }

  saveOrderAccessToken(orderCode: string, accessToken?: string | null): void {
    try {
      sessionStorage.setItem(LAST_ORDER_CODE_KEY, orderCode);
      if (accessToken) {
        sessionStorage.setItem(`${ORDER_TOKEN_PREFIX}${orderCode}`, accessToken);
      }
    } catch {
      // ignore storage errors in restricted contexts
    }
  }

  getOrderAccessToken(orderCode: string): string | null {
    try {
      return sessionStorage.getItem(`${ORDER_TOKEN_PREFIX}${orderCode}`);
    } catch {
      return null;
    }
  }

  getLastOrderCode(): string | null {
    try {
      return sessionStorage.getItem(LAST_ORDER_CODE_KEY);
    } catch {
      return null;
    }
  }
}
