import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AdminApiService } from '../../../core/services/api/admin-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { DashboardStats, EventStatus } from '../../../core/models';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, LoadingStateComponent, ErrorStateComponent, StatusBadgeComponent],
  template: `
    <div class="space-y-8 pb-12 animate-fade-in">
      <!-- Title & Action Button -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 mb-2 shadow-glow-cyan">
            <span class="w-2 h-2 rounded-full bg-brand-cyan animate-pulse"></span>
            ENTERPRISE ANALYTICS COCKPIT
          </div>
          <h2 class="text-2xl sm:text-4xl font-black text-white tracking-tight">Tổng Quan Hoạt Động</h2>
          <p class="text-xs text-slate-400 mt-1">Số liệu tài chính & kiểm soát vé thời gian thực từ cơ sở dữ liệu PostgreSQL</p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          @if (canCreateEvent()) {
            <a routerLink="/admin/events/create"
              class="btn-primary-glow px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl flex items-center gap-2">
              <span>➕</span>
              <span>Tạo Show Diễn Mới</span>
            </a>
          }
          @if (canOpenScanner()) {
            <a routerLink="/admin/scanner"
              class="btn-glass px-4 py-2.5 text-xs font-bold rounded-xl text-slate-300 hover:text-white flex items-center gap-2">
              <span>📷</span>
              <span>Cổng Soát Vé HUD</span>
            </a>
          }
        </div>
      </div>

      @if (loading()) {
        <app-loading-state message="Đang tổng hợp số liệu CSDL thời gian thực..." />
      } @else if (errorMessage()) {
        <app-error-state
          title="Không thể tải số liệu tổng quan"
          [message]="errorMessage()!"
          (retry)="loadStats()" />
      } @else {
        @if (stats(); as s) {
          <!-- Stats Grid (4 KPI Cards) -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div class="glass-card border border-brand-emerald/30 rounded-3xl p-6 space-y-2 shadow-glow-emerald">
              <p class="text-[10px] font-black text-brand-emerald uppercase tracking-widest">Doanh Thu Đã Thu</p>
              <p class="text-2xl sm:text-3xl font-black text-brand-emerald tracking-tight font-mono drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">
                {{ s.totalRevenue | number:'1.0-0' }} ₫
              </p>
              <span class="text-[11px] text-slate-400 font-medium block">
                Giao dịch thanh toán thành công
              </span>
            </div>

            <div class="glass-card border border-brand-blue/30 rounded-3xl p-6 space-y-2 shadow-glow-blue">
              <p class="text-[10px] font-black text-brand-cyan uppercase tracking-widest">Vé Đã Bán / Tổng Chỗ</p>
              <p class="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono">
                <span class="text-brand-cyan drop-shadow-[0_0_12px_rgba(0,240,255,0.4)]">{{ s.totalTicketsSold | number }}</span>
                <span class="text-base text-slate-400 font-normal"> / {{ s.totalSeats | number }}</span>
              </p>
              <span class="text-[11px] text-slate-400 font-medium block">
                <span class="text-brand-cyan font-bold">{{ getFillRate() }}%</span> công suất khán phòng
              </span>
            </div>

            <div class="glass-card border border-brand-amber/30 rounded-3xl p-6 space-y-2">
              <p class="text-[10px] font-black text-brand-amber uppercase tracking-widest">Tỷ Lệ Soát Vé Tại Cổng</p>
              <p class="text-2xl sm:text-3xl font-black text-brand-amber tracking-tight font-mono">
                {{ s.overallCheckInRate }}%
              </p>
              <span class="text-[11px] text-slate-400 font-medium block">
                {{ s.totalCheckedInTickets | number }} / {{ s.totalTicketsSold | number }} vé đã qua cổng
              </span>
            </div>

            <div class="glass-card border border-brand-cyan/30 rounded-3xl p-6 space-y-2 shadow-glow-cyan">
              <p class="text-[10px] font-black text-brand-cyan uppercase tracking-widest">Tổng Sự Kiện</p>
              <p class="text-2xl sm:text-3xl font-black text-white tracking-tight font-mono">
                {{ s.totalEvents }}
              </p>
              <span class="text-[11px] text-brand-emerald font-medium block">
                {{ s.publishedEvents }} show đang mở bán vé
              </span>
            </div>
          </div>

          <!-- Lightweight SVG Revenue & Fill-Rate Chart -->
          @if (chartBars().length > 0) {
            <div class="glass-card rounded-3xl p-6 space-y-5 shadow-2xl">
              <div class="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <h3 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
                    <span>📊</span>
                    <span>Biểu Đồ Doanh Thu & Tỷ Lệ Lấp Đầy Theo Show</span>
                  </h3>
                  <p class="text-xs text-slate-400">So sánh trực quan hiệu suất bán vé của các sự kiện gần nhất</p>
                </div>
                <div class="flex items-center gap-4 text-[11px] text-slate-400">
                  <span class="flex items-center gap-1.5">
                    <span class="w-2.5 h-2.5 rounded-sm bg-brand-cyan"></span>
                    Doanh thu (₫)
                  </span>
                  <span class="flex items-center gap-1.5">
                    <span class="w-2.5 h-2.5 rounded-sm bg-brand-emerald"></span>
                    Lấp đầy (%)
                  </span>
                </div>
              </div>

              <div class="overflow-x-auto">
                <svg
                  class="w-full min-w-[460px] h-52"
                  [attr.viewBox]="'0 0 ' + Math.max(480, chartBars().length * 120 + 40) + ' 200'"
                  role="img"
                  aria-label="Biểu đồ doanh thu và tỷ lệ lấp đầy các show diễn gần đây">
                  <line x1="20" y1="30" [attr.x2]="Math.max(460, chartBars().length * 120 + 20)" y2="30" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                  <line x1="20" y1="90" [attr.x2]="Math.max(460, chartBars().length * 120 + 20)" y2="90" stroke="rgba(255,255,255,0.06)" stroke-dasharray="4 4" />
                  <line x1="20" y1="150" [attr.x2]="Math.max(460, chartBars().length * 120 + 20)" y2="150" stroke="rgba(255,255,255,0.15)" />

                  @for (bar of chartBars(); track bar.id; let i = $index) {
                    <g [attr.transform]="'translate(' + (35 + i * 120) + ', 0)'">
                      <rect
                        x="0"
                        [attr.y]="150 - bar.revenueHeight"
                        width="32"
                        [attr.height]="bar.revenueHeight"
                        rx="6"
                        fill="#00f0ff"
                        fill-opacity="0.85">
                        <title>{{ bar.title }} — Doanh thu: {{ bar.revenue | number:'1.0-0' }} ₫</title>
                      </rect>
                      <rect
                        x="40"
                        [attr.y]="150 - bar.fillHeight"
                        width="32"
                        [attr.height]="bar.fillHeight"
                        rx="6"
                        fill="#10b981"
                        fill-opacity="0.85">
                        <title>{{ bar.title }} — Lấp đầy: {{ bar.fillPct }}%</title>
                      </rect>
                      <text x="56" [attr.y]="144 - bar.fillHeight" text-anchor="middle" fill="#10b981" font-size="10" font-weight="700">
                        {{ bar.fillPct }}%
                      </text>
                      <text x="16" [attr.y]="144 - bar.revenueHeight" text-anchor="middle" fill="#00f0ff" font-size="9" font-weight="700">
                        {{ bar.shortRevenue }}
                      </text>
                      <text x="36" y="172" text-anchor="middle" fill="#cbd5e1" font-size="10" font-weight="600">
                        {{ bar.shortTitle }}
                      </text>
                    </g>
                  }
                </svg>
              </div>
            </div>
          }

          <!-- Recent Events Table -->
          <div class="glass-card rounded-3xl p-6 space-y-5 shadow-2xl">
            <div class="flex items-center justify-between pb-3 border-b border-white/10">
              <div>
                <h3 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
                  <span>🎪</span>
                  <span>Danh Sách Show Diễn Gần Đây</span>
                </h3>
                <p class="text-xs text-slate-400">Theo dõi tiến độ bán vé và doanh thu từng chương trình</p>
              </div>
              @if (canCreateEvent()) {
                <a routerLink="/admin/events/create" class="text-xs font-bold text-brand-cyan hover:text-white transition">
                  + Tạo Sự Kiện Mới
                </a>
              }
            </div>

            @if (s.recentEvents.length === 0) {
              <p class="py-10 text-center text-xs text-slate-400">Chưa có sự kiện nào trong hệ thống.</p>
            } @else {
              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs">
                  <thead class="text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/10 bg-canvas-card">
                    <tr>
                      <th class="py-3 px-4">Tên Show Diễn</th>
                      <th class="py-3 px-4">Địa Điểm</th>
                      <th class="py-3 px-4">Khởi Chiếu</th>
                      <th class="py-3 px-4 text-center">Tiến Độ Bán Vé</th>
                      <th class="py-3 px-4 text-right">Doanh Thu</th>
                      <th class="py-3 px-4 text-center">Trạng Thái</th>
                      <th class="py-3 px-4 text-right">Thao Tác</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-white/5 text-slate-300">
                    @for (ev of s.recentEvents; track ev.id) {
                      <tr class="hover:bg-white/[0.03] transition">
                        <td class="py-3.5 px-4 font-bold text-white max-w-xs truncate">
                          {{ ev.title }}
                        </td>
                        <td class="py-3.5 px-4 text-slate-400">
                          {{ ev.venueName }}
                        </td>
                        <td class="py-3.5 px-4 font-mono whitespace-nowrap">
                          {{ ev.startTime | date:'dd/MM/yyyy HH:mm' }}
                        </td>
                        <td class="py-3.5 px-4 text-center whitespace-nowrap">
                          <span class="inline-block px-2.5 py-1 rounded-full font-bold text-[11px]"
                            [ngClass]="ev.soldSeats > 0 ? 'bg-brand-blue/20 text-brand-cyan border border-brand-cyan/40' : 'bg-canvas-card text-slate-400 border border-white/10'">
                            {{ ev.soldSeats | number }} / {{ ev.totalSeats | number }} chỗ
                          </span>
                        </td>
                        <td class="py-3.5 px-4 text-right font-black text-brand-emerald font-mono whitespace-nowrap">
                          {{ ev.revenue | number:'1.0-0' }} ₫
                        </td>
                        <td class="py-3.5 px-4 text-center whitespace-nowrap">
                          <app-status-badge
                            [label]="getEventStatusBadge(ev.status).label"
                            [tone]="getEventStatusBadge(ev.status).tone"
                            [pulse]="ev.status === EventStatus.PendingApproval" />
                        </td>
                        <td class="py-3.5 px-4 text-right whitespace-nowrap">
                          <a [routerLink]="['/events', ev.slug]"
                            class="btn-glass px-3 py-1.5 rounded-lg text-brand-cyan hover:text-white transition font-bold text-[11px] inline-flex items-center gap-1">
                            <span>Xem show</span>
                            <span>→</span>
                          </a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

          <!-- Recent Orders Table -->
          <div class="glass-card rounded-3xl p-6 space-y-5 shadow-2xl">
            <div class="pb-3 border-b border-white/10">
              <h3 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
                <span>💳</span>
                <span>Giao Dịch Đặt Vé Gần Đây</span>
              </h3>
              <p class="text-xs text-slate-400">Theo dõi các đơn hàng được thanh toán trong hệ thống</p>
            </div>

            @if (s.recentOrders.length === 0) {
              <p class="py-10 text-center text-xs text-slate-400">Chưa có giao dịch đặt vé nào.</p>
            } @else {
              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs">
                  <thead class="text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/10 bg-canvas-card">
                    <tr>
                      <th class="py-3 px-4">Mã Đơn</th>
                      <th class="py-3 px-4">Khách Hàng</th>
                      <th class="py-3 px-4">Email</th>
                      <th class="py-3 px-4 text-center">Số Vé</th>
                      <th class="py-3 px-4 text-right">Tổng Tiền</th>
                      <th class="py-3 px-4 text-center">Trạng Thái</th>
                      <th class="py-3 px-4 text-right">Thời Gian</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-white/5 text-slate-300">
                    @for (order of s.recentOrders; track order.orderId) {
                      <tr class="hover:bg-white/[0.03] transition">
                        <td class="py-3.5 px-4 font-mono font-bold text-brand-cyan">
                          {{ order.orderCode }}
                        </td>
                        <td class="py-3.5 px-4 font-bold text-white">
                          {{ order.customerName }}
                        </td>
                        <td class="py-3.5 px-4 text-slate-400 font-mono text-[11px]">
                          {{ order.customerEmail }}
                        </td>
                        <td class="py-3.5 px-4 text-center font-bold">
                          {{ order.ticketCount }} vé
                        </td>
                        <td class="py-3.5 px-4 text-right font-mono font-black text-brand-emerald">
                          {{ order.totalAmount | number:'1.0-0' }} ₫
                        </td>
                        <td class="py-3.5 px-4 text-center">
                          <app-status-badge
                            [label]="getOrderStatusLabel(order.paymentStatus)"
                            [tone]="order.paymentStatus === 'Paid' ? 'emerald' : (order.paymentStatus === 'Pending' ? 'amber' : 'coral')" />
                        </td>
                        <td class="py-3.5 px-4 text-right text-slate-400 font-mono text-[11px]">
                          {{ order.createdAt | date:'HH:mm dd/MM' }}
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
      }
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly auth = inject(AuthService);

  readonly Math = Math;
  readonly EventStatus = EventStatus;
  readonly loading = signal(true);
  readonly errorMessage = signal<string | null>(null);
  readonly stats = signal<DashboardStats | null>(null);

  readonly canCreateEvent = computed(() => this.auth.isAdmin() || this.auth.isOrganizer());
  readonly canOpenScanner = computed(() => this.auth.isAdmin() || this.auth.isStaff() || this.auth.isOrganizer());

  readonly chartBars = computed(() => {
    const events = this.stats()?.recentEvents ?? [];
    if (events.length === 0) return [];
    const maxRev = Math.max(1, ...events.map(e => e.revenue || 0));

    return events.slice(0, 8).map(ev => {
      const fillPct = ev.totalSeats > 0 ? Math.min(100, Math.round((ev.soldSeats / ev.totalSeats) * 100)) : 0;
      const revenueHeight = (ev.revenue || 0) <= 0 ? 0 : Math.max(6, Math.round(((ev.revenue || 0) / maxRev) * 115));
      const fillHeight = fillPct <= 0 ? 0 : Math.max(6, Math.round((fillPct / 100) * 115));
      const shortRevenue = ev.revenue >= 1_000_000
        ? `${(ev.revenue / 1_000_000).toFixed(1)}M`
        : ev.revenue >= 1_000
          ? `${Math.round(ev.revenue / 1_000)}K`
          : `${ev.revenue}`;
      const shortTitle = ev.title.length > 14 ? ev.title.slice(0, 13) + '…' : ev.title;
      return {
        id: ev.id,
        title: ev.title,
        shortTitle,
        revenue: ev.revenue,
        shortRevenue,
        fillPct,
        revenueHeight,
        fillHeight
      };
    });
  });

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.adminApi.getDashboardStats<DashboardStats>().subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.stats.set(res.data);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải dữ liệu bảng điều khiển.');
      }
    });
  }

  getFillRate(): number {
    const s = this.stats();
    if (!s || s.totalSeats === 0) return 0;
    return Math.round((s.totalTicketsSold / s.totalSeats) * 100);
  }

  getEventStatusBadge(status: number): { label: string; tone: 'emerald' | 'amber' | 'coral' | 'cyan' | 'slate' } {
    switch (status) {
      case EventStatus.Published: return { label: 'ĐANG MỞ BÁN', tone: 'emerald' };
      case EventStatus.PendingApproval: return { label: 'CHỜ DUYỆT', tone: 'amber' };
      case EventStatus.Closed: return { label: 'ĐÃ ĐÓNG CỔNG', tone: 'coral' };
      case EventStatus.Finished: return { label: 'ĐÃ KẾT THÚC', tone: 'cyan' };
      case EventStatus.Cancelled: return { label: 'ĐÃ HỦY', tone: 'coral' };
      default: return { label: 'BẢN NHÁP', tone: 'slate' };
    }
  }

  getOrderStatusLabel(status: string): string {
    switch (status) {
      case 'Paid': return 'Đã thanh toán';
      case 'Pending': return 'Chờ thanh toán';
      case 'Failed': return 'Đã hủy';
      case 'Refunded': return 'Đã hoàn tiền';
      default: return status;
    }
  }
}
