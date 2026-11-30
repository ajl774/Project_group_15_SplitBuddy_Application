import { useState } from "react";
import type { Expense } from "../types";
import { sumCents } from "../utils/balances";
import { formatCents, formatDate, parseISODate, toISODate } from "../utils/format";

type Bucket = { label: string; tick: string; cents: number };

const addDays = (date: Date, days: number) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);

/** Groups spending by day, week or month depending on how long the range is. */
function buildBuckets(expenses: Expense[], from: string, to: string) {
  const start = parseISODate(from);
  const end = parseISODate(to);
  const days = Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
  const unit = days <= 31 ? "day" : days <= 120 ? "week" : "month";
  const buckets: Bucket[] = [];

  for (let cursor = start; cursor <= end; ) {
    const next =
      unit === "month"
        ? new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1)
        : addDays(cursor, unit === "week" ? 7 : 1);
    const first = toISODate(cursor);
    const last = toISODate(addDays(next, -1) > end ? end : addDays(next, -1));
    const short = cursor.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    buckets.push({
      label:
        unit === "day"
          ? formatDate(first)
          : unit === "week"
            ? `${formatDate(first)} – ${formatDate(last)}`
            : cursor.toLocaleDateString("en-US", { month: "long", year: "numeric" }),
      tick: unit === "month" ? cursor.toLocaleDateString("en-US", { month: "short" }) : short,
      cents: sumCents(expenses.filter((e) => e.date >= first && e.date <= last)),
    });
    cursor = next;
  }
  return { buckets, unit };
}

/** Rounds up to 1, 2, 4 or 5 × 10ⁿ dollars so axis labels stay clean. */
function niceMax(cents: number) {
  const dollars = Math.max(cents / 100, 4);
  const power = 10 ** Math.floor(Math.log10(dollars));
  const step = [1, 2, 4, 5, 10].find((n) => n * power >= dollars) ?? 10;
  return step * power * 100;
}

const axisLabel = (cents: number) => `$${(cents / 100).toLocaleString("en-US")}`;

export default function SpendingChart({
  expenses,
  from,
  to,
}: {
  expenses: Expense[];
  from: string;
  to: string;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const { buckets, unit } = buildBuckets(expenses, from, to);
  const max = niceMax(Math.max(...buckets.map((b) => b.cents)));
  const tickEvery = Math.ceil(buckets.length / 6);

  return (
    <>
      <div className="section-title">
        <div>
          <h2>Spending over time</h2>
          <p>Total per {unit}</p>
        </div>
      </div>
      <div className="spend-chart">
        <div className="spend-axis" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map((part) => (
            <span key={part} style={{ bottom: `${part * 100}%` }}>
              <small>{axisLabel(max * part)}</small>
            </span>
          ))}
        </div>
        <div className="spend-bars" onMouseLeave={() => setHover(null)}>
          {buckets.map((bucket, index) => (
            <div
              key={bucket.label}
              tabIndex={0}
              role="img"
              aria-label={`${bucket.label}: ${formatCents(bucket.cents)}`}
              onMouseEnter={() => setHover(index)}
              onFocus={() => setHover(index)}
              onBlur={() => setHover(null)}
            >
              {bucket.cents > 0 && (
                <span
                  className={hover === index ? "hover" : ""}
                  style={{ height: `max(3px, ${(bucket.cents / max) * 100}%)` }}
                />
              )}
              {index % tickEvery === 0 && <small>{bucket.tick}</small>}
            </div>
          ))}
          {hover !== null && buckets[hover] && (
            <div
              className="chart-tip"
              style={{
                left: `${Math.min(Math.max(((hover + 0.5) / buckets.length) * 100, 14), 86)}%`,
              }}
            >
              <strong>{formatCents(buckets[hover].cents)}</strong>
              <span>{buckets[hover].label}</span>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
