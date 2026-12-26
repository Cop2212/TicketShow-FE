import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EventApiService } from '../../../core/services/api/event-api.service';
import { EventStatus, EventSummary } from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../../shared/ui/confirm-modal/confirm-modal.service';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-events',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    FormsModule,
    StatusBadgeComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    PaginationComponent
  ],
  template: `
    <div class="space-y-6 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div class="flex items-center gap-2 mb-1">
            <span class="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 uppercase tracking-wider">
              🎪 HỆ THỐNG PHÂN PHỐI VÉ
            </span>
            <span class="text-xs text-slate-400">• Tổng cộng {{ events().length }} sự kiện</span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-black text-white tracking-tight">Quản lý Show diễn & Sự kiện</h1>
          <p class="text-xs text-slate-400">Kiểm duyệt, quản lý vòng đời và theo dõi tiến độ bán vé của từng show</p>
        </div>

        <div class="flex items-center gap-3">
          <button type="button" (click)="loadEvents()" [disabled]="loading()"
            class="btn-glass px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2">
            <span>🔄</span>
            <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
          </button>
          @if (canCreateEvent()) {
            <a routerLink="/admin/events/create"
              class="btn-primary-glow px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2">
              <span>➕</span>
              <span>Tạo Show Mới</span>
            </a>
          }
        </div>
      </div>

      <!-- Filters Bar -->
      <div class="p-4 glass-panel rounded-2xl flex flex-wrap items-center justify-between gap-4">
        <div class="flex items-center gap-2 flex-1 min-w-[240px]">
          <span class="text-slate-400 text-sm" aria-hidden="true">🔍</span>
          <input
            type="text"
            [ngModel]="searchTerm()"
            (ngModelChange)="onSearchChange($event)"
            aria-label="Tìm kiếm show diễn"
            placeholder="Tìm theo tên show diễn, địa điểm..."
            class="input-glow w-full rounded-xl px-3.5 py-2 text-xs" />
        </div>

        <!-- Status Filter Tabs -->
        <div class="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button type="button" (click)="selectStatus(null)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === null ? 'bg-brand-cyan text-canvas font-black shadow-glow-cyan' : 'btn-glass'">
            Tất cả
          </button>
          <button type="button" (click)="selectStatus(EventStatus.Published)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === EventStatus.Published ? 'bg-brand-emerald text-canvas font-black' : 'btn-glass'">
            <span class="w-2 h-2 rounded-full bg-brand-emerald"></span>
            Đang bán
          </button>
          <button type="button" (click)="selectStatus(EventStatus.PendingApproval)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5"
            [ngClass]="selectedStatus() === EventStatus.PendingApproval ? 'bg-brand-amber text-canvas font-black' : 'btn-glass'">
            <span class="w-2 h-2 rounded-full bg-brand-amber animate-pulse"></span>
            Chờ duyệt
          </button>
          <button type="button" (click)="selectStatus(EventStatus.Draft)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === EventStatus.Draft ? 'bg-white/20 text-white font-black' : 'btn-glass'">
            Bản nháp
          </button>
          <button type="button" (click)="selectStatus(EventStatus.Closed)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === EventStatus.Closed ? 'bg-brand-coral text-white font-black' : 'btn-glass'">
            Đã đóng
          </button>
          <button type="button" (click)="selectStatus(EventStatus.Finished)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold transition"
            [ngClass]="selectedStatus() === EventStatus.Finished ? 'bg-brand-blue text-canvas font-black' : 'btn-glass'">
            Đã kết thúc
          </button>
        </div>
      </div>

      <!-- Events Table -->
      @if (errorMessage()) {
        <app-error-state
          title="Không thể tải danh sách show diễn"
          [message]="errorMessage()!"
          (retry)="loadEvents()" />
      } @else {
        <div class="glass-card rounded-3xl overflow-hidden shadow-2xl">
          @if (loading()) {
            <app-loading-state message="Đang nạp danh sách show diễn..." />
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="bg-canvas-card text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10">
                  <tr>
                    <th class="py-3.5 px-4">Show diễn</th>
                    <th class="py-3.5 px-4">Địa điểm</th>
                    <th class="py-3.5 px-4">Thời gian</th>
                    <th class="py-3.5 px-4">Hạng vé & Sức chứa</th>
                    <th class="py-3.5 px-4">Trạng thái</th>
                    <th class="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-white/5 text-slate-300">
                  @if (paginatedEvents().length === 0) {
                    <tr>
                      <td colspan="6" class="py-12 text-center text-slate-400">
                        Không tìm thấy show diễn nào phù hợp với bộ lọc.
                      </td>
                    </tr>
                  } @else {
                    @for (ev of paginatedEvents(); track ev.id) {
                      <tr class="hover:bg-white/[0.03] transition">
                        <td class="py-3.5 px-4">
                          <div class="flex items-center gap-3">
                            <img [src]="ev.bannerUrl || 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=200'"
                                 alt="Banner" class="w-14 h-10 object-cover rounded-lg shrink-0 border border-white/10" />
                            <div>
                              <p class="font-bold text-white text-xs hover:text-brand-cyan transition line-clamp-1">{{ ev.title }}</p>
                              <span class="text-[10px] font-mono text-brand-cyan">/{{ ev.slug }}</span>
                              <p class="text-[10px] text-slate-400">BTC: {{ ev.organizerName || 'N/A' }}</p>
                            </div>
                          </div>
                        </td>

                        <td class="py-3.5 px-4">
                          <p class="font-semibold text-white truncate max-w-[160px]">{{ ev.venueName }}</p>
                          <p class="text-[10px] text-slate-400 truncate max-w-[160px]">{{ ev.venueAddress || 'Chưa cập nhật địa chỉ' }}</p>
                        </td>

                        <td class="py-3.5 px-4 whitespace-nowrap">
                          <p class="font-medium text-slate-200 font-mono">{{ ev.startTime | date:'dd/MM/yyyy' }}</p>
                          <p class="text-[10px] text-slate-400 font-mono">{{ ev.startTime | date:'HH:mm' }} - {{ ev.endTime | date:'HH:mm' }}</p>
                        </td>

                        <td class="py-3.5 px-4">
                          <div class="space-y-1 max-w-[220px]">
                            <div class="flex flex-wrap gap-1">
                              @for (t of ev.ticketTiers; track t.id) {
                                <span class="px-1.5 py-0.5 rounded text-[9px] font-bold border"
                                  [style.backgroundColor]="t.colorHex + '20'"
                                  [style.borderColor]="t.colorHex + '50'"
                                  [style.color]="t.colorHex">
                                  {{ t.name }}: {{ t.price | number:'1.0-0' }} ₫ ({{ t.soldQuantity }}/{{ t.totalQuantity }})
                                </span>
                              }
                            </div>
                            <p class="text-[10px] text-slate-400">
                              Tổng bán: <strong class="text-white font-mono">{{ getSoldTotal(ev) | number }}</strong> / {{ getCapacityTotal(ev) | number }} vé
                            </p>
                          </div>
                        </td>

                        <td class="py-3.5 px-4 whitespace-nowrap">
                          @switch (ev.status) {
                            @case (EventStatus.Published) {
                              <app-status-badge label="Đang mở bán" tone="emerald" />
                            }
                            @case (EventStatus.PendingApproval) {
                              <app-status-badge label="Chờ sàn duyệt" tone="amber" [pulse]="true" />
                            }
                            @case (EventStatus.Draft) {
                              <app-status-badge label="Bản nháp" tone="slate" />
                            }
                            @case (EventStatus.Closed) {
                              <app-status-badge label="Đã đóng bán" tone="coral" />
                            }
                            @case (EventStatus.Finished) {
                              <app-status-badge label="Đã kết thúc" tone="cyan" />
                            }
                            @case (EventStatus.Cancelled) {
                              <app-status-badge label="Đã hủy" tone="coral" />
                            }
                            @default {
                              <app-status-badge [label]="'Status ' + ev.status" tone="slate" />
                            }
                          }
                        </td>

                        <td class="py-3.5 px-4 text-right whitespace-nowrap">
                          <div class="flex items-center justify-end gap-1.5">
                            @if (auth.isAdmin() && ev.status === EventStatus.PendingApproval) {
                              <button type="button" (click)="approveEvent(ev, true)" [disabled]="actionLoading()"
                                class="px-2.5 py-1 rounded-lg bg-brand-emerald/20 hover:bg-brand-emerald text-brand-emerald hover:text-canvas border border-brand-emerald/40 font-bold text-[11px] transition">
                                ✅ Duyệt
                              </button>
                              <button type="button" (click)="approveEvent(ev, false)" [disabled]="actionLoading()"
                                class="btn-danger-glow px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                ❌ Từ chối
                              </button>
                            }

                            @if (canManageEvent(ev) && ev.status === EventStatus.Draft) {
                              <button type="button" (click)="submitForApproval(ev)" [disabled]="actionLoading()"
                                class="btn-primary-glow px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                📤 Gửi duyệt
                              </button>
                            }

                            @if (canManageEvent(ev) && ev.status === EventStatus.Published) {
                              <button type="button" (click)="closeEventSales(ev)" [disabled]="actionLoading()"
                                class="btn-danger-glow px-2.5 py-1 rounded-lg font-bold text-[11px]">
                                🔒 Đóng bán
                              </button>
                            }

                            <a [routerLink]="['/events', ev.slug]" target="_blank" rel="noopener noreferrer"
                               class="btn-glass p-1.5 rounded-lg text-slate-300 hover:text-brand-cyan text-xs transition"
                               title="Xem giao diện đặt vé trên sàn"
                               aria-label="Xem giao diện đặt vé">
                              👁️
                            </a>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [totalItems]="filteredEvents().length"
              [currentPage]="currentPage()"
              [pageSize]="pageSize()"
              (pageChange)="currentPage.set($event)"
              (pageSizeChange)="pageSize.set($event)" />
          }
        </div>
      }
    </div>
  `
})
export class AdminEventsComponent implements OnInit {
  private readonly eventApi = inject(EventApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  readonly auth = inject(AuthService);

  readonly EventStatus = EventStatus;
  readonly loading = signal(false);
  readonly actionLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly events = signal<EventSummary[]>([]);
  readonly selectedStatus = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly canCreateEvent = computed(() => this.auth.isAdmin() || this.auth.isOrganizer());

  canManageEvent(ev: EventSummary): boolean {
    if (this.auth.isAdmin()) return true;
    return this.auth.isOrganizer() && ev.organizerId === this.auth.currentUser()?.userId;
  }

  readonly filteredEvents = computed(() => {
    let result = this.events();
    const st = this.selectedStatus();
    if (st !== null) {
      result = result.filter(e => e.status === st);
    }

    const q = this.searchTerm().toLowerCase().trim();
    if (q) {
      result = result.filter(e =>
        e.title.toLowerCase().includes(q) ||
        e.venueName.toLowerCase().includes(q) ||
        e.slug.toLowerCase().includes(q)
      );
    }
    return result;
  });

  readonly paginatedEvents = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredEvents().slice(start, start + this.pageSize());
  });

  ngOnInit(): void {
    this.loadEvents();
  }

  onSearchChange(val: string): void {
    this.searchTerm.set(val);
    this.currentPage.set(1);
  }

  selectStatus(status: number | null): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  loadEvents(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.eventApi.getEvents().subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.events.set(res.data);
          this.currentPage.set(1);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh sách show diễn.');
      }
    });
  }

  async approveEvent(ev: EventSummary, approved: boolean): Promise<void> {
    let reason: string | undefined = undefined;
    if (!approved) {
      const input = await this.confirmModal.prompt({
        title: 'Từ Chối Duyệt Show Diễn',
        message: `Nhập lý do từ chối show "${ev.title}" để Ban tổ chức điều chỉnh:`,
        promptPlaceholder: 'Ví dụ: Thiếu giấy phép biểu diễn hoặc ảnh banner chưa đạt chuẩn...',
        confirmText: 'Từ Chối Show',
        danger: true
      });
      if (input === null) return;
      reason = input.trim() || 'Show diễn chưa đáp ứng tiêu chuẩn kiểm duyệt của sàn.';
    } else {
      const confirmed = await this.confirmModal.confirm({
        title: 'Phê Duyệt Show Diễn',
        message: `Xác nhận PHÊ DUYỆT mở bán show "${ev.title}" lên trang chủ?`,
        confirmText: 'Phê Duyệt'
      });
      if (!confirmed) return;
    }

    this.actionLoading.set(true);
    this.eventApi.approveEvent(ev.id, approved, reason).subscribe({
      next: res => {
        this.actionLoading.set(false);
        this.toast.success(res.message || 'Cập nhật trạng thái sự kiện thành công.');
        this.loadEvents();
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi xử lý phê duyệt.');
      }
    });
  }

  async submitForApproval(ev: EventSummary): Promise<void> {
    const confirmed = await this.confirmModal.confirm({
      title: 'Gửi Kiểm Duyệt Show',
      message: 'Gửi show diễn này lên Ban quản trị sàn kiểm duyệt?',
      confirmText: 'Gửi Duyệt'
    });
    if (!confirmed) return;

    this.actionLoading.set(true);
    this.eventApi.submitForApproval(ev.id).subscribe({
      next: res => {
        this.actionLoading.set(false);
        this.toast.success(res.message || 'Đã gửi yêu cầu phê duyệt show diễn.');
        this.loadEvents();
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi gửi yêu cầu phê duyệt.');
      }
    });
  }

  async closeEventSales(ev: EventSummary): Promise<void> {
    const confirmed = await this.confirmModal.confirm({
      title: 'Đóng Cổng Bán Vé',
      message: 'Bạn có chắc chắn muốn ĐÓNG CỔNG BÁN VÉ cho show diễn này?',
      confirmText: 'Đóng Cổng Bán',
      danger: true
    });
    if (!confirmed) return;

    this.actionLoading.set(true);
    this.eventApi.closeSales(ev.id).subscribe({
      next: res => {
        this.actionLoading.set(false);
        this.toast.success(res.message || 'Đã đóng cổng bán vé.');
        this.loadEvents();
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi đóng cổng bán vé.');
      }
    });
  }

  getSoldTotal(ev: EventSummary): number {
    return ev.ticketTiers.reduce((acc, t) => acc + (t.soldQuantity || 0), 0);
  }

  getCapacityTotal(ev: EventSummary): number {
    return ev.ticketTiers.reduce((acc, t) => acc + (t.totalQuantity || 0), 0);
  }
}
