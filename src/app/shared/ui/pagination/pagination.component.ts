import { Component, computed, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    @if (totalItems() > 0) {
      <div class="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-white/10 bg-canvas-card/40 text-xs">
        <div class="text-slate-400">
          Đang xem <strong class="text-white font-mono">{{ startItem() }}–{{ endItem() }}</strong> /
          <strong class="text-brand-cyan font-mono">{{ totalItems() }}</strong> mục
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3">
          <div class="flex items-center gap-1.5">
            <span class="text-[11px] text-slate-400">Hiển thị:</span>
            <select
              [ngModel]="pageSize()"
              (ngModelChange)="onPageSizeChange($event)"
              aria-label="Số dòng mỗi trang"
              class="input-glow rounded-lg px-2 py-1 text-xs font-mono bg-canvas">
              <option [ngValue]="10">10</option>
              <option [ngValue]="20">20</option>
              <option [ngValue]="50">50</option>
            </select>
          </div>

          <div class="flex items-center gap-1.5">
            <button
              type="button"
              (click)="goToPage(currentPage() - 1)"
              [disabled]="currentPage() <= 1"
              aria-label="Trang trước"
              class="btn-glass px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed">
              ← Trước
            </button>
            <span class="px-2.5 py-1 rounded-lg bg-canvas border border-white/10 font-mono text-xs text-white font-bold">
              {{ currentPage() }} / {{ totalPages() }}
            </span>
            <button
              type="button"
              (click)="goToPage(currentPage() + 1)"
              [disabled]="currentPage() >= totalPages()"
              aria-label="Trang sau"
              class="btn-glass px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed">
              Sau →
            </button>
          </div>
        </div>
      </div>
    }
  `
})
export class PaginationComponent {
  readonly totalItems = input<number>(0);
  readonly currentPage = input<number>(1);
  readonly pageSize = input<number>(10);

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalItems() / this.pageSize())));
  readonly startItem = computed(() => this.totalItems() === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1);
  readonly endItem = computed(() => Math.min(this.totalItems(), this.currentPage() * this.pageSize()));

  goToPage(page: number): void {
    const safe = Math.min(Math.max(1, page), this.totalPages());
    if (safe !== this.currentPage()) {
      this.pageChange.emit(safe);
    }
  }

  onPageSizeChange(size: number): void {
    this.pageSizeChange.emit(Number(size) || 10);
    this.pageChange.emit(1);
  }
}
