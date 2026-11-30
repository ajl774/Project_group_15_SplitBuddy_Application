import { Plus, Users } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import EmptyState from "../../components/EmptyState";
import GroupIcon from "../../components/GroupIcon";
import { GroupModal } from "../../components/GroupModals";
import PageTitle from "../../components/PageTitle";
import PersonAvatar from "../../components/PersonAvatar";
import { MAX_GROUPS, useData } from "../../context/DataContext";
import { sumCents } from "../../utils/balances";
import { formatCents, plural } from "../../utils/format";

export default function Groups() {
  const { balances, expenses, groups } = useData();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const full = groups.length >= MAX_GROUPS;

  return (
    <>
      <div className="hero-row">
        <PageTitle
          eyebrow="Group management"
          title="Your groups"
          copy={`${groups.length} of ${MAX_GROUPS} groups used.`}
        />
        <button
          className="primary-button"
          onClick={() => setCreating(true)}
          disabled={full}
          title={full ? `You can be in up to ${MAX_GROUPS} groups` : undefined}
          aria-label="Create group"
        >
          <Plus size={17} /> Create group
        </button>
      </div>

      {groups.length ? (
        <div className="groups-grid">
          {groups.map((group) => {
            const groupExpenses = expenses.filter((e) => e.groupId === group.id);
            const cents = sumCents(balances.filter((b) => b.groupId === group.id));
            return (
              <button
                className="panel big-group-card"
                key={group.id}
                onClick={() => navigate(`/dashboard/groups/${group.id}`)}
              >
                <span className="big-group-head">
                  <GroupIcon icon={group.icon} tone={group.tone} />
                  <span>
                    <strong>{group.name}</strong>
                    <small>
                      {plural(group.memberIds.length, "member")} ·{" "}
                      {plural(groupExpenses.length, "expense")}
                    </small>
                  </span>
                </span>
                <span className="avatar-stack">
                  {group.memberIds.slice(0, 5).map((id) => (
                    <PersonAvatar id={id} small key={id} />
                  ))}
                  {group.memberIds.length > 5 && <small>+{group.memberIds.length - 5}</small>}
                </span>
                <span className="big-group-foot">
                  <span>
                    <small>Total spent</small>
                    <strong>{formatCents(sumCents(groupExpenses))}</strong>
                  </span>
                  <span>
                    <small>{cents > 0 ? "You’re owed" : cents < 0 ? "You owe" : "Balance"}</small>
                    <strong className={cents > 0 ? "positive" : cents < 0 ? "negative" : ""}>
                      {cents ? formatCents(Math.abs(cents)) : "Settled"}
                    </strong>
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={<Users size={20} />}
          title="No groups yet"
          copy="Create a group to start sharing expenses."
          action={
            <button className="primary-button" onClick={() => setCreating(true)}>
              <Plus size={16} /> Create group
            </button>
          }
        />
      )}

      {creating && (
        <GroupModal
          onClose={() => setCreating(false)}
          onSaved={(id) => navigate(`/dashboard/groups/${id}`)}
        />
      )}
    </>
  );
}
