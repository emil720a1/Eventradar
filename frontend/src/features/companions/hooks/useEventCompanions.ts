import { useEffect, useState } from "react";
import { createCompanion, getCompanions } from "../api/companionsApi";
import type {
  CompanionRequest,
  NewCompanion,
} from "../../../shared/types/event";

export function useEventCompanions(eventId: number) {
  const [companions, setCompanions] = useState<CompanionRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setSent(false);
    getCompanions(eventId)
      .then((items) => {
        if (active) setCompanions(items);
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Не вдалося завантажити заявки.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [eventId]);

  async function join(input: NewCompanion) {
    setSubmitting(true);
    setError("");
    try {
      const created = await createCompanion(eventId, input);
      setCompanions((current) => [created, ...current]);
      setSent(true);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Не вдалося надіслати заявку. Спробуй ще раз.",
      );
      throw reason;
    } finally {
      setSubmitting(false);
    }
  }

  return {
    companions,
    loading,
    error,
    setError,
    submitting,
    sent,
    setSent,
    join,
  };
}
