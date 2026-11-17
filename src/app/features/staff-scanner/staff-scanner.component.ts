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
    <div class="max-w-4xl mx-auto px-4 py-8 space-y-8 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div class="flex items-center gap-2 mb-2">
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30 shadow-[0_0_12px_rgba(6,182,212,0.2)]">
              <span>📷 CỔNG SOÁT VÉ E-TICKET HUD</span>
            </span>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black tracking-wider uppercase border"
              [ngClass]="effectiveOnline() ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/30'">
              <span class="w-2 h-2 rounded-full" [ngClass]="effectiveOnline() ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'"></span>
              <span>{{ effectiveOnline() ? 'CHẾ ĐỘ ONLINE' : 'CHẾ ĐỘ NGOẠI TUYẾN (OFFLINE)' }}</span>
            </span>
          </div>
          <h1 class="text-2xl sm:text-4xl font-black text-white tracking-tight">Soát Vé E-Ticket Tại Cổng</h1>
          <p class="text-xs text-slate-400 mt-1">
            Xác thực chữ ký số HMAC-SHA256 & Chống gian lận quét trùng vé theo thời gian thực
          </p>
        </div>

        <!-- Actions Toolbar -->
        <div class="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            (click)="toggleForceOffline()"
            class="px-3.5 py-2 text-xs font-bold rounded-xl border transition flex items-center gap-1.5 active:scale-95"
            [ngClass]="forceOffline() ? 'bg-amber-600 text-white border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.4)]' : 'glass-panel text-slate-300 border-white/10 hover:text-white hover:bg-white/10'">
            <span>{{ forceOffline() ? '📡 Thoát Giả Lập' : '🔌 Giả Lập Mất Mạng' }}</span>
          </button>

          <button
            type="button"
            (click)="syncOfflineManifest()"
            [disabled]="syncing()"
            class="px-3.5 py-2 text-xs font-bold rounded-xl glass-panel text-neon-cyan border border-neon-cyan/30 hover:bg-neon-cyan/10 transition flex items-center gap-1.5 active:scale-95">
            <span>📥</span>
            <span>{{ syncing() ? 'Đang nạp...' : 'Nạp Offline (' + offlineCount() + ')' }}</span>
          </button>

          @if (pendingSyncCount() > 0) {
            <button
              type="button"
              (click)="uploadOfflineQueue()"
              [disabled]="uploadingQueue()"
              class="px-4 py-2 text-xs font-black rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-600/30 transition flex items-center gap-1.5 animate-bounce">
              <span>📤</span>
              <span>{{ uploadingQueue() ? 'Đang đồng bộ...' : 'Đồng bộ ' + pendingSyncCount() + ' vé offline' }}</span>
            </button>
          }
        </div>
      </div>

      <!-- Live KPI Stats Grid -->
      @if (stats()) {
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div class="glass-card border border-white/10 rounded-2xl p-4 text-center">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Tổng Vé Bán Ra</span>
            <p class="text-2xl sm:text-3xl font-black text-white mt-1 font-mono">{{ stats()?.totalTickets }}</p>
          </div>
          <div class="glass-card border border-emerald-500/30 rounded-2xl p-4 text-center shadow-[0_0_15px_rgba(16,185,129,0.15)]">
            <span class="text-[10px] font-black text-emerald-400 uppercase tracking-wider">Đã Qua Cổng</span>
            <p class="text-2xl sm:text-3xl font-black text-neon-emerald mt-1 font-mono drop-shadow-[0_0_10px_rgba(16,185,129,0.5)]">
              {{ stats()?.checkedInCount }}
            </p>
          </div>
          <div class="glass-card border border-white/10 rounded-2xl p-4 text-center">
            <span class="text-[10px] font-black text-slate-400 uppercase tracking-wider">Chưa Check-in</span>
            <p class="text-2xl sm:text-3xl font-black text-slate-300 mt-1 font-mono">{{ stats()?.remainingCount }}</p>
          </div>
          <div class="glass-card border border-neon-violet/30 rounded-2xl p-4 text-center shadow-[0_0_15px_rgba(139,92,246,0.15)]">
            <span class="text-[10px] font-black text-neon-violet uppercase tracking-wider">Tỷ Lệ Check-in</span>
            <p class="text-2xl sm:text-3xl font-black text-neon-violet mt-1 font-mono drop-shadow-[0_0_10px_rgba(139,92,246,0.5)]">
              {{ stats()?.checkInRate }}%
            </p>
          </div>
        </div>
      }

      <!-- Cyberpunk Sci-Fi Camera HUD Viewport -->
      <div class="glass-panel border border-white/15 rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl relative overflow-hidden backdrop-blur-2xl">
        <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h2 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
              <span class="w-2.5 h-2.5 rounded-full bg-neon-cyan shadow-[0_0_8px_#06b6d4]"></span>
              Quét Mã QR Trực Tiếp Bằng Camera
            </h2>
            <p class="text-xs text-slate-400">Đưa mã QR trên vé vào tâm ngắm HUD để giải mã chữ ký số tức thì</p>
          </div>
          <button
            type="button"
            (click)="toggleCamera()"
            class="px-5 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition flex items-center gap-2 active:scale-95 shadow-lg"
            [ngClass]="cameraActive() ? 'bg-neon-rose text-white shadow-neon-rose/30 hover:bg-rose-600' : 'btn-primary-glow'">
            <span>{{ cameraActive() ? '⏹ Tắt Camera' : '▶ Bật Camera Quét Vé' }}</span>
          </button>
        </div>

        @if (cameraActive()) {
          <div class="relative rounded-2xl overflow-hidden border-2 border-neon-cyan/40 bg-black min-h-[340px] flex items-center justify-center shadow-[0_0_30px_rgba(6,182,212,0.2)]">
            <div id="qr-reader" class="w-full"></div>

            <!-- Sci-Fi HUD Reticle Brackets -->
            <div class="absolute inset-8 pointer-events-none flex flex-col justify-between z-10">
              <div class="flex justify-between">
                <div class="w-8 h-8 border-t-4 border-l-4 border-neon-cyan shadow-[0_0_10px_#06b6d4]"></div>
                <div class="w-8 h-8 border-t-4 border-r-4 border-neon-cyan shadow-[0_0_10px_#06b6d4]"></div>
              </div>
              <div class="flex justify-between">
                <div class="w-8 h-8 border-b-4 border-l-4 border-neon-cyan shadow-[0_0_10px_#06b6d4]"></div>
                <div class="w-8 h-8 border-b-4 border-r-4 border-neon-cyan shadow-[0_0_10px_#06b6d4]"></div>
              </div>
            </div>

            <!-- Animated Laser Sweep Line -->
            <div class="absolute inset-x-8 h-0.5 bg-gradient-to-r from-transparent via-neon-cyan to-transparent shadow-[0_0_15px_#06b6d4] animate-laser pointer-events-none z-10"></div>

            <!-- Verifying state overlay -->
            @if (verifying()) {
              <div class="absolute inset-0 bg-obsidian-base/85 backdrop-blur-md flex items-center justify-center text-white text-xs font-black uppercase tracking-wider gap-3 z-30">
                <div class="w-6 h-6 rounded-full border-2 border-neon-cyan border-t-transparent animate-spin"></div>
                <span>Đang Đối Soát Chữ Ký Số HMAC...</span>
              </div>
            }
          </div>
        }
      </div>

      <!-- Manual Barcode Scanner Wedge Input (Hardware gun / Paste) -->
      <div class="glass-card border border-white/10 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-2xl">
        <form [formGroup]="scanForm" (ngSubmit)="onScanSubmit()" class="space-y-3">
          <label class="block text-xs font-black text-slate-300 uppercase tracking-wider">
            Nhập hoặc Quét Bằng Máy Quét Mã Vạch Cầm Tay (Wedge / USB / 2D Scanner):
          </label>
          <div class="flex gap-3">
            <input
              type="text"
              formControlName="qrInput"
              placeholder='Nhập mã vé hoặc dán chuỗi JSON HMAC {"payload":...,"signature":...}'
              class="input-glow flex-1 px-4 py-3 rounded-xl text-xs text-white placeholder-slate-500 font-mono" />
            <button
              type="submit"
              [disabled]="scanForm.invalid || verifying()"
              class="btn-primary-glow px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 flex items-center gap-1.5">
              <span>⚡</span>
              <span>{{ verifying() ? 'Đang Kiểm Tra...' : 'Quét Vé' }}</span>
            </button>
          </div>
        </form>

        <!-- Scanner Result HUD Alert Card -->
        @if (lastResult()) {
          <div class="p-6 rounded-2xl border transition-all duration-300 shadow-2xl"
            [ngClass]="{
              'bg-emerald-500/15 border-emerald-500/60 shadow-[0_0_25px_rgba(16,185,129,0.3)] text-emerald-200': lastResult()?.status === 'SUCCESS',
              'bg-rose-500/15 border-rose-500/60 shadow-[0_0_25px_rgba(244,63,94,0.3)] text-rose-200 animate-shake': lastResult()?.status === 'ALREADY_USED',
              'bg-amber-500/15 border-amber-500/60 shadow-[0_0_25px_rgba(245,158,11,0.3)] text-amber-200': lastResult()?.status === 'INVALID' || lastResult()?.status === 'WRONG_EVENT'
            }">
            <div class="flex items-start gap-4">
              <span class="text-4xl shrink-0">
                {{ lastResult()?.status === 'SUCCESS' ? '✅' : (lastResult()?.status === 'ALREADY_USED' ? '🚨' : '⚠️') }}
              </span>

              <div class="space-y-3 flex-1">
                <h3 class="text-lg font-black tracking-tight">
                  {{ lastResult()?.message }}
                </h3>

                @if (lastResult()?.ticketCode) {
                  <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs border-t border-white/10">
                    <div class="p-2 rounded-xl bg-obsidian-surface/60 border border-white/10">
                      <span class="text-slate-400 block text-[10px] font-bold uppercase">Mã Vé:</span>
                      <span class="font-mono font-black text-white mt-0.5 block">{{ lastResult()?.ticketCode }}</span>
                    </div>
                    <div class="p-2 rounded-xl bg-obsidian-surface/60 border border-white/10">
                      <span class="text-slate-400 block text-[10px] font-bold uppercase">Vị Trí Ghế:</span>
                      <span class="font-black text-neon-cyan mt-0.5 block text-sm">{{ lastResult()?.seatLabel }}</span>
                    </div>
                    <div class="p-2 rounded-xl bg-obsidian-surface/60 border border-white/10">
                      <span class="text-slate-400 block text-[10px] font-bold uppercase">Hạng Vé:</span>
                      <span class="font-bold text-neon-violet mt-0.5 block">{{ lastResult()?.tierName }}</span>
                    </div>
                    <div class="p-2 rounded-xl bg-obsidian-surface/60 border border-white/10">
                      <span class="text-slate-400 block text-[10px] font-bold uppercase">Khách Hàng:</span>
                      <span class="font-bold text-white mt-0.5 block truncate">{{ lastResult()?.customerName }}</span>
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

    if (!this.effectiveOnline()) {
      this.executeOfflineCheck(qrInput);
      this.verifying.set(false);
      return;
    }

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
        this.executeOfflineCheck(qrInput);
        this.verifying.set(false);
      }
    });
  }

  private setCheckInResult(result: CheckInResult): void {
    this.lastResult.set(result);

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
