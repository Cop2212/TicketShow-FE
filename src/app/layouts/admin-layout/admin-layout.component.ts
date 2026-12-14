import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';
import { UserRole } from '../../core/models';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="min-h-screen flex bg-canvas text-slate-100 relative">
      <!-- Mobile Backdrop -->
      @if (sidebarOpen()) {
        <div
          (click)="sidebarOpen.set(false)"
          class="fixed inset-0 z-40 bg-black/70 lg:hidden animate-fade-in">
        </div>
      }

      <!-- Responsive Sidebar with Dynamic RBAC Menus -->
      <aside
        class="fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 bg-canvas-card flex flex-col justify-between shrink-0 transform transition-transform duration-200 ease-out lg:static lg:translate-x-0"
        [ngClass]="sidebarOpen() ? 'translate-x-0' : '-translate-x-full'">
        <div class="overflow-y-auto flex-1">
          <!-- Logo & Brand -->
          <div class="h-16 sm:h-20 flex items-center justify-between px-5 border-b border-white/10">
            <a routerLink="/" (click)="sidebarOpen.set(false)" class="flex items-center gap-2.5 font-black text-base text-white">
              <span class="p-2 rounded-xl bg-gradient-to-tr from-brand-cyan to-brand-blue shadow-glow-cyan text-canvas text-sm">
                ⚡
              </span>
              <span class="tracking-tight drop-shadow">TicketShow</span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-brand-cyan/20 text-brand-cyan border border-brand-cyan/40">
                {{ getWorkspaceBadge() }}
              </span>
            </a>
            <button
              type="button"
              (click)="sidebarOpen.set(false)"
              aria-label="Đóng thanh menu"
              class="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10">
              ✕
            </button>
          </div>

          <!-- Quick Action based on User Role -->
          @if (canCreateShow()) {
            <div class="p-4 pb-2">
              <a routerLink="/admin/events/create"
                (click)="sidebarOpen.set(false)"
                class="btn-primary-glow flex items-center justify-center gap-2 px-3 py-3 text-xs font-black uppercase tracking-wider rounded-xl">
                <span>➕</span>
                <span>Tạo Show Diễn Mới</span>
              </a>
            </div>
          } @else if (isVenueOwner()) {
            <div class="p-4 pb-2">
              <a routerLink="/admin/venues"
                (click)="sidebarOpen.set(false)"
                class="btn-primary-glow flex items-center justify-center gap-2 px-3 py-3 text-xs font-black uppercase tracking-wider rounded-xl">
                <span>🏛️</span>
                <span>Quản Lý Địa Điểm</span>
              </a>
            </div>
          }

          <!-- Dynamic RBAC Navigation Menu -->
          <nav class="p-4 space-y-1.5">
            @if (navService.loading()) {
              <div class="px-3 py-6 text-xs text-slate-400 text-center animate-pulse font-mono uppercase tracking-wider">
                Đang nạp menu phân quyền...
              </div>
            } @else {
              @for (item of navService.menus(); track item.id) {
                <a [routerLink]="item.routePath"
                   (click)="sidebarOpen.set(false)"
                   routerLinkActive="bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/40 font-bold shadow-glow-cyan"
                   [routerLinkActiveOptions]="{ exact: item.routePath === '/admin' }"
                   class="flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium rounded-xl text-slate-300 hover:bg-white/5 hover:text-white transition">
                  <span class="text-base">{{ item.icon }}</span>
                  <span>{{ item.title }}</span>
                </a>
              }
            }
          </nav>
        </div>

        <!-- User Profile & Logout -->
        <div class="p-4 border-t border-white/10 bg-canvas-surface/60">
          <div class="mb-3 px-1">
            <div class="flex items-center gap-2 mb-1">
              <span class="w-2 h-2 rounded-full bg-brand-emerald animate-pulse shadow-glow-emerald"></span>
              <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                {{ getRoleTitle() }}
              </p>
            </div>
            <p class="text-xs font-bold text-white truncate">{{ authService.currentUser()?.fullName }}</p>
            <p class="text-[11px] text-brand-cyan font-mono truncate">{{ authService.currentUser()?.email }}</p>
            @if (navService.userRoles().length > 0) {
              <div class="flex flex-wrap gap-1 mt-2">
                @for (role of navService.userRoles(); track role) {
                  <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-brand-blue/20 text-brand-cyan border border-brand-cyan/30">
                    {{ role }}
                  </span>
                }
              </div>
            }
          </div>

          <button
            type="button"
            (click)="logout()"
            class="btn-danger-glow w-full text-center px-3 py-2 text-xs font-bold rounded-xl flex items-center justify-center gap-2">
            <span>🚪</span>
            <span>Đăng Xuất</span>
          </button>
        </div>
      </aside>

      <!-- Main Workspace -->
      <div class="flex-1 flex flex-col min-h-screen min-w-0 overflow-x-hidden">
        <header class="h-16 border-b border-white/10 bg-canvas-card/80 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 gap-3">
          <div class="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              (click)="sidebarOpen.set(true)"
              aria-label="Mở menu quản trị"
              class="lg:hidden p-2 rounded-xl btn-glass text-slate-200 hover:text-brand-cyan shrink-0">
              <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">
                <line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>
              </svg>
            </button>
            <span class="text-[11px] font-bold px-3 py-1 rounded-full bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 flex items-center gap-1.5 truncate">
              <span class="w-1.5 h-1.5 rounded-full bg-brand-cyan animate-pulse shrink-0"></span>
              <span class="truncate">{{ getWorkspaceBanner() }}</span>
            </span>
          </div>
          <div class="flex items-center gap-4 shrink-0">
            <a routerLink="/" class="text-xs font-bold text-slate-300 hover:text-brand-cyan transition flex items-center gap-1.5">
              <span>←</span>
              <span class="hidden sm:inline">Trang Chủ Bán Vé</span>
              <span class="sm:hidden">Trang Chủ</span>
            </a>
          </div>
        </header>

        <main class="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          <router-outlet />
        </main>
      </div>
    </div>
  `
})
export class AdminLayoutComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly navService = inject(NavigationService);
  readonly UserRole = UserRole;
  readonly sidebarOpen = signal(false);

  ngOnInit(): void {
    this.navService.loadNavigation(this.authService.userRole());
  }

  logout(): void {
    this.authService.logout();
  }

  canCreateShow(): boolean {
    const role = this.authService.currentUser()?.role;
    return role === UserRole.Admin || role === UserRole.Organizer;
  }

  isVenueOwner(): boolean {
    return this.authService.currentUser()?.role === UserRole.VenueOwner;
  }

  getWorkspaceBadge(): string {
    const role = this.authService.currentUser()?.role;
    switch (role) {
      case UserRole.Organizer: return 'SHOW ORGANIZER';
      case UserRole.VenueOwner: return 'VENUE OWNER';
      case UserRole.Staff: return 'GATE STAFF';
      default: return 'ADMIN PRO';
    }
  }

  getRoleTitle(): string {
    const role = this.authService.currentUser()?.role;
    switch (role) {
      case UserRole.Organizer: return 'Ban Tổ Chức Show';
      case UserRole.VenueOwner: return 'Quản Lý Mặt Bằng';
      case UserRole.Staff: return 'Nhân Viên Soát Vé';
      default: return 'Quản Trị Hệ Thống';
    }
  }

  getWorkspaceBanner(): string {
    const role = this.authService.currentUser()?.role;
    switch (role) {
      case UserRole.Organizer: return 'Không Gian Quản Trị Show Diễn (Organizer Cockpit)';
      case UserRole.VenueOwner: return 'Không Gian Quản Lý Mặt Bằng (Venue Cockpit)';
      case UserRole.Staff: return 'Cổng Soát Vé Real-time (Gate Staff)';
      default: return 'Không Gian Quản Trị Hệ Thống (Enterprise RBAC)';
    }
  }
}
