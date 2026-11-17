import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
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
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      @if (loading()) {
        <div class="text-center py-20 text-slate-400">Đang tải thông tin sự kiện...</div>
      } @else if (event()) {
        <!-- Event Header Card -->
        <div class="relative rounded-3xl overflow-hidden border border-slate-800 bg-slate-900 shadow-2xl">
          <div class="h-64 sm:h-80 w-full relative">
            <img [src]="event()?.bannerUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200'"
                 class="w-full h-full object-cover" alt="Banner" />
            <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent"></div>

            <div class="absolute bottom-6 left-6 right-6 space-y-2">
              <span class="px-3 py-1 bg-purple-600/80 backdrop-blur rounded-full text-xs font-semibold text-white">
                ĐANG MỞ BÁN VÉ
              </span>
              <h1 class="text-2xl sm:text-4xl font-extrabold text-white">{{ event()?.title }}</h1>
              <div class="flex flex-wrap gap-4 text-xs sm:text-sm text-slate-300">
                <span>📍 {{ event()?.venueName }}</span>
                <span>📅 {{ event()?.startTime | date:'HH:mm - dd/MM/yyyy' }}</span>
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
              <div class="flex items-center gap-2 p-1.5 bg-slate-900 border border-slate-800 rounded-2xl">
                <button type="button" (click)="activeHybridTab.set('standing')"
                  class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                  [ngClass]="activeHybridTab() === 'standing' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'text-slate-400 hover:text-white'">
                  <span>🟢</span>
                  <span>1. Khu Sân Cỏ - Fanzone (Vé đứng)</span>
                </button>
                <button type="button" (click)="activeHybridTab.set('seated')"
                  class="flex-1 py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2"
                  [ngClass]="activeHybridTab() === 'seated' ? 'bg-purple-600 text-white shadow-lg shadow-purple-600/30' : 'text-slate-400 hover:text-white'">
                  <span>🟣</span>
                  <span>2. Khán Đài Khách Ngồi (Ghế 2D)</span>
                </button>
              </div>
            }

            <!-- 1. Standing Tiers Panel: ONLY if StandingOnly (mode 2) OR (Hybrid mode 3 AND activeHybridTab is standing) -->
            @if (event()?.ticketingMode === 2 || (event()?.ticketingMode === 3 && activeHybridTab() === 'standing')) {
              <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
                <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h3 class="text-sm font-extrabold text-white flex items-center gap-2">
                      <span>🟢</span>
                      <span>{{ event()?.ticketingMode === 3 ? 'Khu Sân Cỏ Fanzone (Vé Đứng Tự Do)' : 'Phân khu Vé Đứng Tự Do (General Admission)' }}</span>
                    </h3>
                    <p class="text-[11px] text-slate-400">Chọn số lượng vé trực tiếp theo phân khu (không có số ghế)</p>
                  </div>
                  <span class="text-[11px] text-purple-400 font-semibold">Tối đa 10 vé</span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  @for (tier of event()?.ticketTiers; track tier.id) {
                    <div class="p-3.5 bg-slate-950 border rounded-2xl flex items-center justify-between gap-3 transition hover:border-slate-700"
                      [style.borderColor]="tier.colorHex + '40'">
                      <div>
                        <div class="flex items-center gap-2">
                          <span class="w-3 h-3 rounded-full" [style.backgroundColor]="tier.colorHex"></span>
                          <span class="font-bold text-xs text-white">{{ tier.name }}</span>
                        </div>
                        <p class="text-xs font-extrabold text-purple-300 mt-0.5">{{ tier.price | number:'1.0-0' }} đ</p>
                        <span class="text-[10px] text-slate-500">Còn {{ tier.totalQuantity - tier.soldQuantity }} vé</span>
                      </div>

                      <!-- Stepper -->
                      <div class="flex items-center gap-2">
                        <button type="button" (click)="updateStandingCount(tier.id, -1)"
                          class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm flex items-center justify-center transition">
                          -
                        </button>
                        <span class="w-6 text-center font-bold text-white text-sm font-mono">
                          {{ standingCounts()[tier.id] || 0 }}
                        </span>
                        <button type="button" (click)="updateStandingCount(tier.id, 1)"
                          class="w-7 h-7 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-sm flex items-center justify-center transition shadow">
                          +
                        </button>
                      </div>
                    </div>
                  }
                </div>
              </div>
            }

            <!-- 2. Seated Map Panel: ONLY if SeatedOnly (mode 1 or default) OR (Hybrid mode 3 AND activeHybridTab is seated) -->
            @if (event()?.ticketingMode !== 2 && (event()?.ticketingMode !== 3 || activeHybridTab() === 'seated')) {
              <div class="p-6 bg-slate-900 border border-slate-800 rounded-3xl space-y-4 shadow-xl">
                <div class="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div>
                    <h2 class="text-sm font-bold text-white flex items-center gap-2">
                      <span>🗺️</span>
                      <span>{{ event()?.ticketingMode === 3 ? 'Khán Đài Khách Ngồi (Ghế 2D)' : 'Sơ đồ chọn chỗ ngồi (Seated Map)' }}</span>
                    </h2>
                    <p class="text-[11px] text-slate-400">Click trực tiếp vào vị trí ghế trên sơ đồ 2D để giữ chỗ</p>
                  </div>
                  <span class="text-xs text-slate-400 font-semibold">{{ selectedSeats().length }} ghế đã chọn</span>
                </div>

                <app-seat-map
                  [seats]="event()!.seats"
                  (selectionChange)="onSeatsSelected($event)"
                />
              </div>
            }
          </div>

          <!-- Selection & Checkout Card (Col 3) -->
          <div class="space-y-6">
            <div class="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 sticky top-24 shadow-xl">
              <h3 class="text-base font-bold text-white pb-3 border-b border-slate-800">Tóm tắt đơn đặt vé</h3>

              @if (totalTicketsCount() === 0) {
                <div class="py-8 text-center text-xs text-slate-500 space-y-2">
                  <span class="text-3xl block">🎟️</span>
                  <span>Chưa có vé nào được chọn.</span>
                  <p class="text-[11px] text-slate-600">Vui lòng click chọn ghế ngồi hoặc chọn số lượng vé đứng ở bên trái.</p>
                </div>
              } @else {
                <!-- Selected list -->
                <div class="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  <!-- Seated seats -->
                  @for (seat of selectedSeats(); track seat.id) {
                    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                      <div>
                        <span class="font-bold text-white">Ghế {{ seat.rowName }}{{ seat.seatNumber }}</span>
                        <span class="text-[10px] text-purple-400 ml-1.5">({{ seat.tierName }})</span>
                      </div>
                      <span class="font-extrabold text-slate-200">{{ seat.price | number:'1.0-0' }} ₫</span>
                    </div>
                  }

                  <!-- Standing tickets -->
                  @for (entry of getSelectedStandingList(); track entry.tierId) {
                    <div class="flex items-center justify-between p-2.5 rounded-xl bg-slate-950 border border-purple-500/30 text-xs">
                      <div>
                        <span class="font-bold text-purple-300">{{ entry.tierName }}</span>
                        <span class="text-[10px] text-emerald-400 ml-1.5 font-semibold">(x{{ entry.quantity }} vé đứng)</span>
                      </div>
                      <span class="font-extrabold text-emerald-400">{{ (entry.price * entry.quantity) | number:'1.0-0' }} ₫</span>
                    </div>
                  }
                </div>

                <!-- Price Breakdown -->
                <div class="pt-3 border-t border-slate-800 space-y-1.5 text-xs">
                  <div class="flex justify-between text-slate-400">
                    <span>Tổng số lượng vé:</span>
                    <span class="font-bold text-white">{{ totalTicketsCount() }} vé</span>
                  </div>
                  <div class="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800/60">
                    <span>Tổng thanh toán:</span>
                    <span class="text-xl text-emerald-400 font-extrabold">{{ totalPrice() | number:'1.0-0' }} ₫</span>
                  </div>
                </div>

                <!-- Customer form -->
                <form [formGroup]="customerForm" class="space-y-3 pt-2 border-t border-slate-800">
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-400 mb-1">Họ tên người nhận vé *</label>
                    <input type="text" formControlName="name" placeholder="Nguyễn Văn A"
                      class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500" />
                  </div>
                  <div>
                    <label class="block text-[11px] font-semibold text-slate-400 mb-1">Email nhận E-ticket *</label>
                    <input type="email" formControlName="email" placeholder="name@example.com"
                      class="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-purple-500" />
                  </div>
                </form>

                <button
                  (click)="onReserveSeats()"
                  [disabled]="reserving() || customerForm.invalid || totalTicketsCount() === 0"
                  class="w-full py-3.5 px-4 rounded-xl font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 disabled:opacity-50 text-white transition shadow-lg shadow-purple-600/30 text-xs flex items-center justify-center gap-2">
                  <span>🔒</span>
                  <span>{{ reserving() ? 'Đang kích hoạt Redis Lock...' : 'Giữ chỗ & Thanh toán (5 phút)' }}</span>
                </button>
              }
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class EventDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);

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
  }

  private loadEvent(idOrSlug: string): void {
    this.loading.set(true);
    this.api.get<EventDetail>(`events/${idOrSlug}`).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.event.set(res.data);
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
