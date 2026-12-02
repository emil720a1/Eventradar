import { request } from "../../../shared/api/httpClient";
import type {
  CompanionRequest,
  NewCompanion,
} from "../../../shared/types/event";

export function getCompanions(eventId: number): Promise<CompanionRequest[]> {
  return request<CompanionRequest[]>(`/events/${eventId}/companions`);
}

export function createCompanion(
  eventId: number,
  companion: NewCompanion,
): Promise<CompanionRequest> {
  return request<CompanionRequest>(`/events/${eventId}/companions`, {
    method: "POST",
    body: JSON.stringify(companion),
  });
}
