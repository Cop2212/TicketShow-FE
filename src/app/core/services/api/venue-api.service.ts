import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import {
  ApiResponse,
  RequestVenueBookingPayload,
  SlotAvailabilityResult,
  VenueBookingItem,
  VenueItem
} from '../../models';

@Injectable({ providedIn: 'root' })
export class VenueApiService {
  private readonly api = inject(ApiService);

  getVenues(params?: { status?: string | number; city?: string; search?: string; myVenuesOnly?: boolean }): Observable<ApiResponse<VenueItem[]>> {
    return this.api.get<VenueItem[]>('venues', params);
  }

  getVenueDetail(idOrSlug: string): Observable<ApiResponse<VenueItem>> {
    return this.api.get<VenueItem>(`venues/${idOrSlug}`);
  }

  createVenue(body: unknown): Observable<ApiResponse<VenueItem>> {
    return this.api.post<VenueItem>('venues', body);
  }

  updateVenue(id: string, body: unknown): Observable<ApiResponse<VenueItem>> {
    return this.api.put<VenueItem>(`venues/${id}`, body);
  }

  approveVenue(id: string, isApproved: boolean, reason?: string): Observable<ApiResponse<boolean>> {
    return this.api.patch<boolean>(`venues/${id}/approve`, { isApproved, reason });
  }

  getBookings(params?: { venueId?: string; organizerId?: string; status?: number }): Observable<ApiResponse<VenueBookingItem[]>> {
    return this.api.get<VenueBookingItem[]>('venue-bookings', params);
  }

  checkSlot(venueId: string, startTime: string, endTime: string): Observable<ApiResponse<SlotAvailabilityResult>> {
    return this.api.get<SlotAvailabilityResult>('venue-bookings/check-slot', { venueId, startTime, endTime });
  }

  requestBooking(body: RequestVenueBookingPayload): Observable<ApiResponse<VenueBookingItem>> {
    return this.api.post<VenueBookingItem>('venue-bookings', body);
  }

  respondBooking(id: string, accept: boolean, reason?: string): Observable<ApiResponse<VenueBookingItem>> {
    return this.api.patch<VenueBookingItem>(`venue-bookings/${id}/respond`, { accept, reason });
  }
}
