import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api.service';

interface DashboardStats {
  totalEvents: number;
  publishedEvents: number;
  totalSeats: number;
  totalTicketsSold: number;
  totalRevenue: number;
  overallCheckInRate: number;
  totalCheckedInTickets: number;
  recentEvents: Array<{
    id: string;
    title: string;
    slug: string;
    venueName: string;
    startTime: string;
    status: number;
    totalSeats: number;
    soldSeats: number;
    revenue: number;
  }>;
  recentOrders: Array<{
    orderId: string;
    orderCode: string;
    customerName: string;
    customerEmail: string;
    totalAmount: number;
    paymentStatus: string;
    createdAt: string;
    ticketCount: number;
  }>;
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="space-y-8 pb-12 animate-fade-in">
      <!-- Title & Action Button -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-neon-cyan/10 text-neon-cyan border border-neon-cyan/30 mb-2">
            <span class="w-2 h-2 rounded-full bg-neon-cyan animate-pulse"></span>
            ENTERPRISE ANALYTICS COCKPIT
          </div>
          <h2 class="text-2xl sm:text-4xl font-black text-white tracking-tight">Tổng Quan Hoạt Động</h2>
          <p class="text-xs text-slate-400 mt-1">Số liệu tài chính & kiểm soát vé thời gian thực từ cơ sở dữ liệu PostgreSQL</p>
        </div>

        <div class="flex items-center gap-3">
          <a routerLink="/admin/events/create"
            class="btn-primary-glow px-4 py-2.5 text-xs font-black uppercase tracking-wider rounded-xl flex items-center gap-2">
            <span>➕</span>
            <span>Tạo Show Diễn Mới</span>
          </a>
          <a routerLink="/admin/scanner"
            class="btn-glass px-4 py-2.5 text-xs font-bold rounded-xl text-slate-300 hover:text-white flex items-center gap-2">
            <span>📷</span>
            <span>Cổng Soát Vé HUD</span>
          </a>
        </div>
      </div>

      @if (loading()) {
        <div class="py-24 flex flex-col items-center justify-center space-y-4">
          <div class="w-12 h-12 rounded-full border-4 border-neon-cyan/20 border-t-neon-cyan animate-spin"></div>
          <span class="text-xs text-slate-400 font-mono tracking-widest uppercase">Đang tổng hợp số liệu CSDL thời gian thực...</span>
        </div>
      } @else if (stats()) {
        <!-- Stats Grid (4 KPI Cards) -->
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <!-- Card 1: Doanh thu thực -->
          <div class="glass-card border border-emerald-500/30 rounded-3xl p-6 space-y-2 shadow-[0_0_20px_rgba(16,185,129,0.15)]">
            <p class="text-[10px] font-black text-emerald-400 uppercase tracking-widest">Doanh Thu Đã Thu</p>
            <p class="text-3xl font-black text-neon-emerald tracking-tight font-mono drop-shadow-[0_0_12px_rgba(16,185,129,0.5)]">
              {{ stats()?.totalRevenue | number:'1.0-0' }} ₫
            </p>
            <span class="text-[11px] text-slate-400 font-medium block">
              Giao dịch thanh toán thành công
            </span>
          </div>

          <!-- Card 2: Vé bán ra -->
          <div class="glass-card border border-neon-violet/30 rounded-3xl p-6 space-y-2 shadow-[0_0_20px_rgba(139,92,246,0.15)]">
            <p class="text-[10px] font-black text-neon-violet uppercase tracking-widest">Vé Đã Bán / Tổng Ghế</p>
            <p class="text-3xl font-black text-white tracking-tight font-mono">
              <span class="text-neon-violet drop-shadow-[0_0_12px_rgba(139,92,246,0.5)]">{{ stats()?.totalTicketsSold }}</span>
              <span class="text-base text-slate-500 font-normal"> / {{ stats()?.totalSeats }}</span>
            </p>
            <span class="text-[11px] text-slate-400 font-medium block">
              <span class="text-neon-cyan font-bold">{{ getFillRate() }}%</span> công suất khán phòng
            </span>
          </div>

          <!-- Card 3: Tỷ lệ Check-in -->
          <div class="glass-card border border-amber-500/30 rounded-3xl p-6 space-y-2 shadow-[0_0_20px_rgba(245,158,11,0.15)]">
            <p class="text-[10px] font-black text-amber-400 uppercase tracking-widest">Tỷ Lệ Soát Vé Tại Cổng</p>
            <p class="text-3xl font-black text-amber-400 tracking-tight font-mono drop-shadow-[0_0_12px_rgba(245,158,11,0.5)]">
              {{ stats()?.overallCheckInRate }}%
            </p>
            <span class="text-[11px] text-slate-400 font-medium block">
              {{ stats()?.totalCheckedInTickets }} / {{ stats()?.totalTicketsSold }} vé đã qua cổng
            </span>
          </div>

          <!-- Card 4: Tổng Show diễn -->
          <div class="glass-card border border-neon-cyan/30 rounded-3xl p-6 space-y-2 shadow-[0_0_20px_rgba(6,182,212,0.15)]">
            <p class="text-[10px] font-black text-neon-cyan uppercase tracking-widest">Tổng Sự Kiện</p>
            <p class="text-3xl font-black text-white tracking-tight font-mono">
              {{ stats()?.totalEvents }}
            </p>
            <span class="text-[11px] text-emerald-400 font-medium block">
              {{ stats()?.publishedEvents }} show đang mở bán vé
            </span>
          </div>
        </div>

        <!-- Recent Events Table -->
        <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl backdrop-blur-2xl">
          <div class="flex items-center justify-between pb-3 border-b border-white/10">
            <div>
              <h3 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
                <span>🎪</span>
                <span>Danh Sách Show Diễn Gần Đây</span>
              </h3>
              <p class="text-xs text-slate-400">Theo dõi tiến độ bán vé và doanh thu từng chương trình</p>
            </div>
            <a routerLink="/admin/events/create" class="text-xs font-bold text-neon-cyan hover:text-white transition">
              + Tạo Sự Kiện Mới
            </a>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/10 bg-obsidian-surface/80">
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
                @for (ev of stats()?.recentEvents; track ev.id) {
                  <tr class="hover:bg-white/5 transition">
                    <td class="py-3.5 px-4 font-bold text-white max-w-xs truncate">
                      {{ ev.title }}
                    </td>
                    <td class="py-3.5 px-4 text-slate-400">
                      {{ ev.venueName }}
                    </td>
                    <td class="py-3.5 px-4 font-mono">
                      {{ ev.startTime | date:'dd/MM/yyyy HH:mm' }}
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="inline-block px-2.5 py-1 rounded-full font-bold text-[11px]"
                        [ngClass]="ev.soldSeats > 0 ? 'bg-neon-violet/20 text-neon-violet border border-neon-violet/40' : 'bg-obsidian-surface text-slate-400 border border-white/10'">
                        {{ ev.soldSeats }} / {{ ev.totalSeats }} ghế
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-right font-black text-neon-emerald font-mono">
                      {{ ev.revenue | number:'1.0-0' }} ₫
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider"
                        [ngClass]="{
                          'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40': ev.status === 2,
                          'bg-rose-500/20 text-rose-400 border border-rose-500/40': ev.status === 3,
                          'bg-slate-800 text-slate-400 border border-slate-700': ev.status === 1 || ev.status === 4
                        }">
                        {{ ev.status === 2 ? 'ĐANG MỞ BÁN' : (ev.status === 3 ? 'ĐÃ ĐÓNG CỔNG' : 'BẢN NHÁP') }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-right">
                      <a [routerLink]="['/events', ev.slug]"
                        class="px-3 py-1.5 rounded-lg bg-obsidian-surface hover:bg-white/10 text-neon-cyan hover:text-white transition font-bold text-[11px] inline-flex items-center gap-1 border border-white/10">
                        <span>Sơ đồ ghế</span>
                        <span>→</span>
                      </a>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <!-- Recent Orders Table -->
        <div class="glass-card border border-white/10 rounded-3xl p-6 space-y-5 shadow-2xl backdrop-blur-2xl">
          <div class="pb-3 border-b border-white/10">
            <h3 class="text-base font-black text-white flex items-center gap-2 uppercase tracking-wide">
              <span>💳</span>
              <span>Giao Dịch Đặt Vé Gần Đây</span>
            </h3>
            <p class="text-xs text-slate-400">Theo dõi các đơn hàng được thanh toán trong hệ thống</p>
          </div>

          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs">
              <thead class="text-slate-400 uppercase tracking-wider text-[10px] font-bold border-b border-white/10 bg-obsidian-surface/80">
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
                @for (order of stats()?.recentOrders; track order.orderId) {
                  <tr class="hover:bg-white/5 transition">
                    <td class="py-3.5 px-4 font-mono font-bold text-neon-cyan">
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
                    <td class="py-3.5 px-4 text-right font-mono font-black text-neon-emerald">
                      {{ order.totalAmount | number:'1.0-0' }} ₫
                    </td>
                    <td class="py-3.5 px-4 text-center">
                      <span class="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider"
                        [ngClass]="{
                          'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40': order.paymentStatus === 'Paid',
                          'bg-amber-500/20 text-amber-400 border border-amber-500/40': order.paymentStatus === 'Pending',
                          'bg-rose-500/20 text-rose-400 border border-rose-500/40': order.paymentStatus === 'Failed'
                        }">
                        {{ order.paymentStatus }}
                      </span>
                    </td>
                    <td class="py-3.5 px-4 text-right text-slate-400 font-mono text-[11px]">
                      {{ order.createdAt | date:'HH:mm dd/MM' }}
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly loading = signal(true);
  readonly stats = signal<DashboardStats | null>(null);

  ngOnInit(): void {
    this.loadStats();
  }

  loadStats(): void {
    this.loading.set(true);
    this.api.get<DashboardStats>('admin/dashboard-stats').subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.stats.set(res.data);
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  getFillRate(): number {
    const s = this.stats();
    if (!s || s.totalSeats === 0) return 0;
    return Math.round((s.totalTicketsSold / s.totalSeats) * 100);
  }
}
