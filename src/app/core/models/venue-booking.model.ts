export enum VenueBookingStatus {
  Pending = 1,
  Confirmed = 2,
  Rejected = 3,
  Cancelled = 4
}

export interface VenueBookingItem {
  id: string;
  bookingCode: string;
  venueId: string;
  venueName: string;
  venueAddress: string;
  venueCity: string;
  organizerId: string;
  organizerName: string;
  startTime: string;
  endTime: string;
  priceQuote: number;
  note?: string;
  rejectionReason?: string;
  status: VenueBookingStatus;
  eventId?: string;
  eventTitle?: string;
}

export interface SlotAvailabilityResult {
  isAvailable: boolean;
  message: string;
  startTime: string;
  endTime: string;
  conflictingBookingCode?: string | null;
}

export interface RequestVenueBookingPayload {
  venueId: string;
  startTime: string;
  endTime: string;
  priceQuote: number;
  note?: string;
}
