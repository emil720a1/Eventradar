export function formatDate(
  date: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const value = new Date(date);
  return Number.isNaN(value.getTime())
    ? "Дата уточнюється"
    : new Intl.DateTimeFormat("uk-UA", options).format(value);
}

export function localDateInput(daysAhead = 2): string {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);
  date.setHours(18, 0, 0, 0);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
