import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models/api-response.model';

@Component({
  selector: 'app-client-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="min-h-screen flex flex-col bg-canvas text-slate-100 selection:bg-brand-cyan selection:text-canvas">
      <!-- Floating Island Navigation Bar -->
      <header class="sticky top-4 z-50 w-full px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <nav class="glass-panel rounded-full px-5 py-3 border border-white/10 shadow-2xl backdrop-blur-md flex items-center justify-between">
          <!-- Brand Logo -->
          <a routerLink="/" class="flex items-center gap-2.5 group">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-cyan to-brand-blue flex items-center justify-center shadow-glow-cyan">
              <span class="text-canvas font-black text-lg">⚡</span>
            </div>
            <div class="flex flex-col">
              <div class="flex items-center gap-1.5">
                <span class="text-base font-black tracking-tight text-white group-hover:text-brand-cyan transition">TicketShow</span>
                <span class="px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider uppercase bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/30">
                  NEXT-GEN
                </span>
              </div>
              <span class="text-[9px] font-mono text-slate-400 tracking-widest uppercase -mt-0.5">High-Speed Ticketing</span>
            </div>
          </a>

          <!-- Center Navigation Links -->
          <div class="hidden md:flex items-center gap-1 p-1 rounded-full bg-canvas-card/80 border border-white/5">
            <a routerLink="/"
               routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 shadow-glow-cyan font-bold"
               [routerLinkActiveOptions]="{ exact: true }"
               class="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-300 hover:text-white transition">
              Sự Kiện Live
            </a>
            <a routerLink="/my-tickets"
               routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 shadow-glow-cyan font-bold"
               class="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-300 hover:text-white transition">
              Vé Của Tôi
            </a>
            <a routerLink="/scanner"
               routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 shadow-glow-cyan font-bold"
               class="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-300 hover:text-white transition">
              Cổng Soát Vé HUD
            </a>
          </div>

          <!-- Auth / Profile Section with Dynamic RBAC Switcher -->
          <div class="flex items-center gap-2.5">
            @if (authService.currentUser(); as user) {
              <div class="flex items-center gap-3 pl-3 border-l border-white/10">
                <div class="hidden sm:flex flex-col text-right">
                  <span class="text-xs font-bold text-white leading-tight truncate max-w-[130px]">{{ user.fullName }}</span>
                  <span class="text-[10px] text-brand-cyan font-black font-mono leading-tight tracking-wide">
                    {{ getRoleBadge(user.role) }}
                  </span>
                </div>

                <!-- Dynamic Management Button (Admin / Organizer / Venue Owner / Staff) -->
                @if (getManagementLink(user.role); as mgmt) {
                  <a [routerLink]="mgmt.path"
                    class="px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40 hover:bg-brand-cyan hover:text-canvas transition shadow-glow-cyan flex items-center gap-1.5 active:scale-95">
                    <span>{{ mgmt.icon }}</span>
                    <span>{{ mgmt.label }}</span>
                  </a>
                }

                <button
                  type="button"
                  (click)="authService.logout()"
                  class="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition text-xs font-medium"
                  title="Đăng xuất">
                  ✕
                </button>
              </div>
            } @else {
              <div class="flex items-center gap-2">
                <a routerLink="/auth/login"
                  class="btn-glass px-4 py-1.5 rounded-full text-xs font-bold">
                  Đăng Nhập
                </a>
                <a routerLink="/auth/register"
                  class="btn-primary-glow px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-wider">
                  Đăng Ký
                </a>
              </div>
            }
          </div>
        </nav>
      </header>

      <!-- Main Content Stage -->
      <main class="flex-1 relative">
        <router-outlet />
      </main>

      <!-- High-End Entertainment Footer -->
      <footer class="mt-20 border-t border-white/10 bg-canvas-card/60">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div class="space-y-3 md:col-span-2">
              <div class="flex items-center gap-2.5">
                <div class="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-cyan to-brand-blue flex items-center justify-center shadow-glow-cyan">
                  <span class="text-canvas font-black text-sm">⚡</span>
                </div>
                <span class="text-lg font-black tracking-tight text-white">TicketShow Entertainment</span>
              </div>
              <p class="text-xs text-slate-400 max-w-md leading-relaxed">
                Nền tảng phân phối vé trực tuyến kiến trúc Clean Architecture & Redis atomic lock.
                Bảo vệ 100% người xem trước nạn đầu cơ và vé giả mạo bằng mã hóa HMAC-SHA256.
              </p>
            </div>
            <div>
              <h4 class="text-xs font-black uppercase tracking-wider text-slate-200 mb-3">Liên Kết Nhanh</h4>
              <ul class="space-y-2 text-xs text-slate-400">
                <li><a routerLink="/" class="hover:text-brand-cyan transition">Sự Kiện Nổi Bật</a></li>
                <li><a routerLink="/my-tickets" class="hover:text-brand-cyan transition">Vé Của Tôi</a></li>
                <li><a routerLink="/scanner" class="hover:text-brand-cyan transition">Cổng Soát Vé Real-time</a></li>
              </ul>
            </div>
            <div>
              <h4 class="text-xs font-black uppercase tracking-wider text-slate-200 mb-3">Hạ Tầng Công Nghệ</h4>
              <ul class="space-y-2 text-xs text-slate-400">
                <li class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-brand-emerald"></span> .NET 8 Clean Architecture</li>
                <li class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-brand-cyan"></span> Redis Zero-Overselling Lock</li>
                <li class="flex items-center gap-1.5"><span class="w-1.5 h-1.5 rounded-full bg-brand-blue"></span> Angular 18 Standalone Signals</li>
              </ul>
            </div>
          </div>
          <div class="mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
            <p>© 2026 TicketShow. Nền tảng bán vé sự kiện âm nhạc thế hệ mới.</p>
            <div class="flex items-center gap-4">
              <span class="hover:text-slate-400 cursor-pointer">Chính sách bảo mật</span>
              <span>•</span>
              <span class="hover:text-slate-400 cursor-pointer">Điều khoản dịch vụ</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  `
})
export class ClientLayoutComponent {
  readonly authService = inject(AuthService);
  readonly UserRole = UserRole;

  getRoleBadge(role?: UserRole): string {
    switch (role) {
      case UserRole.Admin:
        return 'Quản Trị Viên';
      case UserRole.Organizer:
        return 'Ban Tổ Chức Show';
      case UserRole.VenueOwner:
        return 'Chủ Địa Điểm';
      case UserRole.Staff:
        return 'Nhân Viên Soát Vé';
      default:
        return 'Khách Hàng';
    }
  }

  getManagementLink(role?: UserRole): { path: string; label: string; icon: string } | null {
    switch (role) {
      case UserRole.Admin:
        return { path: '/admin', label: 'Quản Trị', icon: '👑' };
      case UserRole.Organizer:
        return { path: '/admin', label: 'Quản Lý Show', icon: '🎪' };
      case UserRole.VenueOwner:
        return { path: '/admin', label: 'Quản Lý Địa Điểm', icon: '🏢' };
      case UserRole.Staff:
        return { path: '/scanner', label: 'Soát Vé HUD', icon: '📷' };
      default:
        return null;
    }
  }
}
