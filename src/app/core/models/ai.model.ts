import { TicketingMode } from './event.model';
import { UiPreferenceAction } from './ui-preferences.model';

export type AiChatRole = 'user' | 'assistant';

export interface AiChatHistoryItem {
  role: AiChatRole;
  content: string;
}

export interface AiChatRequest {
  message: string;
  currentRoute: string;
  history: AiChatHistoryItem[];
}

export interface AiSuggestedEvent {
  id: string;
  title: string;
  slug: string;
  venueName: string;
  startTime: string;
  minPrice: number;
  maxPrice: number;
  remainingTickets: number;
  bannerUrl?: string | null;
  ticketingMode: TicketingMode;
}

export interface AiQuickAction {
  label: string;
  route: string;
}

export interface AiChatResponse {
  reply: string;
  suggestedEvents: AiSuggestedEvent[];
  quickActions: AiQuickAction[];
  followUpPrompts: string[];
  isFallback: boolean;
  model: string;
  uiAction?: UiPreferenceAction | null;
}

export interface AiUiMessage {
  id: string;
  role: AiChatRole;
  content: string;
  timestamp: string;
  suggestedEvents?: AiSuggestedEvent[];
  quickActions?: AiQuickAction[];
  followUpPrompts?: string[];
  isFallback?: boolean;
  isError?: boolean;
  appliedUiSummary?: string | null;
}
