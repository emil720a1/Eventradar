import { useEffect, useMemo, useState } from "react";
import type { EventItem } from "../shared/types/event";
import { useEventCatalog } from "../features/events/hooks/useEventCatalog";
import { EventCatalog } from "../features/events/components/EventCatalog";
import { CreateEventDialog } from "../features/events/components/CreateEventDialog";
import { EventDetailsDialog } from "../features/events/components/EventDetailsDialog";
import { SiteHeader } from "../widgets/SiteHeader";
import { HeroSection } from "../widgets/HeroSection";
import { CommunityBanner } from "../widgets/CommunityBanner";
import { SiteFooter } from "../widgets/SiteFooter";

export function App() {
  const catalog = useEventCatalog();
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);

  const thisWeekCount = useMemo(() => {
    const now = Date.now();
    const weekEnd = now + 7 * 24 * 60 * 60 * 1000;
    return catalog.events.filter(({ startsAt }) => {
      const date = Date.parse(startsAt);
      return date >= now && date <= weekEnd;
    }).length;
  }, [catalog.events]);

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.getElementById("event-search")?.focus();
      }
      if (event.key === "Escape") {
        setActiveEvent(null);
        setShowCreate(false);
      }
    };
    document.addEventListener("keydown", onShortcut);
    return () => document.removeEventListener("keydown", onShortcut);
  }, []);

  useEffect(() => {
    document.body.classList.toggle(
      "dialog-open",
      Boolean(activeEvent || showCreate),
    );
    return () => document.body.classList.remove("dialog-open");
  }, [activeEvent, showCreate]);

  return (
    <div className="app-shell">
      <SiteHeader
        savedCount={catalog.savedCount}
        savedOnly={catalog.savedOnly}
        onSavedClick={() => catalog.setSavedOnly((value) => !value)}
        onCreateClick={() => setShowCreate(true)}
      />
      <main id="top">
        <HeroSection
          eventCount={catalog.events.length}
          thisWeekCount={thisWeekCount}
          onCreateClick={() => setShowCreate(true)}
        />
        <EventCatalog
          events={catalog.filteredEvents}
          categories={catalog.categories}
          category={catalog.category}
          query={catalog.query}
          savedOnly={catalog.savedOnly}
          savedIds={catalog.savedIds}
          loading={catalog.loading}
          error={catalog.error}
          onCategoryChange={catalog.setCategory}
          onQueryChange={catalog.setQuery}
          onSavedToggle={catalog.toggleSaved}
          onSavedFilterClear={() => {
            catalog.setQuery("");
            catalog.setCategory("Усі події");
            catalog.setSavedOnly(false);
          }}
          onRetry={() => void catalog.refresh()}
          onOpenEvent={setActiveEvent}
        />
        <CommunityBanner onCreateClick={() => setShowCreate(true)} />
      </main>
      <SiteFooter />
      {showCreate && (
        <CreateEventDialog
          onClose={() => setShowCreate(false)}
          onCreate={catalog.publishEvent}
        />
      )}
      {activeEvent && (
        <EventDetailsDialog
          event={activeEvent}
          index={catalog.events.findIndex((item) => item.id === activeEvent.id)}
          onClose={() => setActiveEvent(null)}
        />
      )}
    </div>
  );
}
