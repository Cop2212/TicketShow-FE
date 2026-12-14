import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { AuthService, decodeJwtPayload, isJwtExpired } from './auth.service';
import { UserRole } from '../models';

function buildFakeJwt(payload: Record<string, unknown>): string {
  const encodeBase64Url = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `${encodeBase64Url({ alg: 'HS256', typ: 'JWT' })}.${encodeBase64Url(payload)}.sig_part`;
}

describe('AuthService', () => {
  let httpMock: HttpTestingController;
  let routerStub: { navigate: jasmine.Spy };

  beforeEach(() => {
    localStorage.clear();
    routerStub = { navigate: jasmine.createSpy('navigate') };
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerStub }
      ]
    });
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('decodeJwtPayload should decode unpadded base64url payloads safely', () => {
    const token = buildFakeJwt({ sub: 'u-1', role: 'Admin', exp: 9999999999, note: 'a>b?c' });
    const payload = decodeJwtPayload(token);
    expect(payload?.['sub']).toBe('u-1');
    expect(isJwtExpired(token)).toBeFalse();
  });

  it('loadUserFromStorage should clear session when accessToken expired and no refreshToken exists', () => {
    const expiredToken = buildFakeJwt({ sub: 'u-1', exp: Math.floor(Date.now() / 1000) - 60 });
    localStorage.setItem('ticket_access_token', expiredToken);
    localStorage.setItem('ticket_current_user', JSON.stringify({
      userId: 'u-1', email: 'a@b.vn', fullName: 'Test', role: UserRole.Customer
    }));

    const service = TestBed.inject(AuthService);
    expect(service.currentUser()).toBeNull();
    expect(service.getToken()).toBeNull();
  });

  it('loadUserFromStorage should keep refreshToken and user when only accessToken expired', () => {
    const expiredToken = buildFakeJwt({ sub: 'u-1', exp: Math.floor(Date.now() / 1000) - 60 });
    localStorage.setItem('ticket_access_token', expiredToken);
    localStorage.setItem('ticket_refresh_token', 'rt-still-valid');
    localStorage.setItem('ticket_current_user', JSON.stringify({
      userId: 'u-1', email: 'a@b.vn', fullName: 'Test', role: UserRole.Admin
    }));

    const service = TestBed.inject(AuthService);
    expect(service.currentUser()?.userId).toBe('u-1');
    expect(service.getRefreshToken()).toBe('rt-still-valid');
    expect(service.getToken()).toBeNull();
  });

  it('refreshAccessToken should coalesce concurrent calls into a single HTTP request', () => {
    localStorage.setItem('ticket_refresh_token', 'rt-1');
    localStorage.setItem('ticket_current_user', JSON.stringify({
      userId: 'u-1', email: 'admin@ticketshow.vn', fullName: 'Admin', role: UserRole.Admin
    }));
    const service = TestBed.inject(AuthService);

    const results: string[] = [];
    service.refreshAccessToken().subscribe(t => results.push(t));
    service.refreshAccessToken().subscribe(t => results.push(t));

    const req = httpMock.expectOne(r => r.url.endsWith('/auth/refresh'));
    expect(req.request.method).toBe('POST');
    req.flush({
      success: true,
      data: {
        userId: 'u-1',
        email: 'admin@ticketshow.vn',
        fullName: 'Admin',
        role: UserRole.Admin,
        accessToken: 'new-jwt-token',
        refreshToken: 'rt-2',
        expiresAt: new Date(Date.now() + 3600000).toISOString()
      }
    });

    expect(results).toEqual(['new-jwt-token', 'new-jwt-token']);
    expect(service.getToken()).toBe('new-jwt-token');
    expect(service.getRefreshToken()).toBe('rt-2');
  });

  it('logout should fire POST /auth/logout and clear local session', () => {
    localStorage.setItem('ticket_access_token', buildFakeJwt({ sub: 'u-1', exp: Math.floor(Date.now() / 1000) + 3600 }));
    localStorage.setItem('ticket_refresh_token', 'rt-1');
    localStorage.setItem('ticket_current_user', JSON.stringify({
      userId: 'u-1', email: 'a@b.vn', fullName: 'Test', role: UserRole.Customer
    }));

    const service = TestBed.inject(AuthService);
    service.logout();

    const req = httpMock.expectOne(r => r.url.endsWith('/auth/logout'));
    expect(req.request.method).toBe('POST');
    req.flush({ success: true, data: true });

    expect(service.currentUser()).toBeNull();
    expect(service.getToken()).toBeNull();
    expect(service.getRefreshToken()).toBeNull();
    expect(routerStub.navigate).toHaveBeenCalledWith(['/auth/login']);
  });

  it('logout during in-flight refreshAccessToken should discard stale refresh result and not restore session', () => {
    localStorage.setItem('ticket_refresh_token', 'rt-old');
    localStorage.setItem('ticket_current_user', JSON.stringify({
      userId: 'u-1', email: 'a@b.vn', fullName: 'Old User', role: UserRole.Admin
    }));

    const service = TestBed.inject(AuthService);
    let refreshError: unknown;
    service.refreshAccessToken().subscribe({
      error: err => (refreshError = err)
    });

    const refreshReq = httpMock.expectOne(r => r.url.endsWith('/auth/refresh'));

    // User clicks logout while refresh is still in-flight
    service.clearSession();
    expect(service.currentUser()).toBeNull();

    // Stale refresh response arrives afterwards
    refreshReq.flush({
      success: true,
      data: {
        userId: 'u-1',
        email: 'a@b.vn',
        fullName: 'Old User',
        role: UserRole.Admin,
        accessToken: 'stale-new-token',
        refreshToken: 'rt-new',
        expiresAt: new Date(Date.now() + 3600000).toISOString()
      }
    });

    expect(refreshError).toBeTruthy();
    expect(service.currentUser()).toBeNull();
    expect(service.getToken()).toBeNull();
    expect(service.getRefreshToken()).toBeNull();
  });
});
