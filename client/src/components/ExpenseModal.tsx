import type { Expense } from "../types";
import { DetailFields, PeoplePicker, SplitMethodFields } from "./ExpenseFields";
import Modal from "./Modal";
import { useExpenseForm } from "./useExpenseForm";

/** Adds an expense, or edits one when `expense` is given. */
export default function ExpenseModal({
  expense,
  groupId,
  onClose,
}: {
  expense?: Expense;
  groupId?: number | null;
  onClose: () => void;
}) {
  const form = useExpenseForm(expense, groupId);

  return (
    <Modal
      wide
      eyebrow={expense ? "Shared expense" : "New shared expense"}
      title={expense ? "Edit expense" : "Add an expense"}
      submitLabel={expense ? "Save changes" : "Add expense"}
      onClose={onClose}
      onSubmit={() => {
        if (form.submit()) onClose();
      }}
    >
      <DetailFields form={form} />
      <p className="form-section">Shared with</p>
      <PeoplePicker form={form} />
      <p className="form-section">Split</p>
      <SplitMethodFields form={form} />
    </Modal>
  );
}
