import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService, ToastType } from './toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      aria-live="polite"
      aria-atomic="false"
      class="fixed top-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none no-print">
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          role="status"
          class="pointer-events-auto glass-panel rounded-2xl px-4 py-3.5 shadow-2xl border flex items-start gap-3 animate-fade-in"
          [ngClass]="getContainerClass(toast.type)">
          <span class="text-base shrink-0 mt-0.5">{{ getIcon(toast.type) }}</span>
          <p class="text-xs font-semibold text-white leading-relaxed flex-1">{{ toast.message }}</p>
          <button
            type="button"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Đóng thông báo"
            class="text-slate-400 hover:text-white text-xs font-bold px-1 transition">
            ✕
          </button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  readonly toastService = inject(ToastService);

  getIcon(type: ToastType): string {
    switch (type) {
      case 'success': return '✅';
      case 'error': return '🚨';
      case 'warning': return '⚠️';
      default: return '⚡';
    }
  }

  getContainerClass(type: ToastType): string {
    switch (type) {
      case 'success': return 'border-brand-emerald/50 shadow-glow-emerald';
      case 'error': return 'border-brand-coral/60 shadow-glow-coral';
      case 'warning': return 'border-brand-amber/50';
      default: return 'border-brand-cyan/50 shadow-glow-cyan';
    }
  }
}
