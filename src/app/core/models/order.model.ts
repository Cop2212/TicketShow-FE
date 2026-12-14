export interface ReservationResult {
  orderId: string;
  orderCode: string;
  totalAmount: number;
  expiresAt: string;
  remainingSeconds: number;
  seats: Array<{ seatId: string; label: string; tierName: string; price: number }>;
  accessToken?: string | null;
}

export interface OrderDetailTicket {
  id: string;
  ticketCode: string;
  eventTitle?: string;
  venueName?: string;
  startTime?: string;
  tierName?: string;
  seatLabel: string;
  status: string;
  qrCodeImage: string;
}

export interface OrderDetailResponse {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  totalAmount: number;
  paymentStatus: string;
  expiresAt: string;
  tickets: OrderDetailTicket[];
  remainingSeconds?: number;
  paymentQrCodeImage?: string | null;
}

export interface OrderListItem {
  id: string;
  orderCode: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  totalAmount: number;
  paymentStatus: 'Pending' | 'Paid' | 'Failed' | 'Refunded';
  paymentGateway?: string;
  transactionId?: string;
  expiresAt: string;
  createdAt: string;
  ticketsCount: number;
  eventTitle?: string;
  seats: string[];
}

export interface UserTicket {
  id: string;
  ticketCode: string;
  eventId: string;
  eventTitle: string;
  venueName: string;
  startTime: string;
  endTime: string;
  tierName: string;
  price: number;
  seatLabel: string;
  status: 'Valid' | 'CheckedIn' | 'Cancelled';
  checkedInAt?: string;
  qrData: string;
  qrCodeImage: string;
}
