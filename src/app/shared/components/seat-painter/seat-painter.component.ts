import { ChangeDetectionStrategy, Component, HostListener, OnInit, computed, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PainterSeatItem, ParsedMasterLayout } from '../../../core/models';
import {
  buildAcousticClubPreset,
  buildArena3BlockPreset,
  buildCatwalkPreset,
  buildRowNames,
  buildTheaterPreset,
  generateSeatGrid
} from './seat-layout.helper';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export interface SeatPainterChangeEvent {
  rows: string[];
  cols: number;
  seats: PainterSeatItem[];
  sellableCapacity: number;
}

@Component({
  selector: 'app-seat-painter',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CommonModule, FormsModule],
  templateUrl: './seat-painter.component.html'
})
export class SeatPainterComponent implements OnInit {
  readonly layoutChanged = output<SeatPainterChangeEvent>();

  readonly gridRowsCount = signal(6);
  readonly gridColsCount = signal(14);
  readonly currentBrush = signal<'VIP Zone' | 'Standard Zone' | 'Space'>('VIP Zone');
  readonly paintedSeats = signal<PainterSeatItem[]>([]);

  private isDragging = false;

  readonly activeRowNames = computed(() => buildRowNames(this.gridRowsCount()));
  readonly rowsWithSeats = computed(() => {
    const byRow = new Map<string, PainterSeatItem[]>();
    for (const s of this.paintedSeats()) {
      const list = byRow.get(s.row);
      if (list) list.push(s);
      else byRow.set(s.row, [s]);
    }
    return this.activeRowNames().map(row => ({
      row,
      seats: byRow.get(row) ?? []
    }));
  });
  readonly vipSeatsCount = computed(() => this.paintedSeats().filter(s => s.zone === 'VIP Zone').length);
  readonly stdSeatsCount = computed(() => this.paintedSeats().filter(s => s.zone === 'Standard Zone').length);
  readonly spaceSeatsCount = computed(() => this.paintedSeats().filter(s => s.zone === 'Space').length);
  readonly sellableCapacity = computed(() => this.vipSeatsCount() + this.stdSeatsCount());

  ngOnInit(): void {
    this.regenerateGrid();
  }

  onRowsChange(value: number): void {
    const safe = Math.min(Math.max(1, Number(value) || 1), 26);
    this.gridRowsCount.set(safe);
    this.regenerateGrid();
  }

  onColsChange(value: number): void {
    const safe = Math.min(Math.max(4, Number(value) || 4), 30);
    this.gridColsCount.set(safe);
    this.regenerateGrid();
  }

  regenerateGrid(): void {
    const seats = generateSeatGrid(this.gridRowsCount(), this.gridColsCount(), this.paintedSeats());
    this.paintedSeats.set(seats);
    this.emitChange();
  }

  startDragging(seat: PainterSeatItem, event: PointerEvent): void {
    event.preventDefault();
    this.isDragging = true;
    this.paintSeat(seat);
  }

  onSeatMouseEnter(seat: PainterSeatItem): void {
    if (this.isDragging) {
      this.paintSeat(seat);
    }
  }

  @HostListener('document:pointerup')
  @HostListener('document:pointercancel')
  stopDragging(): void {
    this.isDragging = false;
  }

  paintSeat(seat: PainterSeatItem): void {
    const brush = this.currentBrush();
    if (seat.zone === brush) return;
    this.paintedSeats.update(list => list.map(s => s.id === seat.id ? { ...s, zone: brush } : s));
    this.emitChange();
  }

  applyPreset(type: 'theater' | 'arena' | 'catwalk' | 'acoustic'): void {
    const preset = type === 'theater'
      ? buildTheaterPreset()
      : type === 'arena'
        ? buildArena3BlockPreset()
        : type === 'catwalk'
          ? buildCatwalkPreset()
          : buildAcousticClubPreset();

    this.gridRowsCount.set(preset.rows);
    this.gridColsCount.set(preset.cols);
    this.paintedSeats.set(preset.seats);
    this.emitChange();
  }

  resetAllToStandard(): void {
    this.paintedSeats.update(list => list.map(s => ({ ...s, zone: 'Standard Zone' as const })));
    this.emitChange();
  }

  resetDefault(): void {
    this.gridRowsCount.set(6);
    this.gridColsCount.set(14);
    this.paintedSeats.set([]);
    this.regenerateGrid();
  }

  loadLayout(layout: ParsedMasterLayout | null): void {
    if (!layout) {
      this.resetDefault();
      return;
    }

    const rawSeats = layout.seats || [];
    const uniqueRows = new Set<string>(layout.rows || []);
    let maxCol = layout.seatsPerRow || 0;
    let maxRowIdx = -1;

    for (const r of uniqueRows) {
      const idx = ALPHABET.indexOf(r.toUpperCase());
      if (idx > maxRowIdx) maxRowIdx = idx;
    }

    const normalizedSeats: PainterSeatItem[] = rawSeats.map(s => {
      const row = (s.row || 'A').toUpperCase();
      uniqueRows.add(row);
      const rIdx = ALPHABET.indexOf(row);
      if (rIdx > maxRowIdx) maxRowIdx = rIdx;
      const colInt = parseInt(String(s.number || '1'), 10) || 1;
      if (colInt > maxCol) maxCol = colInt;
      const numStr = String(colInt).padStart(2, '0');
      const zoneLower = (s.zone || '').toLowerCase();
      const zone: PainterSeatItem['zone'] =
        zoneLower.includes('space') || zoneLower.includes('aisle')
          ? 'Space'
          : zoneLower.includes('vip')
            ? 'VIP Zone'
            : 'Standard Zone';
      return {
        id: `${row}${numStr}`,
        row,
        number: numStr,
        zone
      };
    });

    const rowsCount = Math.min(Math.max(1, maxRowIdx + 1, uniqueRows.size || 6), 26);
    const colsCount = Math.min(Math.max(4, maxCol || 14), 30);

    this.gridRowsCount.set(rowsCount);
    this.gridColsCount.set(colsCount);
    const mergedSeats = generateSeatGrid(rowsCount, colsCount, normalizedSeats);
    this.paintedSeats.set(mergedSeats);
    this.emitChange();
  }

  private emitChange(): void {
    this.layoutChanged.emit({
      rows: this.activeRowNames(),
      cols: this.gridColsCount(),
      seats: this.paintedSeats(),
      sellableCapacity: this.sellableCapacity()
    });
  }
}
