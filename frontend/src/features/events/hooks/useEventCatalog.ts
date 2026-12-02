import { useCallback, useEffect, useMemo, useState } from "react";
import { createEvent, getEvents } from "../api/eventsApi";
import type { EventItem, NewEvent } from "../../../shared/types/event";

const SAVED_KEY = "eventradar:saved-events";

function readSavedEvents(): number[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(SAVED_KEY) ?? "[]");
    return Array.isArray(saved)
      ? saved.filter((id): id is number => Number.isInteger(id))
      : [];
  } catch {
    return [];
  }
}

export function useEventCatalog() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [savedIds, setSavedIds] = useState(readSavedEvents);
  const [category, setCategory] = useState("Усі події");
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const items = await getEvents();
      setEvents(
        items.sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt)),
      );
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не вдалося завантажити події.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => {
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
    } catch {
      // The catalog still works when browser storage is disabled.
    }
  }, [savedIds]);

  const categories = useMemo(
    () => [
      "Усі події",
      ...new Set(events.map((event) => event.category).filter(Boolean)),
    ],
    [events],
  );
  const filteredEvents = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("uk-UA");
    return events.filter((event) => {
      const matchesCategory =
        category === "Усі події" ||
        event.category.toLocaleLowerCase("uk-UA") ===
          category.toLocaleLowerCase("uk-UA");
      const matchesSaved = !savedOnly || savedIds.includes(event.id);
      const searchable =
        `${event.title} ${event.description} ${event.location} ${event.organizer} ${event.category}`.toLocaleLowerCase(
          "uk-UA",
        );
      return (
        matchesCategory &&
        matchesSaved &&
        (!normalized || searchable.includes(normalized))
      );
    });
  }, [category, events, query, savedIds, savedOnly]);

  function toggleSaved(id: number) {
    setSavedIds((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id],
    );
  }

  async function publishEvent(input: NewEvent) {
    const created = await createEvent(input);
    setEvents((current) =>
      [...current, created].sort(
        (a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt),
      ),
    );
    return created;
  }

  return {
    events,
    filteredEvents,
    categories,
    savedIds,
    savedCount: savedIds.length,
    category,
    setCategory,
    query,
    setQuery,
    savedOnly,
    setSavedOnly,
    loading,
    error,
    refresh,
    toggleSaved,
    publishEvent,
  };
}
