import type { EventItem } from "../../../shared/types/event";
import { formatDate } from "../../../shared/lib/date";
import { Icon } from "../../../shared/components/Icon";

const tones = ["lilac", "peach", "mint", "blue"] as const;

interface EventCardProps {
  event: EventItem;
  saved: boolean;
  index: number;
  onOpen: (event: EventItem) => void;
  onSave: (id: number) => void;
}

export function EventCard({
  event,
  saved,
  index,
  onOpen,
  onSave,
}: EventCardProps) {
  const tone = tones[index % tones.length];

  return (
    <article className={`event-card event-card--${tone}`}>
      <div className="event-card__art" aria-hidden="true">
        <span className="art-orbit art-orbit--one" />
        <span className="art-orbit art-orbit--two" />
        <span className="art-spark">✳</span>
        <span className="art-dot art-dot--one" />
        <span className="art-dot art-dot--two" />
        <span className="art-dot art-dot--three" />
      </div>
      <div className="event-card__top">
        <span className="category-pill">{event.category}</span>
        <button
          className={`icon-button save-button ${saved ? "is-saved" : ""}`}
          type="button"
          aria-label={saved ? "Прибрати зі збережених" : "Зберегти подію"}
          aria-pressed={saved}
          onClick={() => onSave(event.id)}
        >
          <Icon name="bookmark" size={17} />
        </button>
      </div>
      <div className="event-card__date">
        <span>
          {formatDate(event.startsAt, { day: "2-digit", month: "short" })}
        </span>
        <span className="event-card__time">
          <Icon name="clock" size={14} />{" "}
          {formatDate(event.startsAt, { hour: "2-digit", minute: "2-digit" })}
        </span>
      </div>
      <button
        className="event-card__body"
        type="button"
        onClick={() => onOpen(event)}
      >
        <span className="event-card__eyebrow">
          {event.organizer || "Студентська спільнота"}
        </span>
        <span className="event-card__title">{event.title}</span>
        <span className="event-card__description">
          {event.description ||
            "Дізнайся більше про подію та приєднуйся до спільноти."}
        </span>
      </button>
      <div className="event-card__footer">
        <span className="event-location">
          <Icon name="pin" size={16} />
          {event.location}
        </span>
        <button
          className="round-arrow"
          type="button"
          aria-label={`Відкрити ${event.title}`}
          onClick={() => onOpen(event)}
        >
          <Icon name="arrow" size={17} />
        </button>
      </div>
    </article>
  );
}
