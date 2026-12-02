import { useState, type FormEvent } from "react";
import { useEventCompanions } from "../hooks/useEventCompanions";
import { Icon } from "../../../shared/components/Icon";
import type { NewCompanion } from "../../../shared/types/event";

const emptyCompanion = (): NewCompanion => ({
  name: "",
  telegram: "",
  role: "Шукаю команду",
  comment: "",
});

export function CompanionPanel({ eventId }: { eventId: number }) {
  const { companions, loading, error, submitting, sent, setSent, join } =
    useEventCompanions(eventId);
  const [draft, setDraft] = useState<NewCompanion>(emptyCompanion);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await join(draft);
      setDraft(emptyCompanion());
    } catch {
      // The hook keeps the API error for the form to display.
    }
  }

  return (
    <div className="companions-section">
      <div className="companions-heading">
        <div>
          <span className="section-kicker">Не йди сам(а)</span>
          <h3>Шукають компанію</h3>
        </div>
        <span className="companions-count">
          <Icon name="users" size={16} /> {companions.length}
        </span>
      </div>
      {loading && <p className="muted-note">Завантажуємо заявки...</p>}
      {!loading && companions.length === 0 && (
        <div className="no-companions">
          <span className="no-companions__icon">
            <Icon name="users" />
          </span>
          <p>Поки ніхто не шукає компанію. Можеш бути першим(ою)!</p>
        </div>
      )}
      {!loading && companions.length > 0 && (
        <div className="companion-list">
          {companions.map((person) => (
            <article className="companion-row" key={person.id}>
              <span className="person-avatar">
                {person.name.trim().charAt(0).toLocaleUpperCase("uk-UA") || "?"}
              </span>
              <span className="companion-row__copy">
                <b>{person.name}</b>
                <small>
                  {person.role}
                  {person.comment ? ` · ${person.comment}` : ""}
                </small>
              </span>
              <a
                className="telegram-link"
                href={`https://t.me/${person.telegram.replace(/^@/, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                Telegram <Icon name="arrow" size={13} />
              </a>
            </article>
          ))}
        </div>
      )}
      <aside className="join-panel">
        <span className="join-panel__badge">
          <Icon name="sparkles" size={15} /> Знайди своїх
        </span>
        <h3>Плануєш бути?</h3>
        <p>Залиш контакт — і домовся піти разом.</p>
        {sent ? (
          <div className="success-note" role="status">
            <span>
              <Icon name="check" />
            </span>
            <b>Заявку надіслано!</b>
            <small>Тебе побачать у списку тих, хто шукає компанію.</small>
            <button
              className="text-button"
              type="button"
              onClick={() => setSent(false)}
            >
              Надіслати ще одну
            </button>
          </div>
        ) : (
          <form className="form-stack form-stack--compact" onSubmit={submit}>
            <label className="form-field">
              <span>
                Твоє ім’я <b>*</b>
              </span>
              <input
                required
                maxLength={60}
                value={draft.name}
                onChange={(event) =>
                  setDraft({ ...draft, name: event.target.value })
                }
                placeholder="Як до тебе звертатися?"
              />
            </label>
            <label className="form-field">
              <span>
                Telegram <b>*</b>
              </span>
              <input
                required
                maxLength={80}
                value={draft.telegram}
                onChange={(event) =>
                  setDraft({ ...draft, telegram: event.target.value })
                }
                placeholder="@username"
              />
            </label>
            <label className="form-field">
              <span>
                Що шукаєш? <b>*</b>
              </span>
              <select
                required
                value={draft.role}
                onChange={(event) =>
                  setDraft({ ...draft, role: event.target.value })
                }
              >
                <option>Шукаю компанію</option>
                <option>Шукаю команду</option>
                <option>Хочу познайомитися</option>
                <option>Можу допомогти з організацією</option>
              </select>
            </label>
            <label className="form-field">
              <span>Кілька слів про себе</span>
              <textarea
                rows={2}
                maxLength={240}
                value={draft.comment}
                onChange={(event) =>
                  setDraft({ ...draft, comment: event.target.value })
                }
                placeholder="Що варто знати іншим?"
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button
              className="button button--dark button--full"
              type="submit"
              disabled={submitting}
            >
              {submitting ? "Надсилаємо..." : "Знайти компанію"}
              <Icon name="send" size={16} />
            </button>
            <small className="privacy-note">
              Твій Telegram буде видимий іншим учасникам.
            </small>
          </form>
        )}
      </aside>
    </div>
  );
}
