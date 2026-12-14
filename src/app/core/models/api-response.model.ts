export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
  errors?: string[];
}

// Re-export legacy core types for seamless backward compatibility
export { UserRole } from './auth.model';
export type { CurrentUser, AuthResult } from './auth.model';
export { TicketingMode } from './event.model';
export { VenueType } from './venue.model';
