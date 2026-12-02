import { useEffect, useState } from "react";
import { getEvents, type EventItem } from "../api/client";

export function EventList() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getEvents(category)
      .then((items) => { if (active) setEvents(items); })
      .catch((err: unknown) => { if (active) setError(err instanceof Error ? err.message : "Не вдалося завантажити події"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category]);

  return (
    <section className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Події поруч</h1>
          <p className="mt-1 text-slate-600">Знайди подію та людей зі схожими інтересами.</p>
        </div>
        <select
          className="rounded-lg border border-slate-300 bg-white px-3 py-2"
          aria-label="Фільтр за категорією"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          <option value="">Усі категорії</option>
          <option value="Хакатон">Хакатони</option>
          <option value="Лекція">Лекції</option>
          <option value="Дозвілля">Дозвілля</option>
        </select>
      </div>

      {loading && <p className="text-slate-600">Завантаження подій…</p>}
      {error && <p role="alert" className="rounded-lg bg-red-50 p-4 text-red-700">{error}</p>}
      {!loading && !error && events.length === 0 && <p className="text-slate-600">Подій у цій категорії поки немає.</p>}

      <div className="grid gap-4 md:grid-cols-2">
        {events.map((event) => (
          <article key={event.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between gap-3">
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-700">{event.category}</span>
              <time className="text-sm text-slate-500" dateTime={event.startsAt}>
                {new Intl.DateTimeFormat("uk-UA", { dateStyle: "medium", timeStyle: "short" }).format(new Date(event.startsAt))}
              </time>
            </div>
            <h2 className="text-xl font-semibold text-slate-900">{event.title}</h2>
            <p className="mt-2 line-clamp-3 text-slate-600">{event.description}</p>
            <div className="mt-4 flex flex-wrap justify-between gap-2 text-sm text-slate-500">
              <span>{event.location}</span><span>Організатор: {event.organizer}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
