import type { EventItem } from "../../../shared/types/event";
import { Icon } from "../../../shared/components/Icon";
import { EventCard } from "./EventCard";

interface EventCatalogProps {
  events: EventItem[];
  categories: string[];
  category: string;
  query: string;
  savedOnly: boolean;
  savedIds: number[];
  loading: boolean;
  error: string;
  savedError: string;
  totalCount: number;
  hasMore: boolean;
  onCategoryChange: (category: string) => void;
  onQueryChange: (query: string) => void;
  onSavedToggle: (id: number) => void;
  onSavedFilterClear: () => void;
  onRetry: () => void;
  onOpenEvent: (event: EventItem) => void;
  onLoadMore: () => void;
}

export function EventCatalog({
  events,
  categories,
  category,
  query,
  savedOnly,
  savedIds,
  loading,
  error,
  savedError,
  totalCount,
  hasMore,
  onCategoryChange,
  onQueryChange,
  onSavedToggle,
  onSavedFilterClear,
  onRetry,
  onOpenEvent,
  onLoadMore,
}: EventCatalogProps) {
  const count = events.length;

  return (
    <section
      className="discovery-section"
      id="events"
      aria-labelledby="events-title"
    >
      <div className="section-heading">
        <div>
          <div className="section-kicker">
            Афіша спільноти <span />
          </div>
          <h2 id="events-title">Що відбувається</h2>
          <p>Обери, що тобі до душі, — решта знайдеться сама.</p>
        </div>
        <div className="section-total">
          <strong>
            {(savedOnly ? count : totalCount).toString().padStart(2, "0")}
          </strong>
          <span>{savedOnly ? "у збереженому" : "подій у добірці"}</span>
        </div>
      </div>

      <div className="discovery-toolbar">
        <div
          className="category-tabs"
          role="group"
          aria-label="Категорії подій"
        >
          {categories.map((item) => (
            <button
              key={item}
              className={`category-tab ${category === item ? "is-active" : ""}`}
              type="button"
              aria-pressed={category === item}
              onClick={() => onCategoryChange(item)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="search-field">
          <Icon name="search" size={18} />
          <span className="sr-only">Пошук подій</span>
          <input
            id="event-search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Знайти подію..."
            type="search"
          />
          <kbd>⌘ K</kbd>
        </label>
      </div>

      {savedError && (
        <p className="inline-alert" role="alert">
          {savedError}
        </p>
      )}

      {error && (
        <div className="state-panel state-panel--error" role="alert">
          <div className="state-panel__icon">
            <Icon name="refresh" size={22} />
          </div>
          <div>
            <h3>Не вдалося завантажити афішу</h3>
            <p>{error}</p>
            <button className="text-button" type="button" onClick={onRetry}>
              Спробувати ще раз <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      )}
      {loading && !error && (
        <div className="event-grid" aria-label="Завантаження подій">
          {[0, 1, 2].map((item) => (
            <div className="event-skeleton" key={item}>
              <span />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      )}
      {!loading && !error && count > 0 && (
        <div className="event-grid">
          {events.map((event, index) => (
            <EventCard
              key={event.id}
              event={event}
              index={index}
              saved={savedIds.includes(event.id)}
              onOpen={onOpenEvent}
              onSave={onSavedToggle}
            />
          ))}
        </div>
      )}
      {!loading && !error && count === 0 && (
        <div className="state-panel state-panel--empty">
          <div className="state-panel__icon">
            <Icon name={savedOnly ? "bookmark" : "search"} size={22} />
          </div>
          <div>
            <h3>{savedOnly ? "Тут поки тихо" : "Нічого не знайшлося"}</h3>
            <p>
              {savedOnly
                ? "Збережи подію, щоб повернутися до неї пізніше."
                : "Спробуй змінити запит або обрати іншу категорію."}
            </p>
            <button
              className="text-button"
              type="button"
              onClick={onSavedFilterClear}
            >
              Показати всі події <Icon name="arrow" size={15} />
            </button>
          </div>
        </div>
      )}
      {!loading && !error && hasMore && (
        <div className="catalog-pagination">
          <span>
            {events.length} із {totalCount}
          </span>
          <button
            className="button button--light"
            type="button"
            onClick={onLoadMore}
          >
            Показати ще <Icon name="chevron" size={16} />
          </button>
        </div>
      )}
    </section>
  );
}
