import { useCallback, useEffect, useMemo, useState } from "react";
import { createEvent, getEvents, searchEvents } from "../api/eventsApi";
import type { EventItem, NewEvent } from "../../../shared/types/event";

const PAGE_SIZE = 9;

export function useEventCatalog(savedIds: number[]) {
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [results, setResults] = useState<EventItem[]>([]);
  const [category, setCategoryValue] = useState("Усі події");
  const [query, setQueryValue] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [catalogError, setCatalogError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const refresh = useCallback(() => setReloadKey((value) => value + 1), []);

  useEffect(() => {
    let active = true;
    getEvents()
      .then((events) => {
        if (active) setAllEvents(events);
      })
      .catch((reason: unknown) => {
        if (active)
          setCatalogError(
            reason instanceof Error
              ? reason.message
              : "Не вдалося завантажити категорії.",
          );
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = window.setTimeout(
      () => {
        searchEvents({
          q: query.trim(),
          category: category === "Усі події" ? undefined : category,
          page,
          pageSize: PAGE_SIZE,
        })
          .then((response) => {
            if (!active) return;
            setResults((current) =>
              page === 1 ? response.items : [...current, ...response.items],
            );
            setTotal(response.total);
            setTotalPages(response.totalPages);
            setSearchError("");
          })
          .catch((reason: unknown) => {
            if (active)
              setSearchError(
                reason instanceof Error
                  ? reason.message
                  : "Не вдалося знайти події.",
              );
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      },
      query ? 220 : 0,
    );
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [category, page, query, reloadKey]);

  const categories = useMemo(
    () => [
      "Усі події",
      ...new Set(allEvents.map((event) => event.category).filter(Boolean)),
    ],
    [allEvents],
  );
  const savedEvents = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("uk-UA");
    return allEvents.filter((event) => {
      const matchesSaved = savedIds.includes(event.id);
      const matchesCategory =
        category === "Усі події" ||
        event.category.toLocaleLowerCase("uk-UA") ===
          category.toLocaleLowerCase("uk-UA");
      const searchable =
        `${event.title} ${event.description} ${event.location} ${event.organizer} ${event.category}`.toLocaleLowerCase(
          "uk-UA",
        );
      return (
        matchesSaved &&
        matchesCategory &&
        (!normalized || searchable.includes(normalized))
      );
    });
  }, [allEvents, category, query, savedIds]);

  function setCategory(value: string) {
    setPage(1);
    setCategoryValue(value);
  }

  function setQuery(value: string) {
    setPage(1);
    setQueryValue(value);
  }

  async function publishEvent(input: NewEvent) {
    const created = await createEvent(input);
    setAllEvents((current) => [...current, created]);
    setCategory("Усі події");
    setQuery("");
    setSavedOnly(false);
    setPage(1);
    refresh();
    return created;
  }

  return {
    events: savedOnly ? savedEvents : results,
    allEvents,
    categories,
    resultCount: savedOnly ? savedEvents.length : total,
    savedOnly,
    setSavedOnly,
    category,
    setCategory,
    query,
    setQuery,
    loading,
    error: searchError || catalogError,
    refresh,
    loadMore: () => setPage((current) => Math.min(current + 1, totalPages)),
    hasMore: !savedOnly && page < totalPages,
    publishEvent,
  };
}
