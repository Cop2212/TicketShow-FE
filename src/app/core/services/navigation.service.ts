import { Injectable, inject, signal } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { ApiService } from './api.service';
import { UserRole } from '../models';

export interface UserNavMenuItem {
  id: string;
  title: string;
  routePath: string;
  icon: string;
  sortOrder: number;
  permissionCode?: string;
}

export interface UserNavigationResponse {
  fullName: string;
  email: string;
  roles: string[];
  permissions: string[];
  menus: UserNavMenuItem[];
}

@Injectable({
  providedIn: 'root'
})
export class NavigationService {
  private readonly api = inject(ApiService);

  private loaded = false;
  private inFlight$: Observable<boolean> | null = null;

  readonly menus = signal<UserNavMenuItem[]>([]);
  readonly permissions = signal<string[]>([]);
  readonly userRoles = signal<string[]>([]);
  readonly loading = signal(false);

  ensureLoaded(fallbackRole?: UserRole | null): Observable<boolean> {
    if (this.loaded) {
      return of(true);
    }

    if (this.inFlight$) {
      return this.inFlight$;
    }

    this.loading.set(true);
    this.inFlight$ = this.api.get<UserNavigationResponse>('admin/navigation').pipe(
      map(res => {
        this.loading.set(false);
        this.inFlight$ = null;
        if (res.success && res.data) {
          this.menus.set(res.data.menus);
          this.permissions.set(res.data.permissions);
          this.userRoles.set(res.data.roles);
          this.loaded = true;
          return true;
        }
        this.menus.set(this.buildRoleFallbackMenus(fallbackRole));
        return false;
      }),
      catchError(() => {
        this.loading.set(false);
        this.inFlight$ = null;
        this.menus.set(this.buildRoleFallbackMenus(fallbackRole));
        return of(false);
      }),
      shareReplay(1)
    );

    return this.inFlight$;
  }

  loadNavigation(fallbackRole?: UserRole | null, forceRefresh = false): void {
    if (forceRefresh) {
      this.loaded = false;
      this.inFlight$ = null;
    }
    this.ensureLoaded(fallbackRole).subscribe();
  }

  clearNavigation(): void {
    this.loaded = false;
    this.inFlight$ = null;
    this.menus.set([]);
    this.permissions.set([]);
    this.userRoles.set([]);
  }

  hasPermission(code: string): boolean {
    const roles = this.userRoles();
    if (roles.includes('SUPER_ADMIN') || roles.includes('ADMIN')) {
      return true;
    }
    return this.permissions().includes(code);
  }

  private buildRoleFallbackMenus(role?: UserRole | null): UserNavMenuItem[] {
    switch (role) {
      case UserRole.Staff:
        return [{ id: 'staff-1', title: 'Cổng soát vé QR', routePath: '/admin/scanner', icon: '📷', sortOrder: 1 }];
      case UserRole.VenueOwner:
        return [
          { id: 'vo-1', title: 'Tổng quan', routePath: '/admin', icon: '📊', sortOrder: 1 },
          { id: 'vo-2', title: 'Địa điểm Tổ chức', routePath: '/admin/venues', icon: '🏛️', sortOrder: 2 },
          { id: 'vo-3', title: 'Lịch đặt Địa điểm', routePath: '/admin/venue-bookings', icon: '📅', sortOrder: 3 }
        ];
      case UserRole.Organizer:
        return [
          { id: 'org-1', title: 'Tổng quan', routePath: '/admin', icon: '📊', sortOrder: 1 },
          { id: 'org-2', title: 'Quản lý Show diễn', routePath: '/admin/events', icon: '🎪', sortOrder: 2 },
          { id: 'org-3', title: 'Tạo Show diễn mới', routePath: '/admin/events/create', icon: '➕', sortOrder: 3 },
          { id: 'org-4', title: 'Địa điểm Tổ chức', routePath: '/admin/venues', icon: '🏛️', sortOrder: 4 },
          { id: 'org-5', title: 'Lịch đặt Địa điểm', routePath: '/admin/venue-bookings', icon: '📅', sortOrder: 5 },
          { id: 'org-6', title: 'Đơn đặt vé', routePath: '/admin/orders', icon: '💳', sortOrder: 6 },
          { id: 'org-7', title: 'Cổng soát vé QR', routePath: '/admin/scanner', icon: '📷', sortOrder: 7 }
        ];
      case UserRole.Admin:
        return [
          { id: '1', title: 'Tổng quan', routePath: '/admin', icon: '📊', sortOrder: 1 },
          { id: '2', title: 'Quản lý Show diễn', routePath: '/admin/events', icon: '🎪', sortOrder: 2 },
          { id: '3', title: 'Tạo Show mới', routePath: '/admin/events/create', icon: '➕', sortOrder: 3 },
          { id: '4', title: 'Địa điểm Tổ chức', routePath: '/admin/venues', icon: '🏛️', sortOrder: 4 },
          { id: '5', title: 'Lịch đặt Địa điểm', routePath: '/admin/venue-bookings', icon: '📅', sortOrder: 5 },
          { id: '6', title: 'Đơn đặt vé', routePath: '/admin/orders', icon: '💳', sortOrder: 6 },
          { id: '7', title: 'Cổng soát vé QR', routePath: '/admin/scanner', icon: '📷', sortOrder: 7 },
          { id: '8', title: 'Quản lý Tài khoản', routePath: '/admin/users', icon: '👥', sortOrder: 8 },
          { id: '9', title: 'Vai trò & Phân quyền', routePath: '/admin/roles', icon: '🛡️', sortOrder: 9 },
          { id: '10', title: 'Cấu hình Menu', routePath: '/admin/menus', icon: '📑', sortOrder: 10 }
        ];
      default:
        return [];
    }
  }
}
