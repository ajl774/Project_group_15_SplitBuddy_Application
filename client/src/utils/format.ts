export const money = (amount: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(amount);

/** Formats whole cents, e.g. 1250 -> "$12.50". */
// "|| 0" turns -0 into 0 so nothing is shown as "-$0.00".
export const formatCents = (cents: number) => money(cents / 100 || 0);

/** Formats cents with an explicit + or − sign. */
export const signedCents = (cents: number) =>
  `${cents > 0 ? "+" : cents < 0 ? "−" : ""}${formatCents(Math.abs(cents))}`;

/** 1250 -> "12.50", for prefilling amount inputs. */
export const centsToInput = (cents: number) => (cents / 100).toFixed(2);

/** Matches the server's numeric(10,2) column. */
export const MAX_CENTS = 9_999_999_999;

/** Parses "12", "12.5" or "1,200.00" into cents. Returns null if it isn't a valid amount. */
export function parseCents(text: string): number | null {
  const clean = text.trim();
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d{0,2})?$/.test(clean) || !/\d/.test(clean)) return null;
  const [whole, fraction = ""] = clean.replace(/,/g, "").split(".");
  const cents = Number(whole || "0") * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= MAX_CENTS ? cents : null;
}

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("") || "?";

export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

/* ---------- Dates (local time, stored as YYYY-MM-DD) ---------- */

export function toISODate(date: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const parseISODate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
};

export const today = () => toISODate(new Date());

export function daysAgo(days: number) {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return toISODate(date);
}

export function formatDate(iso: string) {
  if (iso === today()) return "Today";
  if (iso === daysAgo(1)) return "Yesterday";
  const date = parseISODate(iso);
  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export function timeAgo(timestamp: string) {
  const minutes = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h ago`;
  return formatDate(toISODate(new Date(timestamp)));
}
