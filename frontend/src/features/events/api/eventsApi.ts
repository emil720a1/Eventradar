import { request } from "../../../shared/api/httpClient";
import type { EventItem, NewEvent } from "../../../shared/types/event";

export function getEvents(): Promise<EventItem[]> {
  return request<EventItem[]>("/events");
}

export function createEvent(event: NewEvent): Promise<EventItem> {
  return request<EventItem>("/events", {
    method: "POST",
    body: JSON.stringify(event),
  });
}
