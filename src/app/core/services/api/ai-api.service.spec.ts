import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AiApiService } from './ai-api.service';
import { environment } from '../../../../environments/environment';
import { AiChatRequest, AiChatResponse, ApiResponse } from '../../models';

describe('AiApiService', () => {
  let service: AiApiService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });

    service = TestBed.inject(AiApiService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should POST to ai/chat with message, currentRoute and history', () => {
    const payload: AiChatRequest = {
      message: 'Gợi ý show dưới 500k',
      currentRoute: '/',
      history: [{ role: 'user', content: 'Xin chào' }]
    };

    const mockResponse: ApiResponse<AiChatResponse> = {
      success: true,
      message: 'OK',
      data: {
        reply: 'Đây là các show phù hợp',
        suggestedEvents: [],
        quickActions: [{ label: 'Trang chủ', route: '/' }],
        followUpPrompts: ['Cách đặt vé?'],
        isFallback: false,
        model: 'gemini-4-hydrogen'
      }
    };

    let received: ApiResponse<AiChatResponse> | undefined;
    service.chat(payload).subscribe(res => (received = res));

    const req = httpMock.expectOne(`${environment.apiUrl}/ai/chat`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush(mockResponse);

    expect(received?.success).toBeTrue();
    expect(received?.data?.model).toBe('gemini-4-hydrogen');
  });
});
