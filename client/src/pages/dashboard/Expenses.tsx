import { Plus, ReceiptText, Search, WalletCards } from "lucide-react";
import { useState } from "react";
import CategoryBars from "../../components/CategoryBars";
import EmptyState from "../../components/EmptyState";
import ExpenseRow from "../../components/ExpenseRow";
import PageTitle from "../../components/PageTitle";
import { useData } from "../../context/DataContext";
import { useDashboard } from "../../layouts/DashboardLayout";
import type { Category } from "../../types";
import { myShare, sumCents } from "../../utils/balances";
import { categories, categoryMeta } from "../../utils/categories";
import { formatCents, plural } from "../../utils/format";

const sorts = {
  newest: "Newest first",
  oldest: "Oldest first",
  highest: "Highest amount",
  lowest: "Lowest amount",
};

export default function Expenses() {
  const { expenses, groups, nameOf } = useData();
  const { openAddExpense, openDeleteExpense, openEditExpense } = useDashboard();
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("all");
  const [category, setCategory] = useState<Category | "all">("all");
  const [sort, setSort] = useState<keyof typeof sorts>("newest");

  const needle = query.trim().toLowerCase();
  const shown = expenses
    .filter((e) => group === "all" || String(e.groupId ?? "none") === group)
    .filter((e) => category === "all" || e.category === category)
    .filter(
      (e) =>
        !needle || `${e.title} ${nameOf(e.paidBy)}`.toLowerCase().includes(needle),
    )
    .sort((a, b) => {
      if (sort === "highest") return b.cents - a.cents;
      if (sort === "lowest") return a.cents - b.cents;
      const order = a.date.localeCompare(b.date) || a.id - b.id;
      return sort === "oldest" ? order : -order;
    });
  const total = sumCents(shown);
  const share = shown.reduce((sum, e) => sum + myShare(e), 0);
  const filtered = needle !== "" || group !== "all" || category !== "all";

  return (
    <>
      <div className="hero-row">
        <PageTitle
          eyebrow="Expense tracking"
          title="Your expenses"
          copy="Add, edit and categorize everything you’ve spent together."
        />
        <button
          className="primary-button"
          onClick={() => openAddExpense()}
          aria-label="Add expense"
        >
          <Plus size={17} /> Add expense
        </button>
      </div>

      <div className="filter-bar" role="search">
        <label>
          <Search size={16} />
          <input
            aria-label="Search expenses"
            placeholder="Search expenses"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <select
          aria-label="Filter by group"
          value={group}
          onChange={(e) => setGroup(e.target.value)}
        >
          <option value="all">All groups</option>
          {groups.map((g) => (
            <option value={g.id} key={g.id}>
              {g.name}
            </option>
          ))}
          <option value="none">No group</option>
        </select>
        <select
          aria-label="Filter by category"
          value={category}
          onChange={(e) => setCategory(e.target.value as Category | "all")}
        >
          <option value="all">All categories</option>
          {categories.map((id) => (
            <option value={id} key={id}>
              {categoryMeta[id].label}
            </option>
          ))}
        </select>
        <select
          aria-label="Sort expenses"
          value={sort}
          onChange={(e) => setSort(e.target.value as keyof typeof sorts)}
        >
          {Object.entries(sorts).map(([id, label]) => (
            <option value={id} key={id}>
              {label}
            </option>
          ))}
        </select>
      </div>

      {shown.length > 0 && (
        <div className="analytics-grid">
          <section className="panel chart-panel">
            <div className="section-title">
              <div>
                <h2>Spending by category</h2>
                <p>{filtered ? "Matching expenses" : "All expenses"}</p>
              </div>
            </div>
            <CategoryBars expenses={shown} />
          </section>
          <section className="panel stat-stack">
            <div className="quick-stat">
              <span className="group-icon violet">
                <ReceiptText size={20} />
              </span>
              <div>
                <p>Total</p>
                <strong>{formatCents(total)}</strong>
                <small>Across {plural(shown.length, "expense")}</small>
              </div>
            </div>
            <div className="quick-stat">
              <span className="group-icon blue">
                <WalletCards size={20} />
              </span>
              <div>
                <p>Your share</p>
                <strong>{formatCents(share)}</strong>
                <small>{Math.round((share / total) * 100)}% of the total</small>
              </div>
            </div>
          </section>
        </div>
      )}

      <section className="panel all-expenses">
        <div className="section-title">
          <div>
            <h2>{filtered ? "Matching expenses" : "All expenses"}</h2>
            <p>{plural(shown.length, "expense")}</p>
          </div>
        </div>
        {shown.length ? (
          <div className="expense-list">
            {shown.map((expense) => (
              <ExpenseRow
                expense={expense}
                key={expense.id}
                onEdit={() => openEditExpense(expense)}
                onDelete={() => openDeleteExpense(expense)}
              />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<ReceiptText size={20} />}
            title={filtered ? "No matching expenses" : "No expenses yet"}
            copy={
              filtered ? "Try a different search or filter." : "Add your first shared expense."
            }
          />
        )}
      </section>
    </>
  );
}
