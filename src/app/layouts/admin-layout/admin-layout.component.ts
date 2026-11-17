import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../core/services/auth.service';
import { NavigationService } from '../../core/services/navigation.service';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <div class="min-h-screen flex bg-obsidian-base text-slate-100">
      <!-- Sidebar -->
      <aside class="w-64 border-r border-white/10 bg-obsidian-surface/90 flex flex-col justify-between shrink-0 backdrop-blur-2xl">
        <div>
          <!-- Logo & Brand -->
          <div class="h-20 flex items-center px-6 border-b border-white/10">
            <a routerLink="/" class="flex items-center gap-3 font-black text-lg text-white">
              <span class="p-2 rounded-xl bg-gradient-to-tr from-neon-violet to-neon-pink shadow-lg shadow-neon-violet/30 text-white text-base">
                🎟️
              </span>
              <span class="tracking-tight drop-shadow">TicketShow</span>
              <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-neon-cyan/20 text-neon-cyan border border-neon-cyan/40">
                PRO
              </span>
            </a>
          </div>

          <!-- Quick Action -->
          <div class="p-4 pb-2">
            <a routerLink="/admin/events/create"
              class="btn-primary-glow flex items-center justify-center gap-2 px-3 py-3 text-xs font-black uppercase tracking-wider rounded-xl">
              <span>➕</span>
              <span>Tạo Show Diễn Mới</span>
            </a>
          </div>

          <!-- Dynamic RBAC Navigation Menu -->
          <nav class="p-4 space-y-1.5">
            @if (navService.loading()) {
              <div class="px-3 py-6 text-xs text-slate-500 text-center animate-pulse font-mono uppercase tracking-wider">
                Đang tải menu phân quyền...
              </div>
            } @else {
              @for (item of navService.menus(); track item.id) {
                <a [routerLink]="item.routePath"
                   routerLinkActive="bg-neon-violet/20 text-white border border-neon-violet/40 font-bold shadow-[0_0_15px_rgba(139,92,246,0.25)]"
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
        <div class="p-4 border-t border-white/10 bg-obsidian-surface/60">
          <div class="mb-3 px-1">
            <div class="flex items-center gap-2 mb-1">
              <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_8px_#10b981]"></span>
              <p class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Quản Trị Hệ Thống</p>
            </div>
            <p class="text-xs font-bold text-white truncate">{{ authService.currentUser()?.fullName }}</p>
            <p class="text-[11px] text-neon-cyan font-mono truncate">{{ authService.currentUser()?.email }}</p>
            @if (navService.userRoles().length > 0) {
              <div class="flex flex-wrap gap-1 mt-2">
                @for (role of navService.userRoles(); track role) {
                  <span class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-neon-violet/20 text-neon-violet border border-neon-violet/30">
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
      <div class="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        <header class="h-16 border-b border-white/10 bg-obsidian-surface/50 flex items-center justify-between px-8 backdrop-blur-xl sticky top-0 z-30">
          <div class="flex items-center gap-2">
            <span class="text-[11px] font-bold px-3 py-1 rounded-full bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30 flex items-center gap-1.5">
              <span class="w-1.5 h-1.5 rounded-full bg-neon-cyan animate-ping"></span>
              Enterprise RBAC Guard Active
            </span>
          </div>
          <div class="flex items-center gap-4">
            <a routerLink="/" class="text-xs font-bold text-slate-300 hover:text-neon-cyan transition flex items-center gap-1.5">
              <span>←</span>
              <span>Trang Chủ Bán Vé Khách Hàng</span>
            </a>
          </div>
        </header>

        <main class="flex-1 p-8 overflow-y-auto custom-scrollbar">
          <router-outlet />
        </main>
      </div>
    </div>
  `
})
export class AdminLayoutComponent implements OnInit {
  readonly authService = inject(AuthService);
  readonly navService = inject(NavigationService);

  ngOnInit(): void {
    this.navService.loadNavigation();
  }

  logout(): void {
    this.authService.logout();
  }
}
