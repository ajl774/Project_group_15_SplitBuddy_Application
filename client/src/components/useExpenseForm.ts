import { useState } from "react";
import { useData } from "../context/DataContext";
import type { Category, Expense, SplitMethod } from "../types";
import { ME } from "../utils/balances";
import { centsToInput, parseCents, today } from "../utils/format";
import { computeSplit, evenInputs } from "../utils/split";

export type ExpenseForm = ReturnType<typeof useExpenseForm>;

const initialInputs = (expense?: Expense): Record<number, string> => {
  if (expense?.splitMethod === "percent") return expense.percents ?? {};
  if (expense?.splitMethod !== "amount") return {};
  return Object.fromEntries(
    Object.entries(expense.shares).map(([id, cents]) => [id, centsToInput(cents)]),
  );
};

/** State shared by the add/edit expense dialog and the Split a bill page. */
export function useExpenseForm(expense?: Expense, defaultGroupId?: number | null) {
  const { groups, people, saveExpense } = useData();

  const peopleIn = (groupId: number | null) =>
    groups.find((g) => g.id === groupId)?.memberIds ?? [ME, ...people.map((p) => p.id)];

  const startGroup = expense
    ? expense.groupId
    : defaultGroupId !== undefined
      ? defaultGroupId
      : (groups[0]?.id ?? null);

  const [title, setTitle] = useState(expense?.title ?? "");
  const [amount, setAmountText] = useState(expense ? centsToInput(expense.cents) : "");
  const [category, setCategory] = useState<Category>(expense?.category ?? "Food");
  const [date, setDate] = useState(expense?.date ?? today());
  const [groupId, setGroupId] = useState(startGroup);
  const [paidBy, setPaidBy] = useState(expense?.paidBy ?? ME);
  const [selected, setSelected] = useState<number[]>(
    expense
      ? Object.keys(expense.shares).map(Number)
      : startGroup === null
        ? [ME]
        : peopleIn(startGroup),
  );
  const [method, setMethodValue] = useState<SplitMethod>(expense?.splitMethod ?? "equal");
  const [inputs, setInputs] = useState(() => initialInputs(expense));
  // Until someone types a share, amounts and percentages follow an even split.
  const [touched, setTouched] = useState(expense !== undefined);
  const [showErrors, setShowErrors] = useState(false);

  const cents = parseCents(amount) ?? 0;
  // While editing, keep people who have since left the group.
  const members = peopleIn(groupId);
  const pool =
    expense && expense.groupId === groupId
      ? [...new Set([...members, expense.paidBy, ...Object.keys(expense.shares).map(Number)])]
      : members;
  const participants = pool.filter((id) => selected.includes(id));
  const split = computeSplit(method, cents, participants, inputs);

  const errors = {
    title: title.trim() ? "" : "Enter a description.",
    amount: cents > 0 ? "" : "Enter an amount above $0.00, with at most two decimals.",
    date: !date ? "Choose a date." : date > today() ? "The date can’t be in the future." : "",
    split: cents > 0 || !participants.length ? split.error : "",
  };
  const valid = Object.values(errors).every((error) => !error);

  const reset = () => {
    setTitle("");
    setAmountText("");
    setMethodValue("equal");
    setInputs({});
    setTouched(false);
    setShowErrors(false);
  };

  return {
    title,
    setTitle,
    amount,
    setAmount: (text: string) => {
      setAmountText(text);
      if (!touched) setInputs(evenInputs(method, parseCents(text) ?? 0, participants));
    },
    category,
    setCategory,
    date,
    setDate,
    groupId,
    changeGroup: (next: number | null) => {
      const ids = next === null ? [ME] : peopleIn(next);
      setGroupId(next);
      setSelected(ids);
      if (!peopleIn(next).includes(paidBy)) setPaidBy(ME);
      setInputs(evenInputs(method, cents, ids));
      setTouched(false);
    },
    paidBy,
    setPaidBy,
    pool,
    participants,
    toggle: (id: number) => {
      const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
      setSelected(next);
      const ids = pool.filter((x) => next.includes(x));
      if (!touched) setInputs(evenInputs(method, cents, ids));
    },
    method,
    changeMethod: (next: SplitMethod) => {
      if (next === method) return;
      setMethodValue(next);
      setInputs(evenInputs(next, cents, participants));
      setTouched(false);
    },
    inputs,
    setInput: (id: number, text: string) => {
      setTouched(true);
      setInputs((current) => ({ ...current, [id]: text }));
    },
    splitEvenly: () => {
      setInputs(evenInputs(method, cents, participants));
      setTouched(false);
    },
    cents,
    split,
    errors,
    valid,
    showErrors,
    reset,
    /** Saves and returns true, or shows what needs fixing and returns false. */
    submit: () => {
      setShowErrors(true);
      if (!valid) return false;
      saveExpense(
        {
          title: title.trim(),
          category,
          groupId,
          paidBy,
          cents,
          date,
          splitMethod: method,
          shares: split.shares,
          ...(method === "percent"
            ? { percents: Object.fromEntries(participants.map((id) => [id, inputs[id] || "0"])) }
            : {}),
        },
        expense?.id,
      );
      return true;
    },
  };
}
