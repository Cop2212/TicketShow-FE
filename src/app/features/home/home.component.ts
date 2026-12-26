import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { EventApiService } from '../../core/services/api/event-api.service';
import { UiPreferencesService } from '../../core/services/ui-preferences.service';
import { getUiModeBlueprint } from '../../core/themes/ui-mode.registry';
import { EventStatus, EventSummary, TicketingMode } from '../../core/models';
import { LoadingStateComponent } from '../../shared/ui/loading-state/loading-state.component';
import { StatusBadgeComponent } from '../../shared/ui/status-badge/status-badge.component';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, LoadingStateComponent, StatusBadgeComponent, ErrorStateComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class HomeComponent implements OnInit {
  private readonly eventApi = inject(EventApiService);
  private readonly uiPrefs = inject(UiPreferencesService);

  readonly TicketingMode = TicketingMode;
  readonly defaultBannerUrl = 'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800';
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly events = signal<EventSummary[]>([]);
  readonly selectedCategory = signal('ALL');
  readonly searchKeyword = signal('');

  readonly modeBlueprint = computed(() => getUiModeBlueprint(this.uiPrefs.prefs().style));
  readonly activeHeroLayout = computed(() => this.uiPrefs.effectivePrefs().heroLayout);
  readonly activeCardLayout = computed(() => this.uiPrefs.effectivePrefs().cardLayout);

  readonly categories = [
    { id: 'ALL', name: 'Tất Cả Show Diễn' },
    { id: 'CONCERT', name: 'Live Concert' },
    { id: 'FESTIVAL', name: 'Lễ Hội Âm Nhạc EDM' },
    { id: 'SPORTS', name: 'Thể Thao & SVĐ' },
    { id: 'THEATER', name: 'Nhà Hát & Kịch Nghệ' }
  ];

  readonly filteredEvents = computed(() => {
    let list = this.events();

    const cat = this.selectedCategory();
    if (cat !== 'ALL') {
      list = list.filter(e => this.matchesCategory(e, cat));
    }

    const kw = this.searchKeyword().trim().toLowerCase();
    if (kw) {
      list = list.filter(e =>
        e.title.toLowerCase().includes(kw) ||
        e.venueName.toLowerCase().includes(kw) ||
        (e.description?.toLowerCase().includes(kw) ?? false)
      );
    }

    return list;
  });

  readonly featuredEvent = computed(() => this.filteredEvents()[0] ?? null);

  ngOnInit(): void {
    this.loadEvents();
  }

  getMinPrice(ev: EventSummary): number {
    if (!ev.ticketTiers || ev.ticketTiers.length === 0) return 0;
    const paidPrices = ev.ticketTiers.map(t => t.price).filter(p => p > 0);
    return paidPrices.length > 0 ? Math.min(...paidPrices) : 0;
  }

  getAvailableTickets(ev: EventSummary): number {
    if (!ev.ticketTiers || ev.ticketTiers.length === 0) return 0;
    return ev.ticketTiers.reduce(
      (sum, t) => sum + Math.max(0, t.totalQuantity - t.soldQuantity - (t.holdQuantity || 0)),
      0
    );
  }

  clearFilters(): void {
    this.searchKeyword.set('');
    this.selectedCategory.set('ALL');
  }

  scrollToEvents(): void {
    document.getElementById('events-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  private matchesCategory(ev: EventSummary, categoryId: string): boolean {
    const haystack = `${ev.title} ${ev.description ?? ''} ${ev.venueName}`.toLowerCase();
    switch (categoryId) {
      case 'CONCERT':
        return /concert|nhạc hội|live|tình ca|ca nhạc|gala|show/.test(haystack);
      case 'FESTIVAL':
        return ev.ticketingMode === TicketingMode.StandingOnly || /edm|festival|lễ hội|rock|rave|đứng/.test(haystack);
      case 'SPORTS':
        return ev.ticketingMode === TicketingMode.Hybrid || /thể thao|svđ|sân vận động|stadium|mỹ đình|bóng đá/.test(haystack);
      case 'THEATER':
        return /nhà hát|kịch|hội trường|opera|giao hưởng|symphony|hội nghị/.test(haystack);
      default:
        return true;
    }
  }

  loadEvents(): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.eventApi.getEvents({ status: EventStatus.Published }).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.events.set(res.data);
        }
      },
      error: err => {
        this.loading.set(false);
        this.loadError.set(err.message || 'Không thể kết nối đến máy chủ để tải danh sách sự kiện.');
      }
    });
  }
}
