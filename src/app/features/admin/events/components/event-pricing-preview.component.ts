import { Component, computed, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TicketingMode } from '../../../../core/models';

export interface ZoneConfig {
  name: string;
  rows: string[];
  colorHex: string;
  price: number;
  totalSeats: number;
  isStanding?: boolean;
}

interface PreviewSeat {
  id: string;
  row: string;
  number: string;
  tierName: string;
  color: string;
  cx: number;
  cy: number;
}

@Component({
  selector: 'app-event-pricing-preview',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="sticky top-20 space-y-6">
      @if (ticketingMode() === TicketingMode.StandingOnly) {
        <div class="glass-card border border-brand-cyan/30 rounded-3xl p-8 space-y-4 shadow-2xl text-center">
          <span class="text-5xl block animate-bounce">🎸</span>
          <h3 class="text-base font-black text-white uppercase tracking-wider">Chế Độ Vé Đứng Tự Do (General Admission)</h3>
          <p class="text-xs text-slate-400 max-w-sm mx-auto leading-relaxed">
            Khán giả sẽ chọn số lượng vé (+/-) và quét mã QR tại cổng. Hệ thống không vẽ sơ đồ ghế để giữ tốc độ booking nhanh tối đa.
          </p>
          <div class="p-4 bg-canvas-card rounded-2xl border border-white/10 inline-block text-left text-xs space-y-1.5 w-full">
            <p class="text-brand-cyan font-bold uppercase tracking-wider text-[10px]">Quy chuẩn kiểm soát vé đứng:</p>
            <p class="text-slate-300 text-[11px]">• Giới hạn theo hạn mức sức chứa của địa điểm</p>
            <p class="text-slate-300 text-[11px]">• Tự động khóa kho khi bán đủ số lượng (Zero Overselling)</p>
            <p class="text-slate-300 text-[11px]">• Xuất vé điện tử có mã QR ký số HMAC-SHA256</p>
          </div>
        </div>
      } @else {
        <div class="glass-card rounded-3xl p-6 space-y-4 shadow-2xl">
          <div class="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <h3 class="text-xs font-black text-white uppercase tracking-wider">
                {{ ticketingMode() === TicketingMode.Hybrid ? 'Trực quan hóa Khán đài (Hybrid)' : 'Trực quan hóa Sơ đồ ghế 2D' }}
              </h3>
              <p class="text-[10px] text-slate-400">Render trực tiếp từ Master Layout của địa điểm</p>
            </div>
            <span class="px-2.5 py-1 rounded-full text-[10px] font-mono font-bold bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/30">
              {{ previewSeats().length }} Ghế
            </span>
          </div>

          <div class="w-full py-2 rounded-xl bg-gradient-to-r from-canvas-card via-brand-cyan/20 to-canvas-card border border-brand-cyan/40 text-center shadow-glow-cyan">
            <span class="text-[10px] font-black tracking-widest text-brand-cyan uppercase">🎭 SÂN KHẤU CHÍNH (STAGE)</span>
          </div>

          <div class="overflow-x-auto bg-canvas p-4 rounded-2xl border border-white/10">
            <div class="mx-auto w-fit">
              <svg [attr.width]="svgWidth()" [attr.height]="svgHeight()" class="select-none">
                @for (s of previewSeats(); track s.id) {
                  <g [attr.transform]="'translate(' + s.cx + ',' + s.cy + ')'">
                    <circle cx="10" cy="10" r="8" [attr.fill]="s.color" opacity="0.95" stroke="#ffffff" stroke-width="0.5" />
                    <text x="10" y="13" text-anchor="middle" font-size="7" font-weight="bold" fill="#ffffff">
                      {{ s.number }}
                    </text>
                  </g>
                }
              </svg>
            </div>
          </div>

          @if (standingZones().length > 0) {
            <div class="p-3.5 rounded-2xl bg-brand-blue/10 border border-brand-blue/30 space-y-1.5 text-xs">
              <p class="text-[10px] font-black uppercase tracking-wider text-brand-cyan">🟢 Khu Vực Vé Đứng (Hybrid Fanzone)</p>
              @for (sz of standingZones(); track sz.name) {
                <div class="flex items-center justify-between text-[11px]">
                  <span class="font-bold text-white">{{ sz.name }}</span>
                  <span class="font-mono text-brand-emerald font-bold">{{ sz.totalSeats | number }} vé • {{ sz.price | number }} ₫</span>
                </div>
              }
            </div>
          }

          <div class="flex flex-wrap items-center justify-center gap-3 pt-2 text-[10px]">
            @for (z of zones(); track z.name) {
              <div class="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-canvas-card border border-white/10">
                <span class="w-2.5 h-2.5 rounded-full" [style.backgroundColor]="z.colorHex"></span>
                <span class="text-slate-300 font-semibold">{{ z.name }}: {{ z.price | number }} ₫</span>
              </div>
            }
          </div>
        </div>
      }

      <div class="glass-card rounded-3xl p-6 space-y-3 shadow-2xl">
        <h3 class="text-xs font-black text-slate-300 uppercase tracking-wider flex items-center gap-2">
          <span class="text-brand-emerald">📊</span>
          Dự Toán Doanh Thu Khi Cháy Vé (Sold-Out)
        </h3>
        <div class="space-y-2 pt-2 border-t border-white/10 text-xs">
          @for (z of zones(); track z.name) {
            <div class="flex justify-between text-slate-400">
              <span>{{ z.name }} ({{ z.totalSeats }} vé):</span>
              <span class="font-bold text-white font-mono">{{ (z.totalSeats * z.price) | number }} ₫</span>
            </div>
          }
          <div class="flex justify-between items-baseline text-sm pt-3 border-t border-white/10 font-bold">
            <span class="text-white text-xs uppercase tracking-wider">Tổng Doanh Thu Tối Đa:</span>
            <span class="text-xl font-black text-brand-emerald font-mono tracking-tight">
              {{ potentialRevenue() | number }} ₫
            </span>
          </div>
        </div>
      </div>
    </div>
  `
})
export class EventPricingPreviewComponent {
  readonly TicketingMode = TicketingMode;

  readonly ticketingMode = input<TicketingMode>(TicketingMode.SeatedOnly);
  readonly zones = input<ZoneConfig[]>([]);
  readonly venueSeats = input<Array<{ id: string; row: string; number: string; zone: string }>>([]);

  readonly standingZones = computed(() =>
    this.zones().filter(z => z.isStanding)
  );

  readonly potentialRevenue = computed(() =>
    this.zones().reduce((sum, z) => sum + z.totalSeats * z.price, 0)
  );

  readonly svgWidth = computed(() => {
    let maxCol = 10;
    for (const s of this.venueSeats()) {
      const col = parseInt(s.number, 10);
      if (!isNaN(col) && col > maxCol) maxCol = col;
    }
    return Math.max(maxCol * 24 + 40, 340);
  });

  readonly svgHeight = computed(() => {
    let maxRow = 6;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (const s of this.venueSeats()) {
      const r = alphabet.indexOf(s.row) + 1;
      if (r > maxRow) maxRow = r;
    }
    return Math.max(maxRow * 24 + 40, 200);
  });

  readonly previewSeats = computed<PreviewSeat[]>(() => {
    const seats: PreviewSeat[] = [];
    const vSeats = this.venueSeats();
    const gap = 24;

    if (vSeats.length > 0) {
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const colorByZone = new Map<string, string>(
        this.zones().map(z => [z.name.toLowerCase(), z.colorHex])
      );

      for (const s of vSeats) {
        const zLower = (s.zone || '').toLowerCase();
        if (zLower.includes('space') || zLower.includes('aisle')) continue;
        const rowIndex = alphabet.indexOf(s.row);
        const colNum = parseInt(s.number, 10) || 1;
        const resolvedColor = colorByZone.get(zLower)
          || (zLower.includes('vip') ? '#00f0ff' : '#0284c7');
        seats.push({
          id: s.id,
          row: s.row,
          number: s.number,
          tierName: s.zone,
          color: resolvedColor,
          cx: 14 + (colNum - 1) * gap,
          cy: 16 + (rowIndex >= 0 ? rowIndex : 0) * gap
        });
      }
      return seats;
    }

    let rowIndex = 0;
    for (const zone of this.zones()) {
      if (zone.isStanding) continue;
      for (const rowLetter of zone.rows) {
        for (let c = 1; c <= 10; c++) {
          const numStr = c.toString().padStart(2, '0');
          seats.push({
            id: `${rowLetter}${numStr}`,
            row: rowLetter,
            number: numStr,
            tierName: zone.name,
            color: zone.colorHex,
            cx: 14 + (c - 1) * gap,
            cy: 16 + rowIndex * gap
          });
        }
        rowIndex++;
      }
    }
    return seats;
  });
}
