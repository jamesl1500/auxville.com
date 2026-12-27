import Link from "next/link";
import type { Person } from "@/lib/data";
import { Avatar } from "./avatar";

export function PersonGrid({ people, ranked }: { people: Person[]; ranked?: boolean }) {
  const List = ranked ? "ol" : "ul";
  return (
    <List className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {people.map((person) => (
        <li key={person.id} className="min-w-0 text-center">
          <Link href={`/crib/${person.username}`} className="link block leading-tight">
            <Avatar person={person} className="mb-1 w-full" />
            {person.display_name}
          </Link>
        </li>
      ))}
    </List>
  );
}
