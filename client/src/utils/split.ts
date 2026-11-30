import type { SplitMethod } from "../types";
import { formatCents, parseCents } from "./format";

export type SplitResult = {
  /** person id -> cents */
  shares: Record<number, number>;
  /** Why the split can't be saved yet, or "" when it adds up. */
  error: string;
};

/** Parses a percentage with up to two decimals into basis points (12.5 -> 1250). */
const parsePercent = (text: string) => {
  const value = parseCents(text || "0");
  return value !== null && value <= 10_000 ? value : null;
};

/** Shares the cents out by weight; leftover cents go to the largest remainders. */
function byWeight(cents: number, ids: number[], weights: number[]): Record<number, number> {
  const total = weights.reduce((sum, w) => sum + w, 0);
  const raw = weights.map((w) => (total ? (cents * w) / total : 0));
  const floors = raw.map(Math.floor);
  let left = total ? cents - floors.reduce((sum, n) => sum + n, 0) : 0;
  const order = raw
    .map((value, index) => ({ index, rest: value - floors[index] }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index);
  for (const { index } of order) {
    if (left <= 0) break;
    floors[index] += 1;
    left -= 1;
  }
  return Object.fromEntries(ids.map((id, i) => [id, floors[i]]));
}

/** Works out what each person owes. `inputs` holds the text typed for amount/percent splits. */
export function computeSplit(
  method: SplitMethod,
  cents: number,
  ids: number[],
  inputs: Record<number, string>,
): SplitResult {
  if (!ids.length) return { shares: {}, error: "Choose at least one person." };

  if (method === "equal") {
    return {
      shares: byWeight(
        cents,
        ids,
        ids.map(() => 1),
      ),
      error: "",
    };
  }

  const values = ids.map((id) =>
    method === "amount" ? parseCents(inputs[id] || "0") : parsePercent(inputs[id] ?? ""),
  );
  const known = values.map((v) => v ?? 0);
  const sum = known.reduce((total, v) => total + v, 0);
  const invalid = values.some((v) => v === null);

  if (method === "amount") {
    const diff = cents - sum;
    let error = "";
    if (invalid) error = "Enter valid amounts.";
    else if (diff > 0) error = `${formatCents(diff)} left to assign.`;
    else if (diff < 0) error = `${formatCents(-diff)} over the total.`;
    return { shares: Object.fromEntries(ids.map((id, i) => [id, known[i]])), error };
  }

  const diff = 10_000 - sum;
  let error = "";
  if (invalid) error = "Enter percentages from 0 to 100.";
  else if (diff > 0) error = `${diff / 100}% left to assign.`;
  else if (diff < 0) error = `${-diff / 100}% over 100%.`;
  // While incomplete, preview each person's own percentage instead of scaling it up.
  const shares = error
    ? Object.fromEntries(ids.map((id, i) => [id, Math.round((cents * known[i]) / 10_000)]))
    : byWeight(cents, ids, known);
  return { shares, error };
}

/** Text to prefill when switching to amount/percent so it starts from an even split. */
export function evenInputs(
  method: SplitMethod,
  cents: number,
  ids: number[],
): Record<number, string> {
  if (method === "equal" || !ids.length) return {};
  const total = method === "amount" ? cents : 10_000;
  const shares = byWeight(
    total,
    ids,
    ids.map(() => 1),
  );
  return Object.fromEntries(
    ids.map((id) => [
      id,
      method === "amount" ? (shares[id] / 100).toFixed(2) : String(shares[id] / 100),
    ]),
  );
}
