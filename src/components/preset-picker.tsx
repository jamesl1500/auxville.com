import { PRESETS, themeStyle, type Theme } from "@/lib/theme";

/** Paint-chip buttons for the ready-made themes. */
export function PresetPicker({
  current,
  onPick,
}: {
  current: Theme;
  onPick: (theme: Theme) => void;
}) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(8.25rem,1fr))] gap-2">
      {Object.entries(PRESETS).map(([id, { name, note, theme }]) => {
        const on = (Object.keys(theme) as (keyof Theme)[]).every(
          (key) => current[key] === theme[key],
        );
        return (
          <li key={id}>
            <button
              type="button"
              aria-pressed={on}
              onClick={() => onPick(theme)}
              className="flex h-full w-full flex-col border-2 border-ink bg-white text-left text-ink hover:bg-[#fff3cf] aria-pressed:outline-4 aria-pressed:outline-ink"
            >
              <span
                aria-hidden="true"
                className="flex h-14 w-full items-end p-2"
                style={themeStyle(theme)}
              >
                <span
                  className="h-4 w-full"
                  style={{ background: theme.bar, outline: `3px solid ${theme.box}` }}
                />
              </span>
              <span className="p-2 leading-tight">
                <strong className="block">{name}</strong>
                <span className="text-sm">{note}</span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
