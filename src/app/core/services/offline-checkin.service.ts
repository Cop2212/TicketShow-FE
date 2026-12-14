import { Injectable, signal } from '@angular/core';
import { CheckInResult, OfflineCheckInQueueItem, OfflineTicket } from '../models';

const MANIFEST_PREFIX = 'offline_manifest_';
const QUEUE_PREFIX = 'offline_checkin_queue_';

@Injectable({ providedIn: 'root' })
export class OfflineCheckinService {
  readonly offlineCount = signal(0);
  readonly pendingSyncCount = signal(0);
  private activeEventId: string | null = null;

  private isEventActive(eventId: string): boolean {
    return !this.activeEventId || this.activeEventId === eventId;
  }

  refreshCounts(eventId: string | null): void {
    this.activeEventId = eventId;
    if (!eventId) {
      this.offlineCount.set(0);
      this.pendingSyncCount.set(0);
      return;
    }
    this.offlineCount.set(this.getManifest(eventId).length);
    this.pendingSyncCount.set(this.getQueue(eventId).length);
  }

  getManifest(eventId: string): OfflineTicket[] {
    try {
      const raw = localStorage.getItem(`${MANIFEST_PREFIX}${eventId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveManifest(eventId: string, tickets: OfflineTicket[]): boolean {
    try {
      const queuedCodes = new Set(this.getQueue(eventId).map(q => q.ticketCode.toUpperCase()));
      const merged = queuedCodes.size > 0
        ? tickets.map(t => queuedCodes.has(t.ticketCode.toUpperCase()) ? { ...t, isCheckedIn: true } : t)
        : tickets;

      localStorage.setItem(`${MANIFEST_PREFIX}${eventId}`, JSON.stringify(merged));
      if (this.isEventActive(eventId)) {
        this.offlineCount.set(merged.length);
      }
      return true;
    } catch {
      return false;
    }
  }

  getQueue(eventId: string): OfflineCheckInQueueItem[] {
    try {
      const raw = localStorage.getItem(`${QUEUE_PREFIX}${eventId}`);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  saveQueue(eventId: string, queue: OfflineCheckInQueueItem[]): boolean {
    try {
      localStorage.setItem(`${QUEUE_PREFIX}${eventId}`, JSON.stringify(queue));
      if (this.isEventActive(eventId)) {
        this.pendingSyncCount.set(queue.length);
      }
      return true;
    } catch {
      return false;
    }
  }

  clearQueue(eventId: string): void {
    try {
      localStorage.removeItem(`${QUEUE_PREFIX}${eventId}`);
    } catch {
      // ignore storage errors on clear
    }
    if (this.isEventActive(eventId)) {
      this.pendingSyncCount.set(0);
    }
  }

  verifyOffline(eventId: string, qrInput: string): CheckInResult {
    const manifest = this.getManifest(eventId);
    if (manifest.length === 0) {
      return {
        status: 'INVALID',
        message: 'CHƯA NẠP DỮ LIỆU OFFLINE! Vui lòng bấm "Nạp Offline" khi có mạng.'
      };
    }

    let ticketCode = qrInput.trim();
    let isStructuredQr = false;

    try {
      const parsed = JSON.parse(qrInput);
      if (parsed && typeof parsed === 'object') {
        isStructuredQr = true;
        ticketCode = parsed?.payload?.ticketCode || parsed?.ticketCode || '';
      }
    } catch {
      // fallback raw ticketCode
    }

    const found = manifest.find(t => {
      if (isStructuredQr) {
        return t.qrCodeSignature === qrInput.trim() &&
          (!ticketCode || t.ticketCode.toLowerCase() === String(ticketCode).toLowerCase());
      }
      return t.ticketCode.toLowerCase() === ticketCode.toLowerCase();
    });

    if (!found) {
      return {
        status: 'INVALID',
        message: 'MÃ VÉ KHÔNG HỢP LỆ (Offline Check - Không tồn tại trong Manifest)',
        ticketCode
      };
    }

    if (found.isCheckedIn) {
      return {
        status: 'ALREADY_USED',
        message: 'CẢNH BÁO GIAN LẬN (Offline): Vé này đã được check-in trước đó!',
        ticketCode: found.ticketCode,
        customerName: found.customerName,
        tierName: found.tierName,
        seatLabel: found.seatLabel
      };
    }

    const previousState = found.isCheckedIn;
    found.isCheckedIn = true;
    const savedManifest = this.saveManifest(eventId, manifest);
    if (!savedManifest) {
      found.isCheckedIn = previousState;
      return {
        status: 'INVALID',
        message: 'Bộ nhớ trình duyệt đã đầy, không thể lưu lượt quét offline! Vui lòng đồng bộ bớt dữ liệu.',
        ticketCode: found.ticketCode
      };
    }

    const queue = this.getQueue(eventId);
    queue.push({
      ticketCode: found.ticketCode,
      scannedAt: new Date().toISOString(),
      notes: isStructuredQr ? 'Offline scan' : 'Offline manual code'
    });
    const savedQueue = this.saveQueue(eventId, queue);
    if (!savedQueue) {
      queue.pop();
      found.isCheckedIn = previousState;
      this.saveManifest(eventId, manifest);
      if (this.isEventActive(eventId)) {
        this.pendingSyncCount.set(queue.length);
      }
      return {
        status: 'INVALID',
        message: 'Bộ nhớ trình duyệt đã đầy, không thể lưu lượt quét offline! Vui lòng đồng bộ bớt dữ liệu.',
        ticketCode: found.ticketCode
      };
    }

    return {
      status: 'SUCCESS',
      message: 'VÉ HỢP LỆ (Chế độ Offline) - Đã lưu vào hàng đợi đồng bộ!',
      ticketCode: found.ticketCode,
      customerName: found.customerName,
      tierName: found.tierName,
      seatLabel: found.seatLabel,
      checkedInAt: new Date().toISOString()
    };
  }
}
