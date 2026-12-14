import { Component, OnDestroy, inject, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Html5Qrcode } from 'html5-qrcode';
import { ToastService } from '../../../shared/ui/toast/toast.service';

@Component({
  selector: 'app-scanner-camera-hud',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="glass-panel rounded-3xl p-6 sm:p-8 space-y-5 shadow-2xl relative overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div>
          <h2 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
            <span class="w-2.5 h-2.5 rounded-full bg-brand-cyan shadow-glow-cyan"></span>
            Quét Mã QR Trực Tiếp Bằng Camera
          </h2>
          <p class="text-xs text-slate-400">Đưa mã QR trên vé vào tâm ngắm HUD để giải mã chữ ký số tức thì</p>
        </div>
        <button
          type="button"
          (click)="toggleCamera()"
          [disabled]="disabled() && !cameraActive()"
          class="px-5 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl transition flex items-center gap-2 active:scale-95 shadow-lg disabled:opacity-40 disabled:cursor-not-allowed"
          [ngClass]="cameraActive() ? 'btn-danger-glow' : 'btn-primary-glow'">
          <span>{{ cameraActive() ? '⏹ Tắt Camera' : '▶ Bật Camera Quét Vé' }}</span>
        </button>
      </div>

      @if (cameraActive()) {
        <div class="relative rounded-2xl overflow-hidden border-2 border-brand-cyan/40 bg-black min-h-[340px] flex items-center justify-center shadow-glow-cyan">
          <div id="qr-reader" class="w-full"></div>

          <div class="absolute inset-8 pointer-events-none flex flex-col justify-between z-10">
            <div class="flex justify-between">
              <div class="w-8 h-8 border-t-4 border-l-4 border-brand-cyan shadow-glow-cyan"></div>
              <div class="w-8 h-8 border-t-4 border-r-4 border-brand-cyan shadow-glow-cyan"></div>
            </div>
            <div class="flex justify-between">
              <div class="w-8 h-8 border-b-4 border-l-4 border-brand-cyan shadow-glow-cyan"></div>
              <div class="w-8 h-8 border-b-4 border-r-4 border-brand-cyan shadow-glow-cyan"></div>
            </div>
          </div>

          @if (verifying()) {
            <div class="absolute inset-0 bg-canvas/85 flex items-center justify-center text-white text-xs font-black uppercase tracking-wider gap-3 z-30">
              <div class="w-6 h-6 rounded-full border-2 border-brand-cyan border-t-transparent animate-spin"></div>
              <span>Đang Đối Soát Chữ Ký Số HMAC...</span>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class ScannerCameraHudComponent implements OnDestroy {
  private readonly toast = inject(ToastService);

  readonly verifying = input<boolean>(false);
  readonly disabled = input<boolean>(false);
  readonly codeScanned = output<string>();

  readonly cameraActive = signal(false);

  private html5QrCode: Html5Qrcode | null = null;
  private startTimerId: number | null = null;
  private sessionToken = 0;
  private lastScannedText = '';
  private lastScannedTime = 0;

  toggleCamera(): void {
    if (this.cameraActive()) {
      this.stopCamera();
    } else if (!this.disabled()) {
      const token = ++this.sessionToken;
      this.cameraActive.set(true);
      this.startTimerId = window.setTimeout(() => this.startCamera(token), 150);
    }
  }

  private startCamera(token: number): void {
    if (token !== this.sessionToken || !this.cameraActive()) return;
    const readerElement = document.getElementById('qr-reader');
    if (!readerElement) return;

    const instance = new Html5Qrcode('qr-reader');
    this.html5QrCode = instance;

    instance.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
      (decodedText: string) => this.handleDecoded(decodedText),
      () => { /* frame without QR */ }
    ).then(() => {
      if (token !== this.sessionToken || this.html5QrCode !== instance) {
        // Only stop the stale stream; do NOT call clear() because a newer session may already own #qr-reader
        instance.stop().catch(() => undefined);
      }
    }).catch(() => {
      if (token !== this.sessionToken) return;
      if (this.html5QrCode === instance) {
        this.html5QrCode = null;
      }
      this.toast.error('Không thể mở Camera. Vui lòng cấp quyền truy cập Camera cho trình duyệt.');
      this.cameraActive.set(false);
    });
  }

  private handleDecoded(decodedText: string): void {
    const now = Date.now();
    if (this.verifying()) return;
    if (decodedText === this.lastScannedText && now - this.lastScannedTime < 2500) return;

    this.lastScannedText = decodedText;
    this.lastScannedTime = now;
    this.codeScanned.emit(decodedText);
  }

  private stopCamera(): void {
    const token = ++this.sessionToken;
    if (this.startTimerId !== null) {
      clearTimeout(this.startTimerId);
      this.startTimerId = null;
    }

    const instance = this.html5QrCode;
    this.html5QrCode = null;
    this.cameraActive.set(false);
    if (instance) {
      try {
        if (instance.isScanning) {
          instance.stop().then(() => {
            if (token === this.sessionToken && !this.cameraActive()) {
              try {
                instance.clear();
              } catch {
                // ignore DOM clear errors
              }
            }
          }).catch(() => undefined);
        } else {
          instance.clear();
        }
      } catch {
        // ignore stop errors on unmount
      }
    }
  }

  ngOnDestroy(): void {
    this.stopCamera();
  }
}
