import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { CheckInApiService } from '../../core/services/api/checkin-api.service';
import { EventApiService } from '../../core/services/api/event-api.service';
import { AuthService } from '../../core/services/auth.service';
import { AudioService } from '../../core/services/audio.service';
import { OfflineCheckinService } from '../../core/services/offline-checkin.service';
import { HttpAppError } from '../../core/interceptors/error.interceptor';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../shared/ui/confirm-modal/confirm-modal.service';
import { CheckInResult, CheckInStats, EventStatus, EventSummary } from '../../core/models';
import { ScannerCameraHudComponent } from './components/scanner-camera-hud.component';
import { ScannerResultCardComponent } from './components/scanner-result-card.component';

export interface RecentScanEntry {
  id: number;
  scannedAt: Date;
  code: string;
  status: CheckInResult['status'];
  message: string;
  seatLabel?: string;
  customerName?: string;
}

@Component({
  selector: 'app-staff-scanner',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    ScannerCameraHudComponent,
    ScannerResultCardComponent
  ],
  templateUrl: './staff-scanner.component.html'
})
export class StaffScannerComponent implements OnInit, OnDestroy {
  private readonly checkInApi = inject(CheckInApiService);
  private readonly eventApi = inject(EventApiService);
  private readonly authService = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly audio = inject(AudioService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  readonly offlineService = inject(OfflineCheckinService);

  @ViewChild('qrInputEl') qrInputEl?: ElementRef<HTMLInputElement>;

  readonly events = signal<EventSummary[]>([]);
  readonly selectedEventId = signal<string | null>(null);
  readonly verifying = signal(false);
  readonly syncing = signal(false);
  readonly uploadingQueue = signal(false);
  readonly forceOffline = signal(false);
  readonly soundEnabled = signal(true);
  readonly isOnline = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly lastResult = signal<CheckInResult | null>(null);
  readonly recentScans = signal<RecentScanEntry[]>([]);
  readonly stats = signal<CheckInStats | null>(null);

  readonly effectiveOnline = computed(() => this.isOnline() && !this.forceOffline());

  readonly scanForm = this.fb.group({
    qrInput: ['', [Validators.required]]
  });

  private scanSeq = 0;
  private scanRequestSeq = 0;
  private statsRequestSeq = 0;
  private readonly handleOnline = (): void => this.isOnline.set(true);
  private readonly handleOffline = (): void => this.isOnline.set(false);

  ngOnInit(): void {
    this.loadEvents();
    if (typeof window !== 'undefined') {
      window.addEventListener('online', this.handleOnline);
      window.addEventListener('offline', this.handleOffline);
    }
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', this.handleOnline);
      window.removeEventListener('offline', this.handleOffline);
    }
  }

  private loadEvents(): void {
    this.eventApi.getEvents().subscribe({
      next: res => {
        if (res.success && res.data && res.data.length > 0) {
          const cutoffMs = Date.now() - 24 * 60 * 60 * 1000;
          const currentUserId = this.authService.currentUser()?.userId;
          const isOrganizerOnly =
            this.authService.isOrganizer() &&
            !this.authService.isAdmin() &&
            !this.authService.isStaff();

          const scannable = res.data.filter(e => {
            if (e.status !== EventStatus.Published && e.status !== EventStatus.Closed) {
              return false;
            }
            if (isOrganizerOnly) {
              return !!currentUserId && e.organizerId?.toLowerCase() === currentUserId.toLowerCase();
            }
            return true;
          });
          const sorted = [...scannable].sort((a, b) => {
            const aActive = new Date(a.endTime).getTime() >= cutoffMs;
            const bActive = new Date(b.endTime).getTime() >= cutoffMs;
            if (aActive !== bActive) return aActive ? -1 : 1;
            const aStart = new Date(a.startTime).getTime();
            const bStart = new Date(b.startTime).getTime();
            return aActive ? aStart - bStart : bStart - aStart;
          });

          this.events.set(sorted);
          if (sorted.length > 0) {
            this.onEventChange(sorted[0].id);
          } else {
            this.selectedEventId.set(null);
            this.stats.set(null);
            this.toast.warning('Hiện chưa có show diễn nào khả dụng (Đang mở bán hoặc Đã đóng cổng chờ diễn) để soát vé.');
          }
        } else {
          this.events.set([]);
          this.selectedEventId.set(null);
          this.stats.set(null);
          this.toast.warning('Hiện chưa có show diễn nào khả dụng để soát vé.');
        }
      },
      error: err => {
        this.toast.error(err?.message || 'Không thể tải danh sách show diễn để soát vé.');
      }
    });
  }

  onEventChange(eventId: string): void {
    this.scanRequestSeq++;
    this.verifying.set(false);
    this.selectedEventId.set(eventId);
    this.stats.set(null);
    this.lastResult.set(null);
    this.offlineService.refreshCounts(eventId);
    this.refreshStats();
  }

  private refreshStats(): void {
    const eventId = this.selectedEventId();
    if (!eventId) return;

    const reqSeq = ++this.statsRequestSeq;
    this.checkInApi.getStats(eventId).subscribe({
      next: res => {
        if (reqSeq !== this.statsRequestSeq || eventId !== this.selectedEventId()) return;
        if (res.success && res.data) {
          this.stats.set(res.data);
        } else {
          this.toast.error(res.message || 'Không thể tải thống kê soát vé.');
        }
      },
      error: err => {
        if (reqSeq !== this.statsRequestSeq || eventId !== this.selectedEventId()) return;
        this.toast.error(err?.message || 'Không thể tải thống kê soát vé cho sự kiện này.');
      }
    });
  }

  toggleForceOffline(): void {
    this.forceOffline.update(v => !v);
  }

  toggleSound(): void {
    this.soundEnabled.update(v => !v);
  }

  clearRecentScans(): void {
    this.recentScans.set([]);
  }

  async syncOfflineManifest(): Promise<void> {
    const eventId = this.selectedEventId();
    if (!eventId) return;

    const pendingCount = this.offlineService.pendingSyncCount();
    if (pendingCount > 0) {
      const confirmed = await this.confirmModal.confirm({
        title: 'Ghi Đè Dữ Liệu Offline?',
        message: `Đang có ${pendingCount} lượt soát vé offline chưa đồng bộ lên máy chủ. Nếu nạp lại ngay bây giờ, dữ liệu trạng thái cục bộ sẽ bị ghi đè. Bạn có muốn tiếp tục?`,
        confirmText: 'Tiếp Tục Nạp Lại',
        danger: true
      });
      if (!confirmed) return;
    }

    this.syncing.set(true);
    this.checkInApi.getOfflineManifest(eventId).subscribe({
      next: res => {
        this.syncing.set(false);
        if (res.success && res.data) {
          const saved = this.offlineService.saveManifest(eventId, res.data);
          this.offlineService.refreshCounts(this.selectedEventId());
          if (saved) {
            this.toast.success(`Đã tải thành công ${res.data.length} vé về bộ nhớ thiết bị. Sẵn sàng chạy Offline!`);
          } else {
            this.toast.error('Bộ nhớ trình duyệt đã đầy (QuotaExceeded), không thể lưu danh sách vé offline!');
          }
        } else {
          this.toast.error(res.message || 'Không thể đồng bộ danh sách vé cho sự kiện này.');
        }
      },
      error: err => {
        this.syncing.set(false);
        this.toast.error(err?.message || 'Không thể đồng bộ danh sách vé. Vui lòng kiểm tra kết nối mạng.');
      }
    });
  }

  uploadOfflineQueue(): void {
    const eventId = this.selectedEventId();
    if (!eventId) return;

    const queue = this.offlineService.getQueue(eventId);
    if (queue.length === 0) return;

    this.uploadingQueue.set(true);
    this.checkInApi.syncOfflineBatch(eventId, queue).subscribe({
      next: res => {
        this.uploadingQueue.set(false);
        if (res.success) {
          this.offlineService.clearQueue(eventId);
          this.offlineService.refreshCounts(this.selectedEventId());
          this.refreshStats();
          if (res.data) {
            const { successfullySynced, alreadyCheckedInCount, notFoundCount } = res.data;
            const summary = `Đồng bộ xong: ${successfullySynced} hợp lệ` +
              (alreadyCheckedInCount > 0 ? `, ${alreadyCheckedInCount} đã check-in trước` : '') +
              (notFoundCount > 0 ? `, ${notFoundCount} không khớp mã` : '') + '.';
            if (notFoundCount > 0 || alreadyCheckedInCount > 0) {
              this.toast.warning(summary);
            } else {
              this.toast.success(summary);
            }
          } else {
            this.toast.success(res.message || 'Đồng bộ danh sách vé ngoại tuyến lên máy chủ thành công!');
          }
        } else {
          this.toast.error(res.message || 'Không thể đồng bộ danh sách vé ngoại tuyến lên máy chủ.');
        }
      },
      error: err => {
        this.uploadingQueue.set(false);
        this.toast.error(err?.message || 'Lỗi kết nối khi đồng bộ vé ngoại tuyến lên máy chủ.');
      }
    });
  }

  onCameraScanned(decodedText: string): void {
    this.scanForm.patchValue({ qrInput: decodedText });
    this.processTicketScan(decodedText);
  }

  onScanSubmit(): void {
    if (this.scanForm.invalid || this.verifying()) return;
    const qrInput = this.scanForm.getRawValue().qrInput?.trim();
    if (qrInput) {
      this.processTicketScan(qrInput);
    }
  }

  private processTicketScan(qrInput: string): void {
    const eventId = this.selectedEventId();
    if (!eventId) {
      this.toast.warning('Vui lòng chọn sự kiện trước khi thực hiện soát vé.');
      return;
    }

    const reqSeq = ++this.scanRequestSeq;
    this.verifying.set(true);
    this.lastResult.set(null);

    if (!this.effectiveOnline()) {
      const offlineRes = this.offlineService.verifyOffline(eventId, qrInput);
      this.setCheckInResult(offlineRes, qrInput);
      this.scanForm.reset();
      this.verifying.set(false);
      this.refocusInput();
      return;
    }

    this.checkInApi.scanTicket(qrInput, eventId).subscribe({
      next: res => {
        if (reqSeq !== this.scanRequestSeq || eventId !== this.selectedEventId()) return;
        this.verifying.set(false);
        if (res.success && res.data) {
          this.setCheckInResult(res.data, qrInput);
          this.refreshStats();
        } else {
          const fallbackRes: CheckInResult = {
            status: 'INVALID',
            message: res.message || 'Máy chủ không thể xác thực mã vé này.'
          };
          this.setCheckInResult(fallbackRes, qrInput);
          this.toast.error(fallbackRes.message);
        }
        this.scanForm.reset();
        this.refocusInput();
      },
      error: err => {
        if (reqSeq !== this.scanRequestSeq || eventId !== this.selectedEventId()) return;
        const isNetworkError =
          (err instanceof HttpAppError && err.status === 0) ||
          (typeof navigator !== 'undefined' && !navigator.onLine);

        if (isNetworkError && eventId) {
          const offlineRes = this.offlineService.verifyOffline(eventId, qrInput);
          this.setCheckInResult(offlineRes, qrInput);
        } else {
          const serverErrorResult: CheckInResult = {
            status: 'INVALID',
            message: err?.message || 'Máy chủ từ chối xác thực vé. Vui lòng kiểm tra lại quyền hoặc trạng thái vé.'
          };
          this.setCheckInResult(serverErrorResult, qrInput);
          this.toast.error(serverErrorResult.message);
        }
        this.scanForm.reset();
        this.verifying.set(false);
        this.refocusInput();
      }
    });
  }

  private setCheckInResult(result: CheckInResult, rawInput: string): void {
    this.lastResult.set(result);

    const entry: RecentScanEntry = {
      id: ++this.scanSeq,
      scannedAt: new Date(),
      code: result.ticketCode || (rawInput.length > 24 ? rawInput.slice(0, 24) + '…' : rawInput),
      status: result.status,
      message: result.message,
      seatLabel: result.seatLabel,
      customerName: result.customerName
    };
    this.recentScans.update(list => [entry, ...list].slice(0, 10));

    if (this.soundEnabled()) {
      if (result.status === 'SUCCESS') {
        this.audio.playSuccess();
      } else if (result.status === 'ALREADY_USED') {
        this.audio.playAlarm();
      } else {
        this.audio.playWarning();
      }
    }

    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        if (result.status === 'SUCCESS') {
          navigator.vibrate([100]);
        } else {
          navigator.vibrate([200, 100, 200]);
        }
      } catch {
        // ignore vibration errors on unsupported browsers
      }
    }
  }

  private refocusInput(): void {
    setTimeout(() => this.qrInputEl?.nativeElement.focus(), 50);
  }
}
