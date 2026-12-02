export const API_BASE_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";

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

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const message = await response.text();
    throw new Error(message || `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
}

export function getEvents(category = ""): Promise<EventItem[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  return request<EventItem[]>(`/events${query}`);
}
