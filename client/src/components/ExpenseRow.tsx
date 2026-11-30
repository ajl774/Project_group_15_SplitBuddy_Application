import { Pencil, Trash2 } from "lucide-react";
import { useData } from "../context/DataContext";
import type { Expense } from "../types";
import { ME, myShare } from "../utils/balances";
import { categoryMeta } from "../utils/categories";
import { formatCents, formatDate } from "../utils/format";

export default function ExpenseRow({
  expense,
  onEdit,
  onDelete,
}: {
  expense: Expense;
  onEdit?: () => void;
  onDelete?: () => void;
}) {
  const { groupName, nameOf } = useData();
  const meta = categoryMeta[expense.category];
  const Icon = meta.icon;
  const share = myShare(expense);
  const lent = expense.paidBy === ME ? expense.cents - share : 0;

  return (
    <div className={`expense-row ${onEdit ? "with-actions" : ""}`}>
      <span
        className="category-icon"
        style={{ color: meta.color, background: meta.bg }}
        title={meta.label}
      >
        <Icon size={18} />
      </span>
      <div className="expense-name">
        <strong>{expense.title}</strong>
        <span>
          {groupName(expense.groupId)} · Paid by {nameOf(expense.paidBy)}
        </span>
      </div>
      <span className="expense-date">{formatDate(expense.date)}</span>
      <div className="expense-amount">
        {formatCents(expense.cents)}
        <small>
          {lent > 0 ? `you lent ${formatCents(lent)}` : `your share ${formatCents(share)}`}
        </small>
      </div>
      {onEdit && (
        <div className="row-actions">
          <button onClick={onEdit} aria-label={`Edit ${expense.title}`} title="Edit">
            <Pencil size={14} />
          </button>
          <button onClick={onDelete} aria-label={`Delete ${expense.title}`} title="Delete">
            <Trash2 size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
