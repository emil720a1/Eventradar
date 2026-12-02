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

export interface EventPage {
  items: EventItem[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface Account {
  id: number;
  name: string;
  email: string;
  role: "student" | "organizer" | "admin";
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: number;
  user: Account;
}

export type NewEvent = Omit<EventItem, "id" | "createdAt">;
export type NewCompanion = Pick<
  CompanionRequest,
  "name" | "telegram" | "role" | "comment"
>;
