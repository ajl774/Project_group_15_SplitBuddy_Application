export type View = "home" | "expenses" | "groups" | "split" | "payments" | "activity" | "reports";

export type Category =
  | "Food"
  | "Home"
  | "Shopping"
  | "Transport"
  | "Travel"
  | "Entertainment"
  | "Health"
  | "Other";

export type Tone = "purple" | "blue" | "pink" | "green";

export type SplitMethod = "equal" | "amount" | "percent";

/** Someone you share expenses with. The logged-in user is always ME (see utils/balances). */
export type Person = {
  id: number;
  name: string;
  email?: string;
  tone: Tone;
};

export type Group = {
  id: number;
  name: string;
  icon: "home" | "users" | "calendar";
  tone: "violet" | "blue" | "pink";
  memberIds: number[];
};

/** Money is stored in whole cents so that splits always add up exactly. */
export type Expense = {
  id: number;
  title: string;
  category: Category;
  /** null = not part of a group */
  groupId: number | null;
  paidBy: number;
  cents: number;
  /** YYYY-MM-DD */
  date: string;
  splitMethod: SplitMethod;
  /** person id -> cents owed for this expense; always sums to `cents` */
  shares: Record<number, number>;
  /** person id -> percentage as typed, only for splitMethod "percent" */
  percents?: Record<number, string>;
};

export type PaymentMethod = "Cash" | "Bank transfer" | "Card" | "Other";

/** A repayment recorded between two people inside one group (or outside groups). */
export type Payment = {
  id: number;
  from: number;
  to: number;
  groupId: number | null;
  cents: number;
  date: string;
  method: PaymentMethod;
  note: string;
};

export type Reminder = {
  id: number;
  /** who is asking to be paid */
  from: number;
  /** who owes the money */
  to: number;
  groupId: number | null;
  cents: number;
  /** ISO timestamp */
  at: string;
  message: string;
};

export type ActivityKind = "expense" | "group" | "payment" | "reminder";

export type Activity = {
  id: number;
  kind: ActivityKind;
  text: string;
  /** ISO timestamp */
  at: string;
  read: boolean;
  /** dashboard path to open */
  link: string;
};

/** What one person owes another in one group. Positive = they owe you. */
export type Balance = {
  personId: number;
  groupId: number | null;
  cents: number;
};

export type User = {
  id: number;
  name: string;
  email: string;
};
