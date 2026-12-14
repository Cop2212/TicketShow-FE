import { Component, HostListener, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { startWith } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { VenueApiService } from '../../../core/services/api/venue-api.service';
import { PainterSeatItem, ParsedMasterLayout, VenueItem, VenueStatus, VenueType } from '../../../core/models';
import { ToastService } from '../../../shared/ui/toast/toast.service';
import { ConfirmModalService } from '../../../shared/ui/confirm-modal/confirm-modal.service';
import { SeatPainterChangeEvent, SeatPainterComponent } from '../../../shared/components/seat-painter/seat-painter.component';
import { LoadingStateComponent } from '../../../shared/ui/loading-state/loading-state.component';
import { ErrorStateComponent } from '../../../shared/ui/error-state/error-state.component';
import { PaginationComponent } from '../../../shared/ui/pagination/pagination.component';
import { StatusBadgeComponent } from '../../../shared/ui/status-badge/status-badge.component';
import { ModalA11yDirective } from '../../../shared/directives/modal-a11y.directive';

interface LayoutPreviewRow {
  row: string;
  seats: Array<{ id: string; num: string; label: string; zone: string; color: string; isSpace: boolean }>;
}

@Component({
  selector: 'app-admin-venues',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    SeatPainterComponent,
    LoadingStateComponent,
    ErrorStateComponent,
    PaginationComponent,
    StatusBadgeComponent,
    ModalA11yDirective
  ],
  templateUrl: './admin-venues.component.html'
})
export class AdminVenuesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly venueApi = inject(VenueApiService);
  private readonly toast = inject(ToastService);
  private readonly confirmModal = inject(ConfirmModalService);
  readonly auth = inject(AuthService);

  @ViewChild(SeatPainterComponent) seatPainter?: SeatPainterComponent;

  readonly VenueStatus = VenueStatus;
  readonly VenueType = VenueType;

  readonly loading = signal(false);
  readonly actionLoading = signal(false);
  readonly savingVenue = signal(false);
  readonly loadingEditDetail = signal(false);
  readonly layoutLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly isFormModalOpen = signal(false);
  readonly editingVenueId = signal<string | null>(null);
  readonly editingVenueName = signal('');

  readonly venues = signal<VenueItem[]>([]);
  readonly selectedStatus = signal<number | null>(null);
  readonly searchTerm = signal('');
  readonly currentPage = signal(1);
  readonly pageSize = signal(10);

  readonly activeVenueModal = signal<VenueItem | null>(null);
  readonly parsedLayout = signal<ParsedMasterLayout | null>(null);

  private layoutRequestSeq = 0;
  private editRequestSeq = 0;

  readonly canManageVenues = computed(() => this.auth.isAdmin() || this.auth.isVenueOwner());

  readonly painterState = signal<SeatPainterChangeEvent>({
    rows: [],
    cols: 14,
    seats: [],
    sellableCapacity: 0
  });

  readonly venueForm = this.fb.group({
    name: ['', [Validators.required]],
    address: ['', [Validators.required]],
    city: ['Hà Nội', [Validators.required]],
    imageUrl: ['https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200'],
    description: ['Trung tâm tổ chức sự kiện tiêu chuẩn quốc tế với đầy đủ tiện ích và hệ thống ghế ngồi hiện đại.'],
    venueType: [VenueType.SeatedOnly, [Validators.required]],
    standingCapacity: [0, [Validators.min(0)]]
  });

  readonly selectedVenueType = toSignal(
    this.venueForm.controls.venueType.valueChanges.pipe(startWith(VenueType.SeatedOnly)),
    { initialValue: VenueType.SeatedOnly }
  );

  readonly standingCapacityValue = toSignal(
    this.venueForm.controls.standingCapacity.valueChanges.pipe(startWith(0)),
    { initialValue: 0 }
  );

  readonly standingCapacityInvalid = computed(() => {
    const type = Number(this.selectedVenueType()) || VenueType.SeatedOnly;
    if (type !== VenueType.StandingOnly && type !== VenueType.Hybrid) return false;
    return (Number(this.standingCapacityValue()) || 0) < 1;
  });

  readonly totalCalculatedCapacity = computed(() => {
    const type = Number(this.selectedVenueType()) || VenueType.SeatedOnly;
    const standing = Number(this.standingCapacityValue()) || 0;
    const seated = this.painterState().sellableCapacity;

    if (type === VenueType.SeatedOnly) return seated;
    if (type === VenueType.StandingOnly) return standing;
    return seated + standing;
  });

  readonly filteredVenues = computed(() => {
    let result = this.venues();
    const st = this.selectedStatus();
    if (st !== null) {
      result = result.filter(v => v.status === st);
    }

    const q = this.searchTerm().toLowerCase().trim();
    if (q) {
      result = result.filter(v =>
        v.name.toLowerCase().includes(q) ||
        v.address.toLowerCase().includes(q) ||
        v.city.toLowerCase().includes(q)
      );
    }
    return result;
  });

  readonly paginatedVenues = computed(() => {
    const start = (this.currentPage() - 1) * this.pageSize();
    return this.filteredVenues().slice(start, start + this.pageSize());
  });

  readonly layoutPreviewRows = computed<LayoutPreviewRow[]>(() => {
    const layout = this.parsedLayout();
    if (!layout) return [];

    const zoneColors = new Map<string, string>();
    for (const z of layout.zones || []) {
      zoneColors.set(z.name.toLowerCase(), z.colorHex || '#00f0ff');
    }

    const resolveColor = (zoneName: string): string => {
      const lower = zoneName.toLowerCase();
      if (zoneColors.has(lower)) return zoneColors.get(lower)!;
      if (lower.includes('vip')) return '#00f0ff';
      if (lower.includes('standard')) return '#0284c7';
      return '#10b981';
    };

    const rowMap = new Map<string, Array<{ id: string; num: string; label: string; zone: string; color: string; isSpace: boolean; col: number }>>();

    if (layout.seats && layout.seats.length > 0) {
      for (const s of layout.seats) {
        const row = (s.row || 'A').toUpperCase();
        const col = parseInt(String(s.number || '1'), 10) || 1;
        const num = String(col).padStart(2, '0');
        const zone = s.zone || 'Standard Zone';
        const isSpace = zone.toLowerCase().includes('space') || zone.toLowerCase().includes('aisle');
        if (!rowMap.has(row)) rowMap.set(row, []);
        rowMap.get(row)!.push({
          id: s.id || `${row}${num}`,
          num,
          label: `${row}${num}`,
          zone,
          color: resolveColor(zone),
          isSpace,
          col
        });
      }
    } else if (layout.rows && layout.rows.length > 0 && (layout.seatsPerRow || 0) > 0) {
      const cols = layout.seatsPerRow || 10;
      for (let rIdx = 0; rIdx < layout.rows.length; rIdx++) {
        const row = layout.rows[rIdx];
        const zone = rIdx < 2 ? 'VIP Zone' : 'Standard Zone';
        const list = [];
        for (let c = 1; c <= cols; c++) {
          const num = String(c).padStart(2, '0');
          list.push({
            id: `${row}${num}`,
            num,
            label: `${row}${num}`,
            zone,
            color: resolveColor(zone),
            isSpace: false,
            col: c
          });
        }
        rowMap.set(row, list);
      }
    }

    return Array.from(rowMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([row, seats]) => ({
        row,
        seats: seats.sort((a, b) => a.col - b.col)
      }));
  });

  readonly layoutSellableSeatsCount = computed(() => {
    return this.layoutPreviewRows().reduce(
      (sum, r) => sum + r.seats.filter(s => !s.isSpace).length,
      0
    );
  });

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.activeVenueModal()) {
      this.closeLayoutModal();
    } else if (this.isFormModalOpen()) {
      this.closeFormModal();
    }
  }

  ngOnInit(): void {
    this.loadVenues();
  }

  canEditVenue(v: VenueItem): boolean {
    if (this.auth.isAdmin()) return true;
    return this.auth.isVenueOwner() && v.ownerId === this.auth.currentUser()?.userId;
  }

  onSearchChange(val: string): void {
    this.searchTerm.set(val);
    this.currentPage.set(1);
  }

  onStatusChange(status: number | null): void {
    this.selectedStatus.set(status);
    this.currentPage.set(1);
  }

  loadVenues(): void {
    this.loading.set(true);
    this.errorMessage.set(null);
    const myVenuesOnly = !this.auth.isAdmin() && this.auth.isVenueOwner();
    this.venueApi.getVenues({ status: '', myVenuesOnly }).subscribe({
      next: res => {
        this.loading.set(false);
        if (res.success && res.data) {
          this.venues.set(res.data);
          this.currentPage.set(1);
        }
      },
      error: err => {
        this.loading.set(false);
        this.errorMessage.set(err?.message || 'Không thể tải danh sách địa điểm.');
      }
    });
  }

  openCreateModal(): void {
    const seq = ++this.editRequestSeq;
    this.editingVenueId.set(null);
    this.editingVenueName.set('');
    this.loadingEditDetail.set(false);
    this.venueForm.reset({
      name: '',
      address: '',
      city: 'Hà Nội',
      imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=1200',
      description: 'Trung tâm tổ chức sự kiện tiêu chuẩn quốc tế với đầy đủ tiện ích và hệ thống ghế ngồi hiện đại.',
      venueType: VenueType.SeatedOnly,
      standingCapacity: 0
    });
    this.isFormModalOpen.set(true);
    setTimeout(() => {
      if (seq === this.editRequestSeq && this.isFormModalOpen()) {
        this.seatPainter?.resetDefault();
      }
    }, 0);
  }

  openEditModal(v: VenueItem): void {
    const seq = ++this.editRequestSeq;
    this.editingVenueId.set(v.id);
    this.editingVenueName.set(v.name);
    this.loadingEditDetail.set(true);
    this.venueForm.reset({
      name: v.name,
      address: v.address,
      city: v.city,
      imageUrl: v.imageUrl || '',
      description: v.description || '',
      venueType: v.venueType ?? VenueType.SeatedOnly,
      standingCapacity: v.standingCapacity ?? 0
    });
    this.isFormModalOpen.set(true);

    this.venueApi.getVenueDetail(v.id).subscribe({
      next: res => {
        if (seq !== this.editRequestSeq) return;
        this.loadingEditDetail.set(false);
        const detail = res.success && res.data ? res.data : v;
        this.venueForm.patchValue({
          name: detail.name,
          address: detail.address,
          city: detail.city,
          imageUrl: detail.imageUrl || '',
          description: detail.description || '',
          venueType: detail.venueType ?? VenueType.SeatedOnly,
          standingCapacity: detail.standingCapacity ?? 0
        });
        const parsed = this.tryParseLayout(detail.masterLayoutJson);
        setTimeout(() => {
          if (seq === this.editRequestSeq && this.isFormModalOpen()) {
            this.seatPainter?.loadLayout(parsed);
          }
        }, 0);
      },
      error: () => {
        if (seq !== this.editRequestSeq) return;
        this.loadingEditDetail.set(false);
        const parsed = this.tryParseLayout(v.masterLayoutJson);
        setTimeout(() => {
          if (seq === this.editRequestSeq && this.isFormModalOpen()) {
            this.seatPainter?.loadLayout(parsed);
          }
        }, 0);
      }
    });
  }

  closeFormModal(): void {
    this.editRequestSeq++;
    this.isFormModalOpen.set(false);
    this.editingVenueId.set(null);
    this.loadingEditDetail.set(false);
  }

  onPainterChange(event: SeatPainterChangeEvent): void {
    this.painterState.set(event);
  }

  openLayoutModal(v: VenueItem): void {
    const seq = ++this.layoutRequestSeq;
    this.parsedLayout.set(null);
    this.activeVenueModal.set(v);

    const immediate = this.tryParseLayout(v.masterLayoutJson);
    if (immediate) {
      this.layoutLoading.set(false);
      this.parsedLayout.set(immediate);
      return;
    }

    this.layoutLoading.set(true);
    this.venueApi.getVenueDetail(v.id).subscribe({
      next: res => {
        if (seq !== this.layoutRequestSeq) return;
        this.layoutLoading.set(false);
        if (res.success && res.data?.masterLayoutJson) {
          this.parsedLayout.set(this.tryParseLayout(res.data.masterLayoutJson));
        }
      },
      error: () => {
        if (seq !== this.layoutRequestSeq) return;
        this.layoutLoading.set(false);
      }
    });
  }

  closeLayoutModal(): void {
    this.layoutRequestSeq++;
    this.activeVenueModal.set(null);
    this.layoutLoading.set(false);
  }

  private tryParseLayout(json?: string | null): ParsedMasterLayout | null {
    if (!json) return null;
    try {
      const parsed = JSON.parse(json) as ParsedMasterLayout | null;
      const hasLayoutData = Boolean(
        parsed && (
          (parsed.rows?.length || 0) > 0 ||
          (parsed.seats?.length || 0) > 0 ||
          (parsed.zones?.length || 0) > 0
        )
      );
      return hasLayoutData ? parsed : null;
    } catch {
      return null;
    }
  }

  async approveVenue(v: VenueItem, isApproved: boolean): Promise<void> {
    const actionText = isApproved
      ? 'PHÊ DUYỆT cho phép địa điểm này hoạt động trên sàn'
      : 'TẠM DỪNG hoạt động của địa điểm này';

    const confirmed = await this.confirmModal.confirm({
      title: isApproved ? 'Phê Duyệt Địa Điểm' : 'Tạm Dừng Địa Điểm',
      message: `Bạn có chắc chắn muốn ${actionText}?`,
      confirmText: isApproved ? 'Phê Duyệt' : 'Tạm Dừng',
      danger: !isApproved
    });
    if (!confirmed) return;

    this.actionLoading.set(true);
    this.venueApi.approveVenue(v.id, isApproved).subscribe({
      next: res => {
        this.actionLoading.set(false);
        this.toast.success(res.message || 'Cập nhật trạng thái địa điểm thành công.');
        this.loadVenues();
      },
      error: err => {
        this.actionLoading.set(false);
        this.toast.error(err?.message || 'Lỗi khi cập nhật trạng thái địa điểm.');
      }
    });
  }

  saveVenue(): void {
    this.venueForm.markAllAsTouched();
    const fv = this.venueForm.getRawValue();
    const type = Number(fv.venueType) || VenueType.SeatedOnly;
    const standingCap = Number(fv.standingCapacity) || 0;
    const painter = this.painterState();
    const seatedCap = type === VenueType.StandingOnly ? 0 : painter.sellableCapacity;
    const totalCap = type === VenueType.SeatedOnly
      ? seatedCap
      : (type === VenueType.StandingOnly ? standingCap : seatedCap + standingCap);
    const standingInvalid = (type === VenueType.StandingOnly || type === VenueType.Hybrid) && standingCap < 1;

    if (this.venueForm.invalid || totalCap <= 0 || standingInvalid) {
      this.toast.warning(standingInvalid
        ? 'Sân đứng / Hỗn hợp phải có sức chứa đứng (Standing Capacity) tối thiểu 1 chỗ.'
        : 'Vui lòng điền đầy đủ thông tin và đảm bảo sức chứa lớn hơn 0.');
      return;
    }

    this.savingVenue.set(true);

    const masterLayoutJson = type === VenueType.StandingOnly ? '{}' : JSON.stringify({
      rows: painter.rows,
      seatsPerRow: painter.cols,
      zones: [
        { name: 'VIP Zone', colorHex: '#00f0ff' },
        { name: 'Standard Zone', colorHex: '#0284c7' }
      ],
      seats: painter.seats as PainterSeatItem[]
    });

    const payload = {
      name: fv.name?.trim(),
      address: fv.address?.trim(),
      city: fv.city?.trim(),
      imageUrl: fv.imageUrl?.trim(),
      description: fv.description?.trim(),
      venueType: type,
      seatedCapacity: seatedCap,
      standingCapacity: type === VenueType.SeatedOnly ? 0 : standingCap,
      totalCapacity: totalCap,
      masterLayoutJson
    };

    const editId = this.editingVenueId();
    const req$ = editId
      ? this.venueApi.updateVenue(editId, { id: editId, ...payload })
      : this.venueApi.createVenue(payload);

    req$.subscribe({
      next: res => {
        this.savingVenue.set(false);
        if (res.success) {
          this.toast.success(
            editId
              ? `Cập nhật địa điểm "${fv.name}" thành công!`
              : `Đăng ký địa điểm "${fv.name}" thành công! Tổng sức chứa: ${totalCap} chỗ.`
          );
          this.closeFormModal();
          this.loadVenues();
        }
      },
      error: err => {
        this.savingVenue.set(false);
        this.toast.error(err?.message || (editId ? 'Lỗi khi cập nhật địa điểm.' : 'Lỗi khi đăng ký địa điểm.'));
      }
    });
  }

  getVenueTypeLabel(type?: VenueType): string {
    switch (type) {
      case VenueType.StandingOnly: return 'Sân đứng';
      case VenueType.Hybrid: return 'Hỗn hợp SVĐ';
      default: return 'Ghế ngồi';
    }
  }
}
