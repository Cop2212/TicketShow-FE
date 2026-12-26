import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { HomeComponent } from './home.component';
import { EventApiService } from '../../core/services/api/event-api.service';
import { UI_PREFERENCES_STORAGE_KEY, UiPreferencesService } from '../../core/services/ui-preferences.service';
import { EventStatus, EventSummary, TicketingMode, UiStylePreset } from '../../core/models';

describe('HomeComponent (Multi-Mode Dynamic UI)', () => {
  let fixture: ComponentFixture<HomeComponent>;
  let component: HomeComponent;
  let uiPrefs: UiPreferencesService;
  let eventApiSpy: { getEvents: jasmine.Spy };

  const mockEvents: EventSummary[] = [
    {
      id: 'ev-1',
      title: 'Symphony Gala Night',
      slug: 'symphony-gala-night',
      description: 'Đêm nhạc giao hưởng đặc biệt',
      bannerUrl: undefined,
      venueName: 'Nhà hát Lớn',
      venueAddress: 'TP.HCM',
      startTime: '2026-12-30T13:00:00Z',
      endTime: '2026-12-30T16:00:00Z',
      salesStartTime: '2026-12-01T00:00:00Z',
      salesEndTime: '2026-12-30T12:00:00Z',
      status: EventStatus.Published,
      isSeated: true,
      ticketingMode: TicketingMode.SeatedOnly,
      ticketTiers: [
        {
          id: 't-1',
          name: 'VIP',
          price: 800000,
          totalQuantity: 100,
          soldQuantity: 20,
          holdQuantity: 0,
          colorHex: '#00f0ff',
          isStanding: false
        }
      ]
    },
    {
      id: 'ev-2',
      title: 'EDM Bass Festival',
      slug: 'edm-bass-festival',
      description: 'Lễ hội âm nhạc điện tử',
      bannerUrl: undefined,
      venueName: 'Sân vận động Phú Thọ',
      venueAddress: 'TP.HCM',
      startTime: '2026-12-31T14:00:00Z',
      endTime: '2026-12-31T18:00:00Z',
      salesStartTime: '2026-12-01T00:00:00Z',
      salesEndTime: '2026-12-31T13:00:00Z',
      status: EventStatus.Published,
      isSeated: false,
      ticketingMode: TicketingMode.StandingOnly,
      ticketTiers: [
        {
          id: 't-2',
          name: 'Fanzone',
          price: 450000,
          totalQuantity: 200,
          soldQuantity: 50,
          holdQuantity: 10,
          colorHex: '#10b981',
          isStanding: true
        }
      ]
    }
  ];

  beforeEach(async () => {
    localStorage.removeItem(UI_PREFERENCES_STORAGE_KEY);
    eventApiSpy = {
      getEvents: jasmine.createSpy('getEvents').and.returnValue(of({
        success: true,
        message: 'OK',
        data: mockEvents
      }))
    };

    await TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        { provide: EventApiService, useValue: eventApiSpy }
      ]
    }).compileComponents();

    uiPrefs = TestBed.inject(UiPreferencesService);
    fixture = TestBed.createComponent(HomeComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.removeItem(UI_PREFERENCES_STORAGE_KEY);
  });

  it('should switch both Hero and Card layout architectures dynamically across all 6 modes', () => {
    const cases: Array<{ style: UiStylePreset; hero: string; card: string; seatedCta: string; standingCta: string }> = [
      { style: 'modern-stage', hero: 'spotlight', card: 'grid-3', seatedCta: 'Chọn Ghế', standingCta: 'Đặt Vé' },
      { style: 'brutalist-grid', hero: 'brutalist-split', card: 'ticket-strip', seatedCta: 'CHỌN GHẾ', standingCta: 'ĐẶT VÉ' },
      { style: 'edm-festival', hero: 'edm-stage', card: 'bento-headliner', seatedCta: 'Vào Sơ Đồ', standingCta: 'Săn Vé Ngay' },
      { style: 'rock-metal', hero: 'rock-poster', card: 'rock-poster', seatedCta: 'CHỐT GHẾ', standingCta: 'CHIẾN NGAY' },
      { style: 'acoustic-lounge', hero: 'acoustic-editorial', card: 'editorial-split', seatedCta: 'Chọn Chỗ Ngồi', standingCta: 'Đặt Chỗ' },
      { style: 'classical-symphony', hero: 'symphony-playbill', card: 'opera-program', seatedCta: 'Chọn Hạng Ghế', standingCta: 'Đăng Ký Vé' }
    ];

    const root = fixture.nativeElement as HTMLElement;
    for (const c of cases) {
      uiPrefs.setStyle(c.style);
      fixture.detectChanges();

      expect(root.querySelector(`[data-hero-layout="${c.hero}"]`)).not.toBeNull();
      expect(root.querySelector(`[data-card-layout="${c.card}"]`)).not.toBeNull();

      const text = root.textContent ?? '';
      expect(text).toContain('Symphony Gala Night');
      expect(text).toContain('EDM Bass Festival');
      expect(text).toContain(c.seatedCta);
      expect(text).toContain(c.standingCta);
    }
  });

  it('should render balanced vinyl fallback card in acoustic-editorial mode when search yields no events', () => {
    uiPrefs.setStyle('acoustic-lounge');
    component.searchKeyword.set('khong-ton-tai-show-nay');
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(component.featuredEvent()).toBeNull();
    expect(text).toContain('Không Gian Phòng Trà Trực Tuyến');
    expect(text).toContain('Chưa có sự kiện phù hợp');
  });

  it('should allow independent Mix-and-Match of Hero layout and Card layout regardless of active style', () => {
    uiPrefs.applyAction({
      style: 'acoustic-lounge',
      heroLayout: 'edm-stage',
      cardLayout: 'ticket-strip'
    });
    fixture.detectChanges();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('[data-hero-layout="edm-stage"]')).not.toBeNull();
    expect(root.querySelector('[data-card-layout="ticket-strip"]')).not.toBeNull();
    // Category pills follow activeHeroLayout() ('edm-stage' -> centered)
    expect(root.querySelector('.justify-center')).not.toBeNull();
  });
});
