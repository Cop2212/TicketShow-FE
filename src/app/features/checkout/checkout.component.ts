import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

export interface OrderDetailTicket {
  id: string;
  ticketCode: string;
  eventTitle?: string;
  venueName?: string;
  startTime?: string;
  tierName?: string;
  seatLabel: string;
  status: string;
  qrCodeImage: string;
}

export interface OrderDetailResponse {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  paymentStatus: string;
  expiresAt: string;
  tickets: OrderDetailTicket[];
}

@Component({
  selector: 'app-checkout',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="max-w-4xl mx-auto px-4 py-10 space-y-8 animate-fade-in">
      <!-- Checkout Header -->
      <div class="text-center space-y-3">
        <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-black uppercase tracking-wider bg-neon-violet/10 text-neon-violet border border-neon-violet/30 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
          <span class="w-2 h-2 rounded-full bg-neon-cyan animate-pulse"></span>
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
        <div class="py-24 flex flex-col items-center justify-center space-y-4">
          <div class="w-12 h-12 rounded-full border-4 border-neon-cyan/20 border-t-neon-cyan animate-spin"></div>
          <span class="text-xs text-slate-400 font-mono tracking-widest uppercase">Đang nạp thông tin đơn giữ chỗ...</span>
        </div>
      } @else if (!order()) {
        <div class="p-10 glass-panel border border-white/10 rounded-3xl text-center space-y-4 max-w-md mx-auto shadow-2xl">
          <span class="text-5xl block">⚠️</span>
          <h2 class="text-lg font-black text-white">Không Tìm Thấy Đơn Hàng</h2>
          <p class="text-xs text-slate-400 leading-relaxed">
            Đơn hàng này không tồn tại hoặc thời gian giữ chỗ 5 phút đã hết hạn và ghế đã tự động được giải phóng.
          </p>
          <a routerLink="/" class="btn-primary-glow inline-block px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider">
            Quay Về Trang Chủ
          </a>
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <!-- Left: Order Details & Seat Summary (2 cols) -->
          <div class="md:col-span-2 space-y-6">
            <!-- Event & Seats Summary Card -->
            <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl backdrop-blur-2xl">
              <div class="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                <div>
                  <span class="text-[10px] font-mono text-neon-cyan block uppercase tracking-wider font-bold">Mã Đơn Giữ Chỗ:</span>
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
                  <span class="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#10b981]"></span>
                  Vị trí vé đã khóa độc quyền:
                </h3>
                <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  @for (t of order()?.tickets; track t.id) {
                    <div class="p-3 bg-obsidian-surface/90 border border-white/10 rounded-2xl flex items-center justify-between hover:border-neon-violet/40 transition">
                      <div>
                        <span class="text-xs font-black text-neon-cyan font-mono">{{ t.seatLabel }}</span>
                        <p class="text-[10px] text-slate-400 mt-0.5">{{ t.tierName || 'Vé Sự Kiện' }}</p>
                      </div>
                      <span class="text-[9px] font-black px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 uppercase">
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
                  <span class="text-neon-cyan font-bold">Miễn phí (0 ₫)</span>
                </div>
                <div class="flex justify-between items-baseline text-sm pt-3 border-t border-white/10 font-bold">
                  <span class="text-white uppercase tracking-wider text-xs">Tổng tiền thanh toán:</span>
                  <span class="text-2xl font-black text-neon-emerald tracking-tight drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                    {{ order()?.totalAmount | number }} ₫
                  </span>
                </div>
              </div>
            </div>

            <!-- Payment Methods Selector -->
            <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-4 shadow-2xl backdrop-blur-2xl">
              <h3 class="text-xs font-black text-white uppercase tracking-wider flex items-center gap-2">
                <span class="text-neon-cyan">💳</span>
                Chọn Phương Thức Thanh Toán:
              </h3>
              <div class="space-y-3">
                <label class="flex items-center justify-between p-4 rounded-2xl cursor-pointer transition border"
                  [ngClass]="selectedGateway === 'VNPAY_QR' ? 'border-neon-violet bg-neon-violet/10 shadow-[0_0_15px_rgba(139,92,246,0.2)]' : 'border-white/10 bg-obsidian-surface/60 hover:border-white/20'">
                  <div class="flex items-center gap-3.5">
                    <input type="radio" name="gateway" value="VNPAY_QR" [(ngModel)]="selectedGateway" class="accent-neon-violet scale-110" />
                    <div>
                      <p class="text-xs font-black text-white flex items-center gap-2">
                        <span>VNPAY-QR / VietQR 247</span>
                        <span class="px-2 py-0.5 rounded-full text-[9px] font-black bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/40">KHUYÊN DÙNG</span>
                      </p>
                      <p class="text-[11px] text-slate-400 mt-0.5">Quét mã bằng hơn 40 App Ngân hàng (Vietcombank, MB, Techcombank, BIDV...)</p>
                    </div>
                  </div>
                  <span class="text-2xl">🏦</span>
                </label>

                <!-- Simulated VietQR Display if VNPAY_QR selected -->
                @if (selectedGateway === 'VNPAY_QR') {
                  <div class="p-4 bg-obsidian-surface border border-neon-cyan/30 rounded-2xl flex flex-col sm:flex-row items-center gap-4 animate-fade-in">
                    <div class="w-32 h-32 bg-white p-2 rounded-xl flex items-center justify-center shrink-0 shadow-lg">
                      <img [src]="'https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=TICKETSHOW-' + order()?.orderCode" alt="VietQR" class="w-full h-full object-contain" />
                    </div>
                    <div class="space-y-1.5 text-xs w-full">
                      <div class="flex justify-between border-b border-white/10 pb-1">
                        <span class="text-slate-400">Ngân hàng:</span>
                        <span class="font-bold text-white">MB BANK (Quân Đội)</span>
                      </div>
                      <div class="flex justify-between border-b border-white/10 pb-1">
                        <span class="text-slate-400">Số tài khoản:</span>
                        <span class="font-mono font-black text-neon-cyan">888899998888</span>
                      </div>
                      <div class="flex justify-between border-b border-white/10 pb-1">
                        <span class="text-slate-400">Nội dung CK:</span>
                        <span class="font-mono font-black text-neon-violet">{{ order()?.orderCode }}</span>
                      </div>
                      <p class="text-[10px] text-emerald-400 font-semibold pt-1">
                        ✓ Quét mã trên hoặc bấm nút thanh toán để hệ thống tự động kiểm tra đối soát.
                      </p>
                    </div>
                  </div>
                }

                <label class="flex items-center justify-between p-4 rounded-2xl cursor-pointer transition border"
                  [ngClass]="selectedGateway === 'MOMO' ? 'border-neon-violet bg-neon-violet/10 shadow-[0_0_15px_rgba(139,92,246,0.2)]' : 'border-white/10 bg-obsidian-surface/60 hover:border-white/20'">
                  <div class="flex items-center gap-3.5">
                    <input type="radio" name="gateway" value="MOMO" [(ngModel)]="selectedGateway" class="accent-neon-violet scale-110" />
                    <div>
                      <p class="text-xs font-black text-white">Ví Điện Tử MoMo</p>
                      <p class="text-[11px] text-slate-400 mt-0.5">Xác nhận thanh toán 1 chạm qua ứng dụng MoMo</p>
                    </div>
                  </div>
                  <span class="text-2xl">📱</span>
                </label>

                <label class="flex items-center justify-between p-4 rounded-2xl cursor-pointer transition border"
                  [ngClass]="selectedGateway === 'CREDIT_CARD' ? 'border-neon-violet bg-neon-violet/10 shadow-[0_0_15px_rgba(139,92,246,0.2)]' : 'border-white/10 bg-obsidian-surface/60 hover:border-white/20'">
                  <div class="flex items-center gap-3.5">
                    <input type="radio" name="gateway" value="CREDIT_CARD" [(ngModel)]="selectedGateway" class="accent-neon-violet scale-110" />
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
            <!-- Countdown Timer Card -->
            <div class="glass-card border rounded-3xl p-6 text-center space-y-3 shadow-2xl transition duration-300"
              [ngClass]="secondsLeft() < 60 ? 'border-neon-rose shadow-[0_0_25px_rgba(244,63,94,0.35)]' : 'border-neon-violet/40 shadow-[0_0_20px_rgba(139,92,246,0.2)]'">
              <span class="text-[11px] font-black uppercase tracking-widest block"
                [ngClass]="secondsLeft() < 60 ? 'text-neon-rose animate-pulse' : 'text-neon-cyan'">
                Thời Gian Giữ Chỗ Còn Lại
              </span>
              <div class="text-5xl font-black font-mono tracking-wider drop-shadow-md"
                [ngClass]="secondsLeft() < 60 ? 'text-neon-rose animate-ping' : 'text-white'">
                {{ formattedTimer() }}
              </div>
              <p class="text-[10px] text-slate-400 leading-relaxed">
                Sau thời gian này, Redis Worker sẽ tự động giải phóng ghế đã khóa về trạng thái Available.
              </p>
            </div>

            <!-- Pay Now Button -->
            <button
              type="button"
              (click)="onConfirmPayment()"
              [disabled]="paying() || secondsLeft() <= 0"
              class="btn-primary-glow w-full py-4 px-6 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2">
              <span>⚡</span>
              <span>{{ paying() ? 'Đang xác thực giao dịch...' : 'Xác Nhận & Thanh Toán Ngay' }}</span>
            </button>

            <!-- Cancel Order Button -->
            <button
              type="button"
              (click)="onCancelOrder()"
              [disabled]="paying()"
              class="btn-danger-glow w-full py-3 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2">
              <span>❌</span>
              <span>Hủy Đơn & Chọn Lại Ghế</span>
            </button>

            <!-- Security Trust Badges -->
            <div class="p-4 rounded-2xl bg-obsidian-surface/60 border border-white/10 space-y-2.5 text-xs text-slate-400">
              <div class="flex items-center gap-2 text-slate-200">
                <span class="text-neon-cyan">🛡️</span>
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
  private readonly api = inject(ApiService);

  readonly loading = signal(true);
  readonly paying = signal(false);
  readonly order = signal<OrderDetailResponse | null>(null);
  readonly secondsLeft = signal(300);
  selectedGateway = 'VNPAY_QR';

  private timerInterval: number | null = null;

  readonly formattedTimer = computed(() => {
    const sec = this.secondsLeft();
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  });

  ngOnInit(): void {
    const code = this.route.snapshot.paramMap.get('orderCode');
    if (!code) {
      this.router.navigate(['/']);
      return;
    }
    this.loadOrder(code);
  }

  ngOnDestroy(): void {
    this.stopTimer();
  }

  private loadOrder(orderCode: string): void {
    this.loading.set(true);
    this.api.get<OrderDetailResponse>(`orders/${orderCode}`).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.order.set(res.data);

          if (res.data.paymentStatus === 'Paid') {
            alert('Đơn hàng này đã được thanh toán thành công!');
            this.router.navigate(['/my-tickets']);
            return;
          }

          const expiryDate = new Date(res.data.expiresAt).getTime();
          const now = Date.now();
          const remainingSec = Math.max(0, Math.floor((expiryDate - now) / 1000));
          this.startTimer(remainingSec > 0 ? remainingSec : 300);
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  private startTimer(seconds: number): void {
    this.stopTimer();
    this.secondsLeft.set(seconds);
    this.timerInterval = window.setInterval(() => {
      const left = this.secondsLeft() - 1;
      if (left <= 0) {
        this.stopTimer();
        this.secondsLeft.set(0);
        const currentOrder = this.order();
        if (currentOrder) {
          this.api.delete(`orders/${currentOrder.orderCode}/cancel`).subscribe();
        }
        alert('Hết thời gian giữ chỗ (5 phút). Ghế của bạn đã được giải phóng trên hệ thống.');
        this.router.navigate(['/']);
      } else {
        this.secondsLeft.set(left);
      }
    }, 1000);
  }

  private stopTimer(): void {
    if (this.timerInterval !== null) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }

  onConfirmPayment(): void {
    const ord = this.order();
    if (!ord) return;

    this.paying.set(true);
    this.api.post('payments/simulate', {
      orderId: ord.id,
      orderCode: ord.orderCode,
      paymentGateway: this.selectedGateway,
      success: true
    }).subscribe({
      next: () => {
        this.paying.set(false);
        this.stopTimer();
        alert('Thanh toán thành công! Vé điện tử E-Ticket kèm mã QR ký số HMAC đã được khởi tạo.');
        this.router.navigate(['/my-tickets']);
      },
      error: err => {
        this.paying.set(false);
        alert(err.message || 'Lỗi khi xử lý thanh toán.');
      }
    });
  }

  onCancelOrder(): void {
    const ord = this.order();
    if (!confirm('Bạn có chắc chắn muốn hủy đơn hàng này và giải phóng ghế đã chọn?')) return;

    this.stopTimer();
    if (ord?.orderCode) {
      this.api.delete(`orders/${ord.orderCode}/cancel`).subscribe({
        next: () => this.router.navigate(['/']),
        error: () => this.router.navigate(['/'])
      });
    } else {
      this.router.navigate(['/']);
    }
  }
}
