import { Bell, CheckCheck } from "lucide-react";
import { useState } from "react";
import ActivityList from "../../components/ActivityList";
import EmptyState from "../../components/EmptyState";
import PageTitle from "../../components/PageTitle";
import { useData } from "../../context/DataContext";
import type { ActivityKind } from "../../types";

type Filter = "all" | "unread" | ActivityKind;

const filters: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "expense", label: "Expenses" },
  { id: "payment", label: "Payments" },
  { id: "reminder", label: "Reminders" },
  { id: "group", label: "Groups" },
];

export default function Activity() {
  const { activity, markAllRead } = useData();
  const [filter, setFilter] = useState<Filter>("all");
  const unread = activity.filter((a) => !a.read).length;
  const shown = activity.filter(
    (a) => filter === "all" || (filter === "unread" ? !a.read : a.kind === filter),
  );

  return (
    <>
      <div className="hero-row">
        <PageTitle
          eyebrow="Notifications"
          title="Activity"
          copy={unread ? `${unread} unread` : "You’re all caught up."}
        />
        <button className="filter-button" onClick={markAllRead} disabled={!unread}>
          <CheckCheck size={16} /> Mark all read
        </button>
      </div>
      <div className="chip-row">
        {filters.map(({ id, label }) => (
          <button
            key={id}
            className={filter === id ? "active" : ""}
            aria-pressed={filter === id}
            onClick={() => setFilter(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <section className="panel padded">
        {shown.length ? (
          <ActivityList items={shown} />
        ) : (
          <EmptyState
            icon={<Bell size={20} />}
            title="Nothing here"
            copy="New expenses, payments and reminders will show up here."
          />
        )}
      </section>
    </>
  );
}
