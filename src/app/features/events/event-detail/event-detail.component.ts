import { Component, DestroyRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subscription } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { EventApiService } from '../../../core/services/api/event-api.service';
import { OrderApiService } from '../../../core/services/api/order-api.service';
import { SignalRService } from '../../../core/services/signalr.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EventDetail, EventStatus, SeatItem, TicketingMode } from '../../../core/models';
import { SeatMapComponent } from '../../../shared/components/seat-map/seat-map.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { StandingTierSelectorComponent } from './components/standing-tier-selector.component';
import { OrderSummaryCardComponent, SelectedStandingEntry } from './components/order-summary-card.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    SeatMapComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    StatusBadgeComponent,
    StandingTierSelectorComponent,
    OrderSummaryCardComponent
  ],
  templateUrl: './event-detail.component.html'
})
export class EventDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly eventApi = inject(EventApiService);
  private readonly orderApi = inject(OrderApiService);
  private readonly auth = inject(AuthService);
  private readonly fb = inject(FormBuilder);
  private readonly signalR = inject(SignalRService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);

  @ViewChild(SeatMapComponent) seatMapRef?: SeatMapComponent;

  readonly TicketingMode = TicketingMode;
  readonly EventStatus = EventStatus;

  readonly realTimeStatus = signal<'Connected' | 'Connecting' | 'Disconnected' | 'Reconnecting'>('Disconnected');
  readonly activeHybridTab = signal<'standing' | 'seated'>('standing');
  readonly loading = signal(true);
  readonly loadError = signal<string | null>(null);
  readonly reserving = signal(false);
  readonly event = signal<EventDetail | null>(null);
  readonly selectedSeats = signal<SeatItem[]>([]);
  readonly standingCounts = signal<Record<string, number>>({});
  readonly nowMs = signal<number>(Date.now());

  private currentSlug = '';
  private eventRequestSeq = 0;
  private isDestroyed = false;
  private clockTimerId: number | null = null;
  private readonly subs: Subscription[] = [];

  readonly customerForm = this.fb.group({
    name: [this.auth.currentUser()?.fullName || '', [Validators.required]],
    email: [this.auth.currentUser()?.email || '', [Validators.required, Validators.email]],
    phone: ['']
  });

  readonly bookingBlockedReason = computed<string | null>(() => {
    const ev = this.event();
    if (!ev) return 'Sự kiện không khả dụng.';

    if (ev.status === EventStatus.Closed) return 'Sự kiện đã đóng cổng bán vé.';
    if (ev.status === EventStatus.Finished) return 'Sự kiện này đã kết thúc.';
    if (ev.status === EventStatus.Cancelled) return 'Sự kiện đã bị hủy.';
    if (ev.status !== EventStatus.Published) return 'Sự kiện hiện chưa mở bán vé.';

    const nowMs = this.nowMs();
    const minSentinel = new Date(1900, 0, 1).getTime();

    if (ev.salesStartTime) {
      const startMs = new Date(ev.salesStartTime).getTime();
      if (!isNaN(startMs) && startMs > minSentinel && nowMs < startMs) {
        return 'Sự kiện chưa tới giờ mở bán vé.';
      }
    }

    if (ev.salesEndTime) {
      const endMs = new Date(ev.salesEndTime).getTime();
      if (!isNaN(endMs) && endMs > minSentinel && nowMs > endMs) {
        return 'Đã hết thời gian mở bán vé.';
      }
    }

    return null;
  });

  readonly isBookable = computed(() => this.bookingBlockedReason() === null);

  readonly standingTiers = computed(() => {
    const ev = this.event();
    if (!ev) return [];
    const explicitlyStanding = ev.ticketTiers.filter(t => t.isStanding);
    if (ev.ticketingMode === TicketingMode.Hybrid) {
      return explicitlyStanding;
    }
    return explicitlyStanding.length > 0 ? explicitlyStanding : ev.ticketTiers;
  });

  readonly selectedStandingList = computed<SelectedStandingEntry[]>(() => {
    const ev = this.event();
    if (!ev) return [];
    const list: SelectedStandingEntry[] = [];
    for (const [tierId, quantity] of Object.entries(this.standingCounts())) {
      const tier = ev.ticketTiers.find(t => t.id === tierId);
      if (tier && quantity > 0) {
        list.push({ tierId, tierName: tier.name, quantity, price: tier.price });
      }
    }
    return list;
  });

  readonly standingTicketsCount = computed(() =>
    Object.values(this.standingCounts()).reduce((a, b) => a + b, 0)
  );

  readonly maxSeatsSelectable = computed(() =>
    this.isBookable() ? Math.max(0, 10 - this.standingTicketsCount()) : 0
  );

  readonly standingPrice = computed(() =>
    this.selectedStandingList().reduce((sum, item) => sum + item.price * item.quantity, 0)
  );

  readonly totalPrice = computed(() =>
    this.selectedSeats().reduce((sum, s) => sum + s.price, 0) + this.standingPrice()
  );

  readonly totalTicketsCount = computed(() =>
    this.selectedSeats().length + this.standingTicketsCount()
  );

  ngOnInit(): void {
    this.subscribeSignalR();
    if (typeof window !== 'undefined') {
      this.clockTimerId = window.setInterval(() => this.nowMs.set(Date.now()), 30000);
    }
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(params => {
        const slug = params.get('slug');
        if (!slug) {
          this.loading.set(false);
          this.event.set(null);
          return;
        }
        const prevEvent = this.event();
        if (prevEvent) {
          this.signalR.leaveEvent(prevEvent.id);
        }
        this.seatMapRef?.clearSelection();
        this.selectedSeats.set([]);
        this.standingCounts.set({});
        this.currentSlug = slug;
        this.loadEvent(slug, false);
      });
  }

  ngOnDestroy(): void {
    this.isDestroyed = true;
    if (this.clockTimerId !== null) {
      clearInterval(this.clockTimerId);
      this.clockTimerId = null;
    }
    const ev = this.event();
    if (ev) {
      this.signalR.leaveEvent(ev.id);
    }
    this.subs.forEach(s => s.unsubscribe());
  }

  retryLoad(): void {
    if (this.currentSlug) {
      this.loadEvent(this.currentSlug, false);
    }
  }

  reconnectRealtime(): void {
    this.signalR.reconnect();
  }

  private subscribeSignalR(): void {
    this.subs.push(
      this.signalR.connectionState$.subscribe(status => this.realTimeStatus.set(status)),

      this.signalR.reconnected$.subscribe(() => {
        if (this.currentSlug && !this.isDestroyed) {
          this.loadEvent(this.currentSlug, true);
        }
      }),

      this.signalR.seatStatusChanged$.subscribe(update => {
        const ev = this.event();
        if (!ev || ev.id.toLowerCase() !== update.eventId.toLowerCase()) return;

        const targetIds = new Set(update.seatIds.map(id => id.toLowerCase()));
        const updatedSeats = ev.seats.map(seat =>
          targetIds.has(seat.id.toLowerCase()) ? { ...seat, status: update.status } : seat
        );
        this.event.set({ ...ev, seats: updatedSeats });
      }),

      this.signalR.standingQuotaChanged$.subscribe(update => {
        const ev = this.event();
        if (!ev || ev.id.toLowerCase() !== update.eventId.toLowerCase()) return;

        let matchedTierId: string | null = null;
        let matchedTierName = '';
        const updatedTiers = ev.ticketTiers.map(tier => {
          if (tier.id.toLowerCase() === update.ticketTierId.toLowerCase()) {
            matchedTierId = tier.id;
            matchedTierName = tier.name;
            // remainingQuota từ backend đã loại trừ cả soldQuantity và holdQuantity
            return {
              ...tier,
              soldQuantity: Math.max(0, tier.totalQuantity - update.remainingQuota),
              holdQuantity: 0
            };
          }
          return tier;
        });
        this.event.set({ ...ev, ticketTiers: updatedTiers });

        if (matchedTierId) {
          const currentSelected = this.standingCounts()[matchedTierId] || 0;
          if (currentSelected > update.remainingQuota) {
            const clamped = Math.max(0, update.remainingQuota);
            const nextCounts = { ...this.standingCounts() };
            if (clamped === 0) {
              delete nextCounts[matchedTierId];
            } else {
              nextCounts[matchedTierId] = clamped;
            }
            this.standingCounts.set(nextCounts);
            this.toast.warning(
              `Số lượng vé "${matchedTierName}" khả dụng vừa giảm còn ${clamped} vé. Giỏ hàng của bạn đã tự động điều chỉnh.`
            );
          }
        }
      })
    );
  }

  private loadEvent(idOrSlug: string, silent = false): void {
    const seq = ++this.eventRequestSeq;
    if (!silent) {
      this.loading.set(true);
    }
    this.loadError.set(null);

    this.eventApi.getEventDetail(idOrSlug).subscribe({
      next: res => {
        if (this.isDestroyed || seq !== this.eventRequestSeq) return;
        this.loading.set(false);
        if (res.success && res.data) {
          this.event.set(res.data);
          this.clampStandingCountsToEvent(res.data);
          this.signalR.joinEvent(res.data.id);
        } else if (!silent) {
          this.event.set(null);
        }
      },
      error: err => {
        if (this.isDestroyed || seq !== this.eventRequestSeq) return;
        this.loading.set(false);
        if (!silent) {
          this.event.set(null);
          if (err.status !== 404) {
            this.loadError.set(err?.message || 'Không thể tải thông tin sự kiện.');
          }
        }
      }
    });
  }

  onSeatsSelected(seats: SeatItem[]): void {
    if (!this.isBookable()) return;
    this.selectedSeats.set(seats);
  }

  onRemoveSeat(seatId: string): void {
    this.seatMapRef?.deselectSeatById(seatId);
    this.selectedSeats.update(list => list.filter(s => s.id !== seatId));
  }

  onRemoveStandingTier(tierId: string): void {
    this.standingCounts.update(counts => {
      const next = { ...counts };
      delete next[tierId];
      return next;
    });
  }

  onStandingQuantityChange(change: { tierId: string; delta: number }): void {
    if (!this.isBookable()) {
      this.toast.warning(this.bookingBlockedReason() || 'Sự kiện hiện không thể đặt vé.');
      return;
    }

    const ev = this.event();
    if (!ev) return;

    const tier = ev.ticketTiers.find(t => t.id === change.tierId);
    const available = tier ? Math.max(0, tier.totalQuantity - tier.soldQuantity - (tier.holdQuantity || 0)) : 0;

    const current = { ...this.standingCounts() };
    const nextVal = (current[change.tierId] || 0) + change.delta;

    if (nextVal <= 0) {
      delete current[change.tierId];
    } else {
      if (nextVal > available) {
        this.toast.warning(`Hạng vé "${tier?.name}" chỉ còn ${available} vé khả dụng.`);
        return;
      }

      const otherTickets =
        this.selectedSeats().length +
        Object.entries(current)
          .filter(([k]) => k !== change.tierId)
          .reduce((sum, [, v]) => sum + v, 0);

      if (otherTickets + nextVal > 10) {
        this.toast.warning('Mỗi lần đặt vé chỉ được chọn tối đa 10 vé để chống đầu cơ vé.');
        return;
      }
      current[change.tierId] = nextVal;
    }

    this.standingCounts.set(current);
  }

  onReserveSeats(): void {
    const ev = this.event();
    if (!ev || !this.isBookable() || this.totalTicketsCount() === 0 || this.customerForm.invalid) return;

    this.reserving.set(true);
    const formVal = this.customerForm.getRawValue();

    this.orderApi.reserveSeats({
      eventId: ev.id,
      seatIds: this.selectedSeats().map(s => s.id),
      standingTickets: Object.entries(this.standingCounts()).map(([ticketTierId, quantity]) => ({
        ticketTierId,
        quantity
      })),
      customerName: formVal.name || '',
      customerEmail: formVal.email || '',
      customerPhone: formVal.phone || ''
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: res => {
        this.reserving.set(false);
        if (res.success && res.data) {
          this.router.navigate(['/checkout', res.data.orderCode]);
        }
      },
      error: err => {
        this.reserving.set(false);
        this.toast.error(err?.message || 'Không thể giữ chỗ. Ghế hoặc vé đứng có thể đã hết.');
        // Reload âm thầm để SeatMapComponent giữ nguyên ghế còn trống và tự loại bỏ các ghế/quota vừa bị đặt mất
        this.loadEvent(ev.slug, true);
      }
    });
  }

  private clampStandingCountsToEvent(ev: EventDetail): void {
    const current = this.standingCounts();
    const keys = Object.keys(current);
    if (keys.length === 0) return;

    const nextCounts: Record<string, number> = {};
    let adjusted = false;

    for (const tierId of keys) {
      const selected = current[tierId] || 0;
      const tier = ev.ticketTiers.find(t => t.id === tierId);
      const avail = tier ? Math.max(0, tier.totalQuantity - tier.soldQuantity - (tier.holdQuantity || 0)) : 0;

      if (avail <= 0) {
        if (selected > 0) adjusted = true;
      } else if (selected > avail) {
        nextCounts[tierId] = avail;
        adjusted = true;
      } else if (selected > 0) {
        nextCounts[tierId] = selected;
      }
    }

    if (adjusted) {
      this.standingCounts.set(nextCounts);
      this.toast.warning('Số lượng vé đứng khả dụng vừa thay đổi. Giỏ hàng của bạn đã được tự động điều chỉnh.');
    }
  }
}
