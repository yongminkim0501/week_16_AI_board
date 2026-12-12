// Seed timestamps without an offset represent Korea Standard Time (UTC+09:00).
export function normalizeTimestamp(timestamp: string) {
  return /(?:Z|[+-]\d{2}:\d{2})$/i.test(timestamp)
    ? timestamp
    : `${timestamp}+09:00`;
}

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Seoul",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

export function displayDate(timestamp: string) {
  const parts = dateFormatter.formatToParts(
    new Date(normalizeTimestamp(timestamp)),
  );
  return ["year", "month", "day"]
    .map((type) => parts.find((part) => part.type === type)?.value)
    .join(".");
}

export function bodyExcerpt(body: string, limit = 100) {
  const text = body.replace(/\s+/g, " ").trim();
  return text.length > limit ? `${text.slice(0, limit)}…` : text;
}
