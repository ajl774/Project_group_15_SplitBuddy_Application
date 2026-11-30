import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { AppData } from "../data/mockData";
import { loadData, saveData } from "../services/store";
import type { Activity, Balance, Expense, Group, Payment, Person, Tone } from "../types";
import { balancesOf, ME } from "../utils/balances";
import { firstName, formatCents } from "../utils/format";
import { useAuth } from "./AuthContext";

/** The server's members table has five group columns per user. */
export const MAX_GROUPS = 5;
const TONES: Tone[] = ["purple", "blue", "pink", "green"];
const REMINDER_GAP_MS = 24 * 3_600_000;

let lastId = 0;
/** Unique, increasing id for records created in this browser. */
const newId = () => (lastId = Math.max(Date.now(), lastId + 1));

type DataValue = AppData & {
  /** Your unsettled balances, per person and group. */
  balances: Balance[];
  personOf: (id: number) => Person;
  /** "You" for the logged-in user, otherwise the full name. */
  nameOf: (id: number) => string;
  groupName: (id: number | null) => string;
  groupCountOf: (personId: number) => number;
  saveExpense: (expense: Omit<Expense, "id">, id?: number) => void;
  deleteExpense: (id: number) => void;
  /** Returns the group's id. */
  saveGroup: (group: Omit<Group, "id" | "memberIds">, id?: number) => number;
  deleteGroup: (id: number) => void;
  addMember: (groupId: number, member: number | { name: string; email?: string }) => void;
  removeMember: (groupId: number, personId: number) => void;
  recordPayment: (payment: Omit<Payment, "id">) => void;
  deletePayment: (id: number) => void;
  /** Whether you already reminded this person about this group in the last day. */
  recentlyReminded: (personId: number, groupId: number | null) => boolean;
  sendReminder: (balance: Balance, message: string) => void;
  markRead: (id: number) => void;
  markAllRead: () => void;
};

const DataContext = createContext<DataValue | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  if (!user) return null;
  // Keyed by account so one user's data never shows up for another.
  return (
    <DataStore key={user.id} userId={user.id} userName={user.name || "You"}>
      {children}
    </DataStore>
  );
}

function DataStore({
  userId,
  userName,
  children,
}: {
  userId: number;
  userName: string;
  children: ReactNode;
}) {
  const [data, setData] = useState(() => loadData(userId));

  useEffect(() => saveData(userId, data), [userId, data]);

  const personOf = (id: number): Person =>
    id === ME
      ? { id: ME, name: userName, tone: "purple" }
      : (data.people.find((p) => p.id === id) ?? { id, name: "Former member", tone: "purple" });
  const nameOf = (id: number) => (id === ME ? "You" : personOf(id).name);
  const shortName = (id: number) => (id === ME ? "You" : firstName(personOf(id).name));
  const groupName = (id: number | null) =>
    id === null ? "No group" : (data.groups.find((g) => g.id === id)?.name ?? "Deleted group");
  const groupLink = (id: number | null) =>
    id === null ? "/dashboard/expenses" : `/dashboard/groups/${id}`;

  /** Applies a change and records it in the activity feed. Your own actions start as read. */
  const commit = (
    kind: Activity["kind"],
    text: string,
    link: string,
    change: (current: AppData) => Partial<AppData>,
  ) => {
    const at = new Date().toISOString();
    const entry: Activity = { id: newId(), kind, text, link, at, read: true };
    setData((current) => ({
      ...current,
      ...change(current),
      activity: [entry, ...current.activity],
    }));
  };

  const value: DataValue = {
    ...data,
    balances: balancesOf(ME, data),
    personOf,
    nameOf,
    groupName,
    groupCountOf: (personId) => data.groups.filter((g) => g.memberIds.includes(personId)).length,

    saveExpense: (expense, id) => {
      const record: Expense = { ...expense, id: id ?? newId() };
      const verb = id === undefined ? "added" : "updated";
      commit(
        "expense",
        `You ${verb} “${expense.title}” (${formatCents(expense.cents)}) in ${groupName(expense.groupId)}`,
        groupLink(expense.groupId),
        ({ expenses }) => ({
          expenses:
            id === undefined
              ? [record, ...expenses]
              : expenses.map((e) => (e.id === id ? record : e)),
        }),
      );
    },

    deleteExpense: (id) => {
      const target = data.expenses.find((e) => e.id === id);
      if (!target) return;
      commit(
        "expense",
        `You deleted “${target.title}” (${formatCents(target.cents)}) from ${groupName(target.groupId)}`,
        groupLink(target.groupId),
        ({ expenses }) => ({ expenses: expenses.filter((e) => e.id !== id) }),
      );
    },

    saveGroup: (group, id) => {
      const groupId = id ?? newId();
      commit(
        "group",
        `You ${id === undefined ? "created" : "updated"} the group ${group.name}`,
        groupLink(groupId),
        ({ groups }) => ({
          groups:
            id === undefined
              ? [...groups, { ...group, id: groupId, memberIds: [ME] }]
              : groups.map((g) => (g.id === id ? { ...g, ...group } : g)),
        }),
      );
      return groupId;
    },

    deleteGroup: (id) =>
      commit(
        "group",
        `You deleted the group ${groupName(id)}`,
        "/dashboard/groups",
        ({ groups, expenses, payments, reminders }) => ({
          groups: groups.filter((g) => g.id !== id),
          expenses: expenses.filter((e) => e.groupId !== id),
          payments: payments.filter((p) => p.groupId !== id),
          reminders: reminders.filter((r) => r.groupId !== id),
        }),
      ),

    addMember: (groupId, member) => {
      const person: Person =
        typeof member === "number"
          ? personOf(member)
          : { ...member, id: newId(), tone: TONES[data.people.length % TONES.length] };
      commit(
        "group",
        `You added ${person.name} to ${groupName(groupId)}`,
        groupLink(groupId),
        ({ groups, people }) => ({
          people: people.some((p) => p.id === person.id) ? people : [...people, person],
          groups: groups.map((g) =>
            g.id === groupId && !g.memberIds.includes(person.id)
              ? { ...g, memberIds: [...g.memberIds, person.id] }
              : g,
          ),
        }),
      );
    },

    removeMember: (groupId, personId) =>
      commit(
        "group",
        `You removed ${nameOf(personId)} from ${groupName(groupId)}`,
        groupLink(groupId),
        ({ groups }) => ({
          groups: groups.map((g) =>
            g.id === groupId
              ? { ...g, memberIds: g.memberIds.filter((id) => id !== personId) }
              : g,
          ),
        }),
      ),

    recordPayment: (payment) => {
      const record: Payment = { ...payment, id: newId() };
      const to = payment.to === ME ? "you" : shortName(payment.to);
      commit(
        "payment",
        `${shortName(payment.from)} paid ${to} ${formatCents(payment.cents)} in ${groupName(payment.groupId)}`,
        "/dashboard/payments",
        ({ payments }) => ({ payments: [record, ...payments] }),
      );
    },

    deletePayment: (id) => {
      const target = data.payments.find((p) => p.id === id);
      if (!target) return;
      commit(
        "payment",
        `You deleted a ${formatCents(target.cents)} payment in ${groupName(target.groupId)}`,
        "/dashboard/payments",
        ({ payments }) => ({ payments: payments.filter((p) => p.id !== id) }),
      );
    },

    recentlyReminded: (personId, groupId) =>
      data.reminders.some(
        (r) =>
          r.from === ME &&
          r.to === personId &&
          r.groupId === groupId &&
          Date.now() - new Date(r.at).getTime() < REMINDER_GAP_MS,
      ),

    sendReminder: ({ personId, groupId, cents }, message) => {
      const at = new Date().toISOString();
      const record = { id: newId(), from: ME, to: personId, groupId, cents, message, at };
      commit(
        "reminder",
        `You reminded ${shortName(personId)} about ${formatCents(cents)} in ${groupName(groupId)}`,
        "/dashboard/payments",
        ({ reminders }) => ({ reminders: [record, ...reminders] }),
      );
    },

    markRead: (id) =>
      setData((current) => ({
        ...current,
        activity: current.activity.map((a) => (a.id === id ? { ...a, read: true } : a)),
      })),

    markAllRead: () =>
      setData((current) => ({
        ...current,
        activity: current.activity.map((a) => ({ ...a, read: true })),
      })),
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData must be used inside <DataProvider>");
  return ctx;
}
