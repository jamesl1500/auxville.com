"use client";

import { useState, useTransition } from "react";
import { saveAvatar } from "@/app/actions/crib";
import type { Person } from "@/lib/data";
import type { FormState } from "@/lib/types";
import { IMAGE_ACCEPT, removeUploads, uploadImage } from "@/lib/upload";
import { Avatar } from "./avatar";
import { Message } from "./form";

export function AvatarUpload({
  person,
  action = saveAvatar,
}: {
  person: Omit<Person, "id">;
  action?: (path: string) => Promise<FormState>;
}) {
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Avatar person={person} className="w-28" />
      <div className="min-w-0 flex-1 space-y-2">
        <label htmlFor="avatar" className="label">
          {pending ? "Uploading…" : "Choose a photo"}
        </label>
        <input
          id="avatar"
          type="file"
          accept={IMAGE_ACCEPT}
          disabled={pending}
          className="field"
          onChange={(event) => {
            const input = event.currentTarget;
            const file = input.files?.[0];
            if (!file) return;
            start(async () => {
              try {
                const path = await uploadImage(file, 800);
                const result = await action(path);
                if (result?.error) await removeUploads("images", [path]);
                setState(result);
              } catch (error) {
                setState({ error: error instanceof Error ? error.message : "Try again." });
              }
              input.value = "";
            });
          }}
        />
        <Message state={state} />
      </div>
    </div>
  );
}
