import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { VenueApiService } from '../../../core/services/api/venue-api.service';
import { EventApiService } from '../../../core/services/api/event-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { EventStatus, ParsedMasterLayout, TicketingMode, VenueItem, VenueStatus, VenueType } from '../../../core/models';
import { EventPricingPreviewComponent, ZoneConfig } from './components/event-pricing-preview.component';

@Component({
  selector: 'app-admin-create-event',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, EventPricingPreviewComponent],
  templateUrl: './admin-create-event.component.html'
})
export class AdminCreateEventComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly venueApi = inject(VenueApiService);
  private readonly eventApi = inject(EventApiService);
  private readonly toast = inject(ToastService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly auth = inject(AuthService);

  readonly TicketingMode = TicketingMode;
  readonly EventStatus = EventStatus;

  readonly submitting = signal(false);
  readonly loadingVenues = signal(false);
  readonly loadingLayout = signal(false);
  readonly venues = signal<VenueItem[]>([]);
  readonly selectedVenue = signal<VenueItem | null>(null);
  readonly venueSeats = signal<Array<{ id: string; row: string; number: string; zone: string }>>([]);
  readonly zones = signal<ZoneConfig[]>([]);
  readonly currentTicketingMode = signal<TicketingMode>(TicketingMode.SeatedOnly);

  private venueRequestSeq = 0;

  private readonly now = new Date();
  private readonly showDate = new Date(this.now.getTime() + 15 * 24 * 3600 * 1000);
  private readonly showEndDate = new Date(this.showDate.getTime() + 4 * 3600 * 1000);
  private readonly salesEndDate = new Date(this.showDate.getTime() - 24 * 3600 * 1000);

  readonly eventForm = this.fb.group({
    venueId: ['', [Validators.required]],
    ticketingMode: [TicketingMode.SeatedOnly, [Validators.required]],
    title: ['Live Concert Hà Nội - Những Bản Tình Ca Mùa Thu 2026', [Validators.required]],
    bannerUrl: ['https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200'],
    description: ['Đại nhạc hội bùng nổ quy tụ dàn nghệ sĩ hàng đầu Việt Nam. Hệ thống âm thanh ánh sáng chuẩn quốc tế.'],
    startTime: [this.formatDateForInput(this.showDate), [Validators.required]],
    endTime: [this.formatDateForInput(this.showEndDate), [Validators.required]],
    salesStartTime: [this.formatDateForInput(this.now), [Validators.required]],
    salesEndTime: [this.formatDateForInput(this.salesEndDate), [Validators.required]],
    initialStatus: [this.auth.isAdmin() ? EventStatus.Published : EventStatus.PendingApproval, [Validators.required]]
  });

  private readonly formValue = toSignal(
    this.eventForm.valueChanges.pipe(startWith(this.eventForm.getRawValue())),
    { initialValue: this.eventForm.getRawValue() }
  );

  readonly currentInitialStatus = toSignal(
    this.eventForm.controls.initialStatus.valueChanges.pipe(
      startWith(this.auth.isAdmin() ? EventStatus.Published : EventStatus.PendingApproval)
    ),
    { initialValue: this.auth.isAdmin() ? EventStatus.Published : EventStatus.PendingApproval }
  );

  readonly currentBannerUrl = toSignal(
    this.eventForm.controls.bannerUrl.valueChanges.pipe(startWith(this.eventForm.controls.bannerUrl.value || '')),
    { initialValue: this.eventForm.controls.bannerUrl.value || '' }
  );

  readonly allocatedStandingTickets = computed(() => {
    const mode = this.currentTicketingMode();
    if (mode === TicketingMode.StandingOnly) {
      return this.zones().reduce((sum, z) => sum + z.totalSeats, 0);
    }
    if (mode === TicketingMode.Hybrid) {
      return this.zones().filter(z => z.isStanding).reduce((sum, z) => sum + z.totalSeats, 0);
    }
    return 0;
  });

  readonly isStandingOverCeiling = computed(() => {
    const v = this.selectedVenue();
    if (!v || !v.standingCapacity || v.standingCapacity <= 0) return false;
    const mode = this.currentTicketingMode();
    if (mode === TicketingMode.StandingOnly || mode === TicketingMode.Hybrid) {
      return this.allocatedStandingTickets() > v.standingCapacity;
    }
    return false;
  });

  readonly dateValidationError = computed(() => {
    const fv = this.formValue();
    if (!fv.startTime || !fv.endTime || !fv.salesStartTime || !fv.salesEndTime) {
      return 'Vui lòng nhập đầy đủ 4 mốc thời gian biểu diễn và mở/đóng bán vé.';
    }
    const start = new Date(fv.startTime).getTime();
    const end = new Date(fv.endTime).getTime();
    const salesStart = new Date(fv.salesStartTime).getTime();
    const salesEnd = new Date(fv.salesEndTime).getTime();
    if ([start, end, salesStart, salesEnd].some(t => isNaN(t))) {
      return 'Định dạng thời gian không hợp lệ.';
    }
    if (end <= start) return 'Thời gian kết thúc biểu diễn phải sau thời gian bắt đầu.';
    if (salesEnd <= salesStart) return 'Thời gian đóng cổng bán vé phải sau thời gian mở bán.';
    if (salesEnd > start) return 'Thời gian đóng cổng bán vé không được sau giờ bắt đầu biểu diễn.';
    return null;
  });

  ngOnInit(): void {
    this.eventForm.controls.ticketingMode.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(mode => {
        if (!mode) return;
        const normalizedMode = Number(mode) as TicketingMode;
        if (!this.isModeSupported(normalizedMode)) {
          const v = this.selectedVenue();
          const fallback = v?.venueType === VenueType.StandingOnly
            ? TicketingMode.StandingOnly
            : TicketingMode.SeatedOnly;
          this.syncTicketingModeControl(fallback);
          this.toast.warning('Địa điểm đã chọn không hỗ trợ mô hình bán vé này.');
          if (v) this.rebuildZonesForMode(v, fallback);
          return;
        }
        this.currentTicketingMode.set(normalizedMode);
        const sv = this.selectedVenue();
        if (sv) {
          this.rebuildZonesForMode(sv, normalizedMode);
        }
      });
    this.loadVenues();
  }

  private syncTicketingModeControl(mode: TicketingMode): void {
    this.currentTicketingMode.set(mode);
    this.eventForm.controls.ticketingMode.setValue(mode, { emitEvent: false });
  }

  isModeSupported(mode: TicketingMode): boolean {
    const v = this.selectedVenue();
    if (!v || !v.venueType) return true;
    if (v.venueType === VenueType.SeatedOnly) return mode === TicketingMode.SeatedOnly;
    if (v.venueType === VenueType.StandingOnly) return mode === TicketingMode.StandingOnly;
    return true;
  }

  loadVenues(): void {
    this.loadingVenues.set(true);
    this.venueApi.getVenues({ status: VenueStatus.Approved }).subscribe({
      next: res => {
        this.loadingVenues.set(false);
        if (res.success && res.data && res.data.length > 0) {
          this.venues.set(res.data);
          this.eventForm.patchValue({ venueId: res.data[0].id });
          this.setupSelectedVenue(res.data[0]);
        }
      },
      error: err => {
        this.loadingVenues.set(false);
        this.toast.error(err?.message || 'Không thể tải danh sách địa điểm đã duyệt.');
      }
    });
  }

  onVenueSelectChange(): void {
    const venueId = this.eventForm.get('venueId')?.value;
    const v = this.venues().find(x => x.id === venueId);
    if (v) {
      this.setupSelectedVenue(v);
    } else {
      this.selectedVenue.set(null);
      this.venueSeats.set([]);
      this.zones.set([]);
    }
  }

  private setupSelectedVenue(summaryVenue: VenueItem): void {
    const reqId = ++this.venueRequestSeq;
    this.selectedVenue.set(summaryVenue);

    let effectiveMode = this.currentTicketingMode();
    if (summaryVenue.venueType === VenueType.SeatedOnly) {
      effectiveMode = TicketingMode.SeatedOnly;
      this.syncTicketingModeControl(effectiveMode);
    } else if (summaryVenue.venueType === VenueType.StandingOnly) {
      effectiveMode = TicketingMode.StandingOnly;
      this.syncTicketingModeControl(effectiveMode);
    } else {
      this.syncTicketingModeControl(effectiveMode);
    }

    if (summaryVenue.masterLayoutJson) {
      this.rebuildZonesForMode(summaryVenue, effectiveMode);
      return;
    }

    this.loadingLayout.set(true);
    this.venueApi.getVenueDetail(summaryVenue.id).subscribe({
      next: res => {
        if (reqId !== this.venueRequestSeq) return;
        this.loadingLayout.set(false);
        const detail = res.success && res.data ? res.data : summaryVenue;
        this.selectedVenue.set(detail);
        this.rebuildZonesForMode(detail, this.currentTicketingMode());
      },
      error: () => {
        if (reqId !== this.venueRequestSeq) return;
        this.loadingLayout.set(false);
        this.rebuildZonesForMode(summaryVenue, this.currentTicketingMode());
      }
    });
  }

  private rebuildZonesForMode(v: VenueItem, mode: TicketingMode): void {
    if (mode === TicketingMode.StandingOnly) {
      this.venueSeats.set([]);
      const cap = v.standingCapacity && v.standingCapacity > 0 ? v.standingCapacity : (v.totalCapacity || 500);
      this.zones.set([
        { name: 'Khu Vực Vé Đứng (Standing GA)', rows: ['GA'], colorHex: '#0284c7', price: 600000, totalSeats: cap, isStanding: true }
      ]);
      return;
    }

    const seatedZones: ZoneConfig[] = [];
    let parsedSeats: Array<{ id: string; row: string; number: string; zone: string }> = [];

    if (v.masterLayoutJson) {
      try {
        const layout = JSON.parse(v.masterLayoutJson) as ParsedMasterLayout;
        if (layout.seats && layout.seats.length > 0) {
          parsedSeats = layout.seats;
          const zoneGroup = new Map<string, Set<string>>();
          const zoneCounts = new Map<string, number>();

          for (const s of layout.seats) {
            const zLower = (s.zone || '').toLowerCase();
            if (zLower.includes('space') || zLower.includes('aisle')) continue;
            if (!zoneGroup.has(s.zone)) zoneGroup.set(s.zone, new Set());
            zoneGroup.get(s.zone)!.add(s.row);
            zoneCounts.set(s.zone, (zoneCounts.get(s.zone) || 0) + 1);
          }

          let idx = 0;
          for (const [zoneName, rowSet] of zoneGroup.entries()) {
            const matchedZone = layout.zones?.find(z => z.name.toLowerCase() === zoneName.toLowerCase());
            seatedZones.push({
              name: zoneName,
              rows: Array.from(rowSet).sort(),
              colorHex: matchedZone?.colorHex || (zoneName.toLowerCase().includes('vip') || idx === 0 ? '#00f0ff' : '#0284c7'),
              price: zoneName.toLowerCase().includes('vip') ? 1500000 : 800000,
              totalSeats: zoneCounts.get(zoneName) || 0,
              isStanding: false
            });
            idx++;
          }
        } else if (layout.zones && layout.zones.length > 0) {
          const seatsPerRow = layout.seatsPerRow || 10;
          layout.zones.forEach((z, i) => {
            seatedZones.push({
              name: z.name,
              rows: z.rows || [],
              colorHex: z.colorHex || (i === 0 ? '#00f0ff' : '#0284c7'),
              price: i === 0 ? 1500000 : 800000,
              totalSeats: (z.rows?.length || 0) * seatsPerRow,
              isStanding: false
            });
          });
        }
      } catch {
        // fallback below
      }
    }

    this.venueSeats.set(parsedSeats);

    if (seatedZones.length === 0) {
      const cap = v.seatedCapacity && v.seatedCapacity > 0 ? v.seatedCapacity : Math.min(60, v.totalCapacity || 60);
      const vipCount = Math.max(1, Math.floor(cap / 3));
      const stdCount = Math.max(1, cap - vipCount);
      seatedZones.push(
        { name: 'VIP Zone', rows: ['A', 'B'], colorHex: '#00f0ff', price: 1500000, totalSeats: vipCount, isStanding: false },
        { name: 'Standard Zone', rows: ['C', 'D'], colorHex: '#0284c7', price: 800000, totalSeats: stdCount, isStanding: false }
      );
    }

    if (mode === TicketingMode.Hybrid) {
      const standingCap = v.standingCapacity && v.standingCapacity > 0 ? v.standingCapacity : 200;
      seatedZones.push({
        name: 'Fanzone Sân Cỏ (Vé Đứng)',
        rows: ['STANDING'],
        colorHex: '#10b981',
        price: 550000,
        totalSeats: standingCap,
        isStanding: true
      });
    }

    this.zones.set(seatedZones);
  }

  onPriceChange(index: number, event: Event): void {
    const newPrice = Math.max(0, Number((event.target as HTMLInputElement).value) || 0);
    this.zones.update(list => list.map((z, idx) => idx === index ? { ...z, price: newPrice } : z));
  }

  onQuantityChange(index: number, event: Event): void {
    const newQty = Math.max(1, Number((event.target as HTMLInputElement).value) || 0);
    this.zones.update(list => list.map((z, idx) => idx === index ? { ...z, totalSeats: newQty } : z));
  }

  private formatDateForInput(d: Date): string {
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  }

  onSubmit(): void {
    this.eventForm.markAllAsTouched();
    if (this.eventForm.invalid || !this.selectedVenue()) {
      this.toast.warning('Vui lòng chọn địa điểm tổ chức và điền đầy đủ thông tin bắt buộc.');
      return;
    }

    const dateErr = this.dateValidationError();
    if (dateErr) {
      this.toast.warning(dateErr);
      return;
    }

    if (this.isStandingOverCeiling()) {
      this.toast.warning('Số lượng vé đứng vượt quá hạn mức PCCC tối đa của địa điểm.');
      return;
    }

    this.submitting.set(true);
    const fv = this.eventForm.getRawValue();
    const v = this.selectedVenue()!;
    const mode = this.currentTicketingMode();
    const isSeated = mode !== TicketingMode.StandingOnly;
    const initialStatus = this.auth.isAdmin()
      ? (Number(fv.initialStatus) || EventStatus.Published)
      : EventStatus.PendingApproval;

    this.eventApi.createEvent({
      venueId: v.id,
      venueName: v.name,
      venueAddress: `${v.address}, ${v.city}`,
      isSeated,
      ticketingMode: mode,
      initialStatus,
      title: fv.title,
      description: fv.description,
      bannerUrl: fv.bannerUrl,
      startTime: new Date(fv.startTime!).toISOString(),
      endTime: new Date(fv.endTime!).toISOString(),
      salesStartTime: new Date(fv.salesStartTime!).toISOString(),
      salesEndTime: new Date(fv.salesEndTime!).toISOString(),
      ticketTiers: this.zones().map(z => ({
        name: z.name,
        price: z.price,
        totalQuantity: z.totalSeats,
        colorHex: z.colorHex,
        isStanding: Boolean(z.isStanding) || mode === TicketingMode.StandingOnly
      })),
      generateRowsCount: isSeated ? 6 : null,
      generateSeatsPerRow: isSeated ? 10 : null
    }).subscribe({
      next: res => {
        this.submitting.set(false);
        if (res.success) {
          this.toast.success(
            this.auth.isAdmin()
              ? 'Khởi tạo show diễn liên kết địa điểm thành công!'
              : 'Đã tạo show diễn và gửi Ban quản trị sàn phê duyệt!'
          );
          this.router.navigate(['/admin/events']);
        }
      },
      error: err => {
        this.submitting.set(false);
        this.toast.error(err?.message || 'Lỗi khi tạo sự kiện.');
      }
    });
  }
}
