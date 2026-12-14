import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { HttpAppError, errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let routerStub: { url: string; navigate: jasmine.Spy };
  let authStub: {
    isAuthenticated: jasmine.Spy;
    getRefreshToken: jasmine.Spy;
    refreshAccessToken: jasmine.Spy;
    clearSession: jasmine.Spy;
  };

  beforeEach(() => {
    routerStub = {
      url: '/admin/orders',
      navigate: jasmine.createSpy('navigate')
    };
    authStub = {
      isAuthenticated: jasmine.createSpy('isAuthenticated').and.returnValue(true),
      getRefreshToken: jasmine.createSpy('getRefreshToken').and.returnValue('rt-valid'),
      refreshAccessToken: jasmine.createSpy('refreshAccessToken').and.returnValue(of('fresh-access-token')),
      clearSession: jasmine.createSpy('clearSession')
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: routerStub },
        { provide: AuthService, useValue: authStub }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should extract ApiResponse errors[] and RFC 7807 ValidationProblemDetails errors', () => {
    let captured: HttpAppError | undefined;
    http.post('/api/v1/orders/reserve-seats', {}).subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    const req = httpMock.expectOne('/api/v1/orders/reserve-seats');
    req.flush(
      { title: 'Validation Failed', errors: { CustomerEmail: ['Email không hợp lệ.'] } },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(captured instanceof HttpAppError).toBeTrue();
    expect(captured?.status).toBe(400);
    expect(captured?.message).toBe('Email không hợp lệ.');
    expect(captured?.errors).toEqual(['Email không hợp lệ.']);
  });

  it('should map HTTP 429 to Vietnamese rate-limit message', () => {
    let captured: HttpAppError | undefined;
    http.get('/api/v1/orders/ORD-1').subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    httpMock.expectOne('/api/v1/orders/ORD-1').flush({}, { status: 429, statusText: 'Too Many Requests' });
    expect(captured?.status).toBe(429);
    expect(captured?.message).toContain('quá nhiều yêu cầu');
  });

  it('should refresh token once and retry with fresh Authorization header on 401', () => {
    let responseData: unknown;
    http.get('/api/v1/orders').subscribe(res => (responseData = res));

    const firstReq = httpMock.expectOne('/api/v1/orders');
    firstReq.flush({ message: 'Expired' }, { status: 401, statusText: 'Unauthorized' });

    expect(authStub.refreshAccessToken).toHaveBeenCalledTimes(1);

    const retryReq = httpMock.expectOne('/api/v1/orders');
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer fresh-access-token');
    retryReq.flush({ success: true, data: [] });

    expect(responseData).toEqual({ success: true, data: [] });
    expect(authStub.clearSession).not.toHaveBeenCalled();
  });

  it('should prefer specific validation errors[] over generic ApiResponse message', () => {
    let captured: HttpAppError | undefined;
    http.post('/api/v1/orders/reserve-seats', {}).subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    httpMock.expectOne('/api/v1/orders/reserve-seats').flush(
      { message: 'Dữ liệu gửi lên không hợp lệ.', errors: ['Ghế A01 không tồn tại.', 'Số lượng vé vượt quá 10.'] },
      { status: 400, statusText: 'Bad Request' }
    );

    expect(captured?.status).toBe(400);
    expect(captured?.message).toBe('Ghế A01 không tồn tại. • Số lượng vé vượt quá 10.');
    expect(captured?.errors).toEqual(['Ghế A01 không tồn tại.', 'Số lượng vé vượt quá 10.']);
  });

  it('should NOT logout or redirect when retried request returns 400/409/500 after successful refresh', () => {
    let captured: HttpAppError | undefined;
    http.post('/api/v1/orders/reserve-seats', {}).subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    httpMock.expectOne('/api/v1/orders/reserve-seats').flush(
      { message: 'Token expired' },
      { status: 401, statusText: 'Unauthorized' }
    );

    const retryReq = httpMock.expectOne('/api/v1/orders/reserve-seats');
    expect(retryReq.request.headers.get('Authorization')).toBe('Bearer fresh-access-token');
    retryReq.flush(
      { message: 'Ghế A01 đã có người giữ chỗ.' },
      { status: 409, statusText: 'Conflict' }
    );

    expect(authStub.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(authStub.clearSession).not.toHaveBeenCalled();
    expect(routerStub.navigate).not.toHaveBeenCalled();
    expect(captured?.status).toBe(409);
    expect(captured?.message).toBe('Ghế A01 đã có người giữ chỗ.');
  });

  it('should stop and logout if retried request also returns 401 (no infinite loop)', () => {
    let captured: HttpAppError | undefined;
    http.get('/api/v1/orders').subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    httpMock.expectOne('/api/v1/orders').flush({}, { status: 401, statusText: 'Unauthorized' });
    httpMock.expectOne('/api/v1/orders').flush({ message: 'Locked' }, { status: 401, statusText: 'Unauthorized' });

    expect(authStub.refreshAccessToken).toHaveBeenCalledTimes(1);
    expect(authStub.clearSession).toHaveBeenCalledTimes(1);
    expect(routerStub.navigate).toHaveBeenCalledWith(['/auth/login'], { queryParams: { returnUrl: '/admin/orders' } });
    expect(captured?.status).toBe(401);
  });

  it('should NOT redirect anonymous guest to login on 401', () => {
    authStub.isAuthenticated.and.returnValue(false);
    authStub.getRefreshToken.and.returnValue(null);

    let captured: HttpAppError | undefined;
    http.get('/api/v1/orders/ORD-GUEST').subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    httpMock.expectOne('/api/v1/orders/ORD-GUEST').flush({ message: 'Invalid order token' }, { status: 401, statusText: 'Unauthorized' });

    expect(authStub.clearSession).not.toHaveBeenCalled();
    expect(routerStub.navigate).not.toHaveBeenCalled();
    expect(captured?.status).toBe(401);
  });

  it('should clear session and redirect when refreshAccessToken fails', () => {
    authStub.refreshAccessToken.and.returnValue(throwError(() => new Error('Refresh expired')));

    let captured: HttpAppError | undefined;
    http.get('/api/v1/orders').subscribe({
      error: (err: HttpAppError) => (captured = err)
    });

    httpMock.expectOne('/api/v1/orders').flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authStub.clearSession).toHaveBeenCalledTimes(1);
    expect(routerStub.navigate).toHaveBeenCalled();
    expect(captured?.status).toBe(401);
  });
});
