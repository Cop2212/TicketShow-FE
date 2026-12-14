import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-[75vh] flex items-center justify-center px-4 py-16 animate-fade-in">
      <div class="glass-panel rounded-3xl p-8 sm:p-12 max-w-lg w-full text-center space-y-6 border border-white/10 shadow-2xl">
        <div class="inline-flex items-center justify-center w-20 h-20 rounded-3xl bg-brand-cyan/10 border border-brand-cyan/30 text-4xl shadow-glow-cyan">
          🎫
        </div>
        <div class="space-y-2">
          <p class="text-xs font-mono font-black tracking-widest uppercase text-brand-cyan">ERROR 404</p>
          <h1 class="text-3xl sm:text-4xl font-black text-white tracking-tight">Không Tìm Thấy Trang</h1>
          <p class="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Đường dẫn bạn đang tìm kiếm không tồn tại, đã được di chuyển hoặc sự kiện đã kết thúc.
          </p>
        </div>
        <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
          <a routerLink="/" class="btn-primary-glow px-6 py-3 rounded-xl text-xs font-black uppercase tracking-wider">
            ← Về Trang Chủ
          </a>
          <a routerLink="/my-tickets" class="btn-glass px-5 py-3 rounded-xl text-xs font-bold">
            Vé Của Tôi
          </a>
        </div>
      </div>
    </div>
  `
})
export class NotFoundComponent {}
