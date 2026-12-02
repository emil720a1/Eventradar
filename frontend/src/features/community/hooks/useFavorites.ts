import { useEffect, useState } from "react";
import { getFavorites, setFavorite } from "../api/communityApi";
import type { Account } from "../../../shared/types/event";

const STORAGE_KEY = "eventradar:saved-events";

function readLocalFavorites(): number[] {
  try {
    const saved: unknown = JSON.parse(
      localStorage.getItem(STORAGE_KEY) ?? "[]",
    );
    return Array.isArray(saved)
      ? saved.filter((id): id is number => Number.isInteger(id))
      : [];
  } catch {
    return [];
  }
}

export function useFavorites(account: Account | null) {
  const [ids, setIds] = useState(readLocalFavorites);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setError("");
    if (account) {
      const localFavorites = readLocalFavorites();
      Promise.all(
        localFavorites.map((id) =>
          setFavorite(id, true).catch(() => undefined),
        ),
      )
        .then(() => getFavorites())
        .then((events) => {
          if (active) {
            setIds(events.map((event) => event.id));
            try {
              localStorage.removeItem(STORAGE_KEY);
            } catch {
              // The account copy is already saved on the server.
            }
          }
        })
        .catch((reason: unknown) => {
          if (active)
            setError(
              reason instanceof Error
                ? reason.message
                : "Не вдалося завантажити збережене.",
            );
        });
    } else {
      setIds(readLocalFavorites());
    }
    return () => {
      active = false;
    };
  }, [account]);

  useEffect(() => {
    if (account) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
    } catch {
      // Favorites remain available for the current session when storage is disabled.
    }
  }, [account, ids]);

  async function toggle(id: number) {
    setError("");
    const favorite = !ids.includes(id);
    if (account) {
      try {
        await setFavorite(id, favorite);
      } catch (reason) {
        setError(
          reason instanceof Error
            ? reason.message
            : "Не вдалося оновити збережене.",
        );
        return;
      }
    }
    setIds((current) =>
      favorite ? [...current, id] : current.filter((value) => value !== id),
    );
  }

  return { ids, error, toggle };
}
