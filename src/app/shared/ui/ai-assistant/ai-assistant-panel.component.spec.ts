import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AiAssistantPanelComponent } from './ai-assistant-panel.component';
import { AiApiService } from '../../../core/services/api/ai-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { UI_PREFERENCES_STORAGE_KEY, UiPreferencesService } from '../../../core/services/ui-preferences.service';
import { HttpAppError } from '../../../core/interceptors/error.interceptor';
import { CurrentUser, TicketingMode, UserRole } from '../../../core/models';

describe('AiAssistantPanelComponent', () => {
  let fixture: ComponentFixture<AiAssistantPanelComponent>;
  let component: AiAssistantPanelComponent;
  let aiApiSpy: { chat: jasmine.Spy };
  let routerSpy: { navigate: jasmine.Spy; navigateByUrl: jasmine.Spy };

  beforeEach(async () => {
    localStorage.removeItem(UI_PREFERENCES_STORAGE_KEY);
    aiApiSpy = {
      chat: jasmine.createSpy('chat')
    };
    routerSpy = {
      navigate: jasmine.createSpy('navigate'),
      navigateByUrl: jasmine.createSpy('navigateByUrl')
    };

    const authStub = {
      currentUser: signal<CurrentUser | null>(null),
      userRole: signal<UserRole | null>(null)
    };

    await TestBed.configureTestingModule({
      imports: [AiAssistantPanelComponent],
      providers: [
        { provide: AiApiService, useValue: aiApiSpy },
        { provide: AuthService, useValue: authStub },
        { provide: Router, useValue: routerSpy }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(AiAssistantPanelComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render route-aware starter prompts for event detail and checkout pages', () => {
    fixture.componentRef.setInput('currentRoute', '/events/rock-night-2026');
    fixture.detectChanges();
    expect(component.starterPrompts()).toContain('Show này có hạng vé nào?');

    fixture.componentRef.setInput('currentRoute', '/checkout/TS-123456');
    fixture.detectChanges();
    expect(component.starterPrompts()).toContain('Thời gian giữ chỗ bao lâu?');
  });

  it('should send prompt, render suggested event with VND formatting and navigate on click', () => {
    aiApiSpy.chat.and.returnValue(of({
      success: true,
      message: 'OK',
      data: {
        reply: 'Mình gợi ý đêm nhạc Acoustic:',
        suggestedEvents: [
          {
            id: 'ev-1',
            title: 'Đêm Nhạc Acoustic',
            slug: 'dem-nhac-acoustic',
            venueName: 'Nhà hát Hòa Bình',
            startTime: '2026-12-28T13:00:00Z',
            minPrice: 350000,
            maxPrice: 700000,
            remainingTickets: 42,
            bannerUrl: null,
            ticketingMode: TicketingMode.SeatedOnly
          }
        ],
        quickActions: [{ label: 'Vé Của Tôi', route: '/my-tickets' }],
        followUpPrompts: ['Cách đặt vé?'],
        isFallback: false,
        model: 'gemini-4-hydrogen'
      }
    }));

    component.sendPrompt('Gợi ý show dưới 500k');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Mình gợi ý đêm nhạc Acoustic:');
    expect(text).toContain('350,000 ₫');
    expect(text).toContain('Còn 42 vé');

    component.navigateToEvent('dem-nhac-acoustic');
    expect(routerSpy.navigate).toHaveBeenCalledWith(['/events', 'dem-nhac-acoustic']);

    component.navigateToRoute('/my-tickets');
    expect(routerSpy.navigateByUrl).toHaveBeenCalledWith('/my-tickets');
  });

  it('should render HTTP 429 rate-limit error message inline without throwing', () => {
    aiApiSpy.chat.and.returnValue(
      throwError(() => new HttpAppError('Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau giây lát.', 429))
    );

    component.sendPrompt('Xin chào');
    fixture.detectChanges();

    const messages = component.messages();
    const lastMsg = messages[messages.length - 1];
    expect(lastMsg.isError).toBeTrue();
    expect(lastMsg.content).toContain('quá nhiều yêu cầu');
  });

  it('should emit closed event when Escape key is pressed only while visible', () => {
    const closedSpy = jasmine.createSpy('closed');
    component.closed.subscribe(closedSpy);

    fixture.componentRef.setInput('isVisible', false);
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closedSpy).not.toHaveBeenCalled();

    fixture.componentRef.setInput('isVisible', true);
    fixture.detectChanges();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(closedSpy).toHaveBeenCalledTimes(1);
  });

  it('should apply uiAction returned by AI and allow undoing the theme change', () => {
    const uiPrefs = TestBed.inject(UiPreferencesService);
    aiApiSpy.chat.and.returnValue(of({
      success: true,
      message: 'OK',
      data: {
        reply: 'Đã chuyển sang phong cách Acoustic ấm áp!',
        suggestedEvents: [],
        quickActions: [],
        followUpPrompts: [],
        isFallback: false,
        model: 'gemini-4-hydrogen',
        uiAction: {
          style: 'acoustic-lounge',
          fontScale: 'large'
        }
      }
    }));

    component.sendPrompt('Đổi sang phong cách Acoustic và chữ to');
    fixture.detectChanges();

    expect(uiPrefs.prefs().style).toBe('acoustic-lounge');
    expect(uiPrefs.prefs().palette).toBe('sunset-amber');
    expect(uiPrefs.prefs().fontScale).toBe('large');

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Đã cập nhật giao diện');

    component.undoUiChange();
    expect(uiPrefs.prefs().style).toBe('modern-stage');
    expect(uiPrefs.prefs().fontScale).toBe('normal');
  });
});
