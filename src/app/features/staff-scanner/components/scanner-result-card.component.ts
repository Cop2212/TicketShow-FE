import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CheckInResult } from '../../../core/models';

@Component({
  selector: 'app-scanner-result-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (result(); as res) {
      <div class="p-6 rounded-2xl border transition-all duration-150 shadow-2xl"
        [ngClass]="{
          'bg-brand-emerald/15 border-brand-emerald/60 shadow-glow-emerald text-emerald-200': res.status === 'SUCCESS',
          'bg-brand-coral/15 border-brand-coral/60 shadow-glow-coral text-rose-200': res.status === 'ALREADY_USED',
          'bg-brand-amber/15 border-brand-amber/60 text-amber-200': res.status === 'INVALID' || res.status === 'WRONG_EVENT'
        }">
        <div class="flex items-start gap-4">
          <span class="text-4xl shrink-0">
            {{ res.status === 'SUCCESS' ? '✅' : (res.status === 'ALREADY_USED' ? '🚨' : '⚠️') }}
          </span>

          <div class="space-y-3 flex-1">
            <h3 class="text-lg font-black tracking-tight">{{ res.message }}</h3>

            @if (res.ticketCode) {
              <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 text-xs border-t border-white/10">
                <div class="p-2 rounded-xl bg-canvas-card border border-white/10">
                  <span class="text-slate-400 block text-[10px] font-bold uppercase">Mã Vé:</span>
                  <span class="font-mono font-black text-white mt-0.5 block">{{ res.ticketCode }}</span>
                </div>
                <div class="p-2 rounded-xl bg-canvas-card border border-white/10">
                  <span class="text-slate-400 block text-[10px] font-bold uppercase">Vị Trí Ghế:</span>
                  <span class="font-black text-brand-cyan mt-0.5 block text-sm">{{ res.seatLabel }}</span>
                </div>
                <div class="p-2 rounded-xl bg-canvas-card border border-white/10">
                  <span class="text-slate-400 block text-[10px] font-bold uppercase">Hạng Vé:</span>
                  <span class="font-bold text-brand-blue mt-0.5 block">{{ res.tierName }}</span>
                </div>
                <div class="p-2 rounded-xl bg-canvas-card border border-white/10">
                  <span class="text-slate-400 block text-[10px] font-bold uppercase">Khách Hàng:</span>
                  <span class="font-bold text-white mt-0.5 block truncate">{{ res.customerName }}</span>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `
})
export class ScannerResultCardComponent {
  readonly result = input<CheckInResult | null>(null);
}
