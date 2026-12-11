
import { useState } from "react";
import { MAX_GROUPS, useData } from "../context/DataContext";
import type { Group } from "../types";
import GroupIcon, { groupIcons } from "./GroupIcon";
import Modal, { FormError } from "./Modal";

const icons = Object.keys(groupIcons) as Group["icon"][];
const tones: Group["tone"][] = ["violet", "blue", "pink"];

const demoUsers = [
  { id: "alex", name: "Alex Johnson", email: "alex@example.com" },
  { id: "sarah", name: "Sarah Miller", email: "sarah@example.com" },
  { id: "chris", name: "Chris Davis", email: "chris@example.com" },
  { id: "emily", name: "Emily Wilson", email: "emily@example.com" },
  { id: "james", name: "James Taylor", email: "james@example.com" },
];

/** Creates a group, or edits one when group is given. */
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
      groups.some(
        (g) =>
          g.id !== group?.id &&
          g.name.toLowerCase() === clean.toLowerCase(),
      )
    ) {
      return setError("You already have a group with that name.");
    }

    try {
      const id = saveGroup({ name: clean, icon, tone }, group?.id);
      onClose();
      onSaved?.(id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save the group.",
      );
    }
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

/** Adds a locally stored demo member to a group. */
export function AddMemberModal({
  group,
  onClose,
}: {
  group: Group;
  onClose: () => void;
}) {
  const { addMember, groupCountOf, people } = useData();
  const [choice, setChoice] = useState("");
  const [error, setError] = useState("");

  const available = demoUsers.filter(
    (demo) => !people.some((person) => person.name === demo.name),
  );

  const submit = () => {
    const person = demoUsers.find((p) => p.id === choice);

    if (!person) {
      setError("Please select a member.");
      return;
    }

    if (people.some((p) => p.name === person.name)) {
      setError("This demo member has already been added.");
      return;
    }

    if (groupCountOf(-1) >= MAX_GROUPS) {
      setError("This person has reached the group limit.");
      return;
    }

    addMember(group.id, {
      name: person.name,
      email: person.email,
    });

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
        Select a demo member
        <select
          value={choice}
          onChange={(e) => {
            setChoice(e.target.value);
            setError("");
          }}
        >
          <option value="">Choose a person...</option>
          {available.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name} ({person.email})
            </option>
          ))}
        </select>
      </label>

      {available.length === 0 && (
        <p>All demo members have already been added.</p>
      )}

      <FormError>{error}</FormError>
    </Modal>
  );
}
