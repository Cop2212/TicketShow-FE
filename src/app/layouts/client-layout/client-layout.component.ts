import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-client-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="min-h-screen flex flex-col selection:bg-purple-500 selection:text-white">
      <!-- Ambient Glow Behind Header -->
      <div class="fixed top-0 left-1/2 -translate-x-1/2 w-3/4 max-w-4xl h-20 bg-gradient-to-r from-purple-600/20 via-pink-600/15 to-cyan-500/20 blur-3xl pointer-events-none -z-10"></div>

      <!-- Floating Glass Island Header -->
      <header class="sticky top-3 z-50 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div class="glass-panel rounded-2xl sm:rounded-full px-5 py-3 flex items-center justify-between border border-white/10 shadow-2xl shadow-purple-950/20">
          <!-- Logo & Brand -->
          <div class="flex items-center gap-8">
            <a routerLink="/" class="flex items-center gap-2.5 group">
              <div class="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-600 via-indigo-600 to-pink-500 p-0.5 shadow-lg shadow-purple-600/30 group-hover:shadow-purple-500/50 transition-all duration-300">
                <div class="w-full h-full bg-[#06080f] rounded-[10px] flex items-center justify-center text-lg">
                  ⚡
                </div>
              </div>
              <div class="leading-none">
                <span class="text-lg font-black tracking-wider bg-gradient-to-r from-white via-slate-100 to-purple-200 bg-clip-text text-transparent">
                  TICKET<span class="text-purple-400">SHOW</span>
                </span>
                <span class="block text-[9px] font-mono tracking-widest text-purple-400/80 uppercase">VIP EXPERIENCE</span>
              </div>
            </a>

            <!-- Navigation Links -->
            <nav class="hidden md:flex items-center gap-1 text-xs font-semibold">
              <a routerLink="/" routerLinkActive="text-white bg-white/10 shadow-sm shadow-purple-500/20" [routerLinkActiveOptions]="{exact: true}"
                class="px-3.5 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5">
                <span>Trang chủ</span>
              </a>
              <a routerLink="/events" routerLinkActive="text-white bg-white/10 shadow-sm shadow-purple-500/20"
                class="px-3.5 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5">
                <span>Sự kiện & Vé</span>
              </a>
              <a routerLink="/my-tickets" routerLinkActive="text-white bg-white/10 shadow-sm shadow-purple-500/20"
                class="px-3.5 py-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/5 transition flex items-center gap-1.5">
                <span>🎫 Vé của tôi</span>
              </a>
              <a routerLink="/scanner" routerLinkActive="text-amber-300 bg-amber-500/15 border-amber-500/30"
                class="px-3.5 py-2 rounded-xl text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 transition border border-transparent flex items-center gap-1.5 font-bold">
                <span class="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
                <span>Cổng Soát vé</span>
              </a>
              @if (authService.isAdmin() || authService.isStaff()) {
                <a routerLink="/admin" routerLinkActive="text-purple-300 bg-purple-500/20 border-purple-500/30"
                  class="px-3.5 py-2 rounded-xl text-purple-400 hover:text-purple-300 hover:bg-purple-500/10 transition border border-transparent font-bold">
                  Quản trị
                </a>
              }
            </nav>
          </div>

          <!-- Auth Actions -->
          <div class="flex items-center gap-3">
            @if (authService.isAuthenticated()) {
              <div class="flex items-center gap-3">
                <div class="hidden sm:flex flex-col text-right">
                  <span class="text-[10px] text-slate-400 font-medium">Tài khoản</span>
                  <span class="text-xs font-bold text-purple-300 truncate max-w-[140px]">{{ authService.currentUser()?.fullName }}</span>
                </div>
                <button (click)="logout()" class="btn-glass px-3 py-1.5 text-xs text-rose-300 hover:text-white hover:bg-rose-600/30 hover:border-rose-500/40">
                  Đăng xuất
                </button>
              </div>
            } @else {
              <div class="flex items-center gap-2">
                <a routerLink="/auth/login" class="btn-glass px-4 py-2 text-xs">
                  Đăng nhập
                </a>
                <a routerLink="/auth/register" class="btn-primary-glow px-4 py-2 text-xs">
                  Đăng ký
                </a>
              </div>
            }
          </div>
        </div>
      </header>

      <!-- Main Content -->
      <main class="flex-1 mt-4">
        <router-outlet />
      </main>

      <!-- High-End Entertainment Footer -->
      <footer class="mt-20 border-t border-white/5 bg-[#06080f]/90 backdrop-blur-xl py-12 text-slate-400 text-xs">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div class="space-y-3 md:col-span-2">
            <div class="flex items-center gap-2">
              <span class="text-lg">⚡</span>
              <span class="text-sm font-black tracking-wider text-white">TICKET<span class="text-purple-400">SHOW</span></span>
            </div>
            <p class="text-slate-500 text-xs leading-relaxed max-w-sm">
              Hệ thống công nghệ phân phối vé sự kiện và kiểm soát vé thời gian thực. 
              Áp dụng thuật toán khóa phân tán Redis Lock, chữ ký số HMAC-SHA256 và sơ đồ ghế 2D tương tác.
            </p>
          </div>

          <div class="space-y-2">
            <h4 class="text-white font-bold text-xs uppercase tracking-wider">Hệ thống</h4>
            <ul class="space-y-1.5 text-slate-400">
              <li><a routerLink="/" class="hover:text-purple-400 transition">Trang chủ</a></li>
              <li><a routerLink="/events" class="hover:text-purple-400 transition">Lịch show diễn</a></li>
              <li><a routerLink="/my-tickets" class="hover:text-purple-400 transition">Tra cứu vé điện tử</a></li>
              <li><a routerLink="/scanner" class="hover:text-amber-400 transition">Cổng soát vé Staff</a></li>
            </ul>
          </div>

          <div class="space-y-2">
            <h4 class="text-white font-bold text-xs uppercase tracking-wider">Tiêu chuẩn kỹ thuật</h4>
            <div class="space-y-1 text-slate-500 text-[11px]">
              <p>🔒 Bảo mật SSL 256-Bit</p>
              <p>⚡ Redis Distributed Lock 5m</p>
              <p>🛡️ Chữ ký số HMAC-SHA256</p>
              <p>📷 Web Audio & Camera HTML5</p>
            </div>
          </div>
        </div>

        <div class="max-w-7xl mx-auto px-4 mt-8 pt-6 border-t border-white/5 flex flex-wrap items-center justify-between gap-4 text-[11px] text-slate-600">
          <p>© 2026 TicketShow Platform. Đồ án Tốt nghiệp Kỹ thuật Phần mềm.</p>
          <div class="flex gap-4">
            <span>Clean Architecture .NET 8</span>
            <span>•</span>
            <span>Angular 18 Standalone</span>
            <span>•</span>
            <span>PostgreSQL & Redis</span>
          </div>
        </div>
      </footer>
    </div>
  `
})
export class ClientLayoutComponent {
  readonly authService = inject(AuthService);

  logout(): void {
    this.authService.logout();
  }
}
