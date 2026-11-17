import { Component, EventEmitter, Input, Output, computed, signal } from '@angular/core';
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
    <div class="glass-panel border border-white/10 rounded-3xl p-6 select-none relative overflow-hidden backdrop-blur-2xl shadow-2xl">
      <!-- Background Ambient Grid & Radial Beam -->
      <div class="absolute inset-0 bg-radial-at-t from-neon-violet/10 via-transparent to-transparent pointer-events-none"></div>

      <!-- Header: Title & Zoom Controls -->
      <div class="flex items-center justify-between mb-6 pb-4 border-b border-white/10 relative z-10">
        <div>
          <h4 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
            <span class="w-2.5 h-2.5 rounded-full bg-neon-cyan shadow-[0_0_8px_#06b6d4]"></span>
            Sơ Đồ Ghế Khán Đài 2D
          </h4>
          <p class="text-[11px] text-slate-400">Chọn vị trí ngồi thực tế. Di chuột để xem chi tiết từng ghế.</p>
        </div>

        <!-- Zoom / Reset Controls -->
        <div class="flex items-center gap-1.5 p-1 rounded-2xl bg-obsidian-surface/80 border border-white/10 backdrop-blur-md">
          <button
            type="button"
            (click)="zoomOut()"
            title="Thu nhỏ"
            class="w-7 h-7 rounded-xl flex items-center justify-center text-slate-300 hover:text-white hover:bg-white/10 transition text-sm font-bold active:scale-95">
            -
          </button>
          <span class="text-[10px] font-mono font-bold text-neon-cyan w-11 text-center">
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

      <!-- 3D Curved Neon Arc Stage -->
      <div class="relative mb-12 text-center z-10">
        <div class="absolute -top-12 left-1/2 -translate-x-1/2 w-4/5 h-28 bg-gradient-to-b from-neon-violet/20 via-neon-cyan/10 to-transparent blur-2xl pointer-events-none"></div>
        <div class="relative inline-flex items-center justify-center">
          <div class="relative px-10 py-3 rounded-b-3xl bg-gradient-to-r from-obsidian-surface via-neon-violet/25 to-obsidian-surface border-b-2 border-x border-neon-violet/80 shadow-[0_12px_35px_rgba(139,92,246,0.4)] backdrop-blur-md">
            <span class="text-xs font-black tracking-[0.25em] text-white drop-shadow-[0_0_12px_rgba(139,92,246,0.9)] flex items-center gap-2.5 uppercase">
              <span class="w-2 h-2 rounded-full bg-neon-cyan animate-ping"></span>
              🎭 SÂN KHẤU TRÌNH DIỄN (MAIN STAGE)
              <span class="w-2 h-2 rounded-full bg-neon-violet animate-ping"></span>
            </span>
          </div>
        </div>
      </div>

      <!-- SVG 2D Interactive Seat Map Container with Zoom -->
      <div class="w-full overflow-auto flex justify-center py-6 min-h-[380px] relative z-10 custom-scrollbar">
        <div [style.transform]="'scale(' + zoomLevel() + ')'"
             style="transform-origin: top center; transition: transform 0.2s cubic-bezier(0.16, 1, 0.3, 1);">
          <svg [attr.viewBox]="svgViewBox()" class="max-w-full h-auto min-w-[620px] filter drop-shadow-[0_10px_25px_rgba(0,0,0,0.5)]">
            <defs>
              <!-- Selected Seat Glow Filter -->
              <filter id="emeraldGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="4" flood-color="#10b981" flood-opacity="0.9" />
              </filter>
              <!-- VIP Glow Filter -->
              <filter id="violetGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#8b5cf6" flood-opacity="0.6" />
              </filter>
              <!-- Standard Glow Filter -->
              <filter id="cyanGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="0" stdDeviation="3" flood-color="#06b6d4" flood-opacity="0.5" />
              </filter>
            </defs>

            @for (row of seatRows(); track row.rowName) {
              <!-- Row Label Left -->
              <rect [attr.x]="6" [attr.y]="row.y + 4" width="28" height="26" rx="6" fill="#0b1120" stroke="rgba(255,255,255,0.1)" />
              <text [attr.x]="20" [attr.y]="row.y + 21"
                class="fill-neon-cyan text-[12px] font-black pointer-events-none" text-anchor="middle">
                {{ row.rowName }}
              </text>

              <!-- Seats in Row -->
              @for (seat of row.seats; track seat.id) {
                <g (click)="onSeatClick(seat)"
                   (mouseenter)="onSeatHover(seat)"
                   (mouseleave)="onSeatLeave()"
                   class="transition-all duration-200 cursor-pointer"
                   [class.cursor-not-allowed]="seat.status !== 'Available'"
                   [attr.filter]="getSeatFilter(seat)">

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
                    class="transition-all duration-150 hover:brightness-125"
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
                    [attr.fill]="selectedSeatIds().has(seat.id) ? '#ffffff' : (seat.status === 'Sold' ? '#64748b' : '#f8fafc')"
                    class="text-[11px] font-bold tracking-tight pointer-events-none select-none">
                    {{ seat.seatNumber }}
                  </text>
                </g>
              }

              <!-- Row Label Right -->
              <rect [attr.x]="rowWidth() - 34" [attr.y]="row.y + 4" width="28" height="26" rx="6" fill="#0b1120" stroke="rgba(255,255,255,0.1)" />
              <text [attr.x]="rowWidth() - 20" [attr.y]="row.y + 21"
                class="fill-neon-cyan text-[12px] font-black pointer-events-none" text-anchor="middle">
                {{ row.rowName }}
              </text>
            }
          </svg>
        </div>
      </div>

      <!-- Hover Tooltip Floating Card -->
      @if (hoveredSeat(); as hSeat) {
        <div class="mt-2 p-3 bg-obsidian-surface/90 border border-neon-cyan/40 rounded-2xl flex items-center justify-between gap-4 backdrop-blur-xl shadow-[0_4px_20px_rgba(6,182,212,0.25)] animate-fade-in relative z-20">
          <div class="flex items-center gap-3">
            <span class="w-3.5 h-3.5 rounded-full" [style.backgroundColor]="getSeatFillColor(hSeat)"></span>
            <div>
              <p class="text-xs font-black text-white flex items-center gap-2">
                <span>Hàng {{ hSeat.rowName }} - Ghế số {{ hSeat.seatNumber }}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  [ngClass]="hSeat.status === 'Available' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : (hSeat.status === 'Locked' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40' : 'bg-slate-800 text-slate-400')">
                  {{ hSeat.status === 'Available' ? 'Có thể chọn' : (hSeat.status === 'Locked' ? 'Đang giữ chỗ' : 'Đã bán') }}
                </span>
              </p>
              <p class="text-[11px] text-slate-400">{{ hSeat.tierName }} • Giá niêm yết: <span class="font-extrabold text-neon-cyan">{{ hSeat.price | number:'1.0-0' }} ₫</span></p>
            </div>
          </div>
          <div class="text-xs font-semibold text-slate-400">
            {{ selectedSeatIds().has(hSeat.id) ? 'Đã click chọn' : (hSeat.status === 'Available' ? 'Click để chọn ghế' : 'Không khả dụng') }}
          </div>
        </div>
      }

      <!-- Legend -->
      <div class="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-center gap-4 text-xs text-slate-300 relative z-10">
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-obsidian-card/60 border border-neon-violet/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-gradient-to-br from-neon-violet to-purple-800 border border-neon-violet shadow-[0_0_8px_#8b5cf6]"></div>
          <span class="font-medium text-slate-200">VIP (Hàng A-B)</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-obsidian-card/60 border border-neon-cyan/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-gradient-to-br from-neon-cyan to-cyan-800 border border-neon-cyan shadow-[0_0_8px_#06b6d4]"></div>
          <span class="font-medium text-slate-200">Standard (Hàng C-F)</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/50 shadow-[0_0_12px_rgba(16,185,129,0.3)]">
          <div class="w-3.5 h-3.5 rounded-lg bg-emerald-500 border border-emerald-300 ring-2 ring-emerald-500/40"></div>
          <span class="font-bold text-emerald-400">Đang chọn</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-obsidian-card/60 border border-amber-500/30">
          <div class="w-3.5 h-3.5 rounded-lg bg-amber-500/40 border border-amber-500"></div>
          <span class="text-amber-300">Đang giữ chỗ</span>
        </div>
        <div class="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-obsidian-card/40 border border-white/5 opacity-50">
          <div class="w-3.5 h-3.5 rounded-lg bg-slate-800 border border-slate-700"></div>
          <span class="text-slate-500">Đã bán</span>
        </div>
      </div>
    </div>
  `
})
export class SeatMapComponent {
  @Input({ required: true }) seats: SeatItem[] = [];
  @Output() selectionChange = new EventEmitter<SeatItem[]>();

  readonly selectedSeatIds = signal<Set<string>>(new Set());
  readonly hoveredSeat = signal<SeatItem | null>(null);
  readonly zoomLevel = signal<number>(1);

  readonly seatRows = computed(() => {
    const rowsRecord: Record<string, SeatItem[]> = {};
    for (const seat of this.seats) {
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
    for (const s of this.seats) {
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
    const selectedList = this.seats.filter(s => current.has(s.id));
    this.selectionChange.emit(selectedList);
  }

  getSeatFillColor(seat: SeatItem): string {
    if (this.selectedSeatIds().has(seat.id)) return '#10b981';
    if (seat.status === 'Sold') return '#1e293b';
    if (seat.status === 'Locked') return '#78350f';
    return seat.rowName === 'A' || seat.rowName === 'B' ? '#4c1d95' : '#0e7490';
  }

  getSeatStrokeColor(seat: SeatItem): string {
    if (this.selectedSeatIds().has(seat.id)) return '#6ee7b7';
    if (seat.status === 'Sold') return '#334155';
    if (seat.status === 'Locked') return '#f59e0b';
    return seat.rowName === 'A' || seat.rowName === 'B' ? '#a855f7' : '#06b6d4';
  }

  getSeatFilter(seat: SeatItem): string | null {
    if (this.selectedSeatIds().has(seat.id)) return 'url(#emeraldGlow)';
    if (seat.status !== 'Available') return null;
    return seat.rowName === 'A' || seat.rowName === 'B' ? 'url(#violetGlow)' : 'url(#cyanGlow)';
  }
}
