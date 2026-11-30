import { useData } from "../context/DataContext";
import { initialsOf } from "../utils/format";
import Avatar from "./Avatar";

export default function PersonAvatar({ id, small = false }: { id: number; small?: boolean }) {
  const { personOf } = useData();
  const person = personOf(id);
  return <Avatar initials={initialsOf(person.name)} tone={person.tone} small={small} />;
}
