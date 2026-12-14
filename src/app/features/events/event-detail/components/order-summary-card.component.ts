import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { SeatItem } from '../../../../core/models';

export interface SelectedStandingEntry {
  tierId: string;
  tierName: string;
  quantity: number;
  price: number;
}

@Component({
  selector: 'app-order-summary-card',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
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

      @if (!canBook() && blockedReason()) {
        <div class="p-3.5 rounded-2xl bg-brand-coral/15 border border-brand-coral/40 text-xs font-bold text-brand-coral text-center">
          🔒 {{ blockedReason() }}
        </div>
      }

      @if (totalTicketsCount() === 0) {
        <div class="py-10 text-center text-xs text-slate-400 space-y-2">
          <span class="text-4xl block opacity-60">🎫</span>
          <span class="font-bold text-slate-300">Chưa có vé nào được chọn</span>
          <p class="text-[11px] text-slate-400 leading-relaxed max-w-xs mx-auto">
            {{ canBook() ? 'Vui lòng chọn ghế trên sơ đồ 2D hoặc chọn số lượng vé đứng ở phân khu bên trái.' : 'Cổng đặt vé hiện đang tạm đóng.' }}
          </p>
        </div>
      } @else {
        <div class="space-y-2.5 max-h-56 overflow-y-auto pr-1">
          @for (seat of selectedSeats(); track seat.id) {
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-canvas-card border border-white/10 text-xs hover:border-brand-cyan/40 transition">
              <div class="flex items-center gap-2 min-w-0">
                <span class="w-2 h-2 rounded-full bg-brand-emerald shrink-0"></span>
                <span class="font-bold text-white">Ghế {{ seat.rowName }}{{ seat.seatNumber }}</span>
                <span class="text-[10px] text-brand-blue font-semibold truncate">({{ seat.tierName }})</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="font-mono font-black text-slate-200">{{ seat.price | number:'1.0-0' }} ₫</span>
                <button type="button" (click)="seatRemoved.emit(seat.id)"
                  [attr.aria-label]="'Bỏ chọn ghế ' + seat.rowName + seat.seatNumber"
                  class="text-slate-400 hover:text-brand-coral text-xs font-bold px-1">
                  ✕
                </button>
              </div>
            </div>
          }

          @for (entry of selectedStandingList(); track entry.tierId) {
            <div class="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-canvas-card border border-brand-cyan/30 text-xs">
              <div class="min-w-0">
                <span class="font-bold text-brand-cyan">{{ entry.tierName }}</span>
                <span class="text-[10px] text-brand-emerald ml-1.5 font-semibold">(x{{ entry.quantity }} vé đứng)</span>
              </div>
              <div class="flex items-center gap-2 shrink-0">
                <span class="font-mono font-black text-brand-emerald">{{ (entry.price * entry.quantity) | number:'1.0-0' }} ₫</span>
                <button type="button" (click)="standingRemoved.emit(entry.tierId)"
                  [attr.aria-label]="'Bỏ chọn vé đứng ' + entry.tierName"
                  class="text-slate-400 hover:text-brand-coral text-xs font-bold px-1">
                  ✕
                </button>
              </div>
            </div>
          }
        </div>

        <div class="pt-4 border-t border-white/10 space-y-2 text-xs">
          <div class="flex justify-between text-slate-400">
            <span>Tổng số lượng vé:</span>
            <span class="font-bold text-white">{{ totalTicketsCount() }} vé</span>
          </div>
          <div class="flex justify-between items-baseline text-sm font-bold text-white pt-2 border-t border-white/10">
            <span>Tổng thanh toán:</span>
            <span class="text-2xl text-brand-emerald font-black tracking-tight">
              {{ totalPrice() | number:'1.0-0' }} ₫
            </span>
          </div>
        </div>

        <form [formGroup]="customerForm()" class="space-y-3 pt-3 border-t border-white/10">
          <div>
            <label for="order-customer-name" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Họ tên người nhận vé *</label>
            <input id="order-customer-name" type="text" formControlName="name" placeholder="Nguyễn Văn A"
              class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs font-medium" />
            @if (customerForm().get('name')?.invalid && (customerForm().get('name')?.touched || customerForm().get('name')?.dirty)) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Vui lòng nhập họ và tên người nhận vé.</p>
            }
          </div>
          <div>
            <label for="order-customer-email" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Email nhận E-ticket & QR *</label>
            <input id="order-customer-email" type="email" formControlName="email" placeholder="ten@example.com"
              class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs font-medium" />
            @if (customerForm().get('email')?.invalid && (customerForm().get('email')?.touched || customerForm().get('email')?.dirty)) {
              <p class="text-[10px] text-brand-coral mt-1 font-semibold">Vui lòng nhập địa chỉ email hợp lệ để nhận vé điện tử.</p>
            }
          </div>
          <div>
            <label for="order-customer-phone" class="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1.5">Số điện thoại</label>
            <input id="order-customer-phone" type="tel" formControlName="phone" placeholder="0901234567"
              class="input-glow w-full px-3.5 py-2.5 rounded-xl text-xs font-medium" />
          </div>
        </form>

        <button
          type="button"
          (click)="onReserveClick()"
          [disabled]="reserving() || totalTicketsCount() === 0 || !canBook()"
          class="btn-primary-glow w-full py-4 px-4 rounded-2xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2">
          <span>🔒</span>
          <span>{{ !canBook() ? (blockedReason() || 'Sự kiện đã đóng cổng bán vé') : (reserving() ? 'Đang kích hoạt Redis Lock...' : 'Giữ Chỗ & Thanh Toán (5 Phút)') }}</span>
        </button>

        <p class="text-[10px] text-center text-slate-400 leading-tight">
          ⚡ Hệ thống sẽ giữ ghế độc quyền trong 5 phút để bạn tiến hành quét mã thanh toán.
        </p>
      }
    </div>
  `
})
export class OrderSummaryCardComponent {
  readonly selectedSeats = input<SeatItem[]>([]);
  readonly selectedStandingList = input<SelectedStandingEntry[]>([]);
  readonly totalTicketsCount = input<number>(0);
  readonly totalPrice = input<number>(0);
  readonly reserving = input<boolean>(false);
  readonly canBook = input<boolean>(true);
  readonly blockedReason = input<string | null>(null);
  readonly customerForm = input.required<FormGroup>();
  readonly reserveClicked = output<void>();
  readonly seatRemoved = output<string>();
  readonly standingRemoved = output<string>();

  onReserveClick(): void {
    if (this.customerForm().invalid) {
      this.customerForm().markAllAsTouched();
      return;
    }
    this.reserveClicked.emit();
  }
}
