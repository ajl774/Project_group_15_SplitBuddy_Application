import { BarChart3, Download, HandCoins } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import CategoryBars, { byCategory } from "../../components/CategoryBars";
import EmptyState from "../../components/EmptyState";
import PageTitle from "../../components/PageTitle";
import PaymentTable from "../../components/PaymentTable";
import SpendingChart from "../../components/SpendingChart";
import { useData } from "../../context/DataContext";
import type { Expense } from "../../types";
import { ME, myShare, sumCents } from "../../utils/balances";
import { categoryMeta } from "../../utils/categories";
import { centsToInput, daysAgo, formatCents, plural, today, toISODate } from "../../utils/format";

const periods = {
  "30d": "Last 30 days",
  month: "This month",
  lastMonth: "Last month",
  "90d": "Last 90 days",
  year: "This year",
  all: "All time",
};
type Period = keyof typeof periods;

/** Date range for a period. "All time" starts at the earliest record. */
function rangeOf(period: Period, dates: string[]): { from: string; to: string } {
  const now = new Date();
  const monthStart = (offset: number) =>
    toISODate(new Date(now.getFullYear(), now.getMonth() + offset, 1));
  switch (period) {
    case "30d":
      return { from: daysAgo(29), to: today() };
    case "90d":
      return { from: daysAgo(89), to: today() };
    case "month":
      return { from: monthStart(0), to: today() };
    case "lastMonth":
      return {
        from: monthStart(-1),
        to: toISODate(new Date(now.getFullYear(), now.getMonth(), 0)),
      };
    case "year":
      return { from: `${now.getFullYear()}-01-01`, to: today() };
    case "all":
      return { from: [...dates].sort()[0] ?? today(), to: today() };
  }
}

/** Quotes a CSV cell and stops spreadsheets from running it as a formula. */
const csvCell = (value: string) =>
  `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

export default function Reports() {
  const { balances, expenses, groupName, groups, nameOf, payments } = useData();
  const [period, setPeriod] = useState<Period>("30d");
  const [group, setGroup] = useState("all");

  const { from, to } = rangeOf(period, [...expenses, ...payments].map((x) => x.date));
  const inScope = (x: { date: string; groupId: number | null }) =>
    x.date >= from && x.date <= to && (group === "all" || String(x.groupId ?? "none") === group);
  const shown = expenses.filter(inScope);
  const shownPayments = payments.filter(inScope);

  const total = sumCents(shown);
  const shareOf = (list: Expense[]) => list.reduce((sum, e) => sum + myShare(e), 0);
  const share = shareOf(shown);
  const paidUpFront = sumCents(shown.filter((e) => e.paidBy === ME));
  const sent = sumCents(shownPayments.filter((p) => p.from === ME));
  const received = sumCents(shownPayments.filter((p) => p.to === ME));
  const top = byCategory(shown)[0];

  const groupIds: (number | null)[] = [...groups.map((g) => g.id), null];
  const groupRows = groupIds
    .filter((id) => group === "all" || String(id ?? "none") === group)
    .map((id) => {
      const list = shown.filter((e) => e.groupId === id);
      return {
        id,
        members: groups.find((g) => g.id === id)?.memberIds.length,
        count: list.length,
        total: sumCents(list),
        share: shareOf(list),
        balance: sumCents(balances.filter((b) => b.groupId === id)),
      };
    })
    .filter((row) => row.id !== null || row.count > 0 || row.balance !== 0)
    .sort((a, b) => b.total - a.total);

  const exportCsv = () => {
    const rows = [
      ["Type", "Date", "Description", "Category", "Group", "Paid by", "Paid to", "Amount", "Your share"],
      ...shown.map((e) => [
        "Expense",
        e.date,
        e.title,
        categoryMeta[e.category].label,
        groupName(e.groupId),
        nameOf(e.paidBy),
        "",
        centsToInput(e.cents),
        centsToInput(myShare(e)),
      ]),
      ...shownPayments.map((p) => [
        "Payment",
        p.date,
        p.note,
        "",
        groupName(p.groupId),
        nameOf(p.from),
        nameOf(p.to),
        centsToInput(p.cents),
        "",
      ]),
    ];
    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    // The BOM makes Excel read the file as UTF-8.
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `splitbuddy-report-${from}-to-${to}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <div className="hero-row">
        <PageTitle
          eyebrow="Reports & analytics"
          title="Your report"
          copy="Understand your spending patterns and shared activity."
        />
        <button
          className="filter-button"
          onClick={exportCsv}
          disabled={!shown.length && !shownPayments.length}
        >
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="filter-bar">
        <select
          aria-label="Report period"
          value={period}
          onChange={(e) => setPeriod(e.target.value as Period)}
        >
          {Object.entries(periods).map(([id, label]) => (
            <option value={id} key={id}>
              {label}
            </option>
          ))}
        </select>
        <select
          aria-label="Report group"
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
      </div>

      <div className="report-stats four">
        <div className="metric-card">
          <span>Total spent</span>
          <strong>{formatCents(total)}</strong>
          <small>{plural(shown.length, "expense")}</small>
        </div>
        <div className="metric-card">
          <span>Your share</span>
          <strong>{formatCents(share)}</strong>
          <small>You paid {formatCents(paidUpFront)} up front</small>
        </div>
        <div className="metric-card">
          <span>Top category</span>
          <strong>{top ? categoryMeta[top.id].label : "None"}</strong>
          <small>{formatCents(top?.cents ?? 0)}</small>
        </div>
        <div className="metric-card">
          <span>Payments</span>
          <strong>{formatCents(sent + received)}</strong>
          <small>
            {formatCents(received)} received · {formatCents(sent)} sent
          </small>
        </div>
      </div>

      {shown.length ? (
        <div className="report-grid">
          <section className="panel spending-chart">
            <SpendingChart expenses={shown} from={from} to={to} />
          </section>
          <section className="panel padded">
            <div className="section-title">
              <div>
                <h2>By category</h2>
                <p>Share of total spending</p>
              </div>
            </div>
            <CategoryBars expenses={shown} />
          </section>
        </div>
      ) : (
        <EmptyState
          icon={<BarChart3 size={20} />}
          title="No expenses in this period"
          copy="Choose a longer period or another group."
        />
      )}

      <section className="panel group-report">
        <div className="section-title">
          <div>
            <h2>Group expenses</h2>
            <p>Spending in this period, with your current balance</p>
          </div>
        </div>
        {groupRows.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Group</th>
                  <th className="numeric">Expenses</th>
                  <th className="numeric">Total spent</th>
                  <th className="numeric">Your share</th>
                  <th>Balance now</th>
                </tr>
              </thead>
              <tbody>
                {groupRows.map((row) => (
                  <tr key={row.id ?? "none"}>
                    <td>
                      <strong>
                        {row.id === null ? (
                          groupName(null)
                        ) : (
                          <Link to={`/dashboard/groups/${row.id}`}>{groupName(row.id)}</Link>
                        )}
                      </strong>
                      {row.members && <small>{plural(row.members, "member")}</small>}
                    </td>
                    <td className="numeric">{row.count}</td>
                    <td className="numeric">{formatCents(row.total)}</td>
                    <td className="numeric">{formatCents(row.share)}</td>
                    <td>
                      <b
                        className={`status status-${row.balance > 0 ? 0 : row.balance < 0 ? 1 : 2}`}
                      >
                        {row.balance > 0
                          ? `You are owed ${formatCents(row.balance)}`
                          : row.balance < 0
                            ? `You owe ${formatCents(-row.balance)}`
                            : "Settled"}
                      </b>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="modal-copy">No groups to show.</p>
        )}
      </section>

      <section className="panel group-report">
        <div className="section-title">
          <div>
            <h2>Payment history</h2>
            <p>{plural(shownPayments.length, "payment")} in this period</p>
          </div>
        </div>
        {shownPayments.length ? (
          <PaymentTable payments={shownPayments} />
        ) : (
          <EmptyState
            icon={<HandCoins size={20} />}
            title="No payments in this period"
            copy="Payments you record will show up here."
          />
        )}
      </section>
    </>
  );
}
