import { Trash2 } from "lucide-react";
import { useData } from "../context/DataContext";
import type { Payment } from "../types";
import { ME } from "../utils/balances";
import { formatCents, formatDate } from "../utils/format";

export default function PaymentTable({
  payments,
  onDelete,
}: {
  payments: Payment[];
  onDelete?: (payment: Payment) => void;
}) {
  const { groupName, nameOf } = useData();
  const rows = [...payments].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th>Payment</th>
            <th>Group</th>
            <th>Date</th>
            <th>Method</th>
            <th className="numeric">Amount</th>
            {onDelete && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((payment) => (
            <tr key={payment.id}>
              <td>
                <strong>
                  {payment.from === ME
                    ? `You paid ${nameOf(payment.to)}`
                    : `${nameOf(payment.from)} paid ${payment.to === ME ? "you" : nameOf(payment.to)}`}
                </strong>
                {payment.note && <small>{payment.note}</small>}
              </td>
              <td>{groupName(payment.groupId)}</td>
              <td>{formatDate(payment.date)}</td>
              <td>{payment.method}</td>
              <td className={`numeric ${payment.to === ME ? "positive" : ""}`}>
                {payment.to === ME ? "+" : "−"}
                {formatCents(payment.cents)}
              </td>
              {onDelete && (
                <td className="numeric">
                  <div className="row-actions">
                    <button
                      onClick={() => onDelete(payment)}
                      aria-label="Delete payment"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
