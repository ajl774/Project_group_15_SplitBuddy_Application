import { ArrowRight, BellRing, HandCoins, WalletCards } from "lucide-react";
import { useState } from "react";
import ActivityList from "../../components/ActivityList";
import BalanceRow from "../../components/BalanceRow";
import EmptyState from "../../components/EmptyState";
import { ConfirmDialog } from "../../components/Modal";
import PageTitle from "../../components/PageTitle";
import PaymentTable from "../../components/PaymentTable";
import PersonAvatar from "../../components/PersonAvatar";
import { useData } from "../../context/DataContext";
import { useDashboard } from "../../layouts/DashboardLayout";
import type { Payment } from "../../types";
import { ME, sumCents } from "../../utils/balances";
import { formatCents, plural, signedCents, timeAgo } from "../../utils/format";

export default function Payments() {
  const { activity, balances, deletePayment, groupName, nameOf, payments, reminders } = useData();
  const { goTo, openSettle } = useDashboard();
  const [deleting, setDeleting] = useState<Payment | null>(null);

  const sorted = [...balances].sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents));
  const owed = sorted.filter((b) => b.cents > 0);
  const owing = sorted.filter((b) => b.cents < 0);
  const net = sumCents(balances);
  const sortedReminders = [...reminders].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5);

  return (
    <>
      <PageTitle
        eyebrow="Payments"
        title="Balances & payments"
        copy="See who owes what, send reminders and record payments."
      />
      <div className="report-stats">
        <div className="metric-card">
          <span>You are owed</span>
          <strong className="positive">{formatCents(sumCents(owed))}</strong>
          <small>{plural(owed.length, "open balance")}</small>
        </div>
        <div className="metric-card">
          <span>You owe</span>
          <strong className={owing.length ? "negative" : ""}>
            {formatCents(-sumCents(owing))}
          </strong>
          <small>{plural(owing.length, "open balance")}</small>
        </div>
        <div className="metric-card">
          <span>Net balance</span>
          <strong>{signedCents(net)}</strong>
          <small>{net > 0 ? "In your favor" : net < 0 ? "To pay back" : "All settled"}</small>
        </div>
      </div>

      <div className="two-panels">
        <section className="panel padded">
          <div className="section-title">
            <div>
              <h2>You owe</h2>
              <p>Outstanding balances to pay</p>
            </div>
          </div>
          {owing.length ? (
            <div className="people-list">
              {owing.map((b) => (
                <BalanceRow balance={b} showGroup key={`${b.personId}-${b.groupId}`} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<WalletCards size={20} />}
              title="Nothing to pay"
              copy="You don’t owe anyone right now."
            />
          )}
        </section>
        <section className="panel padded">
          <div className="section-title">
            <div>
              <h2>Owed to you</h2>
              <p>Outstanding balances to collect</p>
            </div>
          </div>
          {owed.length ? (
            <div className="people-list">
              {owed.map((b) => (
                <BalanceRow balance={b} showGroup key={`${b.personId}-${b.groupId}`} />
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<WalletCards size={20} />}
              title="Nothing to collect"
              copy="Nobody owes you right now."
            />
          )}
        </section>
      </div>

      <div className="two-panels">
        <section className="panel padded">
          <div className="section-title">
            <div>
              <h2>Payment reminders</h2>
              <p>Received and sent</p>
            </div>
          </div>
          {sortedReminders.length ? (
            <div className="people-list">
              {sortedReminders.map((reminder) => {
                const received = reminder.to === ME;
                const other = received ? reminder.from : reminder.to;
                const open = received
                  ? owing.find((b) => b.personId === other && b.groupId === reminder.groupId)
                  : owed.find((b) => b.personId === other && b.groupId === reminder.groupId);
                return (
                  <div className="person-row balance-row" key={reminder.id}>
                    <PersonAvatar id={other} />
                    <div>
                      <strong>
                        {received
                          ? `${nameOf(other)} reminded you`
                          : `You reminded ${nameOf(other)}`}
                      </strong>
                      <span>
                        {formatCents(reminder.cents)} · {groupName(reminder.groupId)} ·{" "}
                        {timeAgo(reminder.at)}
                      </span>
                      <span className="reminder-message">“{reminder.message}”</span>
                    </div>
                    {!open ? (
                      <b className="status status-0">Settled</b>
                    ) : received ? (
                      <button className="small-button solid" onClick={() => openSettle(open)}>
                        Settle up
                      </button>
                    ) : (
                      <b className="status status-2">Open</b>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState
              icon={<BellRing size={20} />}
              title="No reminders"
              copy="Reminders you send or receive will show up here."
            />
          )}
        </section>
        <section className="panel padded">
          <div className="section-title">
            <div>
              <h2>Activity updates</h2>
              <p>Latest changes</p>
            </div>
            <button className="text-button" onClick={() => goTo("activity")}>
              See all <ArrowRight size={15} />
            </button>
          </div>
          <ActivityList items={activity.slice(0, 5)} />
        </section>
      </div>

      <section className="panel recent-panel">
        <div className="section-title">
          <div>
            <h2>Payment history</h2>
            <p>{plural(payments.length, "payment")}</p>
          </div>
        </div>
        {payments.length ? (
          <PaymentTable payments={payments} onDelete={setDeleting} />
        ) : (
          <EmptyState
            icon={<HandCoins size={20} />}
            title="No payments yet"
            copy="Payments you record will show up here."
          />
        )}
      </section>

      {deleting && (
        <ConfirmDialog
          title="Delete this payment?"
          copy={`The ${formatCents(deleting.cents)} will count as outstanding again. This can’t be undone.`}
          confirmLabel="Delete payment"
          onConfirm={() => deletePayment(deleting.id)}
          onClose={() => setDeleting(null)}
        />
      )}
    </>
  );
}
