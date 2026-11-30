// Placeholder data used until the dashboard is wired to the Express/Postgres API in /server.
import type { Activity, Expense, Group, Payment, Person, Reminder } from "../types";
import { ME } from "../utils/balances";
import { daysAgo } from "../utils/format";
import { computeSplit } from "../utils/split";

export type AppData = {
  people: Person[];
  groups: Group[];
  expenses: Expense[];
  payments: Payment[];
  reminders: Reminder[];
  activity: Activity[];
};

const MAYA = 1;
const NOAH = 2;
const JAMIE = 3;
const PRIYA = 4;

const APARTMENT = 1;
const WEEKEND = 2;
const LISBON = 3;

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

const expense = (
  id: number,
  title: string,
  category: Expense["category"],
  groupId: number,
  paidBy: number,
  cents: number,
  age: number,
  ids: number[],
  splitMethod: Expense["splitMethod"] = "equal",
  inputs: Record<number, string> = {},
): Expense => ({
  id,
  title,
  category,
  groupId,
  paidBy,
  cents,
  date: daysAgo(age),
  splitMethod,
  shares: computeSplit(splitMethod, cents, ids, inputs).shares,
  ...(splitMethod === "percent" ? { percents: inputs } : {}),
});

/** Sample data with dates relative to today, so reports always have something to show. */
export function createMockData(): AppData {
  const flat = [ME, MAYA, NOAH, PRIYA];
  const crew = [ME, MAYA, NOAH, JAMIE];
  const trip = [ME, NOAH, MAYA];
  return {
    people: [
      { id: MAYA, name: "Maya Chen", tone: "blue" },
      { id: NOAH, name: "Noah Williams", tone: "pink" },
      { id: JAMIE, name: "Jamie Lee", tone: "green" },
      { id: PRIYA, name: "Priya Patel", tone: "purple" },
    ],
    groups: [
      { id: APARTMENT, name: "Apartment 4B", icon: "home", tone: "violet", memberIds: flat },
      { id: WEEKEND, name: "Weekend Crew", icon: "users", tone: "blue", memberIds: crew },
      { id: LISBON, name: "Lisbon Trip", icon: "calendar", tone: "pink", memberIds: trip },
    ],
    expenses: [
      expense(1, "Weekend brunch", "Food", WEEKEND, ME, 12480, 0, crew),
      expense(2, "Electricity bill", "Home", APARTMENT, MAYA, 8640, 1, flat),
      expense(3, "Groceries", "Shopping", APARTMENT, ME, 7215, 4, flat),
      expense(4, "Airport ride", "Transport", LISBON, NOAH, 4850, 7, trip),
      expense(5, "Dinner at Sora", "Food", WEEKEND, JAMIE, 19620, 9, crew, "amount", {
        [ME]: "70.00",
        [MAYA]: "46.20",
        [NOAH]: "40.00",
        [JAMIE]: "40.00",
      }),
      expense(6, "Holiday rental", "Travel", LISBON, ME, 42000, 16, trip, "percent", {
        [ME]: "40",
        [NOAH]: "30",
        [MAYA]: "30",
      }),
      expense(7, "Concert tickets", "Entertainment", WEEKEND, NOAH, 16000, 23, crew),
      expense(8, "Internet", "Home", APARTMENT, ME, 5999, 36, flat),
      expense(9, "Museum passes", "Entertainment", LISBON, MAYA, 6600, 48, trip),
    ],
    payments: [
      {
        id: 1,
        from: NOAH,
        to: ME,
        groupId: LISBON,
        cents: 8000,
        date: daysAgo(5),
        method: "Bank transfer",
        note: "Rental, part 1",
      },
      {
        id: 2,
        from: ME,
        to: NOAH,
        groupId: WEEKEND,
        cents: 880,
        date: daysAgo(12),
        method: "Cash",
        note: "",
      },
      {
        id: 3,
        from: PRIYA,
        to: ME,
        groupId: APARTMENT,
        cents: 1500,
        date: daysAgo(30),
        method: "Bank transfer",
        note: "Internet",
      },
    ],
    reminders: [
      {
        id: 1,
        from: JAMIE,
        to: ME,
        groupId: WEEKEND,
        cents: 3880,
        at: hoursAgo(5),
        message: "Whenever you get a chance!",
      },
    ],
    activity: [
      {
        id: 1,
        kind: "reminder",
        text: "Jamie reminded you about $38.80 in Weekend Crew",
        at: hoursAgo(5),
        read: false,
        link: "/dashboard/payments",
      },
      {
        id: 2,
        kind: "expense",
        text: "Maya added “Electricity bill” ($86.40) in Apartment 4B",
        at: hoursAgo(26),
        read: false,
        link: "/dashboard/groups/1",
      },
      {
        id: 3,
        kind: "payment",
        text: "Noah paid you $80.00 in Lisbon Trip",
        at: hoursAgo(5 * 24),
        read: true,
        link: "/dashboard/payments",
      },
      {
        id: 4,
        kind: "expense",
        text: "Jamie added “Dinner at Sora” ($196.20) in Weekend Crew",
        at: hoursAgo(9 * 24),
        read: true,
        link: "/dashboard/groups/2",
      },
      {
        id: 5,
        kind: "group",
        text: "Noah added you to Lisbon Trip",
        at: hoursAgo(50 * 24),
        read: true,
        link: "/dashboard/groups/3",
      },
    ],
  };
}
