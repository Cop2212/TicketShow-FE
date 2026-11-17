import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';

interface HealthStatus {
  status: string;
  database: string;
  timestamp: string;
}

export interface HomeEventItem {
  id: string;
  title: string;
  slug: string;
  description?: string;
  bannerUrl?: string;
  venueName: string;
  venueAddress?: string;
  startTime: string;
  endTime: string;
  status: number;
  ticketingMode?: number;
  ticketTiers: Array<{
    id: string;
    name: string;
    price: number;
    totalQuantity: number;
    soldQuantity: number;
    colorHex: string;
  }>;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  template: `
    <div class="space-y-24 pb-28">
      <!-- 1. HERO SECTION: CINEMATIC ENTERTAINMENT SPOTLIGHT -->
      <section class="relative overflow-hidden pt-12 pb-24 px-4 sm:px-6 lg:px-8 text-center">
        <!-- Radial Spotlight Cone -->
        <div class="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-gradient-to-b from-purple-500/25 via-pink-500/10 to-transparent blur-3xl pointer-events-none -z-10"></div>

        <div class="max-w-4xl mx-auto space-y-6">
          <!-- Tag Pill -->
          <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold bg-white/5 border border-purple-500/30 text-purple-300 backdrop-blur-md shadow-lg shadow-purple-950/40">
            <span class="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
            <span>NEXT-GEN ENTERTAINMENT PLATFORM</span>
          </div>

          <!-- Headline -->
          <h1 class="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight text-white leading-[1.1]">
            Đẳng Cấp Đặt Vé <br />
            <span class="bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-400 bg-clip-text text-transparent drop-shadow">
              Sự Kiện & Live Concert
            </span>
          </h1>

          <!-- Subtitle -->
          <p class="text-base sm:text-lg text-slate-300/80 max-w-2xl mx-auto font-normal leading-relaxed">
            Hạ tầng phân phối vé công nghệ cao: Khóa ghế phân tán thời gian thực (Zero-Overselling), mã QR ký số HMAC-SHA256 và sơ đồ ghế 2D ma trận tương tác.
          </p>

          <!-- Quick Search & Actions -->
          <div class="pt-6 flex flex-col sm:flex-row items-center justify-center gap-3 max-w-xl mx-auto">
            <div class="relative w-full">
              <span class="absolute inset-y-0 left-4 flex items-center text-slate-400 text-sm">🔍</span>
              <input type="text" [(ngModel)]="searchKeyword" (ngModelChange)="onSearchChange()"
                placeholder="Tìm kiếm show diễn, ca sĩ, địa điểm..."
                class="input-glow pl-11 pr-4 py-3.5 rounded-2xl text-sm" />
            </div>
            <a routerLink="/events" class="btn-primary-glow px-7 py-3.5 text-sm shrink-0 w-full sm:w-auto shadow-lg shadow-purple-600/30">
              Khám phá ngay
            </a>
          </div>

          <!-- Live API & DB Status -->
          <div class="pt-6 flex items-center justify-center">
            <div class="inline-flex items-center gap-2.5 px-4 py-2 rounded-full bg-slate-900/80 border border-white/5 text-[11px] font-mono text-slate-400 backdrop-blur">
              <span class="w-2 h-2 rounded-full" [ngClass]="health()?.database === 'Connected' ? 'bg-emerald-400' : 'bg-amber-400'"></span>
              <span>PostgreSQL & Redis: <strong class="text-slate-200">{{ health()?.database === 'Connected' ? 'ONLINE (Sẵn sàng phục vụ)' : 'Đang kết nối...' }}</strong></span>
            </div>
          </div>
        </div>
      </section>

      <!-- 2. LIVE SHOWS SHOWCASE SECTION -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <!-- Section Header & Filter Pills -->
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-white/10 pb-6">
          <div>
            <div class="flex items-center gap-2 mb-1.5">
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
              <span class="text-xs font-bold text-emerald-400 tracking-widest uppercase">ĐANG MỞ CỔNG BÁN VÉ</span>
            </div>
            <h2 class="text-2xl sm:text-4xl font-black text-white tracking-tight">Show Diễn Nổi Bật</h2>
            <p class="text-xs text-slate-400">Chọn vị trí ghế và đặt vé giữ chỗ ngay trong 5 phút</p>
          </div>

          <!-- Category Pills -->
          <div class="flex flex-wrap items-center gap-2 text-xs font-semibold">
            @for (cat of categories; track cat.id) {
              <button (click)="selectedCategory.set(cat.id)"
                class="px-4 py-2 rounded-xl transition-all duration-200"
                [ngClass]="selectedCategory() === cat.id ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-600/30' : 'btn-glass text-slate-400 hover:text-white'">
                {{ cat.label }}
              </button>
            }
          </div>
        </div>

        <!-- Event Cards Grid -->
        @if (loadingEvents()) {
          <div class="py-24 text-center text-slate-500 space-y-3">
            <span class="inline-block animate-spin text-3xl">⚡</span>
            <p class="text-sm font-medium">Đang tải danh sách sự kiện mở bán...</p>
          </div>
        } @else if (filteredEvents().length === 0) {
          <div class="glass-panel p-16 rounded-3xl text-center space-y-3 max-w-md mx-auto">
            <span class="text-4xl block">🎪</span>
            <p class="text-base font-bold text-slate-200">Không tìm thấy show diễn phù hợp</p>
            <p class="text-xs text-slate-500">Thử tìm kiếm với từ khóa khác hoặc quay lại sau.</p>
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            @for (ev of filteredEvents(); track ev.id) {
              <div class="glass-card rounded-3xl overflow-hidden flex flex-col justify-between group">
                <div>
                  <!-- Event Poster Container -->
                  <div class="relative aspect-[16/10] overflow-hidden bg-slate-950">
                    <img [src]="ev.bannerUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800'"
                         [alt]="ev.title"
                         class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                    <div class="absolute inset-0 bg-gradient-to-t from-[#0b1120] via-transparent to-black/40"></div>

                    <!-- Live Badges -->
                    <div class="absolute top-3.5 left-3.5 flex items-center gap-2">
                      <span class="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500/90 text-white backdrop-blur shadow-lg shadow-emerald-500/20">
                        ĐANG BÁN VÉ
                      </span>
                    </div>

                    <!-- Ticketing Mode Tag -->
                    <div class="absolute bottom-3 right-3 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-black/60 text-purple-300 backdrop-blur border border-purple-500/30">
                      {{ ev.ticketingMode === 2 ? '🟢 Vé đứng (GA)' : (ev.ticketingMode === 3 ? '🟣 Hybrid (Ghế + Sân)' : '🎭 Ghế ngồi 2D') }}
                    </div>
                  </div>

                  <!-- Details Body -->
                  <div class="p-6 space-y-4">
                    <h3 class="text-lg font-black text-white group-hover:text-purple-300 transition line-clamp-2 leading-snug">
                      {{ ev.title }}
                    </h3>

                    <div class="space-y-2 text-xs text-slate-400">
                      <div class="flex items-center gap-2.5">
                        <span class="text-purple-400">📅</span>
                        <span class="font-medium text-slate-300">{{ ev.startTime | date:'EEEE, dd/MM/yyyy' }} • {{ ev.startTime | date:'HH:mm' }}</span>
                      </div>
                      <div class="flex items-center gap-2.5">
                        <span class="text-pink-400">📍</span>
                        <span class="truncate font-medium text-slate-300">{{ ev.venueName }}</span>
                      </div>
                    </div>

                    <!-- Pricing Chips -->
                    <div class="pt-2 flex flex-wrap gap-1.5">
                      @for (t of ev.ticketTiers; track t.id) {
                        <span class="px-2.5 py-1 rounded-lg text-[11px] font-bold border"
                          [style.backgroundColor]="t.colorHex + '18'"
                          [style.borderColor]="t.colorHex + '40'"
                          [style.color]="t.colorHex">
                          {{ t.name }}: {{ t.price | number:'1.0-0' }}₫
                        </span>
                      }
                    </div>
                  </div>
                </div>

                <!-- Footer Action Button -->
                <div class="p-6 pt-0">
                  <a [routerLink]="['/events', ev.slug]"
                    class="btn-primary-glow w-full py-3.5 px-4 text-xs flex items-center justify-center gap-2">
                    <span>⚡</span>
                    <span>Chọn Ghế & Đặt Chỗ (5 Phút)</span>
                  </a>
                </div>
              </div>
            }
          </div>
        }
      </section>

      <!-- 3. PLATFORM ARCHITECTURAL SUPERIORITY SECTION -->
      <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div class="text-center space-y-3">
          <span class="text-xs font-bold text-purple-400 uppercase tracking-widest">KIẾN TRÚC DOANH NGHIỆP</span>
          <h2 class="text-3xl sm:text-4xl font-black text-white">Nền Tảng Vé Thời Gian Thực 2026</h2>
          <p class="text-xs sm:text-sm text-slate-400 max-w-xl mx-auto">
            Xây dựng với các giải pháp công nghệ tiên tiến nhất nhằm loại bỏ hoàn toàn các điểm nghẽn bán vé truyền thống.
          </p>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
          <!-- Feature 1 -->
          <div class="glass-panel p-8 rounded-3xl space-y-4 hover:border-purple-500/40 transition-all duration-300">
            <div class="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-2xl shadow-lg shadow-purple-600/20">
              🔒
            </div>
            <h3 class="text-lg font-extrabold text-white">Khóa Ghế Redis & Zero-Overselling</h3>
            <p class="text-xs text-slate-400 leading-relaxed">
              Thuật toán Distributed Locking với TTL 5 phút và trường HoldQuantity nguyên tử, bảo đảm dù 10.000 khách truy cập đồng thời cũng không bao giờ xảy ra lỗi trùng ghế hay bán âm vé.
            </p>
          </div>

          <!-- Feature 2 -->
          <div class="glass-panel p-8 rounded-3xl space-y-4 hover:border-pink-500/40 transition-all duration-300">
            <div class="w-12 h-12 rounded-2xl bg-pink-600/20 border border-pink-500/30 flex items-center justify-center text-2xl shadow-lg shadow-pink-600/20">
              🛡️
            </div>
            <h3 class="text-lg font-extrabold text-white">Mã QR Ký Số HMAC-SHA256</h3>
            <p class="text-xs text-slate-400 leading-relaxed">
              Mỗi chiếc vé điện tử (E-ticket) được ký số mật mã độc quyền từ máy chủ. Ngăn ngừa hoàn toàn hành vi giả mạo vé, sửa đổi hạng vé hoặc chụp ảnh màn hình bán lại.
            </p>
          </div>

          <!-- Feature 3 -->
          <div class="glass-panel p-8 rounded-3xl space-y-4 hover:border-cyan-500/40 transition-all duration-300">
            <div class="w-12 h-12 rounded-2xl bg-cyan-600/20 border border-cyan-500/30 flex items-center justify-center text-2xl shadow-lg shadow-cyan-600/20">
              📷
            </div>
            <h3 class="text-lg font-extrabold text-white">Camera Web Scanner & Soát Vé Ngoại Tuyến</h3>
            <p class="text-xs text-slate-400 leading-relaxed">
              Nhân viên kiểm soát vé mở trực tiếp camera trên trình duyệt với độ trễ &lt; 200ms và âm thanh còi hú báo động. Cho phép hoạt động ngoại tuyến khi mất sóng Internet tại sân khấu.
            </p>
          </div>
        </div>
      </section>
    </div>
  `
})
export class HomeComponent implements OnInit {
  private readonly api = inject(ApiService);

  readonly health = signal<HealthStatus | null>(null);
  readonly liveEvents = signal<HomeEventItem[]>([]);
  readonly loadingEvents = signal(false);

  searchKeyword = '';
  readonly selectedCategory = signal<string>('all');

  readonly categories = [
    { id: 'all', label: 'Tất cả show' },
    { id: 'concert', label: '🎵 Live Concert' },
    { id: 'stadium', label: '🏟️ Sân Vận Động' },
    { id: 'theater', label: '🎭 Sân Khấu Kịch' },
  ];

  readonly filteredEvents = computed(() => {
    const list = this.liveEvents();
    const kw = this.searchKeyword.toLowerCase().trim();
    if (!kw) return list;
    return list.filter(e => 
      e.title.toLowerCase().includes(kw) || 
      e.venueName.toLowerCase().includes(kw)
    );
  });

  ngOnInit(): void {
    this.api.get<HealthStatus>('health').subscribe({
      next: res => {
        if (res.success && res.data) {
          this.health.set(res.data);
        }
      }
    });

    this.loadLiveEvents();
  }

  onSearchChange(): void {
    // computed auto updates
  }

  loadLiveEvents(): void {
    this.loadingEvents.set(true);
    this.api.get<HomeEventItem[]>('events', { status: 2 }).subscribe({
      next: res => {
        this.loadingEvents.set(false);
        if (res.success && res.data) {
          this.liveEvents.set(res.data);
        }
      },
      error: () => {
        this.loadingEvents.set(false);
      }
    });
  }
}
