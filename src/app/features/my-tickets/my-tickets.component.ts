import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';

interface UserTicket {
  id: string;
  ticketCode: string;
  eventId: string;
  eventTitle: string;
  venueName: string;
  startTime: string;
  endTime: string;
  tierName: string;
  price: number;
  seatLabel: string;
  status: 'Valid' | 'CheckedIn' | 'Cancelled';
  checkedInAt?: string;
  qrData: string;
  qrCodeImage: string;
}

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/10 gap-4">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 mb-2 shadow-glow-cyan">
            <span class="w-2 h-2 rounded-full bg-brand-cyan animate-pulse"></span>
            VÍ VÉ ĐIỆN TỬ CHÍNH HÃNG (E-TICKETS)
          </div>
          <h1 class="text-3xl sm:text-4xl font-black text-white tracking-tight">Vé Của Tôi</h1>
          <p class="text-xs sm:text-sm text-slate-400">
            Vé điện tử có gắn chữ ký số mật mã HMAC-SHA256, tự động đồng bộ thời gian thực chống vé giả mạo.
          </p>
        </div>
        <div class="flex items-center gap-3">
          <button
            type="button"
            (click)="loadTickets()"
            class="btn-glass px-4 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2 active:scale-95">
            <span>🔄</span>
            <span>Làm Mới</span>
          </button>
        </div>
      </div>

      @if (loading()) {
        <div class="py-24 flex flex-col items-center justify-center space-y-4">
          <div class="w-10 h-10 rounded-full border-4 border-brand-cyan/20 border-t-brand-cyan animate-spin"></div>
          <span class="text-xs text-slate-400 font-mono tracking-widest uppercase">Đang tải danh sách vé...</span>
        </div>
      } @else if (tickets().length === 0) {
        <div class="py-20 text-center space-y-5 glass-panel rounded-3xl p-10 max-w-lg mx-auto shadow-2xl">
          <div class="w-16 h-16 rounded-2xl bg-canvas-card border border-white/10 flex items-center justify-center text-3xl mx-auto shadow-inner">
            🎫
          </div>
          <div>
            <h3 class="text-lg font-black text-white">Bạn chưa sở hữu vé sự kiện nào</h3>
            <p class="text-xs text-slate-400 max-w-sm mx-auto mt-1 leading-relaxed">
              Hãy khám phá các live concert, đại nhạc hội EDM và sự kiện thể thao đỉnh cao để đặt vé ngay hôm nay!
            </p>
          </div>
          <a routerLink="/" class="btn-primary-glow inline-block px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider">
            Khám Phá Sự Kiện Ngay
          </a>
        </div>
      } @else {
        <!-- Ticket Passes Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
          @for (ticket of tickets(); track ticket.id) {
            <!-- Realistic Lanyard Concert Pass Card -->
            <div class="glass-card rounded-3xl overflow-hidden shadow-2xl relative flex flex-col justify-between hover:border-brand-cyan/50 transition duration-150 group">
              <!-- Top Lanyard Notch Cutout Simulation -->
              <div class="pt-3 pb-1 text-center">
                <div class="w-16 h-2 rounded-full bg-canvas border border-white/20 mx-auto shadow-inner"></div>
              </div>

              <!-- Ticket Content Header & Details -->
              <div class="p-6 sm:p-7 space-y-5">
                <div class="flex items-start justify-between gap-4">
                  <div>
                    <span class="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-block"
                      [ngClass]="ticket.tierName.includes('VIP') ? 'bg-brand-blue/20 text-brand-cyan border border-brand-cyan/40 shadow-glow-cyan' : 'bg-canvas-surface text-slate-300 border border-white/10'">
                      {{ ticket.tierName }}
                    </span>
                    <h3 class="text-xl font-black text-white mt-2 leading-tight group-hover:text-brand-cyan transition">
                      {{ ticket.eventTitle }}
                    </h3>
                  </div>

                  <!-- Status badge -->
                  <span class="px-3 py-1.5 rounded-full text-[11px] font-black shrink-0 tracking-wider uppercase border"
                    [ngClass]="ticket.status === 'CheckedIn' ? 'bg-slate-800 text-slate-400 border-slate-700' : 'bg-brand-emerald/20 text-brand-emerald border border-brand-emerald/40 shadow-glow-emerald'">
                    {{ ticket.status === 'CheckedIn' ? '✓ ĐÃ CHECK-IN' : '● HỢP LỆ' }}
                  </span>
                </div>

                <div class="space-y-2 text-xs text-slate-300 font-medium">
                  <div class="flex items-center gap-2.5">
                    <span class="text-brand-cyan">📍</span>
                    <span class="truncate font-semibold">{{ ticket.venueName }}</span>
                  </div>
                  <div class="flex items-center gap-2.5">
                    <span class="text-brand-blue">📅</span>
                    <span class="font-semibold">{{ ticket.startTime | date:'HH:mm • EEEE, dd/MM/yyyy' }}</span>
                  </div>
                </div>

                <!-- Seat & Code Metadata Row -->
                <div class="pt-3 flex items-center justify-between border-t border-white/10 text-xs">
                  <div>
                    <span class="text-slate-400 block text-[10px] uppercase font-bold">Vị Trí Ghế / Phân Khu:</span>
                    <span class="text-lg font-black text-brand-cyan font-mono drop-shadow-[0_0_8px_rgba(0,240,255,0.4)]">
                      {{ ticket.seatLabel }}
                    </span>
                  </div>
                  <div class="text-right">
                    <span class="text-slate-400 block text-[10px] uppercase font-bold">Mã Vé Định Danh:</span>
                    <span class="font-mono font-bold text-white tracking-wider">{{ ticket.ticketCode }}</span>
                  </div>
                </div>
              </div>

              <!-- Perforated Tear Line with Semicircle Notches -->
              <div class="relative w-full border-t-2 border-dashed border-white/20">
                <div class="absolute -left-3.5 -top-3.5 w-7 h-7 rounded-full bg-canvas border-r border-white/10 shadow-inner"></div>
                <div class="absolute -right-3.5 -top-3.5 w-7 h-7 rounded-full bg-canvas border-l border-white/10 shadow-inner"></div>
              </div>

              <!-- Bottom QR Stub (Perforated Pass) -->
              <div class="p-6 bg-canvas-card/90 flex flex-col sm:flex-row items-center justify-between gap-5">
                <div class="space-y-1.5 text-center sm:text-left w-full sm:w-auto">
                  <p class="text-[11px] font-black uppercase tracking-wider text-brand-cyan flex items-center justify-center sm:justify-start gap-1.5">
                    <span>⚡</span>
                    MÃ QR SOÁT VÉ CHỐNG GIẢ
                  </p>
                  <p class="text-[11px] text-slate-400 max-w-xs">
                    Xuất trình mã QR trực tiếp trên điện thoại tại cổng soát vé TicketShow.
                  </p>
                  <div class="flex items-center gap-3 pt-2 justify-center sm:justify-start">
                    <button
                      type="button"
                      (click)="selectedQr.set(ticket)"
                      class="text-xs text-brand-cyan hover:text-white font-bold inline-flex items-center gap-1 transition">
                      🔍 Phóng to QR
                    </button>
                    <span class="text-slate-600">•</span>
                    <button
                      type="button"
                      (click)="printPass(ticket)"
                      class="text-xs text-slate-300 hover:text-brand-cyan font-bold inline-flex items-center gap-1 transition">
                      🖨️ In Vé
                    </button>
                  </div>
                </div>

                <!-- High-res QR Thumbnail with Glow -->
                <div
                  (click)="selectedQr.set(ticket)"
                  class="p-2 bg-white rounded-2xl shadow-xl shrink-0 cursor-pointer hover:scale-105 transition duration-150 border-2 border-brand-cyan/40 shadow-glow-cyan"
                  title="Click để phóng to mã QR">
                  <img
                    [src]="'data:image/png;base64,' + ticket.qrCodeImage"
                    class="w-24 h-24 object-contain"
                    alt="Ticket QR Code" />
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- QR Zoom Modal -->
      @if (selectedQr(); as modalTicket) {
        <div class="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 animate-fade-in"
          (click)="selectedQr.set(null)">
          <div class="glass-card border border-white/20 rounded-3xl p-8 max-w-sm w-full text-center space-y-6 shadow-2xl relative"
            (click)="$event.stopPropagation()">
            <div class="space-y-1.5">
              <span class="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-brand-blue/20 text-brand-cyan border border-brand-cyan/40">
                {{ modalTicket.tierName }}
              </span>
              <h3 class="text-lg font-black text-white leading-snug mt-2">{{ modalTicket.eventTitle }}</h3>
              <p class="text-xs font-mono font-bold text-brand-cyan">
                Vị trí: {{ modalTicket.seatLabel }}
              </p>
            </div>

            <!-- Crisp QR Viewport -->
            <div class="p-5 bg-white rounded-3xl inline-block shadow-2xl ring-4 ring-brand-cyan/30">
              <img
                [src]="'data:image/png;base64,' + modalTicket.qrCodeImage"
                class="w-64 h-64 object-contain mx-auto"
                alt="QR Code Full" />
            </div>

            <div class="space-y-2">
              <p class="font-mono text-xs font-bold text-slate-200 tracking-wider">
                MÃ: {{ modalTicket.ticketCode }}
              </p>
              <p class="text-[11px] text-slate-400 leading-tight">
                Chữ ký điện tử HMAC-SHA256 • Chống chụp màn hình tái sử dụng • Tự động giải mã tại máy quét nhân viên
              </p>
            </div>

            <button
              type="button"
              (click)="selectedQr.set(null)"
              class="w-full py-3 rounded-xl text-xs font-black uppercase tracking-wider bg-canvas-surface hover:bg-white/10 text-white transition border border-white/10">
              Đóng Lại
            </button>
          </div>
        </div>
      }
    </div>
  `
})
export class MyTicketsComponent implements OnInit {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly tickets = signal<UserTicket[]>([]);
  readonly selectedQr = signal<UserTicket | null>(null);

  ngOnInit(): void {
    this.loadTickets();
  }

  loadTickets(): void {
    this.loading.set(true);
    const email = this.auth.currentUser()?.email;
    const params = email ? { email } : undefined;

    this.api.get<UserTicket[]>('orders/my-tickets', params).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.tickets.set(res.data);
        }
      },
      error: () => {
        this.loading.set(false);
      }
    });
  }

  printPass(ticket: UserTicket): void {
    window.print();
  }
}
