import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { useData } from "../context/DataContext";
import type { Balance, PaymentMethod } from "../types";
import { ME } from "../utils/balances";
import { centsToInput, formatCents, parseCents, today } from "../utils/format";
import Modal, { FormError } from "./Modal";
import PersonAvatar from "./PersonAvatar";

const methods: PaymentMethod[] = ["Cash", "Bank transfer", "Card", "Other"];

/** Records a full or partial repayment of one balance. */
export default function SettleModal({
  balance,
  onClose,
}: {
  balance: Balance;
  onClose: () => void;
}) {
  const { groupName, nameOf, recordPayment } = useData();
  const owed = Math.abs(balance.cents);
  const [from, to] = balance.cents < 0 ? [ME, balance.personId] : [balance.personId, ME];

  const [amount, setAmount] = useState(centsToInput(owed));
  const [date, setDate] = useState(today());
  const [method, setMethod] = useState<PaymentMethod>("Cash");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    const cents = parseCents(amount);
    if (!cents) return setError("Enter an amount above $0.00.");
    if (cents > owed) return setError(`The outstanding balance is only ${formatCents(owed)}.`);
    if (!date || date > today()) return setError("Choose a date that isn’t in the future.");
    recordPayment({ from, to, groupId: balance.groupId, cents, date, method, note: note.trim() });
    onClose();
  };

  return (
    <Modal
      eyebrow={groupName(balance.groupId)}
      title="Record a payment"
      submitLabel="Record payment"
      onClose={onClose}
      onSubmit={submit}
    >
      <div className="payment-flow">
        <div>
          <PersonAvatar id={from} />
          <strong>{nameOf(from)}</strong>
        </div>
        <ArrowRight size={18} aria-label="pays" />
        <div>
          <PersonAvatar id={to} />
          <strong>{nameOf(to)}</strong>
        </div>
      </div>
      <label className="field-label">
        Amount ({formatCents(owed)} outstanding)
        <div className="amount-input">
          <span>$</span>
          <input
            autoFocus
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
      </label>
      <div className="two-fields">
        <label className="field-label">
          Date
          <input
            type="date"
            max={today()}
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>
        <label className="field-label">
          Method
          <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}>
            {methods.map((option) => (
              <option key={option}>{option}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="field-label">
        Note (optional)
        <input maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      <p className="modal-copy">
        This keeps track of a payment made outside SplitBuddy. No money is moved.
      </p>
      <FormError>{error}</FormError>
    </Modal>
  );
}
