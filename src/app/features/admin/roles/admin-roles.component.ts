import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { AdminApiService } from '../../../core/services/api/admin-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { NavigationService } from '../../../core/services/navigation.service';
import { MenuItem, ModulePermissions, RoleItem } from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';

@Component({
  selector: 'app-admin-roles',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, LoadingStateComponent, ErrorStateComponent],
  template: `
    <div class="space-y-6 pb-12 animate-fade-in">
      <!-- Header -->
      <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span class="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-black bg-brand-cyan/10 text-brand-cyan border border-brand-cyan/30 uppercase tracking-wider mb-1">
            🛡️ KIỂM SOÁT TRUY CẬP RBAC
          </span>
          <h2 class="text-2xl sm:text-3xl font-black text-white tracking-tight">Quản lý Vai trò & Ma trận Phân quyền</h2>
          <p class="text-xs text-slate-400">Định nghĩa vai trò, phân quyền theo từng hành động và phân quyền menu hiển thị</p>
        </div>

        <button type="button" (click)="loadAllData()" [disabled]="loading()"
          class="btn-glass px-4 py-2 text-xs font-bold rounded-xl flex items-center gap-2">
          <span>🔄</span>
          <span>{{ loading() ? 'Đang tải...' : 'Làm mới' }}</span>
        </button>
      </div>

      @if (errorMessage()) {
        <app-error-state
          title="Không thể tải cấu hình phân quyền"
          [message]="errorMessage()!"
          (retry)="loadAllData()" />
      } @else {
        <!-- Main Layout: 4 cols Left (Roles) - 8 cols Right (Matrix) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Left: Roles List & Add Role Form (4 cols) -->
          <div class="lg:col-span-4 space-y-6">
            <!-- Roles List -->
            <div class="p-6 glass-card rounded-3xl space-y-4 shadow-2xl">
              <h3 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
                <span>🛡️</span>
                <span>Danh mục Vai trò</span>
              </h3>

              @if (loading() && roles().length === 0) {
                <app-loading-state message="Đang tải danh sách vai trò..." />
              } @else {
                <div class="space-y-2.5">
                  @for (role of roles(); track role.id) {
                    <button
                      type="button"
                      (click)="selectRole(role)"
                      class="w-full text-left p-4 rounded-2xl border transition cursor-pointer"
                      [ngClass]="selectedRole()?.id === role.id
                        ? 'bg-brand-cyan/15 border-brand-cyan shadow-glow-cyan'
                        : 'bg-canvas border-white/10 hover:border-white/25'">
                      <div class="flex items-center justify-between mb-1">
                        <span class="text-xs font-extrabold text-white">{{ role.name }}</span>
                        @if (role.isSystem) {
                          <span class="px-2 py-0.5 rounded text-[9px] font-bold bg-brand-amber/15 text-brand-amber border border-brand-amber/30">HỆ THỐNG</span>
                        }
                      </div>
                      <div class="text-[11px] text-brand-cyan font-mono">{{ role.code }}</div>
                      <p class="text-[11px] text-slate-400 mt-1 line-clamp-2">{{ role.description || 'Chưa có mô tả' }}</p>
                      <div class="flex items-center gap-3 mt-3 pt-2 border-t border-white/10 text-[10px] text-slate-400">
                        <span>👥 {{ role.userCount }} tài khoản</span>
                        <span>•</span>
                        <span>🔑 {{ role.permissionCount }} quyền</span>
                      </div>
                    </button>
                  }
                </div>
              }
            </div>

            <!-- Add Custom Role -->
            <div class="p-6 glass-card rounded-3xl space-y-4 shadow-2xl">
              <h3 class="text-sm font-black text-white flex items-center gap-2 uppercase tracking-wider">
                <span>➕</span>
                <span>Tạo Vai trò Mới</span>
              </h3>

              <form [formGroup]="roleForm" (ngSubmit)="onCreateRole()" class="space-y-3 text-xs">
                <div>
                  <label for="role-code-input" class="block text-slate-300 font-semibold mb-1">Mã vai trò (Code) *</label>
                  <input
                    id="role-code-input"
                    type="text"
                    formControlName="code"
                    (input)="onCodeInput($event)"
                    placeholder="VD: AUDITOR, SUPPORT..."
                    class="input-glow w-full px-3.5 py-2 rounded-xl font-mono uppercase" />
                  @if (roleForm.controls.code.touched && roleForm.controls.code.invalid) {
                    <p class="text-[11px] text-brand-coral mt-1">
                      Chỉ gồm chữ in hoa, số và dấu gạch dưới (VD: AUDITOR_FINANCE).
                    </p>
                  }
                </div>
                <div>
                  <label for="role-name-input" class="block text-slate-300 font-semibold mb-1">Tên hiển thị *</label>
                  <input id="role-name-input" type="text" formControlName="name" placeholder="VD: Kiểm toán viên tài chính"
                    class="input-glow w-full px-3.5 py-2 rounded-xl" />
                  @if (roleForm.controls.name.touched && roleForm.controls.name.invalid) {
                    <p class="text-[11px] text-brand-coral mt-1">Vui lòng nhập tên hiển thị của vai trò.</p>
                  }
                </div>
                <div>
                  <label for="role-desc-input" class="block text-slate-300 font-semibold mb-1">Mô tả nhiệm vụ</label>
                  <textarea id="role-desc-input" rows="2" formControlName="description" placeholder="Ghi chú trách nhiệm vai trò..."
                    class="input-glow w-full px-3.5 py-2 rounded-xl"></textarea>
                </div>

                <button type="submit" [disabled]="creatingRole()"
                  class="btn-primary-glow w-full py-2.5 px-4 rounded-xl text-xs font-black uppercase tracking-wider">
                  {{ creatingRole() ? 'Đang tạo...' : '+ Thêm Vai trò' }}
                </button>
              </form>
            </div>
          </div>

          <!-- Right: Matrix Config (8 cols) -->
          <div class="lg:col-span-8 space-y-6">
            @if (selectedRole(); as role) {
              <div class="p-6 glass-card rounded-3xl space-y-6 shadow-2xl">
                <!-- Selected Role Info & Tabs -->
                <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/10">
                  <div>
                    <div class="flex items-center gap-2 flex-wrap">
                      <span class="text-xs text-slate-400">Đang cấu hình:</span>
                      <h3 class="text-lg font-black text-white">{{ role.name }}</h3>
                      <span class="text-xs text-brand-cyan font-mono">({{ role.code }})</span>
                    </div>
                    <p class="text-xs text-slate-400 mt-0.5">{{ role.description }}</p>
                  </div>

                  <!-- Tabs -->
                  <div class="flex p-1 bg-canvas rounded-xl border border-white/10">
                    <button type="button" (click)="activeTab = 'permissions'"
                      class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition"
                      [ngClass]="activeTab === 'permissions' ? 'bg-brand-cyan text-canvas font-black' : 'text-slate-400 hover:text-white'">
                      🔑 Ma trận Quyền
                    </button>
                    <button type="button" (click)="activeTab = 'menus'"
                      class="px-3.5 py-1.5 rounded-lg text-xs font-bold transition"
                      [ngClass]="activeTab === 'menus' ? 'bg-brand-cyan text-canvas font-black' : 'text-slate-400 hover:text-white'">
                      📑 Phân quyền Menu
                    </button>
                  </div>
                </div>

                @if (matrixLoading()) {
                  <app-loading-state message="Đang nạp ma trận quyền của vai trò..." />
                } @else {
                  <!-- TAB 1: PERMISSION MATRIX -->
                  @if (activeTab === 'permissions') {
                    <div class="space-y-6">
                      <div class="flex flex-wrap items-center justify-between gap-3">
                        <p class="text-xs text-slate-400">
                          Tích chọn các quyền mà vai trò <strong class="text-white">{{ role.name }}</strong> được phép thực hiện:
                        </p>
                        <button type="button" (click)="savePermissions()" [disabled]="saving()"
                          class="btn-primary-glow px-5 py-2 rounded-xl font-black text-xs uppercase tracking-wider">
                          {{ saving() ? 'Đang lưu...' : '💾 Lưu Ma trận Quyền' }}
                        </button>
                      </div>

                      <!-- Modules Grouping -->
                      <div class="space-y-4">
                        @for (mod of modulePermissions(); track mod.module) {
                          <div class="p-4 bg-canvas rounded-2xl border border-white/10 space-y-3">
                            <div class="flex items-center justify-between pb-2 border-b border-white/10">
                              <span class="text-xs font-black text-brand-cyan uppercase tracking-wider">
                                Phân hệ {{ mod.module }}
                              </span>
                              <button type="button" (click)="toggleAllInModule(mod)"
                                class="text-[11px] font-semibold text-slate-400 hover:text-white transition">
                                Tất cả / Bỏ chọn
                              </button>
                            </div>

                            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              @for (p of mod.permissions; track p.id) {
                                <label class="flex items-start gap-3 p-2.5 rounded-xl bg-canvas-card/60 border border-white/10 hover:border-brand-cyan/40 cursor-pointer transition">
                                  <input type="checkbox" [checked]="isPermissionAssigned(p.id)" (change)="togglePermission(p.id)"
                                    class="mt-0.5 w-4 h-4 rounded accent-brand-cyan bg-canvas border-white/20" />
                                  <div class="flex-1">
                                    <p class="text-xs font-bold text-white">{{ p.name }}</p>
                                    <p class="text-[10px] text-slate-400 font-mono">{{ p.code }}</p>
                                  </div>
                                </label>
                              }
                            </div>
                          </div>
                        }
                      </div>
                    </div>
                  }

                  <!-- TAB 2: MENU ASSIGNMENT -->
                  @if (activeTab === 'menus') {
                    <div class="space-y-6">
                      <div class="flex flex-wrap items-center justify-between gap-3">
                        <p class="text-xs text-slate-400">
                          Tích chọn các mục Menu hiển thị trên thanh Sidebar cho vai trò <strong class="text-white">{{ role.name }}</strong>:
                        </p>
                        <button type="button" (click)="saveRoleMenus()" [disabled]="saving()"
                          class="btn-primary-glow px-5 py-2 rounded-xl font-black text-xs uppercase tracking-wider">
                          {{ saving() ? 'Đang lưu...' : '💾 Lưu Menu Vai trò' }}
                        </button>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        @for (menu of allMenus(); track menu.id) {
                          <label class="flex items-center gap-3 p-3.5 rounded-2xl bg-canvas border border-white/10 hover:border-brand-cyan/50 cursor-pointer transition">
                            <input type="checkbox" [checked]="isMenuAssigned(menu.id)" (change)="toggleMenu(menu.id)"
                              class="w-4 h-4 rounded accent-brand-cyan bg-canvas-card border-white/20" />
                            <span class="text-lg">{{ menu.icon }}</span>
                            <div class="flex-1">
                              <p class="text-xs font-bold text-white">{{ menu.title }}</p>
                              <p class="text-[10px] text-slate-400 font-mono">{{ menu.routePath }}</p>
                            </div>
                          </label>
                        }
                      </div>
                    </div>
                  }
                }
              </div>
            } @else {
              <div class="p-16 glass-card rounded-3xl text-center text-slate-400 text-xs">
                Vui lòng chọn một Vai trò ở cột bên trái để cấu hình Ma trận Phân quyền & Menu.
              </div>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class AdminRolesComponent implements OnInit {
  private readonly adminApi = inject(AdminApiService);
  private readonly auth = inject(AuthService);
  private readonly navService = inject(NavigationService);
  private readonly toast = inject(ToastService);
  private readonly fb = inject(FormBuilder);

  readonly loading = signal(false);
  readonly matrixLoading = signal(false);
  readonly creatingRole = signal(false);
  readonly saving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly roles = signal<RoleItem[]>([]);
  readonly selectedRole = signal<RoleItem | null>(null);
  readonly modulePermissions = signal<ModulePermissions[]>([]);
  readonly allMenus = signal<MenuItem[]>([]);

  activeTab: 'permissions' | 'menus' = 'permissions';

  assignedPermissionIds = new Set<string>();
  assignedMenuIds = new Set<string>();
  private roleRequestSeq = 0;

  readonly roleForm = this.fb.group({
    code: ['', [Validators.required, Validators.pattern(/^[A-Z0-9_]+$/)]],
    name: ['', [Validators.required]],
    description: ['']
  });

  ngOnInit(): void {
    this.loadAllData();
  }

  onCodeInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const upper = input.value.toUpperCase().replace(/[^A-Z0-9_]/g, '');
    if (upper !== input.value) {
      this.roleForm.controls.code.setValue(upper, { emitEvent: false });
    }
  }

  loadAllData(): void {
    this.loading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      roles: this.adminApi.getRoles(),
      permissions: this.adminApi.getPermissions(),
      menus: this.adminApi.getMenus()
    }).subscribe({
      next: ({ roles, permissions, menus }) => {
        this.loading.set(false);
        if (roles.success && roles.data) {
          this.roles.set(roles.data);
          const current = this.selectedRole();
          if (roles.data.length > 0 && !current) {
            this.selectRole(roles.data[0]);
          } else if (current) {
            const refreshed = roles.data.find(r => r.id === current.id);
            if (refreshed) this.selectedRole.set(refreshed);
          }
        }
        if (permissions.success && permissions.data) {
          this.modulePermissions.set(permissions.data);
        }
        if (menus.success && menus.data) {
          this.allMenus.set(menus.data);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh sách vai trò và phân quyền.');
      }
    });
  }

  selectRole(role: RoleItem): void {
    const seq = ++this.roleRequestSeq;
    this.selectedRole.set(role);
    this.matrixLoading.set(true);

    forkJoin({
      perms: this.adminApi.getRolePermissions(role.id),
      menus: this.adminApi.getRoleMenus(role.id)
    }).subscribe({
      next: ({ perms, menus }) => {
        if (seq !== this.roleRequestSeq) return;
        this.matrixLoading.set(false);
        this.assignedPermissionIds = new Set<string>(perms.success && perms.data ? perms.data : []);
        this.assignedMenuIds = new Set<string>(menus.success && menus.data ? menus.data : []);
      },
      error: () => {
        if (seq !== this.roleRequestSeq) return;
        this.matrixLoading.set(false);
        this.toast.error('Không thể tải ma trận quyền của vai trò này.');
      }
    });
  }

  isPermissionAssigned(pId: string): boolean {
    return this.assignedPermissionIds.has(pId);
  }

  togglePermission(pId: string): void {
    if (this.assignedPermissionIds.has(pId)) {
      this.assignedPermissionIds.delete(pId);
    } else {
      this.assignedPermissionIds.add(pId);
    }
  }

  toggleAllInModule(mod: ModulePermissions): void {
    const allIds = mod.permissions.map(p => p.id);
    const allChecked = allIds.every(id => this.assignedPermissionIds.has(id));
    if (allChecked) {
      allIds.forEach(id => this.assignedPermissionIds.delete(id));
    } else {
      allIds.forEach(id => this.assignedPermissionIds.add(id));
    }
  }

  savePermissions(): void {
    const role = this.selectedRole();
    if (!role) return;

    this.saving.set(true);
    const permissionIds = Array.from(this.assignedPermissionIds);

    this.adminApi.updateRolePermissions(role.id, permissionIds).subscribe({
      next: res => {
        this.saving.set(false);
        if (res.success) {
          this.toast.success('Lưu Ma trận Phân quyền thành công!');
          this.loadAllData();
        }
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(err?.message || 'Lỗi khi lưu phân quyền.');
      }
    });
  }

  isMenuAssigned(menuId: string): boolean {
    return this.assignedMenuIds.has(menuId);
  }

  toggleMenu(menuId: string): void {
    if (this.assignedMenuIds.has(menuId)) {
      this.assignedMenuIds.delete(menuId);
    } else {
      this.assignedMenuIds.add(menuId);
    }
  }

  saveRoleMenus(): void {
    const role = this.selectedRole();
    if (!role) return;

    this.saving.set(true);
    const menuIds = Array.from(this.assignedMenuIds);

    this.adminApi.updateRoleMenus(role.id, menuIds).subscribe({
      next: res => {
        this.saving.set(false);
        if (res.success) {
          this.toast.success('Lưu cấu hình Menu hiển thị cho vai trò thành công!');
          this.navService.loadNavigation(this.auth.userRole(), true);
          this.loadAllData();
        }
      },
      error: err => {
        this.saving.set(false);
        this.toast.error(err?.message || 'Lỗi khi lưu menu.');
      }
    });
  }

  onCreateRole(): void {
    this.roleForm.markAllAsTouched();
    if (this.roleForm.invalid) return;

    this.creatingRole.set(true);
    const val = this.roleForm.getRawValue();

    this.adminApi.createRole({
      code: (val.code ?? '').trim().toUpperCase(),
      name: (val.name ?? '').trim(),
      description: val.description?.trim()
    }).subscribe({
      next: res => {
        this.creatingRole.set(false);
        if (res.success && res.data) {
          this.roleForm.reset();
          this.loadAllData();
          this.toast.success(`Tạo vai trò ${res.data.name} thành công!`);
        }
      },
      error: err => {
        this.creatingRole.set(false);
        this.toast.error(err?.message || 'Lỗi khi tạo vai trò.');
      }
    });
  }
}
