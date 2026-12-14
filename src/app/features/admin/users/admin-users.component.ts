import { Component, HostListener, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminApiService } from '../../../core/services/api/admin-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { AdminUserItem, RoleItem } from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../../shared/ui/confirm-modal/confirm-modal.service';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { ModalA11yDirective } from '../../../shared/directives/modal-a11y.directive';

@Component({
  selector: 'app-admin-users',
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
    <div class="space-y-6 pb-12 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 uppercase tracking-wider mb-1">
            👥 QUẢN TRỊ TÀI KHOẢN
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-white tracking-tight">Quản lý Tài khoản & Phân quyền</h2>
          <p class="text-xs text-slate-400">Danh sách người dùng, trạng thái kích hoạt và gán vai trò quyền hạn</p>
        </div>

        <button type="button" (click)="loadUsers()" [disabled]="loading()"
          class="btn-glass px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2">
          <span>🔄</span>
          <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
        </button>
      </div>

      <!-- Filters -->
      <div class="p-4 glass-panel rounded-2xl flex flex-wrap gap-4 items-center justify-between">
        <div class="flex-1 min-w-[240px]">
          <input type="text" [(ngModel)]="searchTerm" (keyup.enter)="loadUsers()"
            aria-label="Tìm kiếm tài khoản người dùng"
            placeholder="Tìm theo Email, Họ tên hoặc Số điện thoại..."
            class="input-glow w-full px-4 py-2.5 rounded-xl text-xs" />
        </div>
        <div class="flex flex-wrap items-center gap-3">
          <select [(ngModel)]="selectedRoleFilter" (change)="loadUsers()"
            aria-label="Lọc theo vai trò"
            class="input-glow px-3 py-2.5 bg-canvas rounded-xl text-xs">
            <option value="">-- Tất cả vai trò --</option>
            @for (role of availableRoles(); track role.id) {
              <option [value]="role.code">{{ role.name }} ({{ role.code }})</option>
            }
          </select>
          <button type="button" (click)="loadUsers()" class="btn-primary-glow px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider">
            Tìm kiếm
          </button>
        </div>
      </div>

      <!-- Users Content -->
      @if (errorMessage()) {
        <app-error-state
          title="Không thể tải danh sách tài khoản"
          [message]="errorMessage()!"
          (retry)="loadUsers()" />
      } @else {
        <div class="glass-card rounded-3xl shadow-2xl overflow-hidden">
          @if (loading()) {
            <app-loading-state message="Đang tải dữ liệu tài khoản..." />
          } @else {
            <div class="overflow-x-auto">
              <table class="w-full text-left text-xs">
                <thead class="text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10 bg-canvas-card">
                  <tr>
                    <th class="py-3.5 px-4">Họ và Tên</th>
                    <th class="py-3.5 px-4">Email / SĐT</th>
                    <th class="py-3.5 px-4">Vai trò đảm nhiệm</th>
                    <th class="py-3.5 px-4 text-center">Trạng thái</th>
                    <th class="py-3.5 px-4 text-center">Ngày tạo</th>
                    <th class="py-3.5 px-4 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-white/5 text-slate-300">
                  @if (paginatedUsers().length === 0) {
                    <tr>
                      <td colspan="6" class="py-12 text-center text-slate-400">
                        Không tìm thấy tài khoản nào phù hợp với bộ lọc.
                      </td>
                    </tr>
                  } @else {
                    @for (user of paginatedUsers(); track user.id) {
                      <tr class="hover:bg-white/[0.03] transition">
                        <td class="py-3.5 px-4 font-bold text-white">
                          {{ user.fullName }}
                        </td>
                        <td class="py-3.5 px-4">
                          <div class="text-slate-200">{{ user.email }}</div>
                          <div class="text-[11px] text-slate-400 font-mono">{{ user.phoneNumber || 'Chưa cập nhật' }}</div>
                        </td>
                        <td class="py-3.5 px-4">
                          <div class="flex flex-wrap gap-1">
                            @for (role of user.roleNames; track role) {
                              <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-brand-cyan/15 text-brand-cyan border border-brand-cyan/30">
                                {{ role }}
                              </span>
                            }
                            @if (user.roleNames.length === 0) {
                              <span class="text-slate-400 italic text-[11px]">Chưa gán vai trò</span>
                            }
                          </div>
                        </td>
                        <td class="py-3.5 px-4 text-center whitespace-nowrap">
                          <app-status-badge
                            [label]="user.isActive ? 'HOẠT ĐỘNG' : 'ĐÃ KHÓA'"
                            [tone]="user.isActive ? 'emerald' : 'coral'" />
                        </td>
                        <td class="py-3.5 px-4 text-center font-mono text-slate-400 text-[11px] whitespace-nowrap">
                          {{ user.createdAt | date:'dd/MM/yyyy' }}
                        </td>
                        <td class="py-3.5 px-4 text-right whitespace-nowrap">
                          <div class="flex items-center justify-end gap-2">
                            <button type="button" (click)="openRoleModal(user)" [disabled]="actionLoading()"
                              class="px-2.5 py-1 rounded-lg bg-brand-cyan/15 hover:bg-brand-cyan text-brand-cyan hover:text-canvas transition font-bold text-[11px] border border-brand-cyan/30">
                              🛡️ Gán Vai trò
                            </button>
                            <button type="button" (click)="toggleStatus(user)"
                              [disabled]="actionLoading() || (user.isActive && isSelfUser(user.id))"
                              [title]="user.isActive && isSelfUser(user.id) ? 'Không thể tự khóa tài khoản đang đăng nhập' : ''"
                              class="px-2.5 py-1 rounded-lg font-bold text-[11px] transition border disabled:opacity-40 disabled:cursor-not-allowed"
                              [ngClass]="user.isActive
                                ? 'btn-danger-glow'
                                : 'bg-brand-emerald/20 hover:bg-brand-emerald text-brand-emerald hover:text-canvas border-brand-emerald/40'">
                              {{ user.isActive ? 'Khóa' : 'Mở khóa' }}
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  }
                </tbody>
              </table>
            </div>

            <app-pagination
              [totalItems]="users().length"
              [currentPage]="currentPage()"
              [pageSize]="pageSize()"
              (pageChange)="currentPage.set($event)"
              (pageSizeChange)="pageSize.set($event)" />
          }
        </div>
      }

      <!-- Modal Assign Roles -->
      @if (activeUserModal(); as modalUser) {
        <div
          appModalA11y
          class="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-role-title"
          (click)="closeModal()">
          <div
            class="glass-panel rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-white/15"
            (click)="$event.stopPropagation()">
            <div class="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 id="assign-role-title" class="text-base font-black text-white flex items-center gap-2">
                <span>🛡️</span>
                <span>Phân quyền cho người dùng</span>
              </h3>
              <button type="button" (click)="closeModal()" aria-label="Đóng" class="text-slate-400 hover:text-white text-lg font-bold">✕</button>
            </div>

            <div class="p-3 bg-canvas rounded-xl border border-white/10 text-xs space-y-1">
              <p class="text-slate-400">Tài khoản: <strong class="text-white">{{ modalUser.fullName }}</strong></p>
              <p class="text-slate-400">Email: <strong class="text-brand-cyan font-mono">{{ modalUser.email }}</strong></p>
            </div>

            <div class="space-y-3">
              <label class="block text-xs font-bold text-slate-300 uppercase tracking-wider">Chọn các vai trò đảm nhiệm:</label>
              <div class="space-y-2 max-h-56 overflow-y-auto">
                @for (role of availableRoles(); track role.id) {
                  <label class="flex items-center justify-between p-3 rounded-xl bg-canvas border border-white/10 hover:border-brand-cyan/50 cursor-pointer transition"
                    [class.opacity-60]="isOwnSuperAdminRole(modalUser.id, role)">
                    <div>
                      <p class="text-xs font-bold text-white">{{ role.name }}</p>
                      <p class="text-[10px] text-slate-400 font-mono">
                        {{ role.code }}
                        @if (isOwnSuperAdminRole(modalUser.id, role)) {
                          <span class="text-brand-amber ml-1">(Không thể tự gỡ)</span>
                        }
                      </p>
                    </div>
                    <input type="checkbox"
                      [checked]="isRoleSelected(role.id)"
                      [disabled]="isOwnSuperAdminRole(modalUser.id, role)"
                      (change)="toggleRoleSelection(role.id, modalUser.id, role)"
                      class="w-4 h-4 rounded accent-brand-cyan bg-canvas-card border-white/20" />
                  </label>
                }
              </div>
            </div>

            <div class="flex items-center gap-3 pt-2">
              <button type="button" (click)="saveUserRoles()" [disabled]="savingRoles()"
                class="btn-primary-glow flex-1 py-2.5 px-4 rounded-xl font-black text-xs uppercase tracking-wider">
                {{ savingRoles() ? 'Đang lưu...' : 'Lưu Phân quyền' }}
              </button>
              <button type="button" (click)="closeModal()"
                class="btn-glass px-4 py-2.5 rounded-xl text-xs font-bold">
                Đóng
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminUsersComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  readonly auth = inject(AuthService);

  readonly loading = signal(false);
  readonly actionLoading = signal(false);
  readonly savingRoles = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly users = signal<AdminUserItem[]>([]);
  readonly availableRoles = signal<RoleItem[]>([]);
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  searchTerm = '';
  selectedRoleFilter = '';

  readonly activeUserModal = signal<AdminUserItem | null>(null);
  selectedRoleIds = new Set<string>();

  readonly paginatedUsers = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.users().slice(start, start + this.pageSize());
  });

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.activeUserModal()) {
      this.closeModal();
    }
  }

  ngOnInit(): void {
    this.loadUsers();
    this.loadRoles();
  }

  loadUsers(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const params: { search?: string; roleCode?: string } = {};
    if (this.searchTerm.trim()) params.search = this.searchTerm.trim();
    if (this.selectedRoleFilter) params.roleCode = this.selectedRoleFilter;

    this.adminApi.getUsers(params).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.users.set(res.data);
          this.currentPage.set(1);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh sách tài khoản.');
      }
    });
  }

  private loadRoles(): void {
    this.adminApi.getRoles().subscribe({
      next: res => {
        if (res.success && res.data) {
          this.availableRoles.set(res.data);
        }
      },
      error: err => {
        this.toast.error(err?.message || 'Không thể tải danh sách vai trò phân quyền.');
      }
    });
  }

  isSelfUser(userId: string): boolean {
    return this.auth.currentUser()?.userId === userId;
  }

  isOwnSuperAdminRole(userId: string, role: RoleItem): boolean {
    return this.isSelfUser(userId) && role.code === 'SUPER_ADMIN';
  }

  async toggleStatus(user: AdminUserItem): Promise<void> {
    if (this.actionLoading()) return;
    if (user.isActive && this.isSelfUser(user.id)) {
      this.toast.warning('Bạn không thể tự khóa tài khoản đang đăng nhập.');
      return;
    }

    const nextStatus = !user.isActive;
    const actionName = nextStatus ? 'mở khóa' : 'khóa';
    const confirmed = await this.confirmModal.confirm({
      title: nextStatus ? 'Mở Khóa Tài Khoản' : 'Khóa Tài Khoản',
      message: `Bạn có chắc muốn ${actionName} tài khoản ${user.email}?`,
      confirmText: nextStatus ? 'Mở Khóa' : 'Khóa Tài Khoản',
      danger: !nextStatus
    });
    if (!confirmed) return;

    this.actionLoading.set(true);
    this.adminApi.toggleUserStatus(user.id, nextStatus).subscribe({
      next: res => {
        this.actionLoading.set(false);
        if (res.success) {
          this.users.update(list => list.map(u => u.id === user.id ? { ...u, isActive: nextStatus } : u));
          this.toast.success(res.message || 'Cập nhật trạng thái thành công.');
        }
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi cập nhật trạng thái.');
      }
    });
  }

  openRoleModal(user: AdminUserItem): void {
    this.activeUserModal.set(user);
    this.selectedRoleIds = new Set<string>(user.roleIds);
  }

  closeModal(): void {
    this.activeUserModal.set(null);
  }

  isRoleSelected(roleId: string): boolean {
    return this.selectedRoleIds.has(roleId);
  }

  toggleRoleSelection(roleId: string, userId?: string, role?: RoleItem): void {
    if (userId && role && this.isOwnSuperAdminRole(userId, role) && this.selectedRoleIds.has(roleId)) {
      this.toast.warning('Không thể tự gỡ quyền SUPER_ADMIN khỏi chính tài khoản của bạn.');
      return;
    }
    if (this.selectedRoleIds.has(roleId)) {
      this.selectedRoleIds.delete(roleId);
    } else {
      this.selectedRoleIds.add(roleId);
    }
  }

  saveUserRoles(): void {
    const user = this.activeUserModal();
    if (!user) return;

    this.savingRoles.set(true);
    const roleIds = Array.from(this.selectedRoleIds);

    this.adminApi.assignUserRoles(user.id, roleIds).subscribe({
      next: res => {
        this.savingRoles.set(false);
        if (res.success) {
          this.closeModal();
          this.loadUsers();
          this.toast.success('Cập nhật phân quyền tài khoản thành công!');
        }
      },
      error: err => {
        this.savingRoles.set(false);
        this.toast.error(err?.message || 'Lỗi khi cập nhật vai trò.');
      }
    });
  }
}
