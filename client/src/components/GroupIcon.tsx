import { CalendarDays, House, Users } from "lucide-react";
import type { Group } from "../types";

export const groupIcons: Record<Group["icon"], { icon: typeof House; label: string }> = {
  home: { icon: House, label: "Home" },
  users: { icon: Users, label: "Friends" },
  calendar: { icon: CalendarDays, label: "Trip or event" },
};

export default function GroupIcon({ icon, tone }: Pick<Group, "icon" | "tone">) {
  const Icon = groupIcons[icon].icon;
  return (
    <span className={`group-icon ${tone}`}>
      <Icon size={20} />
    </span>
  );
}
