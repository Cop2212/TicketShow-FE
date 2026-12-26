import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { UserRole } from '../../core/models';

@Component({
  selector: 'app-client-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="min-h-screen flex flex-col bg-canvas text-slate-100 selection:bg-brand-cyan selection:text-canvas">
      <!-- Dynamic Multi-Mode Navigation Bar (Pure CSS structure switching) -->
      <header class="ts-header sticky top-4 z-50 w-full px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto no-print">
        <nav class="ts-nav glass-panel rounded-full px-4 sm:px-5 py-2.5 sm:py-3 border border-white/10 shadow-2xl">
          <div class="ts-nav-inner w-full flex items-center justify-between gap-2">
          <!-- Brand Logo -->
          <a routerLink="/" (click)="mobileMenuOpen.set(false)" class="flex items-center gap-2.5 group shrink-0">
            <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-cyan to-brand-blue flex items-center justify-center shadow-glow-cyan">
              <span class="text-canvas font-black text-lg">⚡</span>
            </div>
            <div class="flex flex-col">
              <div class="flex items-center gap-1.5">
                <span class="text-sm sm:text-base font-black tracking-tight text-white group-hover:text-brand-cyan transition">TicketShow</span>
                <span class="hidden sm:inline-block px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider uppercase bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/30">
                  NEXT-GEN
                </span>
              </div>
              <span class="hidden sm:block text-[9px] font-mono text-slate-400 tracking-widest uppercase -mt-0.5">High-Speed Ticketing</span>
            </div>
          </a>

          <!-- Center Navigation Links (Desktop) -->
          <div class="ts-nav-group hidden md:flex items-center gap-1 p-1 rounded-full bg-canvas-card/80 border border-white/5">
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
            @if (canAccessScanner()) {
              <a routerLink="/scanner"
                 routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 shadow-glow-cyan font-bold"
                 class="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-300 hover:text-white transition">
                Cổng Soát Vé HUD
              </a>
            }
          </div>

          <!-- Auth / Profile Section + Mobile Hamburger -->
          <div class="flex items-center gap-2">
            @if (authService.currentUser(); as user) {
              <div class="flex items-center gap-2 sm:gap-3 pl-2 sm:pl-3 border-l border-white/10">
                <div class="hidden lg:flex flex-col text-right">
                  <span class="text-xs font-bold text-white leading-tight truncate max-w-[130px]">{{ user.fullName }}</span>
                  <span class="text-[10px] text-brand-cyan font-black font-mono leading-tight tracking-wide">
                    {{ getRoleBadge(user.role) }}
                  </span>
                </div>

                @if (getManagementLink(user.role); as mgmt) {
                  <a [routerLink]="mgmt.path"
                    class="hidden sm:inline-flex px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40 hover:bg-brand-cyan hover:text-canvas transition shadow-glow-cyan items-center gap-1.5 active:scale-95">
                    <span>{{ mgmt.icon }}</span>
                    <span>{{ mgmt.label }}</span>
                  </a>
                }

                <button
                  type="button"
                  (click)="authService.logout()"
                  aria-label="Đăng xuất"
                  title="Đăng xuất"
                  class="hidden md:inline-flex p-2 rounded-xl text-slate-400 hover:text-brand-coral hover:bg-brand-coral/10 transition items-center justify-center">
                  <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                    <polyline points="16 17 21 12 16 7"/>
                    <line x1="21" y1="12" x2="9" y2="12"/>
                  </svg>
                </button>
              </div>
            } @else {
              <div class="hidden md:flex items-center gap-2">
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

            <!-- Mobile Hamburger Button -->
            <button
              type="button"
              (click)="mobileMenuOpen.set(!mobileMenuOpen())"
              [attr.aria-expanded]="mobileMenuOpen()"
              aria-label="Mở menu điều hướng"
              class="md:hidden p-2 rounded-xl btn-glass text-slate-200 hover:text-brand-cyan transition">
              @if (mobileMenuOpen()) {
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              } @else {
                <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                  <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
                </svg>
              }
            </button>
          </div>
          </div>
        </nav>

        <!-- Mobile Slide-Down Drawer -->
        @if (mobileMenuOpen()) {
          <div class="ts-mobile-drawer md:hidden mt-2 glass-panel rounded-3xl p-4 border border-white/15 shadow-2xl space-y-3 animate-fade-in">
            <div class="flex flex-col gap-1.5">
              <a routerLink="/"
                 (click)="mobileMenuOpen.set(false)"
                 routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 font-bold"
                 [routerLinkActiveOptions]="{ exact: true }"
                 class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/5 transition">
                🎪 Sự Kiện Live
              </a>
              <a routerLink="/my-tickets"
                 (click)="mobileMenuOpen.set(false)"
                 routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 font-bold"
                 class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/5 transition">
                🎫 Vé Của Tôi
              </a>
              @if (canAccessScanner()) {
                <a routerLink="/scanner"
                   (click)="mobileMenuOpen.set(false)"
                   routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 font-bold"
                   class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:bg-white/5 transition">
                  📷 Cổng Soát Vé HUD
                </a>
              }
            </div>

            <div class="pt-3 border-t border-white/10 space-y-2.5">
              @if (authService.currentUser(); as user) {
                <div class="px-2">
                  <p class="text-xs font-bold text-white">{{ user.fullName }}</p>
                  <p class="text-[11px] text-brand-cyan font-mono">{{ getRoleBadge(user.role) }} • {{ user.email }}</p>
                </div>
                @if (getManagementLink(user.role); as mgmt) {
                  <a [routerLink]="mgmt.path"
                    (click)="mobileMenuOpen.set(false)"
                    class="btn-primary-glow w-full py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2">
                    <span>{{ mgmt.icon }}</span>
                    <span>{{ mgmt.label }}</span>
                  </a>
                }
                <button
                  type="button"
                  (click)="mobileMenuOpen.set(false); authService.logout()"
                  class="btn-danger-glow w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2">
                  <span>🚪</span>
                  <span>Đăng Xuất</span>
                </button>
              } @else {
                <div class="grid grid-cols-2 gap-2">
                  <a routerLink="/auth/login" (click)="mobileMenuOpen.set(false)"
                    class="btn-glass py-2.5 rounded-xl text-xs font-bold text-center">
                    Đăng Nhập
                  </a>
                  <a routerLink="/auth/register" (click)="mobileMenuOpen.set(false)"
                    class="btn-primary-glow py-2.5 rounded-xl text-xs font-black uppercase tracking-wider text-center">
                    Đăng Ký
                  </a>
                </div>
              }
            </div>
          </div>
        }
      </header>

      <!-- Main Content Stage -->
      <main class="flex-1 relative">
        <router-outlet />
      </main>

      <!-- High-End Entertainment Footer -->
      <footer class="ts-footer mt-20 border-t border-white/10 bg-canvas-card/60 no-print">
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
                @if (canAccessScanner()) {
                  <li><a routerLink="/scanner" class="hover:text-brand-cyan transition">Cổng Soát Vé Real-time</a></li>
                }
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
          <div class="mt-8 pt-6 border-t border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <p>© 2026 TicketShow. Nền tảng bán vé sự kiện âm nhạc thế hệ mới.</p>
            <div class="flex items-center gap-4 text-slate-400">
              <span>Chính sách bảo mật</span>
              <span>•</span>
              <span>Điều khoản dịch vụ</span>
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
  readonly mobileMenuOpen = signal(false);

  canAccessScanner(): boolean {
    const role = this.authService.currentUser()?.role;
    return role === UserRole.Admin || role === UserRole.Staff || role === UserRole.Organizer;
  }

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
