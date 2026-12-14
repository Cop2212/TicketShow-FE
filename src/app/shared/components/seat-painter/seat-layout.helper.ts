import { PainterSeatItem } from '../../../core/models';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function buildRowNames(rowCount: number): string[] {
  const safeRows = Math.min(Math.max(1, rowCount), 26);
  return Array.from({ length: safeRows }, (_, r) => ALPHABET[r]);
}

export function generateSeatGrid(
  rowsCount: number,
  colsCount: number,
  existingSeats: PainterSeatItem[] = []
): PainterSeatItem[] {
  const rows = Math.min(Math.max(1, rowsCount || 1), 26);
  const cols = Math.min(Math.max(4, colsCount || 4), 30);

  const existingMap: Record<string, PainterSeatItem['zone']> = {};
  for (const s of existingSeats) {
    existingMap[s.id] = s.zone;
  }

  const seats: PainterSeatItem[] = [];
  for (let r = 0; r < rows; r++) {
    const rowName = ALPHABET[r];
    const isFrontRow = r < 2;

    for (let c = 1; c <= cols; c++) {
      const numStr = c.toString().padStart(2, '0');
      const id = `${rowName}${numStr}`;
      seats.push({
        id,
        row: rowName,
        number: numStr,
        zone: existingMap[id] || (isFrontRow ? 'VIP Zone' : 'Standard Zone')
      });
    }
  }
  return seats;
}

export function buildTheaterPreset(): { rows: number; cols: number; seats: PainterSeatItem[] } {
  const rows = 7;
  const cols = 14;
  const seats = generateSeatGrid(rows, cols).map(s => {
    const colNum = parseInt(s.number, 10);
    if (colNum === 7) return { ...s, zone: 'Space' as const };
    const isVip = ['A', 'B', 'C'].includes(s.row) && colNum >= 4 && colNum <= 11;
    return { ...s, zone: (isVip ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone' };
  });
  return { rows, cols, seats };
}

export function buildArena3BlockPreset(): { rows: number; cols: number; seats: PainterSeatItem[] } {
  const rows = 8;
  const cols = 18;
  const seats = generateSeatGrid(rows, cols).map(s => {
    const colNum = parseInt(s.number, 10);
    if (colNum === 6 || colNum === 13) return { ...s, zone: 'Space' as const };
    const isVip = ['A', 'B', 'C', 'D'].includes(s.row) && colNum >= 7 && colNum <= 12;
    return { ...s, zone: (isVip ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone' };
  });
  return { rows, cols, seats };
}

export function buildCatwalkPreset(): { rows: number; cols: number; seats: PainterSeatItem[] } {
  const rows = 8;
  const cols = 16;
  const seats = generateSeatGrid(rows, cols).map(s => {
    const colNum = parseInt(s.number, 10);
    const inFront = ['A', 'B', 'C', 'D', 'E'].includes(s.row);
    if (inFront && (colNum === 8 || colNum === 9)) return { ...s, zone: 'Space' as const };
    const isVip = inFront && [6, 7, 10, 11].includes(colNum);
    return { ...s, zone: (isVip ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone' };
  });
  return { rows, cols, seats };
}

export function buildAcousticClubPreset(): { rows: number; cols: number; seats: PainterSeatItem[] } {
  const rows = 4;
  const cols = 10;
  const seats = generateSeatGrid(rows, cols).map(s => ({
    ...s,
    zone: (s.row === 'A' ? 'VIP Zone' : 'Standard Zone') as 'VIP Zone' | 'Standard Zone'
  }));
  return { rows, cols, seats };
}
