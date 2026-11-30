import { X } from "lucide-react";
import { useEffect, useId, useRef, type FormEvent, type ReactNode } from "react";

/** Dialog with a form inside. Closes on Escape, the X button or a click outside. */
export default function Modal({
  eyebrow,
  title,
  wide = false,
  submitLabel,
  submitDisabled = false,
  danger = false,
  onClose,
  onSubmit,
  children,
}: {
  eyebrow: string;
  title: string;
  wide?: boolean;
  submitLabel: string;
  submitDisabled?: boolean;
  danger?: boolean;
  onClose: () => void;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const titleId = useId();
  const formRef = useRef<HTMLFormElement>(null);
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    if (!formRef.current?.contains(previous)) formRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeRef.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    onSubmit();
  };

  return (
    <div className="modal-backdrop" onMouseDown={onClose}>
      <form
        ref={formRef}
        className={`modal ${wide ? "modal-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onSubmit={submit}
        onMouseDown={(event) => event.stopPropagation()}
        noValidate
      >
        <div className="modal-head">
          <div>
            <span>{eyebrow}</span>
            <h2 id={titleId}>{title}</h2>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        {children}
        <div className="modal-actions">
          <button type="button" className="secondary-button" onClick={onClose}>
            Cancel
          </button>
          <button
            className={danger ? "danger-button" : "primary-button"}
            type="submit"
            disabled={submitDisabled}
          >
            {submitLabel}
          </button>
        </div>
      </form>
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return children ? (
    <p className="dash-error" role="alert">
      {children}
    </p>
  ) : null;
}

export function ConfirmDialog({
  title,
  copy,
  confirmLabel,
  onClose,
  onConfirm,
}: {
  title: string;
  copy: ReactNode;
  confirmLabel: string;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <Modal
      eyebrow="Please confirm"
      title={title}
      submitLabel={confirmLabel}
      danger
      onClose={onClose}
      onSubmit={() => {
        onConfirm();
        onClose();
      }}
    >
      <p className="modal-copy">{copy}</p>
    </Modal>
  );
}
