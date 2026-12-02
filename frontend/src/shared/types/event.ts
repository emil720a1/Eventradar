export interface EventItem {
  id: number;
  title: string;
  description: string;
  category: string;
  location: string;
  startsAt: string;
  organizer: string;
  createdAt: string;
}

export interface CompanionRequest {
  id: number;
  eventId: number;
  name: string;
  telegram: string;
  role: string;
  comment: string;
  createdAt: string;
}

export type NewEvent = Omit<EventItem, "id" | "createdAt">;
export type NewCompanion = Pick<
  CompanionRequest,
  "name" | "telegram" | "role" | "comment"
>;
