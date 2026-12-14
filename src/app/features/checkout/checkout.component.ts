import { Component, DestroyRef, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { OrderApiService } from '../../core/services/api/order-api.service';
import { OrderDetailResponse } from '../../core/models';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../shared/ui/confirm-modal/confirm-modal.service';
import { LoadingStateComponent } from '../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state.component';

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LoadingStateComponent, ErrorStateComponent],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-10 space-y-8 animate-fade-in">
      <!-- Checkout Header -->
      <div class="text-center space-y-3">
        <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 shadow-glow-cyan">
          <span class="w-2 h-2 rounded-full bg-brand-cyan animate-pulse"></span>
          <span>CỔNG THANH TOÁN BẢO MẬT SSL 256-BIT</span>
        </div>
        <h1 class="text-3xl sm:text-5xl font-black text-white tracking-tight">
          Xác Nhận Đặt Vé & Thanh Toán
        </h1>
        <p class="text-xs sm:text-sm text-slate-400 max-w-lg mx-auto">
          Ghế của bạn đang được khóa độc quyền trên hệ thống Redis. Vui lòng hoàn tất thanh toán trước khi thời gian giữ chỗ kết thúc.
        </p>
      </div>

      @if (loading()) {
        <app-loading-state message="Đang nạp thông tin đơn giữ chỗ..." />
      } @else if (loadError()) {
        <app-error-state
          title="Không thể tải thông tin đơn hàng"
          [message]="loadError()!"
          (retry)="retryLoad()" />
      } @else if (isRefunded()) {
        <div class="p-10 glass-panel rounded-3xl text-center space-y-4 max-w-md mx-auto shadow-2xl border border-brand-cyan/30">
          <span class="text-5xl block">💸</span>
          <h2 class="text-lg font-black text-white">Đơn Hàng Đã Được Hoàn Tiền</h2>
          <p class="text-xs text-slate-400 leading-relaxed">
            Đơn đặt vé này đã được xử lý hoàn tiền trước đó. Các vị trí vé liên quan không còn hiệu lực thanh toán.
          </p>
          <a routerLink="/" class="btn-primary-glow inline-block px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider">
            Quay Về Trang Chủ
          </a>
        </div>
      } @else if (!order() || isExpired()) {
        <div class="p-10 glass-panel rounded-3xl text-center space-y-4 max-w-md mx-auto shadow-2xl border border-brand-coral/30">
          <span class="text-5xl block">⏱️</span>
          <h2 class="text-lg font-black text-white">
            {{ isExpired() ? 'Đơn Giữ Chỗ Đã Hết Hạn hoặc Bị Hủy' : 'Không Tìm Thấy Đơn Hàng' }}
          </h2>
          <p class="text-xs text-slate-400 leading-relaxed">
            Thời gian giữ chỗ 5 phút đã kết thúc hoặc đơn hàng đã bị hủy. Các vị trí ghế đã được tự động giải phóng về trạng thái khả dụng.
          </p>
          <a routerLink="/" class="btn-primary-glow inline-block px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider">
            Quay Về Trang Chủ Chọn Lại
          </a>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <!-- Left: Order Details & Seat Summary (2 cols) -->
          <div class="md:col-span-2 space-y-6">
            <div class="px-4 py-3 rounded-2xl bg-brand-amber/10 border border-brand-amber/30 text-xs text-brand-amber flex items-center gap-2.5">
              <span class="text-base shrink-0">🧪</span>
              <span><strong>Chế độ thanh toán mô phỏng (Sandbox):</strong> Giao dịch được xác nhận trực tiếp trên máy chủ thử nghiệm để cấp vé E-Ticket QR ngay lập tức.</span>
            </div>

            <div class="glass-card rounded-3xl p-6 space-y-5 shadow-2xl">
              @if (eventSummary(); as evInfo) {
                <div class="p-4 rounded-2xl bg-canvas-surface border border-brand-cyan/25 space-y-1.5">
                  <span class="text-[10px] font-black uppercase tracking-wider text-brand-cyan">🎪 Sự Kiện Đã Chọn</span>
                  <h2 class="text-base font-black text-white leading-snug">{{ evInfo.title }}</h2>
                  <div class="flex flex-wrap items-center gap-4 text-xs text-slate-300">
                    @if (evInfo.venueName) {
                      <span>📍 {{ evInfo.venueName }}</span>
                    }
                    @if (evInfo.startTime) {
                      <span>📅 {{ evInfo.startTime | date:'HH:mm • dd/MM/yyyy' }}</span>
                    }
                  </div>
                </div>
              }

              <div class="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span class="text-[10px] font-mono text-brand-cyan block uppercase tracking-wider font-bold">Mã Đơn Giữ Chỗ:</span>
                  <span class="text-lg font-black text-white font-mono tracking-wide">{{ order()?.orderCode }}</span>
                </div>
                <div class="text-right">
                  <span class="text-[10px] text-slate-400 block uppercase tracking-wider font-bold">Khách Hàng Nhận Vé:</span>
                  <span class="text-xs font-black text-white">{{ order()?.customerName }}</span>
                  <p class="text-[10px] text-slate-400 font-mono">{{ order()?.customerEmail }}</p>
                </div>
              </div>

              <!-- Selected Seats / Tiers -->
              <div>
                <h3 class="text-xs font-black text-slate-300 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-brand-emerald shadow-glow-emerald"></span>
                  Vị trí vé đã khóa độc quyền:
                </h3>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  @for (t of order()?.tickets; track t.id) {
                    <div class="p-3 bg-canvas-card border border-white/10 rounded-2xl flex items-center justify-between hover:border-brand-cyan/40 transition">
                      <div>
                        <span class="text-xs font-black text-brand-cyan font-mono">{{ t.seatLabel }}</span>
                        <p class="text-[10px] text-slate-400 mt-0.5">{{ t.tierName || 'Vé Sự Kiện' }}</p>
                      </div>
                      <span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-brand-emerald/15 text-brand-emerald border border-brand-emerald/40 uppercase">
                        ĐÃ KHÓA
                      </span>
                    </div>
                  }
                </div>
              </div>

              <!-- Price Breakdown -->
              <div class="pt-4 border-t border-white/10 space-y-2 text-xs">
                <div class="flex justify-between text-slate-400">
                  <span>Số lượng vé:</span>
                  <span class="font-bold text-white">{{ order()?.tickets?.length }} vé</span>
                </div>
                <div class="flex justify-between text-slate-400">
                  <span>Phí dịch vụ nền tảng:</span>
                  <span class="text-brand-cyan font-bold">Miễn phí (0 ₫)</span>
                </div>
                <div class="flex justify-between items-baseline text-sm pt-3 border-t border-white/10 font-bold">
                  <span class="text-white uppercase tracking-wider text-xs">Tổng tiền thanh toán:</span>
                  <span class="text-2xl font-black text-brand-emerald tracking-tight drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                    {{ order()?.totalAmount | number:'1.0-0' }} ₫
                  </span>
                </div>
              </div>
            </div>

            <!-- Payment Methods Selector -->
            <div class="glass-card rounded-3xl p-6 space-y-4 shadow-2xl">
              <h3 class="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <span class="text-brand-cyan">💳</span>
                Chọn Phương Thức Thanh Toán:
              </h3>
              <div class="space-y-3">
                <label class="flex items-center justify-between p-4 rounded-2xl cursor-pointer transition border"
                  [ngClass]="selectedGateway === 'VNPAY_QR' ? 'border-brand-cyan bg-brand-cyan/10 shadow-glow-cyan' : 'border-white/10 bg-canvas-card/60 hover:border-white/20'">
                  <div class="flex items-center gap-3.5">
                    <input type="radio" name="gateway" value="VNPAY_QR" [(ngModel)]="selectedGateway" class="accent-brand-cyan scale-110" />
                    <div>
                      <p class="text-xs font-black text-white flex items-center gap-2">
                        <span>VNPAY-QR / VietQR 247</span>
                        <span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40">KHUYÊN DÙNG</span>
                      </p>
                      <p class="text-[11px] text-slate-400 mt-0.5">Quét mã bằng hơn 40 App Ngân hàng (Vietcombank, MB, Techcombank, BIDV...)</p>
                    </div>
                  </div>
                  <span class="text-2xl">🏦</span>
                </label>

                @if (selectedGateway === 'VNPAY_QR') {
                  <div class="p-4 bg-canvas-surface border border-brand-cyan/30 rounded-2xl flex flex-col sm:flex-row items-center gap-4 animate-fade-in">
                    <div class="w-32 h-32 bg-white p-2 rounded-xl flex items-center justify-center shrink-0 shadow-lg">
                      @if (order()?.paymentQrCodeImage; as qrBase64) {
                        <img [src]="'data:image/png;base64,' + qrBase64" alt="VietQR" class="w-full h-full object-contain" />
                      } @else {
                        <span class="text-[10px] font-mono text-slate-700 text-center font-bold">QR<br/>{{ order()?.orderCode }}</span>
                      }
                    </div>
                    <div class="space-y-1.5 text-xs w-full">
                      <div class="flex justify-between border-b border-white/10 pb-1">
                        <span class="text-slate-400">Ngân hàng:</span>
                        <span class="font-bold text-white">MB BANK (Quân Đội)</span>
                      </div>
                      <div class="flex items-center justify-between border-b border-white/10 pb-1.5 gap-2">
                        <span class="text-slate-400">Số tài khoản:</span>
                        <div class="flex items-center gap-2">
                          <span class="font-mono font-black text-brand-cyan">888899998888</span>
                          <button type="button" (click)="copyToClipboard('888899998888', 'Số tài khoản')"
                            class="btn-glass px-2 py-0.5 rounded-lg text-[10px] font-bold">
                            📋 Sao chép
                          </button>
                        </div>
                      </div>
                      <div class="flex items-center justify-between border-b border-white/10 pb-1.5 gap-2">
                        <span class="text-slate-400">Nội dung CK:</span>
                        <div class="flex items-center gap-2">
                          <span class="font-mono font-black text-brand-cyan">{{ order()?.orderCode }}</span>
                          <button type="button" (click)="copyToClipboard(order()?.orderCode || '', 'Nội dung chuyển khoản')"
                            class="btn-glass px-2 py-0.5 rounded-lg text-[10px] font-bold">
                            📋 Sao chép
                          </button>
                        </div>
                      </div>
                      <p class="text-[10px] text-brand-emerald font-semibold pt-1">
                        ✓ Quét mã trên hoặc bấm nút thanh toán để hệ thống tự động kiểm tra đối soát.
                      </p>
                    </div>
                  </div>
                }

                <label class="flex items-center justify-between p-4 rounded-2xl cursor-pointer transition border"
                  [ngClass]="selectedGateway === 'MOMO' ? 'border-brand-cyan bg-brand-cyan/10 shadow-glow-cyan' : 'border-white/10 bg-canvas-card/60 hover:border-white/20'">
                  <div class="flex items-center gap-3.5">
                    <input type="radio" name="gateway" value="MOMO" [(ngModel)]="selectedGateway" class="accent-brand-cyan scale-110" />
                    <div>
                      <p class="text-xs font-black text-white">Ví Điện Tử MoMo</p>
                      <p class="text-[11px] text-slate-400 mt-0.5">Xác nhận thanh toán 1 chạm qua ứng dụng MoMo</p>
                    </div>
                  </div>
                  <span class="text-2xl">📱</span>
                </label>

                <label class="flex items-center justify-between p-4 rounded-2xl cursor-pointer transition border"
                  [ngClass]="selectedGateway === 'CREDIT_CARD' ? 'border-brand-cyan bg-brand-cyan/10 shadow-glow-cyan' : 'border-white/10 bg-canvas-card/60 hover:border-white/20'">
                  <div class="flex items-center gap-3.5">
                    <input type="radio" name="gateway" value="CREDIT_CARD" [(ngModel)]="selectedGateway" class="accent-brand-cyan scale-110" />
                    <div>
                      <p class="text-xs font-black text-white">Thẻ Quốc Tế (Visa / Mastercard / JCB)</p>
                      <p class="text-[11px] text-slate-400 mt-0.5">Xác thực mã 3D Secure bảo mật tuyệt đối</p>
                    </div>
                  </div>
                  <span class="text-2xl">💳</span>
                </label>
              </div>
            </div>
          </div>

          <!-- Right: Countdown Timer & Action Panel (1 col) -->
          <div class="space-y-6">
            <div class="glass-card border rounded-3xl p-6 text-center space-y-3 shadow-2xl transition duration-150"
              [ngClass]="secondsLeft() < 60 ? 'border-brand-coral shadow-glow-coral' : 'border-brand-cyan/40 shadow-glow-cyan'">
              <span class="text-[11px] font-black uppercase tracking-widest block"
                [ngClass]="secondsLeft() < 60 ? 'text-brand-coral' : 'text-brand-cyan'">
                Thời Gian Giữ Chỗ Còn Lại
              </span>
              <div class="text-5xl font-black font-mono tracking-wider drop-shadow-md"
                [ngClass]="secondsLeft() < 60 ? 'text-brand-coral' : 'text-white'">
                {{ formattedTimer() }}
              </div>
              <p class="text-[10px] text-slate-400 leading-relaxed">
                Sau thời gian này, Redis Worker sẽ tự động giải phóng ghế đã khóa về trạng thái Available.
              </p>
            </div>

            <button
              type="button"
              (click)="onConfirmPayment()"
              [disabled]="paying() || cancelling() || secondsLeft() <= 0"
              class="btn-primary-glow w-full py-4 px-6 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2">
              <span>⚡</span>
              <span>{{ paying() ? 'Đang xác thực giao dịch...' : 'Xác Nhận & Thanh Toán Ngay' }}</span>
            </button>

            <button
              type="button"
              (click)="onCancelOrder()"
              [disabled]="paying() || cancelling()"
              class="btn-danger-glow w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2">
              <span>❌</span>
              <span>{{ cancelling() ? 'Đang hủy giữ chỗ...' : 'Hủy Đơn & Chọn Lại Ghế' }}</span>
            </button>

            <div class="p-4 rounded-2xl bg-canvas-card border border-white/10 space-y-2.5 text-xs text-slate-400">
              <div class="flex items-center gap-2 text-slate-200">
                <span class="text-brand-cyan">🛡️</span>
                <span class="font-black text-xs uppercase tracking-wider">Mã Hóa QR HMAC-SHA256</span>
              </div>
              <p class="text-[11px] text-slate-400 leading-relaxed">
                Vé điện tử (E-ticket) sau khi thanh toán được kích hoạt chữ ký số chống vé giả mạo, lưu trực tiếp trong mục "Vé của tôi".
              </p>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class CheckoutComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly orderApi = inject(OrderApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  private readonly destroyRef = inject(DestroyRef);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly paying = signal(false);
  readonly cancelling = signal(false);
  readonly isExpired = signal(false);
  readonly isRefunded = signal(false);
  readonly order = signal<OrderDetailResponse | null>(null);
  readonly secondsLeft = signal(0);
  selectedGateway = 'VNPAY_QR';

  private currentOrderCode = '';
  private loadSeq = 0;
  private isDestroyed = false;
  private timerInterval: number | null = null;
  private deadlineMonoMs = 0;

  readonly eventSummary = computed(() => {
    const firstTicket = this.order()?.tickets?.[0];
    if (!firstTicket?.eventTitle) return null;
    return {
      title: firstTicket.eventTitle,
      venueName: firstTicket.venueName,
      startTime: firstTicket.startTime
    };
  });

  readonly formattedTimer = computed(() => {
    const sec = this.secondsLeft();
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  });

  ngOnInit(): void {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const code = params.get('orderCode');
        if (!code) {
          this.router.navigate(['/']);
          return;
        }
        this.currentOrderCode = code;
        this.stopTimer();
        this.isExpired.set(false);
        this.isRefunded.set(false);
        this.loadOrder(code);
      });
  }

  retryLoad(): void {
    if (this.currentOrderCode) {
      this.loadOrder(this.currentOrderCode);
    }
  }

  copyToClipboard(text: string, label: string): void {
    if (!text) return;
    navigator.clipboard?.writeText(text).then(() => {
      this.toast.success(`Đã sao chép ${label}: ${text}`);
    }).catch(() => {
      this.toast.info(`${label}: ${text}`);
    });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    this.stopTimer();
  }

  private loadOrder(orderCode: string): void {
    const seq = ++this.loadSeq;
    this.loading.set(true);
    this.loadError.set(null);

    this.orderApi.getOrderByCode(orderCode).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        if (seq !== this.loadSeq) return;
        this.loading.set(false);
        if (res.success && res.data) {
          this.order.set(res.data);

          if (res.data.paymentStatus === 'Paid') {
            this.persistLookupHints(res.data.customerEmail, res.data.orderCode);
            this.toast.success('Đơn hàng này đã được thanh toán thành công!');
            this.router.navigate(['/my-tickets']);
            return;
          }

          if (res.data.paymentStatus === 'Refunded') {
            this.isRefunded.set(true);
            this.secondsLeft.set(0);
            return;
          }

          if (res.data.paymentStatus === 'Failed') {
            this.isExpired.set(true);
            this.secondsLeft.set(0);
            return;
          }

          const remainingSec = typeof res.data.remainingSeconds === 'number' && res.data.remainingSeconds >= 0
            ? res.data.remainingSeconds
            : Math.max(0, Math.floor((new Date(res.data.expiresAt).getTime() - Date.now()) / 1000));

          if (remainingSec <= 0) {
            this.isExpired.set(true);
            this.secondsLeft.set(0);
            return;
          }

          // Dùng performance.now() cộng số giây còn lại từ máy chủ để miễn nhiễm lệch đồng hồ máy khách
          this.deadlineMonoMs = performance.now() + remainingSec * 1000;
          this.startTimer();
        }
      },
      error: err => {
        if (seq !== this.loadSeq) return;
        this.loading.set(false);
        this.loadError.set(err?.message || 'Không thể tải thông tin đơn hàng.');
      }
    });
  }

  private startTimer(): void {
    this.stopTimer();
    const updateRemaining = (): boolean => {
      if (this.paying() || this.cancelling()) {
        return true;
      }
      const left = Math.max(0, Math.floor((this.deadlineMonoMs - performance.now()) / 1000));
      this.secondsLeft.set(left);
      if (left <= 0) {
        this.stopTimer();
        this.isExpired.set(true);
        const currentOrder = this.order();
        if (currentOrder) {
          this.orderApi.cancelReservation(currentOrder.orderCode).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
            error: () => { /* worker có thể đã giải phóng trước đó */ }
          });
        }
        this.toast.warning('Hết thời gian giữ chỗ (5 phút). Ghế của bạn đã được giải phóng trên hệ thống.');
        return false;
      }
      return true;
    };

    if (!updateRemaining()) return;
    this.timerInterval = window.setInterval(() => {
      updateRemaining();
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerInterval !== null) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  private persistLookupHints(email: string, orderCode: string): void {
    try {
      sessionStorage.setItem('last_checkout_email', email);
      this.orderApi.saveOrderAccessToken(orderCode);
    } catch {
      /* ignore */
    }
  }

  onConfirmPayment(): void {
    const ord = this.order();
    if (!ord || this.isExpired() || this.secondsLeft() <= 0 || this.paying() || this.cancelling()) return;

    this.paying.set(true);
    this.orderApi.simulatePayment({
      orderId: ord.id,
      orderCode: ord.orderCode,
      paymentGateway: this.selectedGateway,
      success: true
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        this.paying.set(false);
        if (!res.success) {
          this.toast.error(res.message || 'Thanh toán không thành công. Vui lòng thử lại.');
          return;
        }
        this.stopTimer();
        this.persistLookupHints(ord.customerEmail, ord.orderCode);
        this.toast.success('Thanh toán thành công! Vé điện tử E-Ticket kèm mã QR ký số HMAC đã được khởi tạo.');
        this.router.navigate(['/my-tickets']);
      },
      error: err => {
        this.paying.set(false);
        this.toast.error(err?.message || 'Lỗi khi xử lý thanh toán.');
      }
    });
  }

  async onCancelOrder(): Promise<void> {
    if (this.paying() || this.cancelling()) return;
    const ord = this.order();
    this.cancelling.set(true);
    const confirmed = await this.confirmModal.confirm({
      title: 'Hủy Đơn Giữ Chỗ',
      message: 'Bạn có chắc chắn muốn hủy đơn hàng này và giải phóng ghế đã chọn?',
      confirmText: 'Hủy Giữ Chỗ',
      danger: true
    });
    if (this.isDestroyed) {
      return;
    }
    if (!confirmed) {
      this.cancelling.set(false);
      return;
    }

    this.stopTimer();
    if (ord?.orderCode) {
      this.orderApi.cancelReservation(ord.orderCode).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.cancelling.set(false);
          this.toast.info('Đã hủy giữ chỗ và giải phóng ghế.');
          this.router.navigate(['/']);
        },
        error: () => {
          this.cancelling.set(false);
          this.router.navigate(['/']);
        }
      });
    } else {
      this.cancelling.set(false);
      this.router.navigate(['/']);
    }
  }
}
