import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Plus,
  ReceiptText,
  Users,
  WalletCards,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import EmptyState from "../../components/EmptyState";
import ExpenseRow from "../../components/ExpenseRow";
import GroupIcon from "../../components/GroupIcon";
import PageTitle from "../../components/PageTitle";
import PersonAvatar from "../../components/PersonAvatar";
import { useAuth } from "../../context/AuthContext";
import { useData } from "../../context/DataContext";
import { useDashboard } from "../../layouts/DashboardLayout";
import { netByPerson, sumCents } from "../../utils/balances";
import { firstName, formatCents, plural, signedCents } from "../../utils/format";

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default function Overview() {
  const { user } = useAuth();
  const { balances, expenses, groups, nameOf } = useData();
  const { goTo, openAddExpense } = useDashboard();
  const navigate = useNavigate();

  const people = netByPerson(balances).filter((p) => p.cents !== 0);
  const owedToYou = sumCents(balances.filter((b) => b.cents > 0));
  const youOwe = -sumCents(balances.filter((b) => b.cents < 0));
  const net = owedToYou - youOwe;
  const recent = [...expenses].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const todayLabel = new Date().toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <div className="hero-row">
        <PageTitle
          eyebrow={todayLabel}
          title={`${greeting()}, ${firstName(user?.name ?? "there")}.`}
          copy="Here’s where things stand with your shared expenses."
        />
        <button
          className="primary-button"
          onClick={() => openAddExpense()}
          aria-label="Add expense"
        >
          <Plus size={17} /> Add expense
        </button>
      </div>

      <section className="balance-card">
        <div className="balance-copy">
          <span className="balance-label">Your total balance</span>
          <strong>{signedCents(net)}</strong>
          <p>
            {net > 0 ? "You’re owed" : net < 0 ? "You owe" : "All settled"} across{" "}
            {plural(groups.length, "group")}
          </p>
          <div className="balance-actions">
            <button onClick={() => goTo("payments")}>
              Settle up <ArrowRight size={15} />
            </button>
            <button onClick={() => goTo("reports")}>View details</button>
          </div>
        </div>
        <div className="balance-breakdown">
          <div>
            <span className="mini-icon mint">
              <ArrowDownLeft size={17} />
            </span>
            <p>
              You are owed <strong>{formatCents(owedToYou)}</strong>
            </p>
          </div>
          <div>
            <span className="mini-icon lilac">
              <ArrowUpRight size={17} />
            </span>
            <p>
              You owe <strong>{formatCents(youOwe)}</strong>
            </p>
          </div>
        </div>
        <div className="orb orb-one" />
        <div className="orb orb-two" />
      </section>

      <div className="overview-grid">
        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Balances</h2>
              <p>Who owes what</p>
            </div>
            <button className="text-button" onClick={() => goTo("payments")}>
              See all <ArrowRight size={15} />
            </button>
          </div>
          {people.length ? (
            <div className="people-list">
              {people.map(({ personId, cents }) => (
                <div className="person-row" key={personId}>
                  <PersonAvatar id={personId} />
                  <div>
                    <strong>{nameOf(personId)}</strong>
                    <span>{cents > 0 ? "owes you" : "you owe"}</span>
                  </div>
                  <strong className={cents > 0 ? "positive" : "negative"}>
                    {formatCents(Math.abs(cents))}
                  </strong>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<WalletCards size={20} />}
              title="You’re all settled up"
              copy="Balances with friends will show up here."
            />
          )}
        </section>

        <section className="panel">
          <div className="section-title">
            <div>
              <h2>Active groups</h2>
              <p>Your shared spaces</p>
            </div>
            <button className="text-button" onClick={() => goTo("groups")}>
              Manage <ArrowRight size={15} />
            </button>
          </div>
          {groups.length ? (
            <div className="group-grid">
              {groups.map((group) => {
                const cents = sumCents(balances.filter((b) => b.groupId === group.id));
                return (
                  <button
                    className="group-card"
                    key={group.id}
                    onClick={() => navigate(`/dashboard/groups/${group.id}`)}
                  >
                    <GroupIcon icon={group.icon} tone={group.tone} />
                    <strong>{group.name}</strong>
                    <small>{plural(group.memberIds.length, "member")}</small>
                    <b className={cents >= 0 ? "positive" : "negative"}>{signedCents(cents)}</b>
                  </button>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<Users size={20} />}
              title="No groups yet"
              copy="Create a group to start sharing expenses."
            />
          )}
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="section-title">
          <div>
            <h2>Recent expenses</h2>
            <p>Your latest shared expenses</p>
          </div>
          <button className="text-button" onClick={() => goTo("expenses")}>
            All expenses <ArrowRight size={15} />
          </button>
        </div>
        {recent.length ? (
          <div className="expense-list">
            {recent.map((expense) => (
              <ExpenseRow expense={expense} key={expense.id} />
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<ReceiptText size={20} />}
            title="No expenses yet"
            copy="Add your first shared expense to see it here."
            action={
              <button className="primary-button" onClick={() => openAddExpense()}>
                <Plus size={16} /> Add expense
              </button>
            }
          />
        )}
      </section>
    </>
  );
}
