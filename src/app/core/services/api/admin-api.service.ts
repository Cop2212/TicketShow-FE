import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from '../api.service';
import { AdminUserItem, ApiResponse, MenuItem, ModulePermissions, RoleItem } from '../../models';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly api = inject(ApiService);

  getDashboardStats<T = unknown>(): Observable<ApiResponse<T>> {
    return this.api.get<T>('admin/dashboard-stats');
  }

  getUsers(params?: { search?: string; roleCode?: string }): Observable<ApiResponse<AdminUserItem[]>> {
    return this.api.get<AdminUserItem[]>('admin/users', params);
  }

  toggleUserStatus(userId: string, isActive: boolean): Observable<ApiResponse<boolean>> {
    return this.api.put<boolean>(`admin/users/${userId}/status`, { isActive });
  }

  assignUserRoles(userId: string, roleIds: string[]): Observable<ApiResponse<boolean>> {
    return this.api.put<boolean>(`admin/users/${userId}/roles`, { roleIds });
  }

  getRoles(): Observable<ApiResponse<RoleItem[]>> {
    return this.api.get<RoleItem[]>('admin/roles');
  }

  createRole(body: { code: string; name: string; description?: string }): Observable<ApiResponse<RoleItem>> {
    return this.api.post<RoleItem>('admin/roles', body);
  }

  updateRole(id: string, body: { name: string; description?: string }): Observable<ApiResponse<RoleItem>> {
    return this.api.put<RoleItem>(`admin/roles/${id}`, body);
  }

  getPermissions(): Observable<ApiResponse<ModulePermissions[]>> {
    return this.api.get<ModulePermissions[]>('admin/permissions');
  }

  getRolePermissions(roleId: string): Observable<ApiResponse<string[]>> {
    return this.api.get<string[]>(`admin/roles/${roleId}/permissions`);
  }

  updateRolePermissions(roleId: string, permissionIds: string[]): Observable<ApiResponse<boolean>> {
    return this.api.put<boolean>(`admin/roles/${roleId}/permissions`, { permissionIds });
  }

  getMenus(): Observable<ApiResponse<MenuItem[]>> {
    return this.api.get<MenuItem[]>('admin/menus');
  }

  createMenu(body: unknown): Observable<ApiResponse<MenuItem>> {
    return this.api.post<MenuItem>('admin/menus', body);
  }

  updateMenu(id: string, body: unknown): Observable<ApiResponse<MenuItem>> {
    return this.api.put<MenuItem>(`admin/menus/${id}`, body);
  }

  getRoleMenus(roleId: string): Observable<ApiResponse<string[]>> {
    return this.api.get<string[]>(`admin/roles/${roleId}/menus`);
  }

  updateRoleMenus(roleId: string, menuIds: string[]): Observable<ApiResponse<boolean>> {
    return this.api.put<boolean>(`admin/roles/${roleId}/menus`, { menuIds });
  }
}
