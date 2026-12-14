import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AdminApiService } from '../../../core/services/api/admin-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { MenuItem } from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { NavigationService } from '../../../core/services/navigation.service';

@Component({
  selector: 'app-admin-menus',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, StatusBadgeComponent, LoadingStateComponent, ErrorStateComponent],
  template: `
    <div class="space-y-6 pb-12 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 uppercase tracking-wider mb-1">
            📑 ĐIỀU HƯỚNG HỆ THỐNG
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-white tracking-tight">Quản lý Cây Menu Hệ Thống</h2>
          <p class="text-xs text-slate-400">Định nghĩa các mục Menu hiển thị trên thanh Sidebar và ánh xạ mã quyền bảo vệ</p>
        </div>

        <button type="button" (click)="loadMenus()" [disabled]="loading()"
          class="btn-glass px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2">
          <span>🔄</span>
          <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
        </button>
      </div>

      @if (errorMessage()) {
        <app-error-state
          title="Không thể tải danh mục menu"
          [message]="errorMessage()!"
          (retry)="loadMenus()" />
      } @else {
        <!-- Grid: 7 cols Menu Table - 5 cols Form -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left: Menu List Table (7 cols) -->
          <div class="lg:col-span-7 glass-card rounded-3xl shadow-2xl overflow-hidden">
            <div class="flex items-center justify-between px-6 py-4 border-b border-white/10">
              <h3 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
                <span>📑</span>
                <span>Danh mục Menu Hiện Có</span>
              </h3>
              <span class="text-xs text-brand-cyan font-mono font-bold">{{ menus().length }} mục</span>
            </div>

            @if (loading()) {
              <app-loading-state message="Đang tải danh mục menu..." />
            } @else {
              <div class="overflow-x-auto">
                <table class="w-full text-left text-xs">
                  <thead class="text-slate-400 uppercase text-[10px] tracking-wider border-b border-white/10 bg-canvas-card">
                    <tr>
                      <th class="py-3 px-3 w-12 text-center">STT</th>
                      <th class="py-3 px-4">Tên Menu & Icon</th>
                      <th class="py-3 px-4">Đường dẫn Router</th>
                      <th class="py-3 px-4">Mã quyền bảo vệ</th>
                      <th class="py-3 px-4 text-center">Trạng thái</th>
                      <th class="py-3 px-4 text-right">Sửa</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-white/5 text-slate-300">
                    @if (menus().length === 0) {
                      <tr>
                        <td colspan="6" class="py-12 text-center text-slate-400">
                          Chưa có mục menu nào trong hệ thống.
                        </td>
                      </tr>
                    } @else {
                      @for (menu of menus(); track menu.id) {
                        <tr class="hover:bg-white/[0.03] transition"
                          [ngClass]="{ 'bg-brand-cyan/5': editingMenuId === menu.id }">
                          <td class="py-3 px-3 text-center font-mono font-bold text-slate-400">
                            {{ menu.sortOrder }}
                          </td>
                          <td class="py-3 px-4 font-bold text-white">
                            <div class="flex items-center gap-2">
                              <span class="text-base">{{ menu.icon }}</span>
                              <span>{{ menu.title }}</span>
                            </div>
                          </td>
                          <td class="py-3 px-4 font-mono text-brand-cyan">
                            {{ menu.routePath }}
                          </td>
                          <td class="py-3 px-4 font-mono text-[11px] text-slate-400">
                            {{ menu.permissionCode || 'Công khai' }}
                          </td>
                          <td class="py-3 px-4 text-center whitespace-nowrap">
                            <app-status-badge
                              [label]="menu.isActive ? 'BẬT' : 'TẮT'"
                              [tone]="menu.isActive ? 'emerald' : 'slate'" />
                          </td>
                          <td class="py-3 px-4 text-right whitespace-nowrap">
                            <button type="button" (click)="onEditMenu(menu)"
                              class="btn-glass px-2.5 py-1 rounded-lg text-brand-cyan hover:text-white transition font-bold text-[11px]">
                              ✏️ Sửa
                            </button>
                          </td>
                        </tr>
                      }
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>

          <!-- Right: Add / Edit Form (5 cols) -->
          <div class="lg:col-span-5 p-6 glass-card rounded-3xl space-y-4 shadow-2xl">
            <div class="flex items-center justify-between pb-3 border-b border-white/10">
              <h3 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
                <span>{{ editingMenuId ? '✏️' : '➕' }}</span>
                <span>{{ editingMenuId ? 'Cập Nhật Mục Menu' : 'Thêm Mục Menu Mới' }}</span>
              </h3>
              @if (editingMenuId) {
                <button type="button" (click)="resetForm()" class="text-xs font-bold text-brand-cyan hover:text-white transition">
                  + Tạo mới
                </button>
              }
            </div>

            <form [formGroup]="menuForm" (ngSubmit)="onSubmit()" class="space-y-4 text-xs">
              <div>
                <label for="menu-title-input" class="block text-slate-300 font-semibold mb-1">Tên Menu hiển thị *</label>
                <input id="menu-title-input" type="text" formControlName="title" placeholder="VD: Báo cáo Doanh thu"
                  class="input-glow w-full px-3.5 py-2.5 rounded-xl" />
                @if (menuForm.controls.title.touched && menuForm.controls.title.invalid) {
                  <p class="text-[11px] text-brand-coral mt-1">Vui lòng nhập tên menu hiển thị.</p>
                }
              </div>

              <div class="grid grid-cols-3 gap-3">
                <div class="col-span-2">
                  <label for="menu-route-input" class="block text-slate-300 font-semibold mb-1">Đường dẫn Route *</label>
                  <input id="menu-route-input" type="text" formControlName="routePath" placeholder="VD: /admin/reports"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                  @if (menuForm.controls.routePath.touched && menuForm.controls.routePath.invalid) {
                    <p class="text-[11px] text-brand-coral mt-1">Vui lòng nhập đường dẫn router.</p>
                  }
                </div>
                <div>
                  <label for="menu-icon-input" class="block text-slate-300 font-semibold mb-1">Biểu tượng</label>
                  <input id="menu-icon-input" type="text" formControlName="icon" placeholder="📊"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl text-center text-sm" />
                </div>
              </div>

              <div class="grid grid-cols-2 gap-3">
                <div>
                  <label for="menu-sort-input" class="block text-slate-300 font-semibold mb-1">Thứ tự sắp xếp *</label>
                  <input id="menu-sort-input" type="number" formControlName="sortOrder"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                </div>
                <div>
                  <label for="menu-perm-input" class="block text-slate-300 font-semibold mb-1">Mã quyền bảo vệ</label>
                  <input id="menu-perm-input" type="text" formControlName="permissionCode" placeholder="VD: events.view"
                    class="input-glow w-full px-3.5 py-2.5 rounded-xl font-mono" />
                </div>
              </div>

              <div class="pt-1">
                <label class="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" formControlName="isActive"
                    class="w-4 h-4 rounded accent-brand-cyan bg-canvas border-white/20" />
                  <span class="text-slate-300 font-semibold">Kích hoạt hiển thị mục menu này</span>
                </label>
              </div>

              <div class="flex items-center gap-3 pt-2">
                <button type="submit" [disabled]="saving()"
                  class="btn-primary-glow flex-1 py-3 px-4 rounded-xl text-xs font-black uppercase tracking-wider">
                  {{ saving() ? 'Đang lưu...' : (editingMenuId ? 'Lưu Thay Đổi' : '+ Thêm Menu') }}
                </button>
                @if (editingMenuId) {
                  <button type="button" (click)="resetForm()"
                    class="btn-glass px-4 py-3 rounded-xl text-xs font-bold">
                    Hủy
                  </button>
                }
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminMenusComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);
  private readonly navService = inject(NavigationService);
  private readonly auth = inject(AuthService);

  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly menus = signal<MenuItem[]>([]);

  editingMenuId: string | null = null;

  readonly menuForm = this.fb.group({
    title: ['', [Validators.required]],
    routePath: ['', [Validators.required]],
    icon: ['📑'],
    sortOrder: [1, [Validators.required]],
    permissionCode: [''],
    isActive: [true]
  });

  ngOnInit(): void {
    this.loadMenus();
  }

  loadMenus(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    this.adminApi.getMenus().subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.menus.set(res.data);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh mục menu.');
      }
    });
  }

  onEditMenu(menu: MenuItem): void {
    this.editingMenuId = menu.id;
    this.menuForm.patchValue({
      title: menu.title,
      routePath: menu.routePath,
      icon: menu.icon,
      sortOrder: menu.sortOrder,
      permissionCode: menu.permissionCode || '',
      isActive: menu.isActive
    });
  }

  resetForm(): void {
    this.editingMenuId = null;
    this.menuForm.reset({
      title: '',
      routePath: '',
      icon: '📑',
      sortOrder: this.menus().length + 1,
      permissionCode: '',
      isActive: true
    });
  }

  onSubmit(): void {
    this.menuForm.markAllAsTouched();
    if (this.menuForm.invalid) return;

    this.saving.set(true);
    const val = this.menuForm.getRawValue();

    if (this.editingMenuId) {
      this.adminApi.updateMenu(this.editingMenuId, {
        title: val.title?.trim(),
        routePath: val.routePath?.trim(),
        icon: val.icon?.trim() || '📑',
        sortOrder: Number(val.sortOrder),
        permissionCode: val.permissionCode?.trim() || null,
        isActive: !!val.isActive
      }).subscribe({
        next: res => {
          this.saving.set(false);
          if (res.success) {
            this.resetForm();
            this.loadMenus();
            this.navService.loadNavigation(this.auth.userRole(), true);
            this.toast.success('Cập nhật menu thành công!');
          }
        },
        error: err => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Lỗi khi cập nhật menu.');
        }
      });
    } else {
      this.adminApi.createMenu({
        title: val.title?.trim(),
        routePath: val.routePath?.trim(),
        icon: val.icon?.trim() || '📑',
        parentId: null,
        sortOrder: Number(val.sortOrder),
        permissionCode: val.permissionCode?.trim() || null,
        isActive: !!val.isActive
      }).subscribe({
        next: res => {
          this.saving.set(false);
          if (res.success) {
            this.resetForm();
            this.loadMenus();
            this.navService.loadNavigation(this.auth.userRole(), true);
            this.toast.success('Thêm menu mới thành công!');
          }
        },
        error: err => {
          this.saving.set(false);
          this.toast.error(err?.message || 'Lỗi khi tạo menu.');
        }
      });
    }
  }
}
