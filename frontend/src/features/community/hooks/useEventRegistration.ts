import { useEffect, useState } from "react";
import {
  cancelRegistration,
  getRegistrations,
  registerForEvent,
} from "../api/communityApi";
import type { Account } from "../../../shared/types/event";

export function useEventRegistration(eventId: number, account: Account | null) {
  const [status, setStatus] = useState<"going" | "interested" | null>(null);
  const [loading, setLoading] = useState(Boolean(account));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    if (!account) {
      setStatus(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    getRegistrations()
      .then((items) => {
        if (active)
          setStatus(
            items.find((item) => item.eventId === eventId)?.status ?? null,
          );
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Не вдалося завантажити реєстрацію.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [account, eventId]);

  async function update(next: "going" | "interested" | null) {
    if (!account) return;
    setBusy(true);
    setError("");
    try {
      if (next) await registerForEvent(eventId, next);
      else await cancelRegistration(eventId);
      setStatus(next);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не вдалося оновити реєстрацію.",
      );
    } finally {
      setBusy(false);
    }
  }

  return { status, loading, busy, error, update };
}
