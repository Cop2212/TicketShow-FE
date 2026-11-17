import { Component, OnDestroy, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Html5Qrcode } from 'html5-qrcode';
import { ApiService } from '../../core/services/api.service';
import { AudioService } from '../../core/services/audio.service';

interface CheckInResult {
  status: 'SUCCESS' | 'ALREADY_USED' | 'INVALID' | 'WRONG_EVENT';
  message: string;
  ticketCode?: string;
  customerName?: string;
  tierName?: string;
  seatLabel?: string;
  checkedInAt?: string;
}

interface OfflineTicket {
  ticketCode: string;
  qrCodeSignature: string;
  tierName: string;
  seatLabel: string;
  customerName: string;
  isCheckedIn: boolean;
}

interface CheckInStats {
  totalTickets: number;
  checkedInCount: number;
  remainingCount: number;
  checkInRate: number;
}

@Component({
  selector: 'app-staff-scanner',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-8 space-y-8">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div class="flex items-center gap-2 mb-2">
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <span>📷 CỔNG SOÁT VÉ E-TICKET REAL-TIME</span>
            </span>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold"
              [ngClass]="effectiveOnline() ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'">
              <span class="w-2 h-2 rounded-full" [ngClass]="effectiveOnline() ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'"></span>
              <span>{{ effectiveOnline() ? 'CHẾ ĐỘ ONLINE' : 'CHẾ ĐỘ NGOẠI TUYẾN (OFFLINE)' }}</span>
            </span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-white">Soát vé E-Ticket tại cổng</h1>
          <p class="text-xs text-slate-400">Kiểm tra chữ ký số HMAC & ngăn chặn gian lận vé quét trùng lặp</p>
        </div>

        <!-- Actions -->
        <div class="flex flex-wrap items-center gap-3">
          <button (click)="toggleForceOffline()"
            class="px-3 py-2 text-xs font-semibold rounded-xl border transition flex items-center gap-1.5"
            [ngClass]="forceOffline() ? 'bg-amber-600 text-white border-amber-500' : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'">
            <span>{{ forceOffline() ? '📡 Thoát giả lập Offline' : '🔌 Giả lập mất mạng' }}</span>
          </button>

          <button (click)="syncOfflineManifest()" [disabled]="syncing()"
            class="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-800 hover:bg-slate-700 text-purple-300 border border-slate-700 transition flex items-center gap-2">
            <span>📥</span>
            <span>{{ syncing() ? 'Đang tải...' : 'Tải vé Offline (' + offlineCount() + ')' }}</span>
          </button>

          @if (pendingSyncCount() > 0) {
            <button (click)="uploadOfflineQueue()" [disabled]="uploadingQueue()"
              class="px-4 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/30 transition flex items-center gap-2 animate-bounce">
              <span>📤</span>
              <span>{{ uploadingQueue() ? 'Đang tải lên...' : 'Đồng bộ ' + pendingSyncCount() + ' vé offline' }}</span>
            </button>
          }
        </div>
      </div>

      <!-- Live Stats Header -->
      @if (stats()) {
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div class="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
            <span class="text-[11px] text-slate-400 font-semibold uppercase">Tổng vé bán ra</span>
            <p class="text-2xl font-extrabold text-white mt-1">{{ stats()?.totalTickets }}</p>
          </div>
          <div class="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
            <span class="text-[11px] text-emerald-400 font-semibold uppercase">Đã qua cổng</span>
            <p class="text-2xl font-extrabold text-emerald-400 mt-1">{{ stats()?.checkedInCount }}</p>
          </div>
          <div class="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
            <span class="text-[11px] text-slate-400 font-semibold uppercase">Chưa check-in</span>
            <p class="text-2xl font-extrabold text-slate-300 mt-1">{{ stats()?.remainingCount }}</p>
          </div>
          <div class="p-4 bg-slate-900 border border-slate-800 rounded-2xl text-center">
            <span class="text-[11px] text-purple-400 font-semibold uppercase">Tỷ lệ Check-in</span>
            <p class="text-2xl font-extrabold text-purple-400 mt-1">{{ stats()?.checkInRate }}%</p>
          </div>
        </div>
      }

      <!-- Live Camera Scanner Viewport -->
      <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 shadow-xl">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
          <div>
            <h2 class="text-base font-bold text-white flex items-center gap-2">
              <span>📷</span>
              <span>Quét mã QR trực tiếp qua Camera</span>
            </h2>
            <p class="text-xs text-slate-400">Đưa mã QR trên vé vào khung quét camera để nhận diện tự động</p>
          </div>
          <button type="button" (click)="toggleCamera()"
            class="px-5 py-2.5 text-xs font-bold rounded-xl transition flex items-center gap-2"
            [ngClass]="cameraActive() ? 'bg-rose-600 hover:bg-rose-500 text-white' : 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-lg shadow-purple-600/30'">
            <span>{{ cameraActive() ? '⏹ Tắt Camera' : '▶ Bật Camera quét vé' }}</span>
          </button>
        </div>

        @if (cameraActive()) {
          <div class="relative rounded-2xl overflow-hidden border-2 border-purple-500/40 bg-black min-h-[320px] flex items-center justify-center">
            <div id="qr-reader" class="w-full"></div>
            @if (verifying()) {
              <div class="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center text-white text-sm font-bold gap-2 z-20">
                <span class="animate-spin text-xl">⏳</span>
                <span>Đang đối soát chữ ký số HMAC...</span>
              </div>
            }
          </div>
        }
      </div>

      <!-- Manual Scan Input Panel (Fallback) -->
      <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
        <form [formGroup]="scanForm" (ngSubmit)="onScanSubmit()" class="space-y-4">
          <label class="block text-sm font-bold text-white">
            Nhập hoặc dán chuỗi ký số QR (Dành cho máy quét mã vạch USB / Keyboard Wedge):
          </label>
          <div class="flex gap-3">
            <input type="text" formControlName="qrInput" placeholder='Paste chuỗi JSON QR {"payload":...,"signature":...}'
              class="flex-1 px-4 py-3 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder-slate-600 focus:outline-none focus:border-purple-500 font-mono" />
            <button type="submit" [disabled]="scanForm.invalid || verifying()"
              class="px-6 py-3 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 text-white font-bold rounded-xl transition text-sm shrink-0 shadow-lg shadow-purple-600/30">
              {{ verifying() ? 'Đang kiểm tra...' : '⚡ Quét vé' }}
            </button>
          </div>
        </form>

        <!-- Scanner Result Alert -->
        @if (lastResult()) {
          <div class="p-6 rounded-2xl border transition-all duration-200"
            [ngClass]="{
              'bg-emerald-500/15 border-emerald-500/40 text-emerald-200': lastResult()?.status === 'SUCCESS',
              'bg-rose-500/15 border-rose-500/40 text-rose-200': lastResult()?.status === 'ALREADY_USED',
              'bg-amber-500/15 border-amber-500/40 text-amber-200': lastResult()?.status === 'INVALID' || lastResult()?.status === 'WRONG_EVENT'
            }">
            <div class="flex items-start gap-4">
              <span class="text-3xl shrink-0">
                {{ lastResult()?.status === 'SUCCESS' ? '✅' : (lastResult()?.status === 'ALREADY_USED' ? '🚨' : '⚠️') }}
              </span>
              <div class="space-y-2 flex-1">
                <h3 class="text-lg font-extrabold tracking-tight">
                  {{ lastResult()?.message }}
                </h3>

                @if (lastResult()?.ticketCode) {
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 text-xs border-t border-white/10">
                    <div>
                      <span class="opacity-60 block">Mã vé:</span>
                      <span class="font-mono font-bold">{{ lastResult()?.ticketCode }}</span>
                    </div>
                    <div>
                      <span class="opacity-60 block">Vị trí ghế:</span>
                      <span class="font-bold">{{ lastResult()?.seatLabel }}</span>
                    </div>
                    <div>
                      <span class="opacity-60 block">Hạng vé:</span>
                      <span class="font-bold">{{ lastResult()?.tierName }}</span>
                    </div>
                    <div>
                      <span class="opacity-60 block">Khách hàng:</span>
                      <span class="font-bold">{{ lastResult()?.customerName }}</span>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class StaffScannerComponent implements OnInit, OnDestroy {
  private readonly api = inject(ApiService);
  private readonly fb = inject(FormBuilder);
  private readonly audio = inject(AudioService);

  readonly verifying = signal(false);
  readonly syncing = signal(false);
  readonly uploadingQueue = signal(false);
  readonly forceOffline = signal(false);
  readonly isOnline = signal(typeof navigator !== 'undefined' ? navigator.onLine : true);
  readonly lastResult = signal<CheckInResult | null>(null);
  readonly stats = signal<CheckInStats | null>(null);
  readonly offlineCount = signal(0);
  readonly pendingSyncCount = signal(0);
  readonly cameraActive = signal(false);

  readonly effectiveOnline = computed(() => this.isOnline() && !this.forceOffline());

  private currentEventId: string | null = null;
  private html5QrCode: Html5Qrcode | null = null;
  private lastScannedText = '';
  private lastScannedTime = 0;

  readonly scanForm = this.fb.group({
    qrInput: ['', [Validators.required]]
  });

  ngOnInit(): void {
    this.loadEventStats();
    this.checkLocalOfflineStorage();
    this.refreshPendingSyncCount();

    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => this.isOnline.set(true));
      window.addEventListener('offline', () => this.isOnline.set(false));
    }
  }

  ngOnDestroy(): void {
    this.stopCameraScanner();
  }

  toggleCamera(): void {
    if (this.cameraActive()) {
      this.stopCameraScanner();
    } else {
      this.cameraActive.set(true);
      setTimeout(() => this.startCameraScanner(), 150);
    }
  }

  private startCameraScanner(): void {
    const readerElement = document.getElementById('qr-reader');
    if (!readerElement) return;

    this.html5QrCode = new Html5Qrcode('qr-reader');

    const config = {
      fps: 10,
      qrbox: { width: 250, height: 250 },
      aspectRatio: 1.0
    };

    this.html5QrCode.start(
      { facingMode: 'environment' },
      config,
      (decodedText: string) => {
        this.handleQrScanSuccess(decodedText);
      },
      () => {
        // Scanning frame without QR, ignore
      }
    ).catch(err => {
      console.warn('Không thể truy cập camera:', err);
      alert('Không thể mở Camera. Vui lòng cấp quyền truy cập Camera cho trình duyệt.');
      this.cameraActive.set(false);
    });
  }

  private stopCameraScanner(): void {
    if (this.html5QrCode) {
      this.html5QrCode.stop().then(() => {
        this.html5QrCode?.clear();
        this.html5QrCode = null;
      }).catch(() => {
        this.html5QrCode = null;
      });
    }
    this.cameraActive.set(false);
  }

  private handleQrScanSuccess(decodedText: string): void {
    const now = Date.now();
    // Debounce: tránh quét liên tục cùng 1 mã trong vòng 2.5 giây
    if (decodedText === this.lastScannedText && (now - this.lastScannedTime < 2500)) {
      return;
    }

    this.lastScannedText = decodedText;
    this.lastScannedTime = now;

    this.scanForm.patchValue({ qrInput: decodedText });
    this.processTicketScan(decodedText);
  }

  toggleForceOffline(): void {
    this.forceOffline.update(v => !v);
  }

  private loadEventStats(): void {
    this.api.get<Array<{ id: string }>>('events').subscribe({
      next: res => {
        if (res.success && res.data && res.data.length > 0) {
          this.currentEventId = res.data[0].id;
          this.refreshStats();
        }
      }
    });
  }

  private refreshStats(): void {
    if (!this.currentEventId) return;
    this.api.get<CheckInStats>(`check-in/stats/${this.currentEventId}`).subscribe({
      next: statsRes => {
        if (statsRes.success && statsRes.data) {
          this.stats.set(statsRes.data);
        }
      }
    });
  }

  private checkLocalOfflineStorage(): void {
    const cached = localStorage.getItem('offline_tickets_manifest');
    if (cached) {
      try {
        const parsed: unknown = JSON.parse(cached);
        if (Array.isArray(parsed)) {
          this.offlineCount.set(parsed.length);
        }
      } catch {
        this.offlineCount.set(0);
      }
    }
  }

  private refreshPendingSyncCount(): void {
    const queueStr = localStorage.getItem('offline_checkin_queue');
    if (queueStr) {
      try {
        const queue: unknown = JSON.parse(queueStr);
        if (Array.isArray(queue)) {
          this.pendingSyncCount.set(queue.length);
          return;
        }
      } catch {
        // ignore
      }
    }
    this.pendingSyncCount.set(0);
  }

  syncOfflineManifest(): void {
    if (!this.currentEventId) return;
    this.syncing.set(true);

    this.api.get<OfflineTicket[]>(`check-in/manifest/${this.currentEventId}`).subscribe({
      next: res => {
        this.syncing.set(false);
        if (res.success && res.data) {
          localStorage.setItem('offline_tickets_manifest', JSON.stringify(res.data));
          this.offlineCount.set(res.data.length);
          alert(`Đã tải thành công ${res.data.length} vé về bộ nhớ thiết bị. Sẵn sàng chạy chế độ Offline!`);
        }
      },
      error: () => {
        this.syncing.set(false);
        alert('Không thể đồng bộ danh sách vé. Vui lòng kiểm tra lại kết nối mạng.');
      }
    });
  }

  uploadOfflineQueue(): void {
    if (!this.currentEventId) return;
    const queueStr = localStorage.getItem('offline_checkin_queue');
    if (!queueStr) return;

    let queue: Array<{ ticketCode: string; scannedAt: string }> = [];
    try {
      queue = JSON.parse(queueStr);
    } catch {
      return;
    }

    if (queue.length === 0) return;

    this.uploadingQueue.set(true);
    this.api.post<{ successfullySynced: number; totalSubmitted: number }>('check-in/sync-offline', {
      eventId: this.currentEventId,
      items: queue
    }).subscribe({
      next: res => {
        this.uploadingQueue.set(false);
        if (res.success) {
          localStorage.removeItem('offline_checkin_queue');
          this.pendingSyncCount.set(0);
          this.refreshStats();
          alert(res.message || 'Đồng bộ danh sách vé ngoại tuyến lên máy chủ thành công!');
        }
      },
      error: () => {
        this.uploadingQueue.set(false);
        alert('Lỗi kết nối khi đồng bộ vé ngoại tuyến lên máy chủ.');
      }
    });
  }

  onScanSubmit(): void {
    if (this.scanForm.invalid) return;

    const qrInput = this.scanForm.getRawValue().qrInput?.trim();
    if (!qrInput) return;

    this.processTicketScan(qrInput);
  }

  private processTicketScan(qrInput: string): void {
    this.verifying.set(true);
    this.lastResult.set(null);

    // If running in offline mode: execute offline check directly
    if (!this.effectiveOnline()) {
      this.executeOfflineCheck(qrInput);
      this.verifying.set(false);
      return;
    }

    // Online mode: call backend API
    this.api.post<CheckInResult>('check-in/scan', {
      qrCodeString: qrInput,
      eventId: this.currentEventId || undefined
    }).subscribe({
      next: res => {
        this.verifying.set(false);
        if (res.success && res.data) {
          this.setCheckInResult(res.data);
          this.scanForm.reset();
          this.refreshStats();
        }
      },
      error: () => {
        // Fallback to offline check if network unexpectedly drops
        this.executeOfflineCheck(qrInput);
        this.verifying.set(false);
      }
    });
  }

  private setCheckInResult(result: CheckInResult): void {
    this.lastResult.set(result);

    // Phát âm thanh phản hồi tức thì
    if (result.status === 'SUCCESS') {
      this.audio.playSuccess();
    } else if (result.status === 'ALREADY_USED') {
      this.audio.playAlarm();
    } else {
      this.audio.playWarning();
    }
  }

  private executeOfflineCheck(qrInput: string): void {
    let ticketCode = qrInput;
    try {
      const parsed = JSON.parse(qrInput);
      if (parsed.payload && parsed.payload.ticketCode) {
        ticketCode = parsed.payload.ticketCode;
      } else if (parsed.ticketCode) {
        ticketCode = parsed.ticketCode;
      }
    } catch {
      // use raw input
    }

    const cachedStr = localStorage.getItem('offline_tickets_manifest');
    if (!cachedStr) {
      this.setCheckInResult({
        status: 'INVALID',
        message: 'Chế độ Offline chưa được tải danh sách vé. Vui lòng bấm "Tải vé Offline" trước khi mất mạng.'
      });
      return;
    }

    let manifest: OfflineTicket[] = [];
    try {
      manifest = JSON.parse(cachedStr);
    } catch {
      manifest = [];
    }

    const ticket = manifest.find(t => t.ticketCode.toLowerCase() === ticketCode.toLowerCase());
    if (!ticket) {
      this.setCheckInResult({
        status: 'INVALID',
        message: 'VÉ KHÔNG HỢP LỆ (Không tìm thấy mã vé trong danh sách sự kiện offline)'
      });
      return;
    }

    if (ticket.isCheckedIn) {
      this.setCheckInResult({
        status: 'ALREADY_USED',
        message: '🚨 CẢNH BÁO GIAN LẬN: VÉ ĐÃ ĐƯỢC CHECK-IN RỒI! (Quét trùng lặp)',
        ticketCode: ticket.ticketCode,
        customerName: ticket.customerName,
        tierName: ticket.tierName,
        seatLabel: ticket.seatLabel
      });
      return;
    }

    // Valid offline scan
    ticket.isCheckedIn = true;
    localStorage.setItem('offline_tickets_manifest', JSON.stringify(manifest));

    const queueStr = localStorage.getItem('offline_checkin_queue');
    let queue: Array<{ ticketCode: string; scannedAt: string }> = [];
    if (queueStr) {
      try { queue = JSON.parse(queueStr); } catch { queue = []; }
    }
    queue.push({ ticketCode: ticket.ticketCode, scannedAt: new Date().toISOString() });
    localStorage.setItem('offline_checkin_queue', JSON.stringify(queue));
    this.pendingSyncCount.set(queue.length);

    this.setCheckInResult({
      status: 'SUCCESS',
      message: `✅ CHECK-IN NGOẠI TUYẾN THÀNH CÔNG! Ghế: ${ticket.seatLabel} (Đã lưu vào hàng đợi đồng bộ)`,
      ticketCode: ticket.ticketCode,
      customerName: ticket.customerName,
      tierName: ticket.tierName,
      seatLabel: ticket.seatLabel,
      checkedInAt: new Date().toISOString()
    });

    this.scanForm.reset();
  }
}
