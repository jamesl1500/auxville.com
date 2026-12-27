"use client";

import { useState, useTransition } from "react";
import { acceptFriend, addFriend, removeFriend } from "@/app/actions/friends";
import type { FriendState } from "@/lib/data";

export function FriendButton({
  id,
  name,
  state,
}: {
  id: string;
  name: string;
  state: FriendState;
}) {
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const run = (action: (id: string) => Promise<void>) => () =>
    start(async () => {
      setFailed(false);
      setConfirming(false);
      try {
        await action(id);
      } catch {
        setFailed(true);
      }
    });
  const button = (label: string, action: (id: string) => Promise<void>, quiet = false) => (
    <button
      type="button"
      disabled={pending}
      onClick={run(action)}
      aria-label={`${label}: ${name}`}
      className={`btn btn-small ${quiet ? "btn-quiet" : ""}`}
    >
      {label}
    </button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {state === "none" && button("Add friend", addFriend)}
      {state === "sent" && button("Cancel request", removeFriend, true)}
      {state === "received" && (
        <>
          {button("Accept", acceptFriend)}
          {button("Decline", removeFriend, true)}
        </>
      )}
      {state === "friends" &&
        (confirming ? (
          <>
            {button("Yes, unfriend", removeFriend)}
            <button
              type="button"
              className="btn btn-small btn-quiet"
              onClick={() => setConfirming(false)}
            >
              Keep friend
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-small btn-quiet"
            onClick={() => setConfirming(true)}
          >
            Unfriend
          </button>
        ))}
      {failed && (
        <p role="alert" className="text-sm font-semibold">
          That didn’t go through. Try again.
        </p>
      )}
    </div>
  );
}
