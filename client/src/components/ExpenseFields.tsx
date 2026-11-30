import { Check } from "lucide-react";
import { useData } from "../context/DataContext";
import type { Category, SplitMethod } from "../types";
import { ME } from "../utils/balances";
import { categories, categoryMeta } from "../utils/categories";
import { firstName, formatCents, today } from "../utils/format";
import { FormError } from "./Modal";
import PersonAvatar from "./PersonAvatar";
import type { ExpenseForm } from "./useExpenseForm";

const methods: { id: SplitMethod; label: string }[] = [
  { id: "equal", label: "Equally" },
  { id: "amount", label: "By amount" },
  { id: "percent", label: "By percentage" },
];

/** Description, amount, date, category, group and payer. */
export function DetailFields({ form }: { form: ExpenseForm }) {
  const { groups, nameOf } = useData();
  const { errors, showErrors } = form;
  return (
    <>
      <label className="field-label">
        Description
        <input
          autoFocus
          maxLength={255}
          placeholder="What was it for?"
          value={form.title}
          onChange={(e) => form.setTitle(e.target.value)}
        />
      </label>
      {showErrors && <FormError>{errors.title}</FormError>}
      <div className="two-fields">
        <label className="field-label">
          Total amount
          <div className="amount-input">
            <span>$</span>
            <input
              placeholder="0.00"
              inputMode="decimal"
              value={form.amount}
              onChange={(e) => form.setAmount(e.target.value)}
            />
          </div>
        </label>
        <label className="field-label">
          Date
          <input
            type="date"
            max={today()}
            value={form.date}
            onChange={(e) => form.setDate(e.target.value)}
          />
        </label>
      </div>
      {showErrors && <FormError>{errors.amount || errors.date}</FormError>}
      <div className="two-fields">
        <label className="field-label">
          Group
          <select
            value={form.groupId ?? ""}
            onChange={(e) => form.changeGroup(e.target.value ? Number(e.target.value) : null)}
          >
            {groups.map((group) => (
              <option value={group.id} key={group.id}>
                {group.name}
              </option>
            ))}
            <option value="">No group</option>
          </select>
        </label>
        <label className="field-label">
          Paid by
          <select value={form.paidBy} onChange={(e) => form.setPaidBy(Number(e.target.value))}>
            {form.pool.map((id) => (
              <option value={id} key={id}>
                {nameOf(id)}
              </option>
            ))}
          </select>
        </label>
      </div>
      <fieldset className="category-picker">
        <legend>Category</legend>
        {categories.map((id: Category) => {
          const { icon: Icon, label, color, bg } = categoryMeta[id];
          return (
            <button
              type="button"
              key={id}
              className={form.category === id ? "selected" : ""}
              aria-pressed={form.category === id}
              onClick={() => form.setCategory(id)}
            >
              <span style={{ color, background: bg }}>
                <Icon size={14} />
              </span>
              {label}
            </button>
          );
        })}
      </fieldset>
    </>
  );
}

/** Who shared the expense. */
export function PeoplePicker({ form }: { form: ExpenseForm }) {
  const { nameOf } = useData();
  return (
    <div className="attendee-grid">
      {form.pool.map((id) => {
        const isSelected = form.participants.includes(id);
        return (
          <button
            type="button"
            className={`attendee ${isSelected ? "selected" : ""}`}
            aria-pressed={isSelected}
            onClick={() => form.toggle(id)}
            key={id}
          >
            <PersonAvatar id={id} />
            <strong>{firstName(nameOf(id))}</strong>
            <span className="check-circle">
              {isSelected && <Check size={13} strokeWidth={3} />}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** Equal / amount / percentage tabs with one input per person. */
export function SplitMethodFields({ form }: { form: ExpenseForm }) {
  const { nameOf } = useData();
  const { method, participants, split, errors } = form;
  return (
    <>
      <div className="method-tabs">
        {methods.map(({ id, label }) => (
          <button
            type="button"
            key={id}
            className={method === id ? "active" : ""}
            aria-pressed={method === id}
            onClick={() => form.changeMethod(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="share-list">
        {participants.map((id) => (
          <div className="share-row" key={id}>
            <PersonAvatar id={id} small />
            <span className="share-name">{nameOf(id)}</span>
            {method !== "equal" && (
              <div className="amount-input share-input">
                {method === "amount" && <span>$</span>}
                <input
                  inputMode="decimal"
                  aria-label={`${id === ME ? "Your" : `${nameOf(id)}’s`} ${method === "amount" ? "amount" : "percentage"}`}
                  placeholder="0"
                  value={form.inputs[id] ?? ""}
                  onChange={(e) => form.setInput(id, e.target.value)}
                />
                {method === "percent" && <span>%</span>}
              </div>
            )}
            {method !== "amount" && <strong>{formatCents(split.shares[id] ?? 0)}</strong>}
          </div>
        ))}
      </div>
      <div className="share-status">
        {errors.split ? (
          <FormError>{errors.split}</FormError>
        ) : (
          <p className="share-ok">
            {form.cents > 0 && (
              <>
                <Check size={13} strokeWidth={3} /> Adds up to {formatCents(form.cents)}
              </>
            )}
          </p>
        )}
        {method !== "equal" && participants.length > 0 && (
          <button type="button" className="text-button" onClick={form.splitEvenly}>
            Split evenly
          </button>
        )}
      </div>
    </>
  );
}
