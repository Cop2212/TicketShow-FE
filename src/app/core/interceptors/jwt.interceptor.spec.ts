import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { jwtInterceptor } from './jwt.interceptor';
import { AuthService } from '../services/auth.service';
import { OrderApiService } from '../services/api/order-api.service';

describe('jwtInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authStub: { getToken: jasmine.Spy };
  let orderApiStub: { getOrderAccessToken: jasmine.Spy; getLastOrderCode: jasmine.Spy };

  beforeEach(() => {
    authStub = {
      getToken: jasmine.createSpy('getToken').and.returnValue('access-token-123')
    };
    orderApiStub = {
      getOrderAccessToken: jasmine.createSpy('getOrderAccessToken').and.returnValue('order-tok-xyz'),
      getLastOrderCode: jasmine.createSpy('getLastOrderCode').and.returnValue('ORD-999')
    };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([jwtInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: authStub },
        { provide: OrderApiService, useValue: orderApiStub }
      ]
    });

    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should attach Bearer token to normal API requests', () => {
    http.get('/api/v1/events').subscribe();
    const req = httpMock.expectOne('/api/v1/events');
    expect(req.request.headers.get('Authorization')).toBe('Bearer access-token-123');
    req.flush({});
  });

  it('should skip Authorization header on POST /auth/refresh', () => {
    http.post('/api/v1/auth/refresh', { refreshToken: 'rt-1' }).subscribe();
    const req = httpMock.expectOne('/api/v1/auth/refresh');
    expect(req.request.headers.has('Authorization')).toBeFalse();
    req.flush({});
  });

  it('should attach X-Order-Token on order cancel and lookup routes', () => {
    http.delete('/api/v1/orders/ORD-123/cancel').subscribe();
    const req = httpMock.expectOne('/api/v1/orders/ORD-123/cancel');
    expect(orderApiStub.getOrderAccessToken).toHaveBeenCalledWith('ORD-123');
    expect(req.request.headers.get('X-Order-Token')).toBe('order-tok-xyz');
    req.flush({});
  });
});
