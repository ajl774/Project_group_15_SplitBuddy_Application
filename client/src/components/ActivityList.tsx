import { BellRing, HandCoins, ReceiptText, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";
import type { Activity, ActivityKind } from "../types";
import { timeAgo } from "../utils/format";

const kindMeta: Record<ActivityKind, { icon: typeof Users; tone: string }> = {
  expense: { icon: ReceiptText, tone: "violet" },
  group: { icon: Users, tone: "blue" },
  payment: { icon: HandCoins, tone: "green" },
  reminder: { icon: BellRing, tone: "pink" },
};

export default function ActivityList({
  items,
  onOpen,
}: {
  items: Activity[];
  onOpen?: () => void;
}) {
  const { markRead } = useData();
  const navigate = useNavigate();

  return (
    <div className="activity-list">
      {items.map((item) => {
        const { icon: Icon, tone } = kindMeta[item.kind];
        return (
          <button
            key={item.id}
            className={item.read ? "" : "unread"}
            onClick={() => {
              if (!item.read) markRead(item.id);
              navigate(item.link);
              onOpen?.();
            }}
          >
            <span className={`group-icon ${tone}`}>
              <Icon size={17} />
            </span>
            <span className="activity-text">
              <strong>{item.text}</strong>
              <small>{timeAgo(item.at)}</small>
            </span>
            {!item.read && <i aria-label="Unread" />}
          </button>
        );
      })}
    </div>
  );
}
