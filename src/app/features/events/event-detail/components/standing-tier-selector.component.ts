import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TicketTierItem, TicketingMode } from '../../../../core/models';

@Component({
  selector: 'app-standing-tier-selector',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="glass-panel rounded-3xl p-6 space-y-5 shadow-2xl relative overflow-hidden">
      <div class="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
        <div>
          <h3 class="text-sm font-black text-white flex items-center gap-2 tracking-wide uppercase">
            <span class="w-2.5 h-2.5 rounded-full bg-brand-emerald shadow-glow-emerald"></span>
            <span>{{ ticketingMode() === TicketingMode.Hybrid ? 'Khu Sân Cỏ Fanzone (Vé Đứng Tự Do)' : 'Phân khu Vé Đứng Tự Do (General Admission)' }}</span>
          </h3>
          <p class="text-[11px] text-slate-400 mt-0.5">Chọn số lượng vé trực tiếp theo phân khu (không gắn số ghế cố định)</p>
        </div>
        <span class="text-[11px] text-brand-cyan font-bold px-3 py-1 rounded-full bg-brand-cyan/10 border border-brand-cyan/30">
          Tối đa 10 vé
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        @for (tier of tiers(); track tier.id) {
          @let avail = getAvailable(tier);
          @let count = standingCounts()[tier.id] || 0;
          <div class="p-4 bg-canvas-card border rounded-2xl flex items-center justify-between gap-3 transition duration-150 hover:border-brand-cyan/50"
            [style.borderColor]="tier.colorHex + '55'">
            <div>
              <div class="flex items-center gap-2">
                <span class="w-3 h-3 rounded-full shadow-sm" [style.backgroundColor]="tier.colorHex"></span>
                <span class="font-extrabold text-xs text-white">{{ tier.name }}</span>
                @if (avail === 0) {
                  <span class="px-1.5 py-0.5 rounded text-[9px] font-black uppercase bg-brand-coral/20 text-brand-coral border border-brand-coral/40">Hết vé</span>
                }
              </div>
              <p class="text-xs font-black text-brand-cyan mt-1">{{ tier.price | number:'1.0-0' }} ₫</p>
              <span class="text-[10px] text-slate-400">Còn {{ avail | number }} vé khả dụng</span>
            </div>

            <div class="flex items-center gap-2">
              <button type="button"
                (click)="quantityChanged.emit({ tierId: tier.id, delta: -1 })"
                [disabled]="count <= 0"
                [attr.aria-label]="'Giảm số lượng vé ' + tier.name"
                class="w-8 h-8 rounded-xl bg-canvas-surface hover:bg-white/10 text-white font-black text-sm flex items-center justify-center transition border border-white/10 active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed">
                -
              </button>
              <span class="w-7 text-center font-black text-white text-sm font-mono">
                {{ count }}
              </span>
              <button type="button"
                (click)="quantityChanged.emit({ tierId: tier.id, delta: 1 })"
                [disabled]="!canBook() || avail <= 0 || count >= avail"
                [attr.aria-label]="'Tăng số lượng vé ' + tier.name"
                class="w-8 h-8 rounded-xl bg-brand-cyan text-canvas hover:bg-brand-cyan/80 font-black text-sm flex items-center justify-center transition shadow-glow-cyan active:scale-95 disabled:opacity-35 disabled:cursor-not-allowed disabled:shadow-none">
                +
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class StandingTierSelectorComponent {
  readonly TicketingMode = TicketingMode;

  readonly tiers = input<TicketTierItem[]>([]);
  readonly ticketingMode = input<TicketingMode | undefined>(undefined);
  readonly standingCounts = input<Record<string, number>>({});
  readonly canBook = input(true);
  readonly quantityChanged = output<{ tierId: string; delta: number }>();

  getAvailable(tier: TicketTierItem): number {
    return Math.max(0, tier.totalQuantity - tier.soldQuantity - (tier.holdQuantity || 0));
  }
}
