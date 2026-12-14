import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EventApiService } from '../../core/services/api/event-api.service';
import { EventStatus, EventSummary, TicketingMode } from '../../core/models';
import { LoadingStateComponent } from '../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge/status-badge.component';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LoadingStateComponent, StatusBadgeComponent, ErrorStateComponent],
  template: `
    <div class="space-y-16 pb-20 animate-fade-in">
      <!-- Cinematic Spotlight Hero Section -->
      <section class="relative pt-12 pb-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto overflow-hidden">
        <div class="relative z-10 text-center space-y-6 max-w-4xl mx-auto">
          <!-- Live API Status Badge -->
          <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black tracking-wider uppercase bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 shadow-glow-cyan">
            <span class="w-2 h-2 rounded-full bg-brand-cyan animate-pulse"></span>
            <span>HỆ THỐNG PHÂN PHỐI VÉ ĐỘC QUYỀN 2026</span>
          </div>

          <h1 class="text-4xl sm:text-6xl lg:text-7xl font-black text-white tracking-tight leading-none drop-shadow-md">
            Đại Nhạc Hội & <br/>
            <span class="bg-gradient-to-r from-brand-cyan via-brand-blue to-brand-emerald bg-clip-text text-transparent">
              Live Concert Đỉnh Cao
            </span>
          </h1>

          <p class="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
            Đặt vé sự kiện thời gian thực với khóa giữ chỗ nguyên tử Redis Atomic Lock.
            Loại bỏ 100% tình trạng quá tải, trùng ghế và vé giả với mã QR mã hóa ký số HMAC.
          </p>

          <!-- High-Tech Glass Search Bar -->
          <div class="pt-2 max-w-xl mx-auto">
            <div class="glass-panel p-2 rounded-2xl flex items-center gap-2 border border-white/10 shadow-xl">
              <span class="text-slate-400 pl-3 text-lg">🔍</span>
              <input
                type="text"
                [ngModel]="searchKeyword()"
                (ngModelChange)="searchKeyword.set($event)"
                (keyup.enter)="scrollToEvents()"
                aria-label="Tìm kiếm sự kiện"
                placeholder="Tìm show diễn, tên nghệ sĩ, sân vận động..."
                class="flex-1 min-w-0 bg-transparent border-none text-xs sm:text-sm text-white placeholder-slate-400 focus:outline-none font-medium" />
              @if (searchKeyword()) {
                <button
                  type="button"
                  (click)="searchKeyword.set('')"
                  aria-label="Xóa từ khóa tìm kiếm"
                  class="px-2 py-1 text-slate-400 hover:text-white text-xs font-bold">
                  ✕
                </button>
              }
              <button
                type="button"
                (click)="scrollToEvents()"
                class="btn-primary-glow px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shrink-0">
                Tìm Vé
              </button>
            </div>
          </div>

          <!-- Category Quick Filter Pills -->
          <div class="flex flex-wrap items-center justify-center gap-2 pt-2">
            @for (cat of categories; track cat.id) {
              <button
                type="button"
                (click)="selectedCategory.set(cat.id)"
                class="px-4 py-1.5 rounded-full text-xs font-bold transition duration-150"
                [ngClass]="selectedCategory() === cat.id
                  ? 'bg-brand-cyan text-canvas shadow-glow-cyan font-black'
                  : 'glass-panel text-slate-300 hover:text-white hover:border-brand-cyan/40'">
                {{ cat.name }}
              </button>
            }
          </div>
        </div>
      </section>

      <!-- Event Grid Section -->
      <section id="events-section" class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div class="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 class="text-xl sm:text-2xl font-black text-white tracking-tight flex items-center gap-2.5">
              <span class="w-3 h-3 rounded-full bg-brand-cyan shadow-glow-cyan"></span>
              Sự Kiện Đang Mở Bán
            </h2>
            <p class="text-xs text-slate-400 mt-0.5">Vé bán ra được khóa giữ chỗ độc quyền trong 5 phút</p>
          </div>
          <span class="text-xs font-mono font-bold text-brand-cyan px-3 py-1 rounded-full bg-brand-cyan/10 border border-brand-cyan/30">
            {{ filteredEvents().length }} Show Diễn
          </span>
        </div>

        @if (loading()) {
          <app-loading-state message="Đang nạp dữ liệu show diễn..." />
        } @else if (loadError()) {
          <app-error-state
            title="Không thể tải danh sách sự kiện"
            [message]="loadError()!"
            (retry)="loadEvents()" />
        } @else if (filteredEvents().length === 0) {
          <div class="py-20 text-center glass-card rounded-3xl p-8 max-w-md mx-auto space-y-4">
            <span class="text-4xl block opacity-60">🎫</span>
            <h3 class="text-base font-bold text-white">Chưa có sự kiện phù hợp</h3>
            <p class="text-xs text-slate-400">Vui lòng thử tìm kiếm với từ khóa hoặc danh mục khác.</p>
            @if (searchKeyword() || selectedCategory() !== 'ALL') {
              <button
                type="button"
                (click)="clearFilters()"
                class="btn-glass px-4 py-2 rounded-xl text-xs font-bold">
                ✕ Xóa bộ lọc
              </button>
            }
          </div>
        } @else {
          <!-- High-End Glassmorphism Event Cards Grid -->
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            @for (event of filteredEvents(); track event.id) {
              <div class="glass-card rounded-3xl overflow-hidden flex flex-col justify-between group">
                <!-- Banner Image with Hover Zoom -->
                <div class="relative h-56 w-full overflow-hidden bg-canvas-card">
                  <img
                    [src]="event.bannerUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800'"
                    class="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    [alt]="event.title"
                    loading="lazy" />
                  <div class="absolute inset-0 bg-gradient-to-t from-canvas-card via-canvas-card/30 to-transparent"></div>

                  <!-- Status Pills -->
                  <div class="absolute top-3.5 left-3.5 flex items-center gap-2">
                    <app-status-badge label="Đang Bán" tone="emerald" [pulse]="true" />
                  </div>

                  <!-- Price Tag -->
                  <div class="absolute bottom-3 right-3.5">
                    <span class="px-3 py-1.5 rounded-xl text-xs font-mono font-black bg-canvas/95 text-brand-emerald border border-brand-emerald/30 shadow-lg">
                      @if (getMinPrice(event) > 0) {
                        Từ {{ getMinPrice(event) | number:'1.0-0' }} ₫
                      } @else {
                        Miễn phí / Cập nhật
                      }
                    </span>
                  </div>
                </div>

                <!-- Card Body -->
                <div class="p-6 space-y-4 flex-1 flex flex-col justify-between">
                  <div class="space-y-2">
                    <h3 class="text-base font-bold text-white group-hover:text-brand-cyan transition line-clamp-2 leading-snug">
                      {{ event.title }}
                    </h3>

                    <div class="space-y-1.5 text-xs text-slate-400 font-medium">
                      <div class="flex items-center gap-2">
                        <span class="text-brand-cyan">📍</span>
                        <span class="truncate">{{ event.venueName }}</span>
                      </div>
                      <div class="flex items-center gap-2">
                        <span class="text-brand-blue">📅</span>
                        <span>{{ event.startTime | date:'HH:mm • dd/MM/yyyy' }}</span>
                      </div>
                    </div>
                  </div>

                  <!-- Footer Meta & CTA Button -->
                  <div class="pt-4 border-t border-white/5 flex items-center justify-between gap-4">
                    <div>
                      <span class="text-[10px] uppercase font-bold text-slate-400 block">Tình Trạng:</span>
                      <span class="text-xs font-black text-brand-cyan font-mono">
                        {{ getAvailableTickets(event) | number }} vé trống
                      </span>
                    </div>

                    <a
                      [routerLink]="['/events', event.slug]"
                      class="btn-primary-glow px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5">
                      <span>{{ event.ticketingMode === TicketingMode.StandingOnly ? 'Đặt Vé' : 'Chọn Ghế' }}</span>
                      <span>→</span>
                    </a>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      </section>

      <!-- High-Tech Architecture Feature Highlights -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div class="glass-card p-6 rounded-3xl space-y-3">
            <div class="w-10 h-10 rounded-2xl bg-brand-cyan/15 border border-brand-cyan/30 flex items-center justify-center text-brand-cyan text-lg">
              ⚡
            </div>
            <h4 class="text-sm font-black text-white uppercase tracking-wider">Redis Atomic Lock</h4>
            <p class="text-xs text-slate-400 leading-relaxed">
              Khóa ghế độc quyền ngay khi click chọn. Cam kết không xảy ra tình trạng bán khống (overselling) dù có hàng chục ngàn người cùng đặt vé.
            </p>
          </div>

          <div class="glass-card p-6 rounded-3xl space-y-3">
            <div class="w-10 h-10 rounded-2xl bg-brand-blue/15 border border-brand-blue/30 flex items-center justify-center text-brand-blue text-lg">
              🛡️
            </div>
            <h4 class="text-sm font-black text-white uppercase tracking-wider">Mã Hóa QR HMAC-SHA256</h4>
            <p class="text-xs text-slate-400 leading-relaxed">
              Chữ ký số mật mã độc quyền kèm máy quét camera HUD tự động phát hiện vé giả mạo, chụp màn hình và tái sử dụng vé tại cổng.
            </p>
          </div>

          <div class="glass-card p-6 rounded-3xl space-y-3">
            <div class="w-10 h-10 rounded-2xl bg-brand-emerald/15 border border-brand-emerald/30 flex items-center justify-center text-brand-emerald text-lg">
              ⏱️
            </div>
            <h4 class="text-sm font-black text-white uppercase tracking-wider">Auto Seat Expiration Worker</h4>
            <p class="text-xs text-slate-400 leading-relaxed">
              Hệ thống worker chạy nền tự động giải phóng ghế sau 5 phút nếu khách không thanh toán, trả lại trạng thái vé cho khán giả khác ngay lập tức.
            </p>
          </div>
        </div>
      </section>
    </div>
  `
})
export class HomeComponent implements OnInit {
  private readonly eventApi = inject(EventApiService);

  readonly TicketingMode = TicketingMode;
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly events = signal<EventSummary[]>([]);
  readonly selectedCategory = signal('ALL');
  readonly searchKeyword = signal('');

  readonly categories = [
    { id: 'ALL', name: 'Tất Cả Show Diễn' },
    { id: 'CONCERT', name: 'Live Concert' },
    { id: 'FESTIVAL', name: 'Lễ Hội Âm Nhạc EDM' },
    { id: 'SPORTS', name: 'Thể Thao & SVĐ' },
    { id: 'THEATER', name: 'Nhà Hát & Kịch Nghệ' }
  ];

  readonly filteredEvents = computed(() => {
    let list = this.events();

    const cat = this.selectedCategory();
    if (cat !== 'ALL') {
      list = list.filter(e => this.matchesCategory(e, cat));
    }

    const kw = this.searchKeyword().trim().toLowerCase();
    if (kw) {
      list = list.filter(e =>
        e.title.toLowerCase().includes(kw) ||
        e.venueName.toLowerCase().includes(kw) ||
        (e.description?.toLowerCase().includes(kw) ?? false)
      );
    }

    return list;
  });

  ngOnInit(): void {
    this.loadEvents();
  }

  getMinPrice(ev: EventSummary): number {
    if (!ev.ticketTiers || ev.ticketTiers.length === 0) return 0;
    const paidPrices = ev.ticketTiers.map(t => t.price).filter(p => p > 0);
    return paidPrices.length > 0 ? Math.min(...paidPrices) : 0;
  }

  getAvailableTickets(ev: EventSummary): number {
    if (!ev.ticketTiers || ev.ticketTiers.length === 0) return 0;
    return ev.ticketTiers.reduce((sum, t) => sum + Math.max(0, t.totalQuantity - t.soldQuantity - (t.holdQuantity || 0)), 0);
  }

  clearFilters(): void {
    this.searchKeyword.set('');
    this.selectedCategory.set('ALL');
  }

  scrollToEvents(): void {
    document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private matchesCategory(ev: EventSummary, categoryId: string): boolean {
    const haystack = `${ev.title} ${ev.description ?? ''} ${ev.venueName}`.toLowerCase();
    switch (categoryId) {
      case 'CONCERT':
        return /concert|nhạc hội|live|tình ca|ca nhạc|gala|show/.test(haystack);
      case 'FESTIVAL':
        return ev.ticketingMode === TicketingMode.StandingOnly || /edm|festival|lễ hội|rock|rave|đứng/.test(haystack);
      case 'SPORTS':
        return ev.ticketingMode === TicketingMode.Hybrid || /thể thao|svđ|sân vận động|stadium|mỹ đình|bóng đá/.test(haystack);
      case 'THEATER':
        return /nhà hát|kịch|hội trường|opera|giao hưởng|symphony|hội nghị/.test(haystack);
      default:
        return true;
    }
  }

  loadEvents(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.eventApi.getEvents({ status: EventStatus.Published }).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.events.set(res.data);
        }
      },
      error: err => {
        this.loading.set(false);
        this.loadError.set(err.message || 'Không thể kết nối đến máy chủ để tải danh sách sự kiện.');
      }
    });
  }
}
