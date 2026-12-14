import { Component, HostListener, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { OrderApiService } from '../../core/services/api/order-api.service';
import { AuthService } from '../../core/services/auth.service';
import { UserTicket } from '../../core/models';
import { ToastService } from '../../shared/ui/toast/toast.service';
import { ModalA11yDirective } from '../../shared/directives/modal-a11y.directive';
import { LoadingStateComponent } from '../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge/status-badge.component';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state.component';

@Component({
  selector: 'app-my-tickets',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LoadingStateComponent, StatusBadgeComponent, ErrorStateComponent, ModalA11yDirective],
  template: `
    <div class="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between pb-6 border-b border-white/10 gap-4 no-print">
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
            (click)="loadTickets(true)"
            class="btn-glass px-4 py-2.5 text-xs font-bold rounded-xl flex items-center gap-2 active:scale-95">
            <span>🔄</span>
            <span>Làm Mới</span>
          </button>
        </div>
      </div>

      <!-- Guest Lookup Bar -->
      @if (!auth.isAuthenticated()) {
        <div class="glass-panel rounded-2xl p-4 sm:p-5 border border-brand-cyan/30 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 no-print">
          <div class="space-y-1">
            <p class="text-xs font-black text-white uppercase tracking-wider">🔍 Tra Cứu Vé Khách Vãng Lai</p>
            <p class="text-[11px] text-slate-400">Nhập Email và Mã đơn hàng (ORD-...) để xác thực tra cứu E-Ticket, hoặc đăng nhập để lưu vé vĩnh viễn.</p>
          </div>
          <div class="flex flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="email"
              [ngModel]="guestEmail()"
              (ngModelChange)="guestEmail.set($event)"
              (keyup.enter)="loadTickets(true)"
              placeholder="Email đặt vé..."
              aria-label="Email tra cứu vé"
              class="input-glow px-3.5 py-2.5 rounded-xl text-xs min-w-[190px] flex-1" />
            <input
              type="text"
              [ngModel]="guestOrderCode()"
              (ngModelChange)="guestOrderCode.set($event)"
              (keyup.enter)="loadTickets(true)"
              placeholder="Mã đơn ORD-..."
              aria-label="Mã đơn hàng"
              class="input-glow px-3.5 py-2.5 rounded-xl text-xs font-mono uppercase min-w-[160px]" />
            <button
              type="button"
              (click)="loadTickets(true)"
              class="btn-primary-glow px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shrink-0">
              Tra Cứu
            </button>
            <a routerLink="/auth/login" class="btn-glass px-4 py-2.5 rounded-xl text-xs font-bold shrink-0">
              Đăng Nhập
            </a>
          </div>
        </div>
      }

      <!-- Status Filter Tabs -->
      @if (tickets().length > 0) {
        <div class="flex flex-wrap items-center gap-2 no-print">
          <button type="button" (click)="statusFilter.set('ALL')"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="statusFilter() === 'ALL' ? 'bg-brand-cyan text-canvas font-black shadow-glow-cyan' : 'btn-glass'">
            Tất cả ({{ tickets().length }})
          </button>
          <button type="button" (click)="statusFilter.set('Valid')"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="statusFilter() === 'Valid' ? 'bg-brand-emerald text-canvas font-black' : 'btn-glass'">
            Hợp lệ ({{ validCount() }})
          </button>
          <button type="button" (click)="statusFilter.set('CheckedIn')"
            class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="statusFilter() === 'CheckedIn' ? 'bg-slate-600 text-white font-black' : 'btn-glass'">
            Đã Check-in ({{ checkedInCount() }})
          </button>
          @if (cancelledCount() > 0) {
            <button type="button" (click)="statusFilter.set('Cancelled')"
              class="px-3.5 py-1.5 rounded-xl text-xs font-bold transition"
              [ngClass]="statusFilter() === 'Cancelled' ? 'bg-brand-coral text-white font-black' : 'btn-glass'">
              Đã hủy ({{ cancelledCount() }})
            </button>
          }
        </div>
      }

      @if (loading()) {
        <app-loading-state message="Đang tải danh sách vé..." />
      } @else if (loadError()) {
        <app-error-state
          title="Không thể tải danh sách vé"
          [message]="loadError()!"
          (retry)="loadTickets()" />
      } @else if (filteredTickets().length === 0) {
        <div class="py-20 text-center space-y-5 glass-panel rounded-3xl p-10 max-w-lg mx-auto shadow-2xl no-print">
          <div class="w-16 h-16 rounded-2xl bg-canvas-card border border-white/10 flex items-center justify-center text-3xl mx-auto shadow-inner">
            🎫
          </div>
          <div>
            <h3 class="text-lg font-black text-white">
              {{ tickets().length === 0 ? 'Chưa có vé nào được hiển thị' : 'Không có vé nào trong mục này' }}
            </h3>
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
          @for (ticket of filteredTickets(); track ticket.id) {
            <div
              class="glass-card rounded-3xl overflow-hidden shadow-2xl relative flex flex-col justify-between hover:border-brand-cyan/50 transition duration-150 group ticket-pass-card"
              [class.print-target]="printingTicketId() === ticket.id"
              [class.no-print]="printingTicketId() !== null && printingTicketId() !== ticket.id">
              <div class="pt-3 pb-1 text-center no-print">
                <div class="w-16 h-2 rounded-full bg-canvas border border-white/20 mx-auto shadow-inner"></div>
              </div>

              <div class="p-6 sm:p-7 space-y-5">
                <div class="flex items-start justify-between gap-4">
                  <div>
                    <span class="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider inline-block"
                      [ngClass]="ticket.tierName.toLowerCase().includes('vip') ? 'bg-brand-blue/20 text-brand-cyan border border-brand-cyan/40 shadow-glow-cyan' : 'bg-canvas-surface text-slate-300 border border-white/10'">
                      {{ ticket.tierName }}
                    </span>
                    <h3 class="text-xl font-black text-white mt-2 leading-tight group-hover:text-brand-cyan transition">
                      {{ ticket.eventTitle }}
                    </h3>
                  </div>

                  <app-status-badge
                    [label]="getTicketStatusLabel(ticket.status)"
                    [tone]="getTicketStatusTone(ticket.status)"
                    [pulse]="ticket.status === 'Valid'" />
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

              <div class="relative w-full border-t-2 border-dashed border-white/20">
                <div class="absolute -left-3.5 -top-3.5 w-7 h-7 rounded-full bg-canvas border-r border-white/10 shadow-inner no-print"></div>
                <div class="absolute -right-3.5 -top-3.5 w-7 h-7 rounded-full bg-canvas border-l border-white/10 shadow-inner no-print"></div>
              </div>

              <div class="p-6 bg-canvas-card/90 flex flex-col sm:flex-row items-center justify-between gap-5">
                <div class="space-y-1.5 text-center sm:text-left w-full sm:w-auto">
                  <p class="text-[11px] font-black uppercase tracking-wider text-brand-cyan flex items-center justify-center sm:justify-start gap-1.5">
                    <span>⚡</span>
                    MÃ QR SOÁT VÉ CHỐNG GIẢ
                  </p>
                  <p class="text-[11px] text-slate-400 max-w-xs">
                    Xuất trình mã QR trực tiếp trên điện thoại tại cổng soát vé TicketShow.
                  </p>
                  <div class="flex flex-wrap items-center gap-3 pt-2 justify-center sm:justify-start no-print">
                    @if (ticket.qrCodeImage) {
                      <button
                        type="button"
                        (click)="selectedQr.set(ticket)"
                        class="text-xs text-brand-cyan hover:text-white font-bold inline-flex items-center gap-1 transition">
                        🔍 Phóng to QR
                      </button>
                      <span class="text-slate-600">•</span>
                      <button
                        type="button"
                        (click)="downloadQr(ticket)"
                        class="text-xs text-brand-emerald hover:text-white font-bold inline-flex items-center gap-1 transition">
                        ⬇️ Tải QR
                      </button>
                      <span class="text-slate-600">•</span>
                    }
                    <button
                      type="button"
                      (click)="printPass(ticket)"
                      class="text-xs text-slate-300 hover:text-brand-cyan font-bold inline-flex items-center gap-1 transition">
                      🖨️ In Vé
                    </button>
                  </div>
                </div>

                @if (ticket.qrCodeImage) {
                  <button
                    type="button"
                    (click)="selectedQr.set(ticket)"
                    aria-label="Phóng to mã QR vé"
                    class="p-2 bg-white rounded-2xl shadow-xl shrink-0 cursor-pointer hover:scale-105 transition duration-150 border-2 border-brand-cyan/40 shadow-glow-cyan"
                    title="Click để phóng to mã QR">
                    <img
                      [src]="'data:image/png;base64,' + ticket.qrCodeImage"
                      class="w-24 h-24 object-contain"
                      alt="Ticket QR Code" />
                  </button>
                } @else {
                  <div class="w-28 h-28 rounded-2xl bg-canvas border border-white/10 flex items-center justify-center text-center px-2 text-[10px] text-slate-400 shrink-0">
                    Chưa có mã QR
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- QR Zoom Modal -->
      @if (selectedQr(); as modalTicket) {
        <div
          appModalA11y
          role="dialog"
          aria-modal="true"
          aria-label="Phóng to mã QR vé điện tử"
          class="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 animate-fade-in no-print"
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

            @if (modalTicket.qrCodeImage) {
              <div class="p-5 bg-white rounded-3xl inline-block shadow-2xl ring-4 ring-brand-cyan/30">
                <img
                  [src]="'data:image/png;base64,' + modalTicket.qrCodeImage"
                  class="w-64 h-64 object-contain mx-auto"
                  alt="QR Code Full" />
              </div>
            } @else {
              <div class="p-8 rounded-3xl bg-canvas border border-white/10 text-xs text-slate-400">
                Mã QR hiện chưa khả dụng cho vé này.
              </div>
            }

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
              Đóng Lại (Esc)
            </button>
          </div>
        </div>
      }
    </div>
  `
})
export class MyTicketsComponent implements OnInit, OnDestroy {
  private readonly orderApi = inject(OrderApiService);
  private readonly toast = inject(ToastService);
  readonly auth = inject(AuthService);

  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly tickets = signal<UserTicket[]>([]);
  readonly selectedQr = signal<UserTicket | null>(null);
  readonly printingTicketId = signal<string | null>(null);
  readonly statusFilter = signal<'ALL' | 'Valid' | 'CheckedIn' | 'Cancelled'>('ALL');
  readonly guestEmail = signal('');
  readonly guestOrderCode = signal('');

  readonly validCount = computed(() => this.tickets().filter(t => t.status === 'Valid').length);
  readonly checkedInCount = computed(() => this.tickets().filter(t => t.status === 'CheckedIn').length);
  readonly cancelledCount = computed(() => this.tickets().filter(t => t.status === 'Cancelled').length);
  readonly filteredTickets = computed(() => {
    const f = this.statusFilter();
    if (f === 'ALL') return this.tickets();
    return this.tickets().filter(t => t.status === f);
  });

  private ticketsRequestSeq = 0;
  private printDelayTimer: number | null = null;
  private printFallbackTimer: number | null = null;
  private readonly handleAfterPrint = (): void => {
    this.printingTicketId.set(null);
    if (this.printFallbackTimer !== null) {
      clearTimeout(this.printFallbackTimer);
      this.printFallbackTimer = null;
    }
  };

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.selectedQr()) {
      this.selectedQr.set(null);
    }
  }

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      window.addEventListener('afterprint', this.handleAfterPrint);
    }
    if (!this.auth.isAuthenticated()) {
      try {
        const savedEmail = sessionStorage.getItem('last_checkout_email');
        if (savedEmail) {
          this.guestEmail.set(savedEmail);
        }
        const savedOrderCode = this.orderApi.getLastOrderCode();
        if (savedOrderCode) {
          this.guestOrderCode.set(savedOrderCode);
        }
      } catch {
        // ignore storage restrictions
      }
    }
    this.loadTickets(false);
  }

  ngOnDestroy(): void {
    if (typeof window !== 'undefined') {
      window.removeEventListener('afterprint', this.handleAfterPrint);
    }
    if (this.printDelayTimer !== null) {
      clearTimeout(this.printDelayTimer);
    }
    if (this.printFallbackTimer !== null) {
      clearTimeout(this.printFallbackTimer);
    }
  }

  loadTickets(userInitiated = false): void {
    const email = this.auth.currentUser()?.email || this.guestEmail().trim() || undefined;
    const orderCode = this.guestOrderCode().trim().toUpperCase() || undefined;

    if (!this.auth.isAuthenticated() && (!email || !orderCode)) {
      this.loading.set(false);
      this.tickets.set([]);
      if (userInitiated) {
        this.toast.warning('Vui lòng nhập đầy đủ Email đặt vé và Mã đơn hàng (ORD-...) để tra cứu.');
      }
      return;
    }

    const reqSeq = ++this.ticketsRequestSeq;
    this.loading.set(true);
    this.loadError.set(null);

    this.orderApi.getMyTickets(email, orderCode).subscribe({
      next: res => {
        if (reqSeq !== this.ticketsRequestSeq) return;
        this.loading.set(false);
        if (res.success && res.data) {
          this.tickets.set(res.data);
        }
      },
      error: err => {
        if (reqSeq !== this.ticketsRequestSeq) return;
        this.loading.set(false);
        this.loadError.set(err?.message || 'Không thể tải danh sách vé.');
      }
    });
  }

  getTicketStatusLabel(status: UserTicket['status']): string {
    switch (status) {
      case 'CheckedIn': return 'ĐÃ CHECK-IN';
      case 'Cancelled': return 'ĐÃ HỦY';
      default: return 'HỢP LỆ';
    }
  }

  getTicketStatusTone(status: UserTicket['status']): 'emerald' | 'coral' | 'slate' {
    switch (status) {
      case 'CheckedIn': return 'slate';
      case 'Cancelled': return 'coral';
      default: return 'emerald';
    }
  }

  downloadQr(ticket: UserTicket): void {
    if (!ticket.qrCodeImage) {
      this.toast.warning('Mã QR của vé này hiện chưa khả dụng để tải xuống.');
      return;
    }
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${ticket.qrCodeImage}`;
    link.download = `TicketShow-${ticket.ticketCode}.png`;
    link.click();
  }

  printPass(ticket: UserTicket): void {
    this.printingTicketId.set(ticket.id);
    if (this.printDelayTimer !== null) {
      clearTimeout(this.printDelayTimer);
    }
    if (this.printFallbackTimer !== null) {
      clearTimeout(this.printFallbackTimer);
    }
    this.printDelayTimer = window.setTimeout(() => {
      this.printDelayTimer = null;
      window.print();
      this.printFallbackTimer = window.setTimeout(() => this.printingTicketId.set(null), 5000);
    }, 50);
  }
}
