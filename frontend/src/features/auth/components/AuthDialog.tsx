import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { Icon } from "../../../shared/components/Icon";

interface AuthDialogProps {
  notice?: string;
  onClose: () => void;
}

export function AuthDialog({ notice, onClose }: AuthDialogProps) {
  const { signIn, signUp } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (mode === "login") await signIn(email, password);
      else await signUp(name, email, password);
      onClose();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Не вдалося виконати запит.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onClose();
      }}
    >
      <section
        className="dialog-card auth-dialog-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-title"
      >
        <div className="dialog-header">
          <div>
            <span className="section-kicker">EventRadar спільнота</span>
            <h2 id="auth-title">
              {mode === "login" ? "Раді бачити знову" : "Створи акаунт"}
            </h2>
            <p>
              {mode === "login"
                ? "Увійди, щоб зберігати події та реєструватися."
                : "Реєстрація створює акаунт студента."}
            </p>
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
        {notice && (
          <p className="auth-notice" role="status">
            {notice}
          </p>
        )}
        <form className="form-stack" onSubmit={submit}>
          {mode === "register" && (
            <label className="form-field">
              <span>
                Ім’я <b>*</b>
              </span>
              <input
                required
                minLength={2}
                maxLength={80}
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </label>
          )}
          <label className="form-field">
            <span>
              Email <b>*</b>
            </span>
            <input
              required
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>
              Пароль <b>*</b>
            </span>
            <input
              required
              type="password"
              minLength={mode === "register" ? 10 : 1}
              maxLength={128}
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              value={password}
              onChange={(event) => setPassword(event.target.value)}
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
            disabled={busy}
          >
            {busy
              ? "Зачекай..."
              : mode === "login"
                ? "Увійти"
                : "Зареєструватися"}
            <Icon name="arrow" size={16} />
          </button>
        </form>
        <p className="auth-switch">
          {mode === "login" ? "Ще немає акаунта?" : "Вже маєш акаунт?"}{" "}
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login" ? "Зареєструватися" : "Увійти"}
          </button>
        </p>
      </section>
    </div>
  );
}
