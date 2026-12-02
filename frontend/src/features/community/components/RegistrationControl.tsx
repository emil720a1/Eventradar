import { useEventRegistration } from "../hooks/useEventRegistration";
import { useAuth } from "../../auth/context/AuthContext";
import { Icon } from "../../../shared/components/Icon";

export function RegistrationControl({
  eventId,
  onAuthRequired,
}: {
  eventId: number;
  onAuthRequired: () => void;
}) {
  const { account } = useAuth();
  const registration = useEventRegistration(eventId, account);

  return (
    <section className="registration-card" aria-label="Реєстрація на подію">
      <div>
        <span className="section-kicker">Твій план</span>
        <h3>Плануєш бути?</h3>
        <p>Повідом організаторам, як ти налаштований.</p>
      </div>
      {!account ? (
        <button
          className="button button--dark button--small"
          type="button"
          onClick={onAuthRequired}
        >
          Увійти для реєстрації <Icon name="arrow" size={15} />
        </button>
      ) : (
        <div className="registration-actions">
          <button
            className={`registration-choice ${registration.status === "going" ? "is-active" : ""}`}
            type="button"
            disabled={registration.busy || registration.loading}
            aria-pressed={registration.status === "going"}
            onClick={() =>
              void registration.update(
                registration.status === "going" ? null : "going",
              )
            }
          >
            {registration.status === "going" ? "✓ Піду" : "Я піду"}
          </button>
          <button
            className={`registration-choice ${registration.status === "interested" ? "is-active" : ""}`}
            type="button"
            disabled={registration.busy || registration.loading}
            aria-pressed={registration.status === "interested"}
            onClick={() =>
              void registration.update(
                registration.status === "interested" ? null : "interested",
              )
            }
          >
            {registration.status === "interested" ? "✓ Цікаво" : "Цікаво"}
          </button>
        </div>
      )}
      {registration.error && (
        <p className="form-error" role="alert">
          {registration.error}
        </p>
      )}
    </section>
  );
}
