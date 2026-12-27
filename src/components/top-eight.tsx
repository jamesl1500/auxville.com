"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveTopFriends } from "@/app/actions/crib";
import type { Person } from "@/lib/data";
import type { FormState } from "@/lib/types";
import { Avatar } from "./avatar";
import { Message } from "./form";

export function TopEight({
  friends,
  initial,
  username,
}: {
  friends: Person[];
  initial: string[];
  username: string;
}) {
  const [ids, setIds] = useState(initial);
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  const byId = new Map(friends.map((friend) => [friend.id, friend]));
  const picked = ids.flatMap((id) => byId.get(id) ?? []);
  const rest = friends.filter((friend) => !ids.includes(friend.id));

  const change = (next: string[]) => {
    setIds(next);
    setState(null);
  };
  const move = (from: number, to: number) => {
    const next = picked.map((person) => person.id);
    next.splice(to, 0, ...next.splice(from, 1));
    change(next);
  };

  return (
    <>
      <section className="box">
        <h2 className="box-title">In your Top 8</h2>
        <div className="box-body space-y-4">
          {picked.length === 0 && <p>Add friends from the list below. Order matters.</p>}
          <ol className="space-y-2">
            {picked.map((person, index) => (
              <li key={person.id} className="flex items-center gap-3">
                <span className="w-6 text-right text-xl font-bold">{index + 1}</span>
                <Avatar person={person} />
                <span className="min-w-0 flex-1 font-semibold">{person.display_name}</span>
                <button
                  type="button"
                  className="btn btn-small btn-quiet"
                  disabled={index === 0}
                  aria-label={`Move ${person.display_name} up`}
                  onClick={() => move(index, index - 1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-quiet"
                  disabled={index === picked.length - 1}
                  aria-label={`Move ${person.display_name} down`}
                  onClick={() => move(index, index + 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="btn btn-small btn-quiet"
                  aria-label={`Remove ${person.display_name}`}
                  onClick={() => change(ids.filter((id) => id !== person.id))}
                >
                  Remove
                </button>
              </li>
            ))}
          </ol>
          <Message state={state} />
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              className="btn"
              disabled={pending}
              onClick={() =>
                start(async () => setState(await saveTopFriends(picked.map((person) => person.id))))
              }
            >
              {pending ? "Saving…" : "Save my Top 8"}
            </button>
            <Link href={`/crib/${username}`} className="link">
              See my crib
            </Link>
          </div>
        </div>
      </section>

      {rest.length > 0 && (
        <section className="box">
          <h2 className="box-title">Your other friends</h2>
          <ul className="box-body space-y-2">
            {rest.map((person) => (
              <li key={person.id} className="flex items-center gap-3">
                <Avatar person={person} />
                <span className="min-w-0 flex-1 font-semibold">{person.display_name}</span>
                <button
                  type="button"
                  className="btn btn-small"
                  disabled={picked.length >= 8}
                  aria-label={`Add ${person.display_name} to your Top 8`}
                  onClick={() => change([...picked.map((p) => p.id), person.id])}
                >
                  Add
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
