import type { EventItem } from "../../../shared/types/event";
import { formatDate } from "../../../shared/lib/date";
import { Icon } from "../../../shared/components/Icon";
import { CompanionPanel } from "../../companions/components/CompanionPanel";
import { RegistrationControl } from "../../community/components/RegistrationControl";

const tones = ["lilac", "peach", "mint", "blue"] as const;

export function EventDetailsDialog({
  event,
  index,
  onClose,
  onAuthRequired,
}: {
  event: EventItem;
  index: number;
  onClose: () => void;
  onAuthRequired: () => void;
}) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(click) => {
        if (click.target === click.currentTarget) onClose();
      }}
    >
      <section
        className="dialog-card dialog-card--details"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
      >
        <div
          className={`detail-cover detail-cover--${tones[index % tones.length]}`}
        >
          <span className="category-pill">{event.category}</span>
          <button
            className="icon-button dialog-close"
            type="button"
            aria-label="Закрити"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
          <span className="detail-cover__star" aria-hidden="true">
            ✳
          </span>
        </div>
        <div className="detail-content">
          <div className="detail-main">
            <span className="section-kicker">{event.organizer}</span>
            <h2 id="detail-title">{event.title}</h2>
            <p className="detail-description">
              {event.description || "Організатор ще не додав опис цієї події."}
            </p>
            <div className="detail-facts">
              <div>
                <span className="detail-fact-icon">
                  <Icon name="calendar" />
                </span>
                <span>
                  <small>Коли</small>
                  <b>
                    {formatDate(event.startsAt, {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                    })}
                  </b>
                  <em>
                    {formatDate(event.startsAt, {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </em>
                </span>
              </div>
              <div>
                <span className="detail-fact-icon">
                  <Icon name="pin" />
                </span>
                <span>
                  <small>Де</small>
                  <b>{event.location}</b>
                  <em>Приходь трохи раніше</em>
                </span>
              </div>
            </div>
            <RegistrationControl
              eventId={event.id}
              onAuthRequired={onAuthRequired}
            />
            <CompanionPanel eventId={event.id} />
          </div>
        </div>
      </section>
    </div>
  );
}
