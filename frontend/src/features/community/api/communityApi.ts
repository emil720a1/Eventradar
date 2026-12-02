import { request } from "../../../shared/api/httpClient";
import type { EventItem } from "../../../shared/types/event";

export function getFavorites(): Promise<EventItem[]> {
  return request<EventItem[]>("/me/favorites");
}

export function setFavorite(
  eventId: number,
  favorite: boolean,
): Promise<void | { eventId: number; favorite: boolean }> {
  return request<void | { eventId: number; favorite: boolean }>(
    `/me/favorites/${eventId}`,
    { method: favorite ? "PUT" : "DELETE" },
  );
}

export function registerForEvent(
  eventId: number,
  status: "going" | "interested",
): Promise<{ eventId: number; status: string }> {
  return request<{ eventId: number; status: string }>(
    `/me/events/${eventId}/registration`,
    { method: "PUT", body: JSON.stringify({ status }) },
  );
}

export function cancelRegistration(eventId: number): Promise<void> {
  return request<void>(`/me/events/${eventId}/registration`, {
    method: "DELETE",
  });
}

export interface EventRegistration {
  eventId: number;
  status: "going" | "interested";
  title: string;
  category: string;
  location: string;
  startsAt: string;
}

export function getRegistrations(): Promise<EventRegistration[]> {
  return request<EventRegistration[]>("/me/events");
}
