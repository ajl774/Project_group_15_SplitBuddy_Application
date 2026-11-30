import type { Balance, Expense, Payment } from "../types";

/** Id used for the logged-in user inside the dashboard data. */
export const ME = 0;

type Ledger = { expenses: Expense[]; payments: Payment[] };

/**
 * Everything `personId` is owed (+) or owes (-), per other person and group.
 * Settled pairs are left out.
 */
export function balancesOf(personId: number, { expenses, payments }: Ledger): Balance[] {
  const totals = new Map<string, Balance>();
  const add = (other: number, groupId: number | null, cents: number) => {
    const key = `${other}:${groupId}`;
    const entry = totals.get(key) ?? { personId: other, groupId, cents: 0 };
    entry.cents += cents;
    totals.set(key, entry);
  };

  for (const { paidBy, shares, groupId } of expenses) {
    for (const [id, cents] of Object.entries(shares)) {
      const debtor = Number(id);
      if (debtor === paidBy) continue;
      if (paidBy === personId) add(debtor, groupId, cents);
      else if (debtor === personId) add(paidBy, groupId, -cents);
    }
  }
  for (const { from, to, groupId, cents } of payments) {
    if (from === personId) add(to, groupId, cents);
    else if (to === personId) add(from, groupId, -cents);
  }
  return [...totals.values()].filter((b) => b.cents !== 0);
}

export const sumCents = (items: { cents: number }[]) =>
  items.reduce((total, item) => total + item.cents, 0);

/** Net position of one person inside one group. */
export const groupBalance = (personId: number, groupId: number | null, ledger: Ledger) =>
  sumCents(balancesOf(personId, ledger).filter((b) => b.groupId === groupId));

/** Adds up balances per person across all groups, largest first. */
export function netByPerson(balances: Balance[]) {
  const totals = new Map<number, number>();
  for (const { personId, cents } of balances) {
    totals.set(personId, (totals.get(personId) ?? 0) + cents);
  }
  return [...totals]
    .map(([personId, cents]) => ({ personId, cents }))
    .sort((a, b) => Math.abs(b.cents) - Math.abs(a.cents));
}

/** Your part of an expense. */
export const myShare = (expense: Expense) => expense.shares[ME] ?? 0;
