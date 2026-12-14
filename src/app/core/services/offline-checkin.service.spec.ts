import { TestBed } from '@angular/core/testing';
import { OfflineCheckinService } from './offline-checkin.service';
import { OfflineTicket } from '../models';

describe('OfflineCheckinService', () => {
  let service: OfflineCheckinService;
  const eventId = 'evt-1111';

  const makeTicket = (overrides: Partial<OfflineTicket> = {}): OfflineTicket => ({
    ticketCode: 'TKT-001',
    qrCodeSignature: '{"payload":{"ticketCode":"TKT-001"},"sig":"abc"}',
    tierName: 'VIP',
    seatLabel: 'A01',
    customerName: 'Nguyen Van A',
    isCheckedIn: false,
    ...overrides
  });

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    service = TestBed.inject(OfflineCheckinService);
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should verify valid offline ticket, update signals, and block duplicate scan', () => {
    service.saveManifest(eventId, [makeTicket()]);
    expect(service.offlineCount()).toBe(1);
    expect(service.pendingSyncCount()).toBe(0);

    const first = service.verifyOffline(eventId, 'TKT-001');
    expect(first.status).toBe('SUCCESS');
    expect(service.pendingSyncCount()).toBe(1);

    const second = service.verifyOffline(eventId, 'TKT-001');
    expect(second.status).toBe('ALREADY_USED');
    expect(service.pendingSyncCount()).toBe(1);
  });

  it('should fail fast without mutating queue if saveManifest throws QuotaExceededError', () => {
    service.saveManifest(eventId, [makeTicket()]);

    spyOn(service, 'saveManifest').and.returnValue(false);
    const saveQueueSpy = spyOn(service, 'saveQueue').and.callThrough();

    const result = service.verifyOffline(eventId, 'TKT-001');
    expect(result.status).toBe('INVALID');
    expect(saveQueueSpy).not.toHaveBeenCalled();
    expect(service.getQueue(eventId).length).toBe(0);
    expect(service.getManifest(eventId)[0].isCheckedIn).toBeFalse();
  });

  it('should rollback manifest isCheckedIn and pendingSyncCount if saveQueue fails', () => {
    service.saveManifest(eventId, [makeTicket()]);

    spyOn(service, 'saveQueue').and.returnValue(false);

    const result = service.verifyOffline(eventId, 'TKT-001');
    expect(result.status).toBe('INVALID');
    expect(service.pendingSyncCount()).toBe(0);
    expect(service.getManifest(eventId)[0].isCheckedIn).toBeFalse();
  });

  it('should handle storage error gracefully in clearQueue', () => {
    spyOn(Storage.prototype, 'removeItem').and.throwError('Storage blocked');
    expect(() => service.clearQueue(eventId)).not.toThrow();
    expect(service.pendingSyncCount()).toBe(0);
  });

  it('should isolate activeEventId signals when mutating manifest or queue for another event', () => {
    const eventA = 'evt-A';
    const eventB = 'evt-B';
    service.saveManifest(eventA, [makeTicket({ ticketCode: 'TKT-A1' })]);
    service.refreshCounts(eventA);
    expect(service.offlineCount()).toBe(1);
    expect(service.pendingSyncCount()).toBe(0);

    service.saveManifest(eventB, [makeTicket({ ticketCode: 'TKT-B1' }), makeTicket({ ticketCode: 'TKT-B2' })]);
    service.saveQueue(eventB, [{ ticketCode: 'TKT-B1', scannedAt: new Date().toISOString() }]);
    service.clearQueue(eventB);

    // Signals for active event A must remain untouched
    expect(service.offlineCount()).toBe(1);
    expect(service.pendingSyncCount()).toBe(0);
  });
});
