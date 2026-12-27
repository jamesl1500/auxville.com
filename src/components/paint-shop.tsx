"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveTheme } from "@/app/actions/crib";
import { mediaUrl } from "@/lib/env";
import {
  COLORS,
  CORNERS,
  FONTS,
  PATTERNS,
  readabilityWarnings,
  type ColorKey,
  type Theme,
} from "@/lib/theme";
import type { FormState } from "@/lib/types";
import { IMAGE_ACCEPT, removeUploads, uploadImage } from "@/lib/upload";
import { Message } from "./form";
import { MiniCrib, type MiniCribPerson } from "./mini-crib";
import { PresetPicker } from "./preset-picker";

export function PaintShop({
  saved,
  person,
  action = saveTheme,
  submit = "Paint my crib",
  link = { href: `/crib/${person.username}`, label: "See my crib" },
}: {
  saved: Theme;
  person: MiniCribPerson;
  action?: (theme: Theme) => Promise<FormState>;
  submit?: string;
  link?: { href: string; label: string };
}) {
  const [theme, setTheme] = useState(saved);
  const [state, setState] = useState<FormState>(null);
  const [pending, start] = useTransition();
  const [uploading, startUpload] = useTransition();
  const warnings = readabilityWarnings(theme);

  const change = (part: Partial<Theme>) => {
    setTheme((value) => ({ ...value, ...part }));
    setState(null);
  };
  /** Swaps the background photo, deleting one that was uploaded but never saved. */
  const changeImage = (image: string | null) => {
    if (theme.image && theme.image !== saved.image) void removeUploads("images", [theme.image]);
    change({ image });
  };
  const select = <K extends "pattern" | "font" | "headFont" | "corners">(
    key: K,
    label: string,
    options: Record<Theme[K], string>,
  ) => (
    <div>
      <label htmlFor={key} className="label">
        {label}
      </label>
      <select
        id={key}
        className="field"
        value={theme[key]}
        onChange={(event) => change({ [key]: event.currentTarget.value } as Partial<Theme>)}
      >
        {Object.entries(options).map(([value, name]) => (
          <option key={value} value={value}>
            {name as string}
          </option>
        ))}
      </select>
    </div>
  );
  const fonts = Object.fromEntries(
    Object.entries(FONTS).map(([key, { label }]) => [key, label]),
  ) as Record<Theme["font"], string>;

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_25rem]">
      <div className="space-y-6 lg:order-last">
        <section className="box">
          <h2 className="box-title">Mix your own</h2>
          <div className="box-body space-y-5">
            <fieldset>
              <legend className="label">Colors</legend>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(COLORS) as ColorKey[]).map((key) => (
                  <label key={key} className="flex items-center gap-2">
                    <input
                      type="color"
                      className="h-10 w-12 shrink-0 border border-ink bg-white p-0.5"
                      value={theme[key]}
                      onChange={(event) => change({ [key]: event.currentTarget.value })}
                    />
                    {COLORS[key]}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              {select("pattern", "Pattern", PATTERNS)}
              {select("corners", "Corners", CORNERS)}
              {select("headFont", "Title font", fonts)}
              {select("font", "Text font", fonts)}
            </div>
            <div>
              <label htmlFor="background" className="label">
                {uploading ? "Uploading…" : "Background photo"}
              </label>
              <input
                id="background"
                type="file"
                accept={IMAGE_ACCEPT}
                className="field"
                disabled={uploading}
                onChange={(event) => {
                  const input = event.currentTarget;
                  const file = input.files?.[0];
                  if (!file) return;
                  startUpload(async () => {
                    try {
                      changeImage(await uploadImage(file, 2400));
                    } catch (error) {
                      setState({ error: error instanceof Error ? error.message : "Try again." });
                    }
                    input.value = "";
                  });
                }}
              />
              {theme.image && (
                <button
                  type="button"
                  className="btn btn-small btn-quiet mt-2"
                  onClick={() => changeImage(null)}
                >
                  Remove photo
                </button>
              )}
            </div>
            <div role="status">
              {warnings.map((warning) => (
                <p key={warning} className="font-semibold text-[#8d0230]">
                  {warning}
                </p>
              ))}
            </div>
            <Message state={state} />
            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                className="btn"
                disabled={pending || uploading}
                onClick={() => start(async () => setState(await action(theme)))}
              >
                {pending ? "Saving…" : submit}
              </button>
              <Link href={link.href} className="link">
                {link.label}
              </Link>
            </div>
          </div>
        </section>
      </div>

      <div className="min-w-0 space-y-6">
        <section>
          <h2 className="mb-2 text-xl font-bold">Ready-made paint</h2>
          <PresetPicker
            current={theme}
            onPick={(preset) => {
              changeImage(null);
              change(preset);
            }}
          />
        </section>
        <section>
          <h2 className="mb-2 text-xl font-bold">Preview</h2>
          <MiniCrib
            theme={theme}
            imageUrl={theme.image && mediaUrl("images", theme.image)}
            person={person}
          />
        </section>
      </div>
    </div>
  );
}
