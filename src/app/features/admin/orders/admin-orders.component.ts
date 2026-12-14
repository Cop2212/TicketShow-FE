import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OrderApiService } from '../../../core/services/api/order-api.service';
import { OrderDetailResponse, OrderListItem } from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../../shared/ui/confirm-modal/confirm-modal.service';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { ModalA11yDirective } from '../../../shared/directives/modal-a11y.directive';

@Component({
  selector: 'app-admin-orders',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    StatusBadgeComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    PaginationComponent,
    ModalA11yDirective
  ],
  template: `
    <div class="space-y-6 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 uppercase tracking-wider">
              💳 QUẢN LÝ GIAO DỊCH & DOANH THU
            </span>
            <span class="text-xs text-slate-400">• {{ orders().length }} đơn hàng</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-black text-white tracking-tight">Đơn Đặt Vé Toàn Sàn</h1>
          <p class="text-xs text-slate-400">Theo dõi trạng thái thanh toán, ghế đã giữ và doanh thu thời gian thực</p>
        </div>

        <div class="flex items-center gap-3">
          <button type="button" (click)="exportCsv()" [disabled]="filteredOrders().length === 0"
            class="btn-glass px-3.5 py-2 rounded-xl text-xs font-bold text-brand-emerald flex items-center gap-2 disabled:opacity-40">
            <span>⬇️</span>
            <span>Xuất CSV</span>
          </button>
          <button type="button" (click)="loadOrders()" [disabled]="loading()"
            class="btn-glass px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2">
            <span>🔄</span>
            <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
          </button>
        </div>
      </div>

      <!-- Stats Cards -->
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div class="p-4 glass-card rounded-2xl border border-brand-emerald/20">
          <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Tổng Doanh Thu</span>
          <p class="text-xl sm:text-2xl font-black text-brand-emerald font-mono mt-1">{{ totalPaidRevenue() | number:'1.0-0' }} ₫</p>
          <span class="text-[10px] text-slate-400">Đã thanh toán thành công</span>
        </div>
        <div class="p-4 glass-card rounded-2xl border border-brand-cyan/20">
          <span class="text-[10px] text-brand-cyan font-bold uppercase tracking-wider">Vé Đã Bán Ra</span>
          <p class="text-xl sm:text-2xl font-black text-white font-mono mt-1">{{ totalPaidTickets() | number }}</p>
          <span class="text-[10px] text-slate-400">Vé E-Ticket hợp lệ</span>
        </div>
        <div class="p-4 glass-card rounded-2xl border border-brand-amber/20">
          <span class="text-[10px] text-brand-amber font-bold uppercase tracking-wider">Đang Giữ Chỗ (5p)</span>
          <p class="text-xl sm:text-2xl font-black text-brand-amber font-mono mt-1">{{ pendingOrdersCount() }}</p>
          <span class="text-[10px] text-slate-400">Đơn chờ khách chuyển khoản</span>
        </div>
        <div class="p-4 glass-card rounded-2xl border border-brand-coral/20">
          <span class="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Đơn Hủy / Hết hạn</span>
          <p class="text-xl sm:text-2xl font-black text-brand-coral font-mono mt-1">{{ failedOrdersCount() }}</p>
          <span class="text-[10px] text-slate-400">Đã giải phóng ghế lại kho</span>
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="p-4 glass-panel rounded-2xl flex flex-wrap items-center justify-between gap-3">
        <div class="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div class="flex items-center gap-2 flex-1 min-w-[200px]">
            <span class="text-slate-400 text-sm">🔍</span>
            <input
              type="text"
              [ngModel]="searchTerm()"
              (ngModelChange)="onSearchChange($event)"
              aria-label="Tìm kiếm đơn đặt vé"
              placeholder="Tìm theo mã đơn ORD, tên khách, email..."
              class="input-glow w-full rounded-xl px-3.5 py-2 text-xs" />
          </div>

          <select
            [ngModel]="selectedEvent()"
            (ngModelChange)="onEventFilterChange($event)"
            aria-label="Lọc theo sự kiện"
            class="input-glow rounded-xl px-3 py-2 text-xs bg-canvas max-w-[220px]">
            <option value="">-- Tất cả sự kiện --</option>
            @for (evTitle of uniqueEventTitles(); track evTitle) {
              <option [value]="evTitle">{{ evTitle }}</option>
            }
          </select>
        </div>

        <!-- Status Filter Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button type="button" (click)="onStatusChange(null)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === null ? 'bg-brand-cyan text-canvas font-black shadow-glow-cyan' : 'btn-glass'">
            Tất cả
          </button>
          <button type="button" (click)="onStatusChange('Paid')"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === 'Paid' ? 'bg-brand-emerald text-canvas font-black' : 'btn-glass'">
            <span class="w-2 h-2 rounded-full bg-brand-emerald"></span>
            Đã thanh toán
          </button>
          <button type="button" (click)="onStatusChange('Pending')"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === 'Pending' ? 'bg-brand-amber text-canvas font-black' : 'btn-glass'">
            <span class="w-2 h-2 rounded-full bg-brand-amber animate-pulse"></span>
            Chờ thanh toán
          </button>
          <button type="button" (click)="onStatusChange('Failed')"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === 'Failed' ? 'bg-brand-coral text-white font-black' : 'btn-glass'">
            Đã hủy
          </button>
        </div>
      </div>

      <!-- Orders Content -->
      @if (errorMessage()) {
        <app-error-state
          title="Không thể tải danh sách đơn hàng"
          [message]="errorMessage()!"
          (retry)="loadOrders()" />
      } @else {
        <div class="glass-card rounded-3xl overflow-hidden shadow-2xl">
          @if (loading()) {
            <app-loading-state message="Đang nạp danh sách đơn hàng..." />
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="bg-canvas-card text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                  <tr>
                    <th class="py-3.5 px-4">Mã đơn & Thời gian</th>
                    <th class="py-3.5 px-4">Khách hàng</th>
                    <th class="py-3.5 px-4">Sự kiện & Vị trí ghế</th>
                    <th class="py-3.5 px-4">Số lượng vé</th>
                    <th class="py-3.5 px-4">Tổng tiền</th>
                    <th class="py-3.5 px-4">Trạng thái</th>
                    <th class="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-white/5 text-slate-300">
                  @if (paginatedOrders().length === 0) {
                    <tr>
                      <td colspan="7" class="py-12 text-center text-slate-400">
                        Không tìm thấy đơn hàng nào phù hợp với bộ lọc.
                      </td>
                    </tr>
                  } @else {
                    @for (o of paginatedOrders(); track o.id) {
                      <tr class="hover:bg-white/[0.03] transition">
                        <!-- Code & Time -->
                        <td class="py-3.5 px-4">
                          <span class="font-mono font-bold text-white text-xs">{{ o.orderCode }}</span>
                          <p class="text-[10px] text-slate-400 mt-0.5">{{ o.createdAt | date:'dd/MM/yyyy HH:mm' }}</p>
                          @if (o.transactionId) {
                            <p class="text-[9px] font-mono text-brand-cyan truncate max-w-[130px]">{{ o.transactionId }}</p>
                          }
                        </td>

                        <!-- Customer -->
                        <td class="py-3.5 px-4">
                          <p class="font-semibold text-white">{{ o.customerName }}</p>
                          <p class="text-[10px] text-slate-400">{{ o.customerEmail }}</p>
                          @if (o.customerPhone) {
                            <p class="text-[10px] text-slate-400">{{ o.customerPhone }}</p>
                          }
                        </td>

                        <!-- Event & Seats -->
                        <td class="py-3.5 px-4">
                          <p class="font-semibold text-white line-clamp-1 max-w-[180px]">{{ o.eventTitle || 'Sự kiện TicketShow' }}</p>
                          <div class="flex flex-wrap gap-1 mt-1">
                            @for (seat of o.seats; track $index) {
                              <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold bg-canvas text-brand-cyan border border-white/10">
                                {{ seat }}
                              </span>
                            }
                          </div>
                        </td>

                        <!-- Tickets Count -->
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <span class="font-black text-white text-sm font-mono">{{ o.ticketsCount }}</span>
                          <span class="text-[10px] text-slate-400 ml-1">vé</span>
                        </td>

                        <!-- Total Amount -->
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <p class="font-black text-brand-emerald font-mono text-xs">{{ o.totalAmount | number:'1.0-0' }} ₫</p>
                          <span class="text-[10px] text-slate-400 uppercase">{{ o.paymentGateway || 'QR Pay' }}</span>
                        </td>

                        <!-- Status -->
                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <app-status-badge
                            [label]="getOrderStatusLabel(o.paymentStatus)"
                            [tone]="o.paymentStatus === 'Paid' ? 'emerald' : (o.paymentStatus === 'Pending' ? 'amber' : 'coral')"
                            [pulse]="o.paymentStatus === 'Pending'" />
                        </td>

                        <!-- Actions -->
                        <td class="py-3.5 px-4 text-right whitespace-nowrap">
                          <div class="flex items-center justify-end gap-1.5">
                            <button type="button" (click)="openOrderDetail(o)"
                              class="btn-glass px-2.5 py-1 rounded-lg text-brand-cyan font-bold text-[11px]">
                              👁️ Chi tiết
                            </button>
                            @if (o.paymentStatus === 'Pending') {
                              <button type="button" (click)="cancelOrder(o)" [disabled]="actionLoading()"
                                class="btn-danger-glow px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                Hủy giữ chỗ
                              </button>
                            }
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [totalItems]="filteredOrders().length"
              [currentPage]="currentPage()"
              [pageSize]="pageSize()"
              (pageChange)="currentPage.set($event)"
              (pageSizeChange)="pageSize.set($event)" />
          }
        </div>
      }

      <!-- ORDER DETAIL MODAL -->
      @if (activeOrderSummary(); as summary) {
        <div
          appModalA11y
          class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="order-detail-title"
          (click)="closeOrderDetail()">
          <div
            class="glass-panel rounded-3xl p-6 max-w-2xl w-full shadow-2xl space-y-5 border border-white/15 max-h-[90vh] overflow-y-auto"
            (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 id="order-detail-title" class="text-base font-black text-white font-mono">
                  Chi tiết đơn hàng: {{ summary.orderCode }}
                </h3>
                <p class="text-xs text-slate-400">
                  {{ summary.customerName }} • {{ summary.customerEmail }}
                </p>
              </div>
              <button type="button" (click)="closeOrderDetail()" aria-label="Đóng" class="text-slate-400 hover:text-white text-lg">✕</button>
            </div>

            @if (detailLoading()) {
              <app-loading-state message="Đang tải chi tiết vé của đơn hàng..." />
            } @else {
              @if (activeOrderDetail(); as detail) {
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div class="p-3 rounded-xl bg-canvas border border-white/10">
                  <span class="text-[10px] text-slate-400 uppercase">Tổng tiền</span>
                  <p class="font-black text-brand-emerald font-mono text-sm mt-0.5">{{ detail.totalAmount | number:'1.0-0' }} ₫</p>
                </div>
                <div class="p-3 rounded-xl bg-canvas border border-white/10">
                  <span class="text-[10px] text-slate-400 uppercase">Trạng thái</span>
                  <div class="mt-1">
                    <app-status-badge
                      [label]="getOrderStatusLabel(detail.paymentStatus)"
                      [tone]="detail.paymentStatus === 'Paid' ? 'emerald' : (detail.paymentStatus === 'Pending' ? 'amber' : 'coral')" />
                  </div>
                </div>
                <div class="p-3 rounded-xl bg-canvas border border-white/10 col-span-2 sm:col-span-1">
                  <span class="text-[10px] text-slate-400 uppercase">Số lượng vé</span>
                  <p class="font-black text-white font-mono text-sm mt-0.5">{{ detail.tickets.length }} vé</p>
                </div>
              </div>

              <div class="space-y-2.5">
                <h4 class="text-xs font-black text-slate-300 uppercase tracking-wider">Danh sách Vé & Vị trí</h4>
                @if (detail.tickets.length === 0) {
                  <p class="text-xs text-slate-400 py-4 text-center bg-canvas rounded-xl border border-white/10">
                    Đơn hàng chưa có vé phát hành hoặc đã bị hủy.
                  </p>
                } @else {
                  <div class="space-y-2 max-h-80 overflow-y-auto pr-1">
                    @for (t of detail.tickets; track t.id) {
                      <div class="p-3 rounded-2xl bg-canvas border border-white/10 flex items-center justify-between gap-3">
                        <div class="space-y-0.5 min-w-0">
                          <div class="flex items-center gap-2 flex-wrap">
                            <span class="font-mono font-bold text-brand-cyan text-xs">{{ t.ticketCode }}</span>
                            <span class="px-2 py-0.5 rounded bg-canvas-card border border-white/10 text-[10px] font-bold text-white">
                              {{ t.seatLabel }}
                            </span>
                            @if (t.tierName) {
                              <span class="text-[10px] text-slate-400">({{ t.tierName }})</span>
                            }
                          </div>
                          @if (t.eventTitle) {
                            <p class="text-[11px] text-slate-300 truncate">{{ t.eventTitle }}</p>
                          }
                          <div class="pt-0.5">
                            <app-status-badge
                              [label]="getTicketStatusLabel(t.status)"
                              [tone]="t.status === 'CheckedIn' ? 'cyan' : (t.status === 'Valid' ? 'emerald' : 'coral')" />
                          </div>
                        </div>

                        @if (t.qrCodeImage) {
                          <img [src]="formatQrSrc(t.qrCodeImage)" [alt]="'QR ' + t.ticketCode"
                            class="w-14 h-14 rounded-lg bg-white p-1 shrink-0" />
                        }
                      </div>
                    }
                  </div>
                }
              </div>
              } @else {
                <p class="text-xs text-brand-coral py-4 text-center">Không thể tải chi tiết đơn hàng này.</p>
              }
            }

            <div class="flex justify-end pt-2 border-t border-white/10">
              <button type="button" (click)="closeOrderDetail()" class="btn-glass px-4 py-2 rounded-xl text-xs font-bold">Đóng</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminOrdersComponent implements OnInit {
  private readonly orderApi = inject(OrderApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);

  readonly loading = signal(false);
  readonly actionLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly orders = signal<OrderListItem[]>([]);
  readonly selectedStatus = signal<string | null>(null);
  readonly selectedEvent = signal<string>('');
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly activeOrderSummary = signal<OrderListItem | null>(null);
  readonly activeOrderDetail = signal<OrderDetailResponse | null>(null);
  readonly detailLoading = signal(false);
  private detailRequestSeq = 0;

  readonly uniqueEventTitles = computed(() => {
    const titles = new Set<string>();
    for (const o of this.orders()) {
      if (o.eventTitle) titles.add(o.eventTitle);
    }
    return Array.from(titles).sort((a, b) => a.localeCompare(b));
  });

  readonly filteredOrders = computed(() => {
    let result = this.orders();
    const st = this.selectedStatus();
    if (st !== null) {
      result = result.filter(o => o.paymentStatus.toLowerCase() === st.toLowerCase());
    }

    const ev = this.selectedEvent();
    if (ev) {
      result = result.filter(o => (o.eventTitle || '') === ev);
    }

    const q = this.searchTerm().toLowerCase().trim();
    if (q) {
      result = result.filter(o =>
        o.orderCode.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.customerEmail.toLowerCase().includes(q) ||
        (o.eventTitle && o.eventTitle.toLowerCase().includes(q))
      );
    }
    return result;
  });

  readonly paginatedOrders = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredOrders().slice(start, start + this.pageSize());
  });

  readonly totalPaidRevenue = computed(() =>
    this.orders()
      .filter(o => o.paymentStatus === 'Paid')
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0)
  );

  readonly totalPaidTickets = computed(() =>
    this.orders()
      .filter(o => o.paymentStatus === 'Paid')
      .reduce((sum, o) => sum + (o.ticketsCount || 0), 0)
  );

  readonly pendingOrdersCount = computed(() =>
    this.orders().filter(o => o.paymentStatus === 'Pending').length
  );

  readonly failedOrdersCount = computed(() =>
    this.orders().filter(o => o.paymentStatus === 'Failed').length
  );

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.activeOrderSummary()) {
      this.closeOrderDetail();
    }
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  onSearchChange(val: string): void {
    this.searchTerm.set(val);
    this.currentPage.set(1);
  }

  onStatusChange(status: string | null): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  onEventFilterChange(ev: string): void {
    this.selectedEvent.set(ev);
    this.currentPage.set(1);
  }

  loadOrders(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.orderApi.getOrders().subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.orders.set(res.data);
          this.currentPage.set(1);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh sách đơn hàng.');
      }
    });
  }

  openOrderDetail(o: OrderListItem): void {
    const seq = ++this.detailRequestSeq;
    this.activeOrderSummary.set(o);
    this.activeOrderDetail.set(null);
    this.detailLoading.set(true);

    this.orderApi.getOrderByCode(o.orderCode).subscribe({
      next: res => {
        if (seq !== this.detailRequestSeq) return;
        this.detailLoading.set(false);
        if (res.success && res.data) {
          this.activeOrderDetail.set(res.data);
        }
      },
      error: () => {
        if (seq !== this.detailRequestSeq) return;
        this.detailLoading.set(false);
      }
    });
  }

  closeOrderDetail(): void {
    this.detailRequestSeq++;
    this.activeOrderSummary.set(null);
    this.activeOrderDetail.set(null);
    this.detailLoading.set(false);
  }

  formatQrSrc(raw: string): string {
    return raw.startsWith('data:') ? raw : `data:image/png;base64,${raw}`;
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

  getTicketStatusLabel(status: string): string {
    switch (status) {
      case 'Valid': return 'Hợp lệ';
      case 'CheckedIn': return 'Đã Check-in';
      case 'Cancelled': return 'Đã hủy';
      case 'Locked': return 'Đang giữ chỗ';
      default: return status;
    }
  }

  exportCsv(): void {
    const rows = this.filteredOrders();
    if (rows.length === 0) return;

    const escapeCsv = (val: unknown): string => {
      const str = String(val ?? '');
      const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
      return `"${safe.replace(/"/g, '""')}"`;
    };

    const headers = ['Ma Don', 'Ngay Tao', 'Khach Hang', 'Email', 'SDT', 'Su Kien', 'Ghe', 'So Ve', 'Tong Tien (VND)', 'Trang Thai'];
    const lines = [
      headers.map(escapeCsv).join(','),
      ...rows.map(o => [
        o.orderCode,
        new Date(o.createdAt).toLocaleString('vi-VN'),
        o.customerName,
        o.customerEmail,
        o.customerPhone || '',
        o.eventTitle || '',
        (o.seats || []).join(' | '),
        o.ticketsCount,
        o.totalAmount,
        o.paymentStatus
      ].map(escapeCsv).join(','))
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ticketshow-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    this.toast.success(`Đã xuất ${rows.length} đơn hàng ra file CSV.`);
  }

  async cancelOrder(o: OrderListItem): Promise<void> {
    const confirmed = await this.confirmModal.confirm({
      title: 'Hủy Đơn Giữ Chỗ',
      message: `Bạn có chắc chắn muốn HỦY đơn giữ chỗ ${o.orderCode}? Ghế sẽ được giải phóng lập tức.`,
      confirmText: 'Hủy Giữ Chỗ',
      danger: true
    });
    if (!confirmed) return;

    this.actionLoading.set(true);
    this.orderApi.cancelReservation(o.orderCode).subscribe({
      next: res => {
        this.actionLoading.set(false);
        this.toast.success(res.message || 'Đã hủy giữ chỗ thành công.');
        this.loadOrders();
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi hủy đơn hàng.');
      }
    });
  }
}
