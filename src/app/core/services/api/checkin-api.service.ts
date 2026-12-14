import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { ApiResponse, BatchSyncResult, CheckInResult, CheckInStats, OfflineCheckInQueueItem, OfflineTicket } from '../../models';

@Injectable({ providedIn: 'root' })
export class CheckInApiService {
  private readonly api = inject(ApiService);

  scanTicket(qrCodeString: string, eventId?: string | null): Observable<ApiResponse<CheckInResult>> {
    return this.api.post<CheckInResult>('check-in/scan', { qrCodeString, eventId });
  }

  getOfflineManifest(eventId: string): Observable<ApiResponse<OfflineTicket[]>> {
    return this.api.get<OfflineTicket[]>(`check-in/manifest/${eventId}`);
  }

  syncOfflineBatch(eventId: string, items: OfflineCheckInQueueItem[]): Observable<ApiResponse<BatchSyncResult>> {
    return this.api.post<BatchSyncResult>('check-in/sync-offline', { eventId, items });
  }

  getStats(eventId: string): Observable<ApiResponse<CheckInStats>> {
    return this.api.get<CheckInStats>(`check-in/stats/${eventId}`);
  }
}
