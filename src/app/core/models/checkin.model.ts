export interface CheckInResult {
  status: 'SUCCESS' | 'ALREADY_USED' | 'INVALID' | 'WRONG_EVENT';
  message: string;
  ticketCode?: string;
  customerName?: string;
  tierName?: string;
  seatLabel?: string;
  checkedInAt?: string;
}

export interface OfflineTicket {
  ticketCode: string;
  qrCodeSignature: string;
  tierName: string;
  seatLabel: string;
  customerName: string;
  isCheckedIn: boolean;
}

export interface OfflineCheckInQueueItem {
  ticketCode: string;
  scannedAt: string;
  notes?: string;
}

export interface BatchSyncResult {
  totalSubmitted: number;
  successfullySynced: number;
  alreadyCheckedInCount: number;
  notFoundCount: number;
}

export interface CheckInStats {
  totalTickets: number;
  checkedInCount: number;
  remainingCount: number;
  checkInRate: number;
}
