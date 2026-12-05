const RESTAURANT_TIMEZONE = "Africa/Tunis";
// Tunisia has used a fixed UTC+1 offset without DST since 2008.
const RESTAURANT_UTC_OFFSET = "+01:00";

export function restaurantDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: RESTAURANT_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function restaurantDayRange(date: Date = new Date()): {
  start: Date;
  end: Date;
  dayLabel: string;
} {
  const key = restaurantDateKey(date);
  const start = new Date(`${key}T00:00:00${RESTAURANT_UTC_OFFSET}`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  const dayLabel = new Intl.DateTimeFormat("fr-FR", {
    timeZone: RESTAURANT_TIMEZONE,
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(date);

  return { start, end, dayLabel };
}
