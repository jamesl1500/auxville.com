"use client";

import { useState } from "react";
import { PRESETS, type Theme } from "@/lib/theme";
import { MiniCrib } from "./mini-crib";
import { PresetPicker } from "./preset-picker";

const SAMPLE = {
  username: "nia",
  display_name: "Nia",
  avatar_path: null,
  headline: "Soft life, loud speakers",
  about:
    "Painter, part-time poet, full-time aux hog.\nIf the bass isn't rattling the plates, turn it up.",
};

export function LandingDemo() {
  const [theme, setTheme] = useState<Theme>(PRESETS["block-party"].theme);
  return (
    <div className="space-y-4">
      <MiniCrib theme={theme} person={SAMPLE} />
      <div>
        <h2 className="mb-2 text-lg font-bold">Pick a paint. Nia won’t mind.</h2>
        <PresetPicker current={theme} onPick={setTheme} />
      </div>
    </div>
  );
}
