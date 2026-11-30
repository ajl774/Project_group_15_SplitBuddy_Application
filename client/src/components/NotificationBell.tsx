import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useData } from "../context/DataContext";
import ActivityList from "./ActivityList";

/** Bell in the top bar with a dropdown of the latest activity. */
export default function NotificationBell() {
  const { activity, markAllRead } = useData();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = activity.filter((a) => !a.read).length;

  useEffect(() => {
    if (!open) return;
    const onDown = (event: MouseEvent) => {
      if (!ref.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="bell" ref={ref}>
      <button
        className="icon-button notification"
        aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={18} />
        {unread > 0 && <i />}
      </button>
      {open && (
        <div className="bell-menu panel">
          <div className="section-title">
            <h2>Notifications</h2>
            {unread > 0 && (
              <button className="text-button" onClick={markAllRead}>
                Mark all read
              </button>
            )}
          </div>
          {activity.length ? (
            <ActivityList items={activity.slice(0, 5)} onOpen={() => setOpen(false)} />
          ) : (
            <p className="modal-copy">Nothing here yet.</p>
          )}
          <button
            className="text-button bell-all"
            onClick={() => {
              navigate("/dashboard/activity");
              setOpen(false);
            }}
          >
            See all activity
          </button>
        </div>
      )}
    </div>
  );
}
