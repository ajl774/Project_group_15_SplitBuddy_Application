import { useState } from "react";
import { useData } from "../context/DataContext";
import type { Balance } from "../types";
import { firstName, formatCents } from "../utils/format";
import Modal from "./Modal";

export default function ReminderModal({
  balance,
  onClose,
}: {
  balance: Balance;
  onClose: () => void;
}) {
  const { groupName, personOf, sendReminder } = useData();
  const name = firstName(personOf(balance.personId).name);
  const [message, setMessage] = useState(
    `Hi ${name}, a friendly reminder about ${formatCents(balance.cents)} for ${groupName(balance.groupId)}.`,
  );

  return (
    <Modal
      eyebrow="Payment reminder"
      title={`Remind ${name}`}
      submitLabel="Send reminder"
      submitDisabled={!message.trim()}
      onClose={onClose}
      onSubmit={() => {
        sendReminder(balance, message.trim());
        onClose();
      }}
    >
      <label className="field-label">
        Message
        <textarea
          autoFocus
          rows={4}
          maxLength={280}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </label>
      <p className="modal-copy">
        This is saved to your reminder log (once a day per balance). Delivery isn’t connected yet, so
        pass the message on yourself for now.
      </p>
    </Modal>
  );
}
