import { request } from "../../../shared/api/httpClient";
import type {
  EventItem,
  EventPage,
  NewEvent,
} from "../../../shared/types/event";

export function getEvents(): Promise<EventItem[]> {
  return request<EventItem[]>("/events");
}

export function createEvent(event: NewEvent): Promise<EventItem> {
  return request<EventItem>("/events", {
    method: "POST",
    body: JSON.stringify(event),
  });
}

export function searchEvents(
  filters: {
    q?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  } = {},
): Promise<EventPage> {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== "") query.set(key, String(value));
  }
  return request<EventPage>(`/v1/events?${query}`);
}
