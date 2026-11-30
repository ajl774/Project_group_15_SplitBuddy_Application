import type { Expense } from "../types";
import { sumCents } from "../utils/balances";
import { categories, categoryMeta } from "../utils/categories";
import { formatCents } from "../utils/format";

/** Categories with spending, largest first. */
export const byCategory = (expenses: Expense[]) =>
  categories
    .map((id) => ({ id, cents: sumCents(expenses.filter((e) => e.category === id)) }))
    .filter((c) => c.cents > 0)
    .sort((a, b) => b.cents - a.cents);

/** Ranked horizontal bars. One hue for length; the icon and label say which category it is. */
export default function CategoryBars({ expenses }: { expenses: Expense[] }) {
  const rows = byCategory(expenses);
  const total = sumCents(rows);
  return (
    <div className="category-bars">
      {rows.map(({ id, cents }) => {
        const { icon: Icon, label, color, bg } = categoryMeta[id];
        const percent = Math.round((cents / total) * 100);
        return (
          <div key={id} title={`${label}: ${formatCents(cents)} (${percent}%)`}>
            <span className="category-icon" style={{ color, background: bg }}>
              <Icon size={16} />
            </span>
            <p>
              <strong>{label}</strong>
              <span>
                {formatCents(cents)} <small>{percent}%</small>
              </span>
            </p>
            <i>
              <b style={{ width: `${(cents / rows[0].cents) * 100}%` }} />
            </i>
          </div>
        );
      })}
    </div>
  );
}
