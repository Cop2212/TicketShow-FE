import { ChangeDetectionStrategy, Component, EventEmitter, Output, computed, effect, inject, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../ui/toast/toast.service';
import type { SeatItem } from '../../../core/models';

export type { SeatItem };

@Component({
  selector: 'app-seat-map',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule],
  template: `
    <div class="glass-panel rounded-3xl p-6 select-none relative overflow-hidden shadow-2xl">
      <!-- Header: Title & Zoom Controls -->
      <div class="flex flex-wrap items-center justify-between gap-3 mb-6 pb-4 border-b border-white/10 relative z-10">
        <div>
          <h4 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
            <span class="w-2.5 h-2.5 rounded-full bg-brand-cyan shadow-glow-cyan"></span>
            Sơ Đồ Ghế Khán Đài 2D
          </h4>
          <p class="text-[11px] text-slate-400">Chọn vị trí ngồi thực tế. Di chuột để xem chi tiết từng ghế.</p>
        </div>

        <!-- Zoom / Reset Controls -->
        <div class="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-canvas-card border border-white/10">
          @if (selectedSeatIds().size > 0) {
            <button
              type="button"
              (click)="clearSelection()"
              class="px-2.5 h-7 rounded-xl bg-brand-coral/15 text-brand-coral hover:bg-brand-coral/25 border border-brand-coral/30 text-[10px] font-bold transition">
              ✕ Bỏ chọn ({{ selectedSeatIds().size }})
            </button>
          }
          <button
            type="button"
            (click)="zoomOut()"
            aria-label="Thu nhỏ sơ đồ ghế"
            title="Thu nhỏ"
            class="w-7 h-7 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition text-sm font-bold active:scale-95">
            -
          </button>
          <span class="text-[10px] font-mono font-bold text-brand-cyan w-11 text-center">
            {{ (zoomLevel() * 100).toFixed(0) }}%
          </span>
          <button
            type="button"
            (click)="zoomIn()"
            aria-label="Phóng to sơ đồ ghế"
            title="Phóng to"
            class="w-7 h-7 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition text-sm font-bold active:scale-95">
            +
          </button>
          <button
            type="button"
            (click)="resetZoom()"
            aria-label="Căn giữa sơ đồ ghế"
            title="Căn giữa mặc định"
            class="px-2 h-7 rounded-xl flex items-center justify-center text-[11px] text-slate-300 hover:text-white hover:bg-white/10 transition font-medium active:scale-95">
            ⛶ Căn giữa
          </button>
        </div>
      </div>

      <!-- 3D Curved Electric Cyan Stage (Hardware-accelerated) -->
      <div class="relative mb-10 text-center z-10">
        <div class="relative inline-flex items-center justify-center">
          <div class="relative px-10 py-3 rounded-b-3xl bg-gradient-to-r from-canvas-card via-brand-cyan/20 to-canvas-card border-b-2 border-x border-brand-cyan/80 shadow-glow-cyan">
            <span class="text-xs font-black tracking-[0.25em] text-brand-cyan flex items-center gap-2.5 uppercase">
              <span class="w-2 h-2 rounded-full bg-brand-cyan animate-pulse"></span>
              🎭 SÂN KHẤU TRÌNH DIỄN (MAIN STAGE)
              <span class="w-2 h-2 rounded-full bg-brand-blue animate-pulse"></span>
            </span>
          </div>
        </div>
      </div>

      <!-- SVG 2D Interactive Seat Map Container (Width-based zoom prevents CSS transform left clipping) -->
      <div data-preserve-shape class="w-full overflow-auto py-4 min-h-[360px] relative z-10">
        <div class="mx-auto w-fit" [style.width.px]="rowWidth() * zoomLevel()">
          <svg [attr.viewBox]="svgViewBox()"
               [style.width.px]="rowWidth() * zoomLevel()"
               class="h-auto block transition-[width] duration-150 ease-out">
            @for (row of seatRows(); track row.rowName) {
              <!-- Row Label Left -->
              <rect [attr.x]="6" [attr.y]="row.y + 4" width="28" height="26" rx="6" fill="rgb(var(--ts-canvas-card))" stroke="rgba(255,255,255,0.1)" />
              <text [attr.x]="20" [attr.y]="row.y + 21"
                class="fill-brand-cyan text-[12px] font-black pointer-events-none" text-anchor="middle">
                {{ row.rowName }}
              </text>

              <!-- Seats in Row -->
              @for (seat of row.seats; track seat.id) {
                <g (click)="onSeatClick(seat)"
                   (keydown.enter)="onSeatClick(seat)"
                   (keydown.space)="$event.preventDefault(); onSeatClick(seat)"
                   (mouseenter)="onSeatHover(seat)"
                   (mouseleave)="onSeatLeave()"
                   (focus)="onSeatHover(seat)"
                   (blur)="onSeatLeave()"
                   [attr.tabindex]="seat.status === 'Available' && canBook() ? 0 : -1"
                   role="button"
                   [attr.aria-label]="'Hàng ' + seat.rowName + ' ghế ' + seat.seatNumber + ' - ' + seat.tierName + ' - ' + seat.status"
                   [attr.aria-pressed]="selectedSeatIds().has(seat.id)"
                   class="cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-cyan rounded-lg"
                   [class.cursor-not-allowed]="seat.status !== 'Available' || !canBook()">

                  <!-- Seat Outer Pod -->
                  <rect
                    [attr.x]="seat.x"
                    [attr.y]="row.y"
                    width="38"
                    height="35"
                    rx="9"
                    [attr.fill]="getSeatFillColor(seat)"
                    [attr.stroke]="getSeatStrokeColor(seat)"
                    [attr.stroke-width]="selectedSeatIds().has(seat.id) ? 2.5 : 1.5"
                    [attr.opacity]="seat.status === 'Sold' ? 0.35 : (seat.status === 'Locked' ? 0.6 : 1)"
                    style="transition: fill 0.12s, stroke 0.12s;"
                  />

                  <!-- Seat Headrest Line Accent -->
                  <line
                    [attr.x1]="seat.x + 8"
                    [attr.y1]="row.y + 7"
                    [attr.x2]="seat.x + 30"
                    [attr.y2]="row.y + 7"
                    [attr.stroke]="selectedSeatIds().has(seat.id) ? '#ffffff' : (seat.status === 'Available' ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.1)')"
                    stroke-width="1.5"
                    stroke-linecap="round"
                    class="pointer-events-none"
                  />

                  <!-- Seat Number Label -->
                  <text
                    [attr.x]="seat.x + 19"
                    [attr.y]="row.y + 24"
                    text-anchor="middle"
                    [attr.fill]="selectedSeatIds().has(seat.id) ? '#070a12' : (seat.status === 'Sold' ? '#64748b' : '#f8fafc')"
                    class="text-[11px] font-black tracking-tight pointer-events-none select-none">
                    {{ seat.seatNumber }}
                  </text>
                </g>
              }

              <!-- Row Label Right -->
              <rect [attr.x]="rowWidth() - 34" [attr.y]="row.y + 4" width="28" height="26" rx="6" fill="rgb(var(--ts-canvas-card))" stroke="rgba(255,255,255,0.1)" />
              <text [attr.x]="rowWidth() - 20" [attr.y]="row.y + 21"
                class="fill-brand-cyan text-[12px] font-black pointer-events-none" text-anchor="middle">
                {{ row.rowName }}
              </text>
            }
          </svg>
        </div>
      </div>

      <!-- Hover Info Bar (Fixed min-height eliminates CLS jitter on hover) -->
      <div class="mt-2 min-h-[62px] relative z-20 flex items-stretch">
        @if (hoveredSeat(); as hSeat) {
          <div class="w-full p-3 bg-canvas-card border border-brand-cyan/40 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-glow-cyan">
            <div class="flex items-center gap-3">
              <span class="w-3.5 h-3.5 rounded-full shrink-0" [style.backgroundColor]="getSeatFillColor(hSeat)"></span>
              <div>
                <p class="text-xs font-black text-white flex flex-wrap items-center gap-2">
                  <span>Hàng {{ hSeat.rowName }} - Ghế số {{ hSeat.seatNumber }}</span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                    [ngClass]="hSeat.status === 'Available' ? 'bg-brand-emerald/20 text-brand-emerald border border-brand-emerald/40' : (hSeat.status === 'Locked' ? 'bg-brand-amber/20 text-brand-amber border border-brand-amber/40' : 'bg-slate-800 text-slate-400')">
                    {{ hSeat.status === 'Available' ? 'Có thể chọn' : (hSeat.status === 'Locked' ? 'Đang giữ chỗ' : 'Đã bán') }}
                  </span>
                </p>
                <p class="text-[11px] text-slate-400">{{ hSeat.tierName }} • Giá niêm yết: <span class="font-extrabold text-brand-cyan">{{ hSeat.price | number:'1.0-0' }} ₫</span></p>
              </div>
            </div>
            <div class="text-xs font-semibold text-slate-400">
              {{ selectedSeatIds().has(hSeat.id) ? 'Đã click chọn' : (hSeat.status === 'Available' ? 'Click để chọn ghế' : 'Không khả dụng') }}
            </div>
          </div>
        } @else {
          <div class="w-full px-4 py-3 rounded-2xl border border-dashed border-white/10 bg-canvas-card/30 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
            <span>Di chuột hoặc dùng phím Tab qua từng ghế để xem hạng vé và giá niêm yết.</span>
            <span class="font-mono text-brand-cyan/80">{{ seats().length }} vị trí</span>
          </div>
        }
      </div>

      <!-- Dynamic Legend -->
      <div class="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-3 text-xs text-slate-300 relative z-10">
        @for (tier of legendTiers(); track tier.name) {
          <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card border border-white/10">
            <div class="w-3.5 h-3.5 rounded-lg border-2"
              [style.backgroundColor]="tier.isVip ? '#0369a1' : '#0c1322'"
              [style.borderColor]="tier.colorHex"></div>
            <span class="font-medium text-slate-200">{{ tier.name }}</span>
          </div>
        }
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-emerald/15 border border-brand-emerald/50 shadow-glow-emerald">
          <div class="w-3.5 h-3.5 rounded-lg bg-brand-emerald border border-emerald-300 ring-2 ring-brand-emerald/40"></div>
          <span class="font-bold text-brand-emerald">Đang chọn</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card border border-brand-amber/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-brand-amber/40 border border-brand-amber"></div>
          <span class="text-brand-amber">Đang giữ chỗ</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card/40 border border-white/5 opacity-60">
          <div class="w-3.5 h-3.5 rounded-lg bg-slate-800 border border-slate-700"></div>
          <span class="text-slate-400">Đã bán</span>
        </div>
      </div>
    </div>
  `
})
export class SeatMapComponent {
  private readonly toast = inject(ToastService);
  readonly seats = input<SeatItem[]>([]);
  readonly maxSelectable = input<number>(10);
  readonly canBook = input<boolean>(true);
  readonly blockedReason = input<string | null>(null);
  @Output() selectionChange = new EventEmitter<SeatItem[]>();

  readonly selectedSeatIds = signal<Set<string>>(new Set());
  readonly hoveredSeat = signal<SeatItem | null>(null);
  readonly zoomLevel = signal<number>(1);

  readonly legendTiers = computed(() => {
    const map = new Map<string, { name: string; colorHex: string; isVip: boolean }>();
    for (const seat of this.seats()) {
      if (!map.has(seat.tierName)) {
        map.set(seat.tierName, {
          name: seat.tierName,
          colorHex: seat.colorHex && seat.colorHex.startsWith('#') ? seat.colorHex : '#00f0ff',
          isVip: seat.tierName.toLowerCase().includes('vip')
        });
      }
    }
    return Array.from(map.values());
  });

  constructor() {
    // Automatically deselect any seat that gets locked/sold or removed on event reload
    effect(() => {
      const currentSeats = this.seats();
      const selected = this.selectedSeatIds();
      if (selected.size === 0) return;

      let changed = false;
      const updated = new Set(selected);
      for (const id of selected) {
        const s = currentSeats.find(item => item.id === id);
        if (!s || s.status !== 'Available') {
          updated.delete(id);
          changed = true;
        }
      }

      if (changed) {
        this.selectedSeatIds.set(updated);
        const selectedList = currentSeats.filter(s => updated.has(s.id));
        this.selectionChange.emit(selectedList);
        this.toast.warning('Một số ghế bạn chọn vừa được người khác giữ chỗ hoặc đã bán nên đã tự động bỏ chọn.');
      }
    }, { allowSignalWrites: true });
  }

  deselectSeatById(seatId: string): void {
    const current = new Set(this.selectedSeatIds());
    if (!current.has(seatId)) return;
    current.delete(seatId);
    this.selectedSeatIds.set(current);
    this.selectionChange.emit(this.seats().filter(s => current.has(s.id)));
  }

  clearSelection(): void {
    if (this.selectedSeatIds().size === 0) return;
    this.selectedSeatIds.set(new Set());
    this.selectionChange.emit([]);
  }

  readonly seatRows = computed(() => {
    const rowsRecord: Record<string, SeatItem[]> = {};
    for (const seat of this.seats()) {
      if (!rowsRecord[seat.rowName]) {
        rowsRecord[seat.rowName] = [];
      }
      rowsRecord[seat.rowName].push(seat);
    }

    const result: Array<{
      rowName: string;
      y: number;
      seats: Array<SeatItem & { x: number }>;
    }> = [];

    const sortedRowNames = Object.keys(rowsRecord).sort();
    let currentY = 20;
    const startX = 65;
    const spacing = 50;

    for (const rowName of sortedRowNames) {
      const seatsInRow = rowsRecord[rowName];
      seatsInRow.sort((a, b) => {
        const na = parseInt(a.seatNumber, 10);
        const nb = parseInt(b.seatNumber, 10);
        if (!isNaN(na) && !isNaN(nb) && na !== nb) return na - nb;
        return a.seatNumber.localeCompare(b.seatNumber);
      });

      const positionedSeats = seatsInRow.map((s, idx) => {
        const col = parseInt(s.seatNumber, 10) || (idx + 1);
        return {
          ...s,
          x: startX + (col - 1) * spacing
        };
      });

      result.push({
        rowName,
        y: currentY,
        seats: positionedSeats
      });

      currentY += 50;
    }

    return result;
  });

  readonly rowWidth = computed(() => {
    let maxCol = 10;
    for (const s of this.seats()) {
      const num = parseInt(s.seatNumber, 10);
      if (!isNaN(num) && num > maxCol) maxCol = num;
    }
    return Math.max(maxCol * 50 + 130, 650);
  });

  readonly svgViewBox = computed(() => {
    const rowCount = this.seatRows().length;
    const height = Math.max(rowCount * 50 + 40, 200);
    return `0 0 ${this.rowWidth()} ${height}`;
  });

  zoomIn(): void {
    if (this.zoomLevel() < 1.6) {
      this.zoomLevel.update(z => Math.round((z + 0.15) * 100) / 100);
    }
  }

  zoomOut(): void {
    if (this.zoomLevel() > 0.6) {
      this.zoomLevel.update(z => Math.round((z - 0.15) * 100) / 100);
    }
  }

  resetZoom(): void {
    this.zoomLevel.set(1);
  }

  onSeatHover(seat: SeatItem): void {
    this.hoveredSeat.set(seat);
  }

  onSeatLeave(): void {
    this.hoveredSeat.set(null);
  }

  onSeatClick(seat: SeatItem): void {
    if (!this.canBook()) {
      this.toast.warning(this.blockedReason() || 'Sự kiện hiện không thể đặt vé.');
      return;
    }
    if (seat.status !== 'Available') return;

    const current = new Set(this.selectedSeatIds());
    if (current.has(seat.id)) {
      current.delete(seat.id);
    } else {
      const limit = Math.max(0, this.maxSelectable());
      if (current.size >= limit) {
        this.toast.warning('Mỗi lần đặt chỉ được chọn tối đa tổng cộng 10 vé (ghế ngồi + vé đứng).');
        return;
      }
      current.add(seat.id);
    }

    this.selectedSeatIds.set(current);
    const selectedList = this.seats().filter(s => current.has(s.id));
    this.selectionChange.emit(selectedList);
  }

  getSeatFillColor(seat: SeatItem): string {
    if (this.selectedSeatIds().has(seat.id)) return '#10b981';
    if (seat.status === 'Sold') return '#1e293b';
    if (seat.status === 'Locked') return '#78350f';
    if (seat.tierName.toLowerCase().includes('vip')) return '#0369a1';
    return '#0c1322';
  }

  getSeatStrokeColor(seat: SeatItem): string {
    if (this.selectedSeatIds().has(seat.id)) return '#34d399';
    if (seat.status === 'Sold') return '#334155';
    if (seat.status === 'Locked') return '#f59e0b';
    if (seat.colorHex && seat.colorHex.startsWith('#')) return seat.colorHex;
    return seat.tierName.toLowerCase().includes('vip') ? '#38bdf8' : '#00f0ff';
  }
}
