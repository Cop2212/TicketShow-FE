import { Component, EventEmitter, Output, computed, effect, input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';

export interface SeatItem {
  id: string;
  ticketTierId: string;
  tierName: string;
  rowName: string;
  seatNumber: string;
  status: 'Available' | 'Locked' | 'Sold';
  price: number;
  colorHex: string;
}

@Component({
  selector: 'app-seat-map',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="glass-panel rounded-3xl p-6 select-none relative overflow-hidden shadow-2xl">
      <!-- Header: Title & Zoom Controls -->
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-white/10 relative z-10">
        <div>
          <h4 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
            <span class="w-2.5 h-2.5 rounded-full bg-brand-cyan shadow-glow-cyan"></span>
            Sơ Đồ Ghế Khán Đài 2D
          </h4>
          <p class="text-[11px] text-slate-400">Chọn vị trí ngồi thực tế. Di chuột để xem chi tiết từng ghế.</p>
        </div>

        <!-- Zoom / Reset Controls -->
        <div class="flex items-center gap-1.5 p-1 rounded-2xl bg-canvas-card border border-white/10">
          <button
            type="button"
            (click)="zoomOut()"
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
            title="Phóng to"
            class="w-7 h-7 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition text-sm font-bold active:scale-95">
            +
          </button>
          <button
            type="button"
            (click)="resetZoom()"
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

      <!-- SVG 2D Interactive Seat Map Container with 60FPS Hardware Acceleration -->
      <div class="w-full overflow-auto flex justify-center py-4 min-h-[360px] relative z-10">
        <div [style.transform]="'scale(' + zoomLevel() + ') translateZ(0)'"
             style="transform-origin: top center; transition: transform 0.15s ease-out; will-change: transform;">
          <svg [attr.viewBox]="svgViewBox()" class="max-w-full h-auto min-w-[620px]">
            @for (row of seatRows(); track row.rowName) {
              <!-- Row Label Left -->
              <rect [attr.x]="6" [attr.y]="row.y + 4" width="28" height="26" rx="6" fill="#0c1322" stroke="rgba(255,255,255,0.1)" />
              <text [attr.x]="20" [attr.y]="row.y + 21"
                class="fill-brand-cyan text-[12px] font-black pointer-events-none" text-anchor="middle">
                {{ row.rowName }}
              </text>

              <!-- Seats in Row (Clean Native SVG, Zero Heavy Filter Lag) -->
              @for (seat of row.seats; track seat.id) {
                <g (click)="onSeatClick(seat)"
                   (mouseenter)="onSeatHover(seat)"
                   (mouseleave)="onSeatLeave()"
                   class="cursor-pointer"
                   [class.cursor-not-allowed]="seat.status !== 'Available'">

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
              <rect [attr.x]="rowWidth() - 34" [attr.y]="row.y + 4" width="28" height="26" rx="6" fill="#0c1322" stroke="rgba(255,255,255,0.1)" />
              <text [attr.x]="rowWidth() - 20" [attr.y]="row.y + 21"
                class="fill-brand-cyan text-[12px] font-black pointer-events-none" text-anchor="middle">
                {{ row.rowName }}
              </text>
            }
          </svg>
        </div>
      </div>

      <!-- Hover Tooltip Floating Card -->
      @if (hoveredSeat(); as hSeat) {
        <div class="mt-2 p-3 bg-canvas-card border border-brand-cyan/40 rounded-2xl flex items-center justify-between gap-4 shadow-glow-cyan animate-fade-in relative z-20">
          <div class="flex items-center gap-3">
            <span class="w-3.5 h-3.5 rounded-full" [style.backgroundColor]="getSeatFillColor(hSeat)"></span>
            <div>
              <p class="text-xs font-black text-white flex items-center gap-2">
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
      }

      <!-- Legend (New Clean Color Palette) -->
      <div class="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300 relative z-10">
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card border border-brand-blue/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-brand-blue border border-sky-400 shadow-glow-blue"></div>
          <span class="font-medium text-slate-200">VIP (Hàng A-B)</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card border border-brand-cyan/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-cyan-950 border border-brand-cyan shadow-glow-cyan"></div>
          <span class="font-medium text-slate-200">Standard (Hàng C-F)</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-brand-emerald/15 border border-brand-emerald/50 shadow-glow-emerald">
          <div class="w-3.5 h-3.5 rounded-lg bg-brand-emerald border border-emerald-300 ring-2 ring-brand-emerald/40"></div>
          <span class="font-bold text-brand-emerald">Đang chọn</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card border border-brand-amber/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-brand-amber/40 border border-brand-amber"></div>
          <span class="text-brand-amber">Đang giữ chỗ</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-canvas-card/40 border border-white/5 opacity-50">
          <div class="w-3.5 h-3.5 rounded-lg bg-slate-800 border border-slate-700"></div>
          <span class="text-slate-500">Đã bán</span>
        </div>
      </div>
    </div>
  `
})
export class SeatMapComponent {
  readonly seats = input<SeatItem[]>([]);
  @Output() selectionChange = new EventEmitter<SeatItem[]>();

  readonly selectedSeatIds = signal<Set<string>>(new Set());
  readonly hoveredSeat = signal<SeatItem | null>(null);
  readonly zoomLevel = signal<number>(1);

  constructor() {
    // Automatically deselect any seat that gets locked or sold in real-time
    effect(() => {
      const currentSeats = this.seats();
      const selected = this.selectedSeatIds();
      if (selected.size === 0) return;

      let changed = false;
      const updated = new Set(selected);
      for (const id of selected) {
        const s = currentSeats.find(item => item.id === id);
        if (s && s.status !== 'Available') {
          updated.delete(id);
          changed = true;
        }
      }

      if (changed) {
        this.selectedSeatIds.set(updated);
        const selectedList = currentSeats.filter(s => updated.has(s.id));
        this.selectionChange.emit(selectedList);
      }
    }, { allowSignalWrites: true });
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
      seatsInRow.sort((a, b) => a.seatNumber.localeCompare(b.seatNumber));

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
    if (seat.status !== 'Available') return;

    const current = new Set(this.selectedSeatIds());
    if (current.has(seat.id)) {
      current.delete(seat.id);
    } else {
      if (current.size >= 10) {
        alert('Bạn chỉ được chọn tối đa 10 ghế trong một đơn đặt.');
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
    return seat.rowName === 'A' || seat.rowName === 'B' ? '#0369a1' : '#0c1322';
  }

  getSeatStrokeColor(seat: SeatItem): string {
    if (this.selectedSeatIds().has(seat.id)) return '#34d399';
    if (seat.status === 'Sold') return '#334155';
    if (seat.status === 'Locked') return '#f59e0b';
    return seat.rowName === 'A' || seat.rowName === 'B' ? '#38bdf8' : '#00f0ff';
  }
}
