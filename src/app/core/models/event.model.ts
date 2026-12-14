export enum EventStatus {
  Draft = 1,
  Published = 2,
  Closed = 3,
  Finished = 4,
  PendingApproval = 5,
  Cancelled = 6
}

export enum TicketingMode {
  SeatedOnly = 1,
  StandingOnly = 2,
  Hybrid = 3
}

export interface TicketTierItem {
  id: string;
  name: string;
  price: number;
  totalQuantity: number;
  soldQuantity: number;
  colorHex: string;
  isStanding?: boolean;
  holdQuantity?: number;
}

export interface SeatItem {
  id: string;
  ticketTierId: string;
  tierName: string;
  rowName: string;
  seatNumber: string;
  status: 'Available' | 'Locked' | 'Sold';
  price: number;
  colorHex: string;
}

export interface EventSummary {
  id: string;
  title: string;
  slug: string;
  description?: string;
  bannerUrl?: string;
  venueName: string;
  venueAddress?: string;
  startTime: string;
  endTime: string;
  salesStartTime: string;
  salesEndTime: string;
  status: EventStatus;
  ticketTiers: TicketTierItem[];
  venueId?: string;
  venueBookingId?: string;
  isSeated?: boolean;
  ticketingMode?: TicketingMode;
  organizerId?: string;
  organizerName?: string;
}

export interface EventDetail extends EventSummary {
  seats: SeatItem[];
}
