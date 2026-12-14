import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { ApiResponse, EventDetail, EventSummary } from '../../models';

@Injectable({ providedIn: 'root' })
export class EventApiService {
  private readonly api = inject(ApiService);

  getEvents(params?: { search?: string; status?: number }): Observable<ApiResponse<EventSummary[]>> {
    return this.api.get<EventSummary[]>('events', params);
  }

  getEventDetail(idOrSlug: string): Observable<ApiResponse<EventDetail>> {
    return this.api.get<EventDetail>(`events/${idOrSlug}`);
  }

  createEvent(body: unknown): Observable<ApiResponse<EventDetail>> {
    return this.api.post<EventDetail>('events', body);
  }

  createEventFromBooking(body: unknown): Observable<ApiResponse<EventDetail>> {
    return this.api.post<EventDetail>('events/from-booking', body);
  }

  submitForApproval(id: string): Observable<ApiResponse<boolean>> {
    return this.api.patch<boolean>(`events/${id}/submit`, {});
  }

  approveEvent(id: string, approved: boolean, reason?: string): Observable<ApiResponse<boolean>> {
    return this.api.patch<boolean>(`events/${id}/approve`, { approved, reason });
  }

  closeSales(id: string): Observable<ApiResponse<boolean>> {
    return this.api.patch<boolean>(`events/${id}/close-sales`, {});
  }
}
