import { ArrowLeft, Pencil, Plus, ReceiptText, Trash2, UserMinus, UserPlus } from "lucide-react";
import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import BalanceRow from "../../components/BalanceRow";
import EmptyState from "../../components/EmptyState";
import ExpenseRow from "../../components/ExpenseRow";
import { AddMemberModal, GroupModal } from "../../components/GroupModals";
import { ConfirmDialog } from "../../components/Modal";
import PageTitle from "../../components/PageTitle";
import PersonAvatar from "../../components/PersonAvatar";
import { useData } from "../../context/DataContext";
import { useDashboard } from "../../layouts/DashboardLayout";
import { balancesOf, groupBalance, ME, myShare, sumCents } from "../../utils/balances";
import { formatCents, plural, signedCents } from "../../utils/format";

type Dialog = { type: "edit" | "add" | "delete" } | { type: "remove"; personId: number };

export default function GroupDetail() {
  const { groupId } = useParams();
  const { balances, deleteGroup, expenses, groups, nameOf, payments, personOf, removeMember } =
    useData();
  const { openAddExpense, openDeleteExpense, openEditExpense } = useDashboard();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const group = groups.find((g) => g.id === Number(groupId));
  if (!group) return <Navigate to="/dashboard/groups" replace />;

  const ledger = { expenses, payments };
  const shared = expenses
    .filter((e) => e.groupId === group.id)
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const groupPayments = payments.filter((p) => p.groupId === group.id);
  const myBalances = balances.filter((b) => b.groupId === group.id);
  const total = sumCents(shared);
  const share = shared.reduce((sum, e) => sum + myShare(e), 0);
  const net = sumCents(myBalances);
  const isSettled = (id: number) =>
    !balancesOf(id, ledger).some((b) => b.groupId === group.id);
  const close = () => setDialog(null);

  return (
    <>
      <Link to="/dashboard/groups" className="back-link">
        <ArrowLeft size={14} /> All groups
      </Link>
      <div className="hero-row">
        <PageTitle
          eyebrow="Group"
          title={group.name}
          copy={`${plural(group.memberIds.length, "member")} · ${plural(shared.length, "expense")}`}
        />
        <div className="hero-actions">
          <button
            className="icon-button"
            onClick={() => setDialog({ type: "edit" })}
            aria-label="Edit group"
            title="Edit group"
          >
            <Pencil size={16} />
          </button>
          <button
            className="icon-button"
            onClick={() => setDialog({ type: "delete" })}
            aria-label="Delete group"
            title="Delete group"
          >
            <Trash2 size={16} />
          </button>
          <button
            className="primary-button"
            onClick={() => openAddExpense(group.id)}
            aria-label="Add expense"
          >
            <Plus size={17} /> Add expense
          </button>
        </div>
      </div>

      <div className="report-stats">
        <div className="metric-card">
          <span>Group total</span>
          <strong>{formatCents(total)}</strong>
          <small>{plural(shared.length, "expense")}</small>
        </div>
        <div className="metric-card">
          <span>Your share</span>
          <strong>{formatCents(share)}</strong>
          <small>{total ? Math.round((share / total) * 100) : 0}% of the total</small>
        </div>
        <div className="metric-card">
          <span>Your balance</span>
          <strong className={net > 0 ? "positive" : net < 0 ? "negative" : ""}>
            {signedCents(net)}
          </strong>
          <small>{net > 0 ? "You’re owed" : net < 0 ? "You owe" : "Settled up"}</small>
        </div>
      </div>

      <div className="two-panels">
        <section className="panel padded">
          <div className="section-title">
            <div>
              <h2>Members</h2>
              <p>Net balance in this group</p>
            </div>
            <button className="text-button" onClick={() => setDialog({ type: "add" })}>
              <UserPlus size={15} /> Add member
            </button>
          </div>
          <div className="people-list">
            {group.memberIds.map((id) => {
              const cents = groupBalance(id, group.id, ledger);
              const settled = isSettled(id);
              return (
                <div className="person-row" key={id}>
                  <PersonAvatar id={id} />
                  <div>
                    <strong>{nameOf(id)}</strong>
                    <span>
                      {personOf(id).email ??
                        (cents > 0 ? "gets back" : cents < 0 ? "owes" : "settled up")}
                    </span>
                  </div>
                  <strong className={cents > 0 ? "positive" : cents < 0 ? "negative" : ""}>
                    {signedCents(cents)}
                  </strong>
                  {id !== ME && (
                    <div className="row-actions">
                      <button
                        disabled={!settled}
                        onClick={() => setDialog({ type: "remove", personId: id })}
                        aria-label={`Remove ${nameOf(id)}`}
                        title={settled ? "Remove from group" : "Settle up before removing"}
                      >
                        <UserMinus size={14} />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
        <section className="panel padded">
          <div className="section-title">
            <div>
              <h2>Settle up</h2>
              <p>Between you and other members</p>
            </div>
          </div>
          {myBalances.length ? (
            <div className="people-list">
              {myBalances.map((balance) => (
                <BalanceRow balance={balance} key={balance.personId} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<ReceiptText size={20} />}
              title="You’re settled up"
              copy="You have no outstanding balances in this group."
            />
          )}
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="section-title">
          <div>
            <h2>Shared expenses</h2>
            <p>{formatCents(total)} in total</p>
          </div>
        </div>
        {shared.length ? (
          <div className="expense-list">
            {shared.map((expense) => (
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
            title="No expenses yet"
            copy="Add members, then add your first shared expense."
          />
        )}
      </section>

      {dialog?.type === "edit" && <GroupModal group={group} onClose={close} />}
      {dialog?.type === "add" && <AddMemberModal group={group} onClose={close} />}
      {dialog?.type === "remove" && (
        <ConfirmDialog
          title={`Remove ${nameOf(dialog.personId)}?`}
          copy="They are settled up. Their past expenses stay in the group."
          confirmLabel="Remove member"
          onConfirm={() => removeMember(group.id, dialog.personId)}
          onClose={close}
        />
      )}
      {dialog?.type === "delete" && (
        <ConfirmDialog
          title={`Delete ${group.name}?`}
          copy={
            <>
              This also deletes {plural(shared.length, "expense")} and{" "}
              {plural(groupPayments.length, "payment")}
              {myBalances.length > 0 && ", and clears the balances that are still outstanding"}.
              This can’t be undone.
            </>
          }
          confirmLabel="Delete group"
          onConfirm={() => {
            deleteGroup(group.id);
            navigate("/dashboard/groups");
          }}
          onClose={close}
        />
      )}
    </>
  );
}
