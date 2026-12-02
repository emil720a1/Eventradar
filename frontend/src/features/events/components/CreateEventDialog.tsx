import { useState, type FormEvent } from "react";
import { Icon } from "../../../shared/components/Icon";
import { localDateInput } from "../../../shared/lib/date";
import type { NewEvent } from "../../../shared/types/event";

interface CreateEventDialogProps {
  onClose: () => void;
  onCreate: (event: NewEvent) => Promise<unknown>;
}

const emptyEvent = (): NewEvent => ({
  title: "",
  description: "",
  category: "Хакатон",
  location: "",
  startsAt: localDateInput(),
  organizer: "Студентська спільнота",
});

export function CreateEventDialog({
  onClose,
  onCreate,
}: CreateEventDialogProps) {
  const [draft, setDraft] = useState<NewEvent>(emptyEvent);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await onCreate({
        ...draft,
        startsAt: new Date(draft.startsAt).toISOString(),
      });
      onClose();
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не вдалося створити подію. Спробуй ще раз.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <section
        className="dialog-card dialog-card--create"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-title"
      >
        <div className="dialog-header">
          <div>
            <span className="section-kicker">Поділися ідеєю</span>
            <h2 id="create-title">Створити подію</h2>
            <p>Розкажи, кого хочеш побачити поруч.</p>
          </div>
          <button
            className="icon-button dialog-close"
            type="button"
            aria-label="Закрити"
            onClick={onClose}
          >
            <Icon name="close" />
          </button>
        </div>
        <form className="form-stack" onSubmit={submit}>
          <label className="form-field">
            <span>
              Назва події <b>*</b>
            </span>
            <input
              required
              maxLength={160}
              value={draft.title}
              onChange={(event) =>
                setDraft({ ...draft, title: event.target.value })
              }
              placeholder="Наприклад, Kyiv Student Hackathon"
            />
          </label>
          <label className="form-field">
            <span>Короткий опис</span>
            <textarea
              rows={3}
              maxLength={5000}
              value={draft.description}
              onChange={(event) =>
                setDraft({ ...draft, description: event.target.value })
              }
              placeholder="Що буде відбуватися? Для кого ця подія?"
            />
          </label>
          <div className="form-row">
            <label className="form-field">
              <span>
                Категорія <b>*</b>
              </span>
              <input
                required
                maxLength={80}
                list="event-categories"
                value={draft.category}
                onChange={(event) =>
                  setDraft({ ...draft, category: event.target.value })
                }
                placeholder="Хакатон"
              />
              <datalist id="event-categories">
                {["Хакатон", "Лекція", "Зустріч", "Дозвілля", "Воркшоп"].map(
                  (category) => (
                    <option key={category} value={category} />
                  ),
                )}
              </datalist>
            </label>
            <label className="form-field">
              <span>
                Дата й час <b>*</b>
              </span>
              <input
                required
                type="datetime-local"
                min={localDateInput(0)}
                value={draft.startsAt}
                onChange={(event) =>
                  setDraft({ ...draft, startsAt: event.target.value })
                }
              />
            </label>
          </div>
          <label className="form-field">
            <span>
              Місце проведення <b>*</b>
            </span>
            <input
              required
              maxLength={160}
              value={draft.location}
              onChange={(event) =>
                setDraft({ ...draft, location: event.target.value })
              }
              placeholder="Місто, адреса або посилання"
            />
          </label>
          <label className="form-field">
            <span>
              Організатор <b>*</b>
            </span>
            <input
              required
              maxLength={160}
              value={draft.organizer}
              onChange={(event) =>
                setDraft({ ...draft, organizer: event.target.value })
              }
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="dialog-actions">
            <button
              className="button button--light"
              type="button"
              disabled={submitting}
              onClick={onClose}
            >
              Скасувати
            </button>
            <button
              className="button button--dark"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Публікуємо..." : "Опублікувати подію"}
              <Icon name="arrow" size={16} />
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
