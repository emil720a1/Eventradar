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
import { AuthDialog } from "../features/auth/components/AuthDialog";
import { useAuth } from "../features/auth/context/AuthContext";
import { useFavorites } from "../features/community/hooks/useFavorites";

export function App() {
  const { account, signOut } = useAuth();
  const favorites = useFavorites(account);
  const catalog = useEventCatalog(favorites.ids);
  const [activeEvent, setActiveEvent] = useState<EventItem | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [authNotice, setAuthNotice] = useState("");

  const thisWeekCount = useMemo(() => {
    const now = Date.now();
    const weekEnd = now + 7 * 24 * 60 * 60 * 1000;
    return catalog.allEvents.filter(({ startsAt }) => {
      const date = Date.parse(startsAt);
      return date >= now && date <= weekEnd;
    }).length;
  }, [catalog.allEvents]);

  function requestAuthentication(notice = "") {
    setAuthNotice(notice);
    setShowAuth(true);
  }

  function requestEventCreation() {
    if (!account) {
      requestAuthentication(
        "Щоб створювати події, увійди як організатор. Після реєстрації адміністратор може надати цю роль.",
      );
    } else if (account.role !== "organizer" && account.role !== "admin") {
      requestAuthentication(
        "Зараз у тебе роль студента. Публікувати події можуть організатори й адміністратори; звернись до адміністратора, щоб отримати роль організатора.",
      );
    } else {
      setShowCreate(true);
    }
  }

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
      Boolean(activeEvent || showCreate || showAuth),
    );
    return () => document.body.classList.remove("dialog-open");
  }, [activeEvent, showAuth, showCreate]);

  return (
    <div className="app-shell">
      <SiteHeader
        savedCount={favorites.ids.length}
        savedOnly={catalog.savedOnly}
        onSavedClick={() => catalog.setSavedOnly((value) => !value)}
        onCreateClick={requestEventCreation}
        account={account}
        onAuthClick={() => requestAuthentication()}
        onSignOut={signOut}
      />
      <main id="top">
        <HeroSection
          eventCount={catalog.allEvents.length}
          thisWeekCount={thisWeekCount}
          onCreateClick={requestEventCreation}
        />
        <EventCatalog
          events={catalog.events}
          categories={catalog.categories}
          category={catalog.category}
          query={catalog.query}
          savedOnly={catalog.savedOnly}
          savedIds={favorites.ids}
          loading={catalog.loading}
          error={catalog.error}
          savedError={favorites.error}
          totalCount={catalog.resultCount}
          hasMore={catalog.hasMore}
          onCategoryChange={catalog.setCategory}
          onQueryChange={catalog.setQuery}
          onSavedToggle={(id) => void favorites.toggle(id)}
          onSavedFilterClear={() => {
            catalog.setQuery("");
            catalog.setCategory("Усі події");
            catalog.setSavedOnly(false);
          }}
          onRetry={() => void catalog.refresh()}
          onOpenEvent={setActiveEvent}
          onLoadMore={catalog.loadMore}
        />
        <CommunityBanner onCreateClick={requestEventCreation} />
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
          index={catalog.allEvents.findIndex(
            (item) => item.id === activeEvent.id,
          )}
          onClose={() => setActiveEvent(null)}
          onAuthRequired={() =>
            requestAuthentication(
              "Увійди, щоб повідомити організатору, що плануєш бути на події.",
            )
          }
        />
      )}
      {showAuth && (
        <AuthDialog
          notice={authNotice}
          onClose={() => {
            setShowAuth(false);
            setAuthNotice("");
          }}
        />
      )}
    </div>
  );
}
