import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subscription } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { SignalRService } from '../../../core/services/signalr.service';
import { SeatItem, SeatMapComponent } from '../../../shared/components/seat-map/seat-map.component';

interface EventDetail {
  id: string;
  title: string;
  slug: string;
  description?: string;
  bannerUrl?: string;
  venueName: string;
  venueAddress?: string;
  startTime: string;
  endTime: string;
  salesStartTime: string;
  salesEndTime: string;
  status: number;
  ticketingMode?: number;
  ticketTiers: Array<{
    id: string;
    name: string;
    price: number;
    totalQuantity: number;
    soldQuantity: number;
    colorHex: string;
  }>;
  seats: SeatItem[];
}

interface ReservationResult {
  orderId: string;
  orderCode: string;
  totalAmount: number;
  expiresAt: string;
  remainingSeconds: number;
  seats: Array<{ seatId: string; label: string; tierName: string; price: number }>;
}

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, SeatMapComponent],
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-fade-in">
      @if (loading()) {
        <div class="py-32 flex flex-col items-center justify-center space-y-4">
          <div class="w-10 h-10 rounded-full border-4 border-brand-cyan/20 border-t-brand-cyan animate-spin"></div>
          <span class="text-xs text-slate-400 font-mono tracking-widest uppercase">Đang tải thông tin sự kiện...</span>
        </div>
      } @else if (event()) {
        <!-- Cinematic Hero Banner Card -->
        <div class="relative rounded-3xl overflow-hidden border border-white/10 bg-canvas-card shadow-2xl">
          <div class="h-72 sm:h-96 w-full relative">
            <img [src]="event()?.bannerUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200'"
                 class="w-full h-full object-cover filter contrast-105" alt="Banner" />
            <div class="absolute inset-0 bg-gradient-to-t from-canvas via-canvas/60 to-transparent"></div>

            <div class="absolute bottom-6 left-6 right-6 space-y-3 z-10">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-brand-emerald/20 text-brand-emerald border border-brand-emerald/40 shadow-glow-emerald">
                  <span class="w-2 h-2 rounded-full bg-brand-emerald animate-pulse"></span>
                  ĐANG MỞ BÁN VÉ CHÍNH THỨC
                </span>
                <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-mono font-bold bg-canvas-card/90 border transition-all duration-300"
                      [ngClass]="realTimeStatus() === 'Connected' ? 'text-brand-cyan border-brand-cyan/40 shadow-glow-cyan' : 'text-slate-400 border-white/10'">
                  <span class="w-2 h-2 rounded-full" [ngClass]="realTimeStatus() === 'Connected' ? 'bg-brand-cyan animate-pulse' : 'bg-slate-500'"></span>
                  {{ realTimeStatus() === 'Connected' ? 'SIGNALR LIVE 60FPS' : 'KẾT NỐI SƠ ĐỒ...' }}
                </span>
                <span class="px-2.5 py-1 rounded-full text-[11px] font-medium text-slate-300 bg-canvas-card/90 border border-white/10 hidden sm:inline-block">
                  Chống bán khống (Redis Atomic)
                </span>
              </div>
              <h1 class="text-2xl sm:text-4xl lg:text-5xl font-black text-white tracking-tight drop-shadow-md">
                {{ event()?.title }}
              </h1>
              <div class="flex flex-wrap items-center gap-6 text-xs sm:text-sm text-slate-300 font-medium pt-1">
                <span class="flex items-center gap-2">
                  <span class="text-brand-cyan">📍</span>
                  <span>{{ event()?.venueName }}</span>
                </span>
                <span class="flex items-center gap-2">
                  <span class="text-brand-blue">📅</span>
                  <span>{{ event()?.startTime | date:'HH:mm • EEEE, dd/MM/yyyy' }}</span>
                </span>
                @if (event()?.venueAddress) {
                  <span class="text-slate-400 text-xs hidden sm:inline">
                    ({{ event()?.venueAddress }})
                  </span>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- Main Booking Section: Seatmap & Checkout Panel -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <!-- Col 1-2: Standing Tiers Selector & 2D SVG Seat Map -->
          <div class="lg:col-span-2 space-y-6">
            <!-- Hybrid Mode Tab Switcher (Nếu là concert kết hợp SVĐ) -->
            @if (event()?.ticketingMode === 3) {
              <div class="flex items-center gap-2 p-1.5 glass-panel rounded-2xl border border-white/10">
                <button type="button" (click)="activeHybridTab.set('standing')"
                  class="flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-2"
                  [ngClass]="activeHybridTab() === 'standing' ? 'bg-gradient-to-r from-brand-cyan to-brand-blue text-canvas shadow-glow-cyan font-black' : 'text-slate-400 hover:text-white hover:bg-white/5'">
                  <span>🟢</span>
                  <span>1. Khu Sân Cỏ Fanzone (Vé đứng)</span>
                </button>
                <button type="button" (click)="activeHybridTab.set('seated')"
                  class="flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider transition-all duration-150 flex items-center justify-center gap-2"
                  [ngClass]="activeHybridTab() === 'seated' ? 'bg-gradient-to-r from-brand-cyan to-brand-blue text-canvas shadow-glow-cyan font-black' : 'text-slate-400 hover:text-white hover:bg-white/5'">
                  <span>🔵</span>
                  <span>2. Khán Đài Khách Ngồi (Ghế 2D)</span>
                </button>
              </div>
            }

            <!-- 1. Standing Tiers Panel -->
            @if (event()?.ticketingMode === 2 || (event()?.ticketingMode === 3 && activeHybridTab() === 'standing')) {
              <div class="glass-panel rounded-3xl p-6 space-y-5 shadow-2xl relative overflow-hidden">
                <div class="flex items-center justify-between border-b border-white/10 pb-4">
                  <div>
                    <h3 class="text-sm font-black text-white flex items-center gap-2 tracking-wide uppercase">
                      <span class="w-2.5 h-2.5 rounded-full bg-brand-emerald shadow-glow-emerald"></span>
                      <span>{{ event()?.ticketingMode === 3 ? 'Khu Sân Cỏ Fanzone (Vé Đứng Tự Do)' : 'Phân khu Vé Đứng Tự Do (General Admission)' }}</span>
                    </h3>
                    <p class="text-[11px] text-slate-400 mt-0.5">Chọn số lượng vé trực tiếp theo phân khu (không gắn số ghế cố định)</p>
                  </div>
                  <span class="text-[11px] text-brand-cyan font-bold px-3 py-1 rounded-full bg-brand-cyan/10 border border-brand-cyan/30">
                    Tối đa 10 vé
                  </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  @for (tier of event()?.ticketTiers; track tier.id) {
                    <div class="p-4 bg-canvas-card border rounded-2xl flex items-center justify-between gap-3 transition duration-150 hover:border-brand-cyan/50"
                      [style.borderColor]="tier.colorHex + '55'">
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="w-3 h-3 rounded-full shadow-sm" [style.backgroundColor]="tier.colorHex"></span>
                          <span class="font-extrabold text-xs text-white">{{ tier.name }}</span>
                        </div>
                        <p class="text-xs font-black text-brand-cyan mt-1">{{ tier.price | number:'1.0-0' }} ₫</p>
                        <span class="text-[10px] text-slate-400">Còn {{ tier.totalQuantity - tier.soldQuantity }} vé khả dụng</span>
                      </div>

                      <!-- Stepper with glow buttons -->
                      <div class="flex items-center gap-2">
                        <button type="button" (click)="updateStandingCount(tier.id, -1)"
                          class="w-8 h-8 rounded-xl bg-canvas-surface hover:bg-white/10 text-white font-black text-sm flex items-center justify-center transition border border-white/10 active:scale-95">
                          -
                        </button>
                        <span class="w-7 text-center font-black text-white text-sm font-mono">
                          {{ standingCounts()[tier.id] || 0 }}
                        </span>
                        <button type="button" (click)="updateStandingCount(tier.id, 1)"
                          class="w-8 h-8 rounded-xl bg-brand-cyan text-canvas hover:bg-brand-cyan/80 font-black text-sm flex items-center justify-center transition shadow-glow-cyan active:scale-95">
                          +
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- 2. Seated Map Panel -->
            @if (event()?.ticketingMode !== 2 && (event()?.ticketingMode !== 3 || activeHybridTab() === 'seated')) {
              <app-seat-map
                [seats]="event()!.seats"
                (selectionChange)="onSeatsSelected($event)"
              />
            }
          </div>

          <!-- Selection & Checkout Card (Col 3) -->
          <div class="space-y-6">
            <div class="glass-card rounded-3xl p-6 space-y-5 sticky top-24 shadow-2xl">
              <div class="flex items-center justify-between pb-4 border-b border-white/10">
                <h3 class="text-sm font-black text-white tracking-wide uppercase flex items-center gap-2">
                  <span class="text-brand-cyan">🎟️</span>
                  Tóm Tắt Đơn Đặt Vé
                </h3>
                <span class="text-[11px] font-mono text-brand-cyan font-bold">
                  {{ totalTicketsCount() }} vé
                </span>
              </div>

              @if (totalTicketsCount() === 0) {
                <div class="py-10 text-center text-xs text-slate-400 space-y-2">
                  <span class="text-4xl block opacity-60">🎫</span>
                  <span class="font-bold text-slate-300">Chưa có vé nào được chọn</span>
                  <p class="text-[11px] text-slate-500 leading-relaxed max-w-xs mx-auto">
                    Vui lòng chọn ghế trên sơ đồ 2D hoặc chọn số lượng vé đứng ở phân khu bên trái.
                  </p>
                </div>
              } @else {
                <!-- Selected items list -->
                <div class="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  <!-- Seated seats -->
                  @for (seat of selectedSeats(); track seat.id) {
                    <div class="flex items-center justify-between p-2.5 rounded-xl bg-canvas-card border border-white/10 text-xs hover:border-brand-cyan/40 transition">
                      <div class="flex items-center gap-2">
                        <span class="w-2 h-2 rounded-full bg-brand-emerald"></span>
                        <span class="font-bold text-white">Ghế {{ seat.rowName }}{{ seat.seatNumber }}</span>
                        <span class="text-[10px] text-brand-blue font-semibold">({{ seat.tierName }})</span>
                      </div>
                      <span class="font-mono font-black text-slate-200">{{ seat.price | number:'1.0-0' }} ₫</span>
                    </div>
                  }

                  <!-- Standing tickets -->
                  @for (entry of getSelectedStandingList(); track entry.tierId) {
                    <div class="flex items-center justify-between p-2.5 rounded-xl bg-canvas-card border border-brand-cyan/30 text-xs">
                      <div>
                        <span class="font-bold text-brand-cyan">{{ entry.tierName }}</span>
                        <span class="text-[10px] text-brand-emerald ml-1.5 font-semibold">(x{{ entry.quantity }} vé đứng)</span>
                      </div>
                      <span class="font-mono font-black text-brand-emerald">{{ (entry.price * entry.quantity) | number:'1.0-0' }} ₫</span>
                    </div>
                  }
                </div>

                <!-- Price Breakdown -->
                <div class="pt-4 border-t border-white/10 space-y-2 text-xs">
                  <div class="flex justify-between text-slate-400">
                    <span>Tổng số lượng vé:</span>
                    <span class="font-bold text-white">{{ totalTicketsCount() }} vé</span>
                  </div>
                  <div class="flex justify-between items-baseline text-sm font-bold text-white pt-2 border-t border-white/10">
                    <span>Tổng thanh toán:</span>
                    <span class="text-2xl text-brand-emerald font-black tracking-tight drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                      {{ totalPrice() | number:'1.0-0' }} ₫
                    </span>
                  </div>
                </div>

                <!-- Customer form with input-glow -->
                <form [formGroup]="customerForm" class="space-y-3 pt-3 border-t border-white/10">
                  <div>
                    <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Họ tên người nhận vé *</label>
                    <input type="text" formControlName="name" placeholder="Nguyễn Văn A"
                      class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Email nhận E-ticket & QR *</label>
                    <input type="email" formControlName="email" placeholder="ten@example.com"
                      class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Số điện thoại</label>
                    <input type="tel" formControlName="phone" placeholder="0901234567"
                      class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs text-white placeholder-slate-500 font-medium" />
                  </div>
                </form>

                <!-- Reserve Button with primary glow -->
                <button
                  type="button"
                  (click)="onReserveSeats()"
                  [disabled]="reserving() || customerForm.invalid || totalTicketsCount() === 0"
                  class="btn-primary-glow w-full py-4 px-4 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2">
                  <span>🔒</span>
                  <span>{{ reserving() ? 'Đang kích hoạt Redis Lock...' : 'Giữ Chỗ & Thanh Toán (5 Phút)' }}</span>
                </button>

                <p class="text-[10px] text-center text-slate-500 leading-tight">
                  ⚡ Hệ thống sẽ giữ ghế độc quyền trong 5 phút để bạn tiến hành quét mã thanh toán.
                </p>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class EventDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly signalR = inject(SignalRService);

  readonly realTimeStatus = signal<'Connected' | 'Connecting' | 'Disconnected' | 'Reconnecting'>('Disconnected');
  private readonly subs: Subscription[] = [];

  readonly activeHybridTab = signal<'standing' | 'seated'>('standing');
  readonly loading = signal(true);
  readonly reserving = signal(false);
  readonly paying = signal(false);
  readonly event = signal<EventDetail | null>(null);
  readonly selectedSeats = signal<SeatItem[]>([]);

  readonly customerForm = this.fb.group({
    name: [this.auth.currentUser()?.fullName || '', [Validators.required]],
    email: [this.auth.currentUser()?.email || '', [Validators.required, Validators.email]],
    phone: ['']
  });
  readonly standingCounts = signal<Record<string, number>>({});

  readonly standingPrice = computed(() => {
    const ev = this.event();
    if (!ev) return 0;
    const counts = this.standingCounts();
    let sum = 0;
    for (const [tId, qty] of Object.entries(counts)) {
      const tier = ev.ticketTiers.find(t => t.id === tId);
      if (tier) sum += tier.price * qty;
    }
    return sum;
  });

  readonly totalPrice = computed(() => {
    const seatsSum = this.selectedSeats().reduce((sum, s) => sum + s.price, 0);
    return seatsSum + this.standingPrice();
  });

  readonly totalTicketsCount = computed(() => {
    const standingTotal = Object.values(this.standingCounts()).reduce((a, b) => a + b, 0);
    return this.selectedSeats().length + standingTotal;
  });

  ngOnInit(): void {
    const slug = this.route.snapshot.paramMap.get('slug') || 'live-concert-ha-noi-2026';
    this.loadEvent(slug);

    this.subs.push(
      this.signalR.connectionState$.subscribe(status => {
        this.realTimeStatus.set(status);
      }),

      // Real-time 2D Seat Map Sync via SignalR
      this.signalR.seatStatusChanged$.subscribe(update => {
        const ev = this.event();
        if (!ev || ev.id.toLowerCase() !== update.eventId.toLowerCase()) return;

        const targetIds = new Set(update.seatIds.map(id => id.toLowerCase()));
        const updatedSeats = ev.seats.map(seat => {
          if (targetIds.has(seat.id.toLowerCase())) {
            return {
              ...seat,
              status: update.status
            };
          }
          return seat;
        });

        this.event.set({
          ...ev,
          seats: updatedSeats
        });
      }),

      // Real-time standing ticket quota sync
      this.signalR.standingQuotaChanged$.subscribe(update => {
        const ev = this.event();
        if (!ev || ev.id.toLowerCase() !== update.eventId.toLowerCase()) return;

        const updatedTiers = ev.ticketTiers.map(tier => {
          if (tier.id.toLowerCase() === update.ticketTierId.toLowerCase()) {
            return {
              ...tier,
              soldQuantity: Math.max(0, tier.totalQuantity - update.remainingQuota)
            };
          }
          return tier;
        });

        this.event.set({
          ...ev,
          ticketTiers: updatedTiers
        });
      })
    );
  }

  ngOnDestroy(): void {
    const ev = this.event();
    if (ev) {
      this.signalR.leaveEvent(ev.id);
    }
    this.subs.forEach(s => s.unsubscribe());
  }

  private loadEvent(idOrSlug: string): void {
    this.loading.set(true);
    this.api.get<EventDetail>(`events/${idOrSlug}`).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.event.set(res.data);
          this.signalR.joinEvent(res.data.id);
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  onSeatsSelected(seats: SeatItem[]): void {
    this.selectedSeats.set(seats);
  }

  updateStandingCount(tierId: string, delta: number): void {
    const current = { ...this.standingCounts() };
    const val = (current[tierId] || 0) + delta;
    if (val <= 0) {
      delete current[tierId];
    } else {
      const totalOther = this.selectedSeats().length + Object.entries(current).filter(([k]) => k !== tierId).reduce((s, [, v]) => s + v, 0);
      if (totalOther + val > 10) {
        alert('Mỗi lần đặt vé chỉ được chọn tối đa 10 vé để chống đầu cơ vé.');
        return;
      }
      current[tierId] = val;
    }
    this.standingCounts.set(current);
  }

  getSelectedStandingList(): Array<{ tierId: string; tierName: string; quantity: number; price: number }> {
    const ev = this.event();
    if (!ev) return [];
    const list: Array<{ tierId: string; tierName: string; quantity: number; price: number }> = [];
    for (const [tId, qty] of Object.entries(this.standingCounts())) {
      const tier = ev.ticketTiers.find(t => t.id === tId);
      if (tier && qty > 0) {
        list.push({
          tierId: tId,
          tierName: tier.name,
          quantity: qty,
          price: tier.price
        });
      }
    }
    return list;
  }

  onReserveSeats(): void {
    const ev = this.event();
    const selected = this.selectedSeats();
    const totalCount = this.totalTicketsCount();

    if (!ev || totalCount === 0 || this.customerForm.invalid) return;

    this.reserving.set(true);
    const formVal = this.customerForm.getRawValue();

    const standingPayload = Object.entries(this.standingCounts()).map(([tierId, qty]) => ({
      ticketTierId: tierId,
      quantity: qty
    }));

    const body = {
      eventId: ev.id,
      seatIds: selected.map(s => s.id),
      standingTickets: standingPayload,
      customerName: formVal.name || '',
      customerEmail: formVal.email || '',
      customerPhone: formVal.phone || ''
    };

    this.api.post<ReservationResult>('orders/reserve-seats', body).subscribe({
      next: res => {
        this.reserving.set(false);
        if (res.success && res.data) {
          this.router.navigate(['/checkout', res.data.orderCode]);
        }
      },
      error: err => {
        this.reserving.set(false);
        alert(err.message || 'Không thể giữ chỗ. Ghế hoặc vé đứng có thể đã hết.');
        this.loadEvent(ev.slug);
      }
    });
  }
}
