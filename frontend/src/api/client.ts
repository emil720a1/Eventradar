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

let accessToken: string | undefined;

export function setAccessToken(token?: string): void {
  accessToken = token;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      ...init?.headers,
    },
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { error?: string } | null;
    const message = body?.error ?? `Request failed (${response.status})`;
    throw new Error(message || `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function getEvents(category = ""): Promise<EventItem[]> {
  const query = category ? `?category=${encodeURIComponent(category)}` : "";
  return request<EventItem[]>(`/events${query}`);
}

export function searchEvents(filters: {
  q?: string;
  category?: string;
  location?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
} = {}): Promise<EventPage> {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  return request<EventPage>(`/v1/events?${query.toString()}`);
}

export function registerAccount(input: { name: string; email: string; password: string }): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(input) });
}

export function login(input: { email: string; password: string }): Promise<AuthResponse> {
  return request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(input) });
}

export function getCurrentAccount(): Promise<Account> {
  return request<Account>("/me");
}

export function setEventFavorite(eventId: number, favorite: boolean): Promise<void | { eventId: number; favorite: boolean }> {
  return request<void | { eventId: number; favorite: boolean }>(`/me/favorites/${eventId}`, {
    method: favorite ? "PUT" : "DELETE",
  });
}

export function registerForEvent(eventId: number, status: "going" | "interested"): Promise<{ eventId: number; status: string }> {
  return request<{ eventId: number; status: string }>(`/me/events/${eventId}/registration`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}
