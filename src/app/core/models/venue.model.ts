export enum VenueStatus {
  Draft = 1,
  PendingApproval = 2,
  Approved = 3,
  Suspended = 4
}

export enum VenueType {
  SeatedOnly = 1,
  StandingOnly = 2,
  Hybrid = 3
}

export interface PainterSeatItem {
  id: string;
  row: string;
  number: string;
  zone: 'VIP Zone' | 'Standard Zone' | 'Space';
}

export interface ParsedMasterLayout {
  rows?: string[];
  seatsPerRow?: number;
  zones?: Array<{ name: string; rows?: string[]; colorHex?: string }>;
  seats?: Array<{ id: string; row: string; number: string; zone: string }>;
}

export interface VenueItem {
  id: string;
  name: string;
  slug: string;
  description?: string;
  address: string;
  city: string;
  imageUrl?: string;
  totalCapacity: number;
  status: VenueStatus;
  ownerId: string;
  ownerName: string;
  venueType?: VenueType;
  seatedCapacity?: number;
  standingCapacity?: number;
  masterLayoutJson?: string;
}
