import { Component, input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-loading-state',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="py-20 flex flex-col items-center justify-center space-y-4">
      <div class="w-10 h-10 rounded-full border-4 border-brand-cyan/20 border-t-brand-cyan animate-spin"></div>
      <span class="text-xs text-slate-400 font-mono tracking-widest uppercase">{{ message() }}</span>
    </div>
  `
})
export class LoadingStateComponent {
  readonly message = input<string>('Đang tải dữ liệu...');
}
