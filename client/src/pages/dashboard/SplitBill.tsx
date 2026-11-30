import { ArrowRight, Check, CircleDollarSign } from "lucide-react";
import { useState } from "react";
import { DetailFields, PeoplePicker, SplitMethodFields } from "../../components/ExpenseFields";
import PageTitle from "../../components/PageTitle";
import PersonAvatar from "../../components/PersonAvatar";
import { useExpenseForm } from "../../components/useExpenseForm";
import { useData } from "../../context/DataContext";
import { useDashboard } from "../../layouts/DashboardLayout";
import { ME } from "../../utils/balances";
import { formatCents } from "../../utils/format";

const methodCopy = {
  equal: "Everyone pays an equal share.",
  amount: "Everyone pays the amount you set.",
  percent: "Everyone pays a percentage of the bill.",
};

export default function SplitBill() {
  const { nameOf } = useData();
  const { goTo } = useDashboard();
  const form = useExpenseForm();
  const [savedTitle, setSavedTitle] = useState("");
  const { cents, errors, method, paidBy, participants, showErrors, split } = form;
  const problem = errors.title || errors.amount || errors.date || errors.split;

  const save = () => {
    const title = form.title.trim();
    if (!form.submit()) return setSavedTitle("");
    setSavedTitle(title);
    form.reset();
  };

  return (
    <>
      <PageTitle
        eyebrow="Bill splitting"
        title="Split a bill"
        copy="Add the details and we’ll do the math for everyone."
      />
      {savedTitle && (
        <div className="saved-banner" role="status">
          <Check size={16} strokeWidth={3} />
          <span>“{savedTitle}” was added to your expenses.</span>
          <button className="text-button" onClick={() => goTo("expenses")}>
            View expenses <ArrowRight size={14} />
          </button>
        </div>
      )}
      <div className="split-layout">
        <section className="panel split-form">
          <div className="step-label">
            <span>1</span>
            <div>
              <strong>Expense details</strong>
              <small>What are you splitting?</small>
            </div>
          </div>
          <DetailFields form={form} />
          <div className="divider" />
          <div className="step-label">
            <span>2</span>
            <div>
              <strong>Choose people</strong>
              <small>Select everyone who shared this expense</small>
            </div>
          </div>
          <PeoplePicker form={form} />
          <div className="divider" />
          <div className="step-label">
            <span>3</span>
            <div>
              <strong>Split method</strong>
              <small>How should this bill be divided?</small>
            </div>
          </div>
          <SplitMethodFields form={form} />
        </section>
        <aside className="panel summary-card">
          <div>
            <span className="summary-icon">
              <CircleDollarSign size={23} />
            </span>
            <h2>Split summary</h2>
            <p>{methodCopy[method]}</p>
          </div>
          <div className="summary-total">
            <span>Total</span>
            <strong>{formatCents(cents)}</strong>
          </div>
          <div className="split-people">
            {participants.map((id) => (
              <div key={id}>
                <PersonAvatar id={id} small />
                <span>{nameOf(id)}</span>
                <strong>{formatCents(split.shares[id] ?? 0)}</strong>
              </div>
            ))}
          </div>
          {showErrors && problem && (
            <p className="dash-error" role="alert">
              {problem}
            </p>
          )}
          <button className="primary-button full-button" onClick={save}>
            Split {formatCents(cents)} <ArrowRight size={17} />
          </button>
          <small className="summary-note">
            {paidBy === ME ? "You" : nameOf(paidBy)} paid this expense ·{" "}
            {participants.length === 1 ? "1 person" : `${participants.length} people`} selected
          </small>
        </aside>
      </div>
    </>
  );
}
