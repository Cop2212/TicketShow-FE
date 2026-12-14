import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-error-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="py-16 px-6 text-center glass-card rounded-3xl max-w-md mx-auto space-y-4 border border-brand-coral/30">
      <div class="w-14 h-14 rounded-2xl bg-brand-coral/15 border border-brand-coral/30 flex items-center justify-center text-2xl mx-auto">
        ⚠️
      </div>
      <div class="space-y-1.5">
        <h3 class="text-base font-black text-white">{{ title() }}</h3>
        <p class="text-xs text-slate-400 leading-relaxed">{{ message() }}</p>
      </div>
      @if (showRetry()) {
        <button
          type="button"
          (click)="retry.emit()"
          class="btn-primary-glow px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-2">
          <span>🔄</span>
          <span>Thử Lại</span>
        </button>
      }
    </div>
  `
})
export class ErrorStateComponent {
  readonly title = input<string>('Không thể tải dữ liệu');
  readonly message = input<string>('Đã xảy ra lỗi kết nối đến máy chủ. Vui lòng kiểm tra mạng và thử lại.');
  readonly showRetry = input<boolean>(true);
  readonly retry = output<void>();
}
