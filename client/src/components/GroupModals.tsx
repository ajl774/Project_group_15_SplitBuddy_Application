import { useState } from "react";
import { MAX_GROUPS, useData } from "../context/DataContext";
import type { Group } from "../types";
import GroupIcon, { groupIcons } from "./GroupIcon";
import Modal, { FormError } from "./Modal";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const icons = Object.keys(groupIcons) as Group["icon"][];
const tones: Group["tone"][] = ["violet", "blue", "pink"];

/** Creates a group, or edits one when `group` is given. */
export function GroupModal({
  group,
  onClose,
  onSaved,
}: {
  group?: Group;
  onClose: () => void;
  onSaved?: (id: number) => void;
}) {
  const { groups, saveGroup } = useData();
  const [name, setName] = useState(group?.name ?? "");
  const [icon, setIcon] = useState<Group["icon"]>(group?.icon ?? "users");
  const [tone, setTone] = useState<Group["tone"]>(
    group?.tone ?? tones[groups.length % tones.length],
  );
  const [error, setError] = useState("");

  const submit = () => {
    const clean = name.trim();
    if (!clean) return setError("Enter a group name.");
    if (
      groups.some((g) => g.id !== group?.id && g.name.toLowerCase() === clean.toLowerCase())
    ) {
      return setError("You already have a group with that name.");
    }
    const id = saveGroup({ name: clean, icon, tone }, group?.id);
    onClose();
    onSaved?.(id);
  };

  return (
    <Modal
      eyebrow={group ? "Group settings" : "New group"}
      title={group ? "Edit group" : "Create a group"}
      submitLabel={group ? "Save changes" : "Create group"}
      onClose={onClose}
      onSubmit={submit}
    >
      <label className="field-label">
        Group name
        <input
          autoFocus
          maxLength={60}
          placeholder="e.g. Ski weekend"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </label>
      <fieldset className="icon-picker">
        <legend>Type</legend>
        {icons.map((id) => (
          <button
            type="button"
            key={id}
            className={icon === id ? "selected" : ""}
            aria-pressed={icon === id}
            onClick={() => setIcon(id)}
          >
            <GroupIcon icon={id} tone={tone} />
            {groupIcons[id].label}
          </button>
        ))}
      </fieldset>
      <fieldset className="icon-picker">
        <legend>Color</legend>
        {tones.map((id) => (
          <button
            type="button"
            key={id}
            className={tone === id ? "selected" : ""}
            aria-pressed={tone === id}
            onClick={() => setTone(id)}
          >
            <GroupIcon icon={icon} tone={id} />
            {id[0].toUpperCase() + id.slice(1)}
          </button>
        ))}
      </fieldset>
      <FormError>{error}</FormError>
    </Modal>
  );
}

/** Adds an existing friend or a new person to a group. */
export function AddMemberModal({ group, onClose }: { group: Group; onClose: () => void }) {
  const { addMember, groupCountOf, people } = useData();
  const available = people.filter((p) => !group.memberIds.includes(p.id));
  const [choice, setChoice] = useState(available.length ? String(available[0].id) : "new");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");

  const submit = () => {
    if (choice !== "new") {
      const id = Number(choice);
      if (groupCountOf(id) >= MAX_GROUPS) {
        return setError(`That person is already in ${MAX_GROUPS} groups.`);
      }
      addMember(group.id, id);
      return onClose();
    }
    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanName) return setError("Enter a name.");
    if (cleanEmail && !EMAIL_RE.test(cleanEmail)) return setError("Enter a valid email address.");
    if (
      people.some(
        (p) =>
          p.name.toLowerCase() === cleanName.toLowerCase() ||
          (cleanEmail && p.email === cleanEmail),
      )
    ) {
      return setError("You already have a friend with that name or email.");
    }
    addMember(group.id, { name: cleanName, ...(cleanEmail ? { email: cleanEmail } : {}) });
    onClose();
  };

  return (
    <Modal
      eyebrow={group.name}
      title="Add a member"
      submitLabel="Add member"
      onClose={onClose}
      onSubmit={submit}
    >
      <label className="field-label">
        Person
        <select value={choice} onChange={(e) => setChoice(e.target.value)}>
          {available.map((person) => (
            <option value={person.id} key={person.id}>
              {person.name}
            </option>
          ))}
          <option value="new">Someone new…</option>
        </select>
      </label>
      {choice === "new" && (
        <>
          <label className="field-label">
            Name
            <input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="field-label">
            Email (optional)
            <input
              type="email"
              maxLength={255}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        </>
      )}
      <FormError>{error}</FormError>
    </Modal>
  );
}
