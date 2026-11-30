import { BellRing } from "lucide-react";
import { useData } from "../context/DataContext";
import { useDashboard } from "../layouts/DashboardLayout";
import type { Balance } from "../types";
import { formatCents } from "../utils/format";
import PersonAvatar from "./PersonAvatar";

/** One outstanding balance with its settle and remind actions. */
export default function BalanceRow({
  balance,
  showGroup = false,
}: {
  balance: Balance;
  showGroup?: boolean;
}) {
  const { groupName, nameOf, recentlyReminded } = useData();
  const { openReminder, openSettle } = useDashboard();
  const owesYou = balance.cents > 0;
  const reminded = recentlyReminded(balance.personId, balance.groupId);

  return (
    <div className="person-row balance-row">
      <PersonAvatar id={balance.personId} />
      <div>
        <strong>{nameOf(balance.personId)}</strong>
        <span>
          {owesYou ? "owes you" : "you owe"}
          {showGroup && ` · ${groupName(balance.groupId)}`}
        </span>
      </div>
      <strong className={owesYou ? "positive" : "negative"}>
        {formatCents(Math.abs(balance.cents))}
      </strong>
      <div className="balance-buttons">
        {owesYou && (
          <button
            className="small-button"
            disabled={reminded}
            onClick={() => openReminder(balance)}
            title={reminded ? "You already reminded them in the last day" : undefined}
          >
            <BellRing size={13} /> {reminded ? "Reminded" : "Remind"}
          </button>
        )}
        <button className="small-button solid" onClick={() => openSettle(balance)}>
          {owesYou ? "Record payment" : "Settle up"}
        </button>
      </div>
    </div>
  );
}
