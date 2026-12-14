import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap, throwError } from 'rxjs';
import { ApiService } from './api.service';
import { NavigationService } from './navigation.service';
import { ApiResponse, AuthResult, CurrentUser, UserRole } from '../models';

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phoneNumber?: string;
  role?: UserRole;
}

const TOKEN_KEY = 'ticket_access_token';
const REFRESH_TOKEN_KEY = 'ticket_refresh_token';
const USER_KEY = 'ticket_current_user';

export function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padLength = (4 - (base64.length % 4)) % 4;
    const padded = base64 + '='.repeat(padLength);
    const decoded = atob(padded);
    const parsed: unknown = JSON.parse(decoded);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export function isJwtExpired(token: string, nowMs: number = Date.now()): boolean {
  const payload = decodeJwtPayload(token);
  if (!payload || typeof payload['exp'] !== 'number') {
    return false;
  }
  return payload['exp'] * 1000 <= nowMs;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly navigationService = inject(NavigationService);

  private refreshInFlight$: Observable<string> | null = null;
  private sessionVersion = 0;

  readonly currentUser = signal<CurrentUser | null>(this.loadUserFromStorage());
  readonly isAuthenticated = computed(() => !!this.currentUser());
  readonly userRole = computed(() => this.currentUser()?.role ?? null);
  readonly isAdmin = computed(() => this.currentUser()?.role === UserRole.Admin);
  readonly isStaff = computed(() => this.currentUser()?.role === UserRole.Staff);
  readonly isOrganizer = computed(() => this.currentUser()?.role === UserRole.Organizer);
  readonly isVenueOwner = computed(() => this.currentUser()?.role === UserRole.VenueOwner);
  readonly isManagementUser = computed(() => {
    const r = this.currentUser()?.role;
    return (
      r === UserRole.Admin ||
      r === UserRole.Organizer ||
      r === UserRole.VenueOwner ||
      r === UserRole.Staff ||
      this.navigationService.permissions().length > 0
    );
  });

  login(credentials: LoginRequest): Observable<ApiResponse<AuthResult>> {
    return this.api.post<AuthResult, LoginRequest>('auth/login', credentials).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.setSession(response.data);
        }
      })
    );
  }

  register(data: RegisterRequest): Observable<ApiResponse<AuthResult>> {
    return this.api.post<AuthResult, RegisterRequest>('auth/register', data).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.setSession(response.data);
        }
      })
    );
  }

  refreshAccessToken(): Observable<string> {
    if (this.refreshInFlight$) {
      return this.refreshInFlight$;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      return throwError(() => new Error('Phiên đăng nhập đã hết hạn.'));
    }

    const capturedVersion = this.sessionVersion;
    const currentRefresh$: Observable<string> = this.api
      .post<AuthResult, { refreshToken: string }>('auth/refresh', { refreshToken })
      .pipe(
        map(response => {
          if (capturedVersion !== this.sessionVersion) {
            throw new Error('Phiên đăng nhập đã bị đăng xuất.');
          }
          if (!response.success || !response.data?.accessToken) {
            throw new Error(response.message || 'Không thể làm mới phiên đăng nhập.');
          }
          this.setSession(response.data);
          return response.data.accessToken;
        }),
        finalize(() => {
          if (this.refreshInFlight$ === currentRefresh$) {
            this.refreshInFlight$ = null;
          }
        }),
        shareReplay(1)
      );

    this.refreshInFlight$ = currentRefresh$;
    return currentRefresh$;
  }

  clearSession(): void {
    this.sessionVersion++;
    this.refreshInFlight$ = null;
    this.safeRemoveItem(TOKEN_KEY);
    this.safeRemoveItem(REFRESH_TOKEN_KEY);
    this.safeRemoveItem(USER_KEY);
    this.currentUser.set(null);
    this.navigationService.clearNavigation();
  }

  logout(): void {
    if (this.getToken()) {
      this.api.post<boolean, Record<string, never>>('auth/logout', {}).subscribe({
        error: () => {
          // best-effort server revocation
        }
      });
    }
    this.clearSession();
    this.router.navigate(['/auth/login']);
  }

  getToken(): string | null {
    return this.safeGetItem(TOKEN_KEY);
  }

  getRefreshToken(): string | null {
    return this.safeGetItem(REFRESH_TOKEN_KEY);
  }

  private setSession(authResult: AuthResult): void {
    this.safeSetItem(TOKEN_KEY, authResult.accessToken);
    this.safeSetItem(REFRESH_TOKEN_KEY, authResult.refreshToken);

    const user: CurrentUser = {
      userId: authResult.userId,
      email: authResult.email,
      fullName: authResult.fullName,
      role: authResult.role
    };

    this.safeSetItem(USER_KEY, JSON.stringify(user));
    this.currentUser.set(user);
  }

  private loadUserFromStorage(): CurrentUser | null {
    try {
      const token = this.safeGetItem(TOKEN_KEY);
      const refreshToken = this.safeGetItem(REFRESH_TOKEN_KEY);
      const userJson = this.safeGetItem(USER_KEY);

      if (!userJson || (!token && !refreshToken)) {
        this.safeRemoveItem(TOKEN_KEY);
        this.safeRemoveItem(REFRESH_TOKEN_KEY);
        this.safeRemoveItem(USER_KEY);
        return null;
      }

      if (token && isJwtExpired(token)) {
        if (!refreshToken) {
          this.safeRemoveItem(TOKEN_KEY);
          this.safeRemoveItem(REFRESH_TOKEN_KEY);
          this.safeRemoveItem(USER_KEY);
          return null;
        }
        // Giữ lại REFRESH_TOKEN_KEY và USER_KEY để errorInterceptor tự gia hạn ngầm khi gặp 401
        this.safeRemoveItem(TOKEN_KEY);
      }

      const parsed: unknown = JSON.parse(userJson);
      if (parsed && typeof parsed === 'object' && 'userId' in parsed && 'email' in parsed && 'fullName' in parsed && 'role' in parsed) {
        return parsed as CurrentUser;
      }
      return null;
    } catch {
      return null;
    }
  }

  private safeGetItem(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  private safeSetItem(key: string, value: string): void {
    try {
      localStorage.setItem(key, value);
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }

  private safeRemoveItem(key: string): void {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore storage errors
    }
  }
}
