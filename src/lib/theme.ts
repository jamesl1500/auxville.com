import type { CSSProperties } from "react";

export const FONTS = {
  modern: { label: "Clean", css: "var(--font-body)" },
  verdana: { label: "Old school", css: "Verdana, Geneva, 'DejaVu Sans', sans-serif" },
  bubble: { label: "Bubble", css: "var(--font-bubble-face)" },
  marker: { label: "Marker", css: "var(--font-marker)" },
  typewriter: { label: "Typewriter", css: "var(--font-typewriter)" },
  comic: { label: "Comic", css: "var(--font-comic)" },
  script: { label: "Script", css: "var(--font-script)" },
  neon: { label: "Neon sign", css: "var(--font-neon)" },
} as const;

export const PATTERNS = {
  none: "Plain",
  checks: "Checks",
  stripes: "Stripes",
  dots: "Dots",
  stars: "Stars",
  hearts: "Hearts",
} as const;

export const CORNERS = { square: "Square", soft: "Soft", round: "Round" } as const;
const CORNER_SIZE = { square: "0px", soft: "6px", round: "18px" } as const;

export const COLORS = {
  page: "Background",
  patternColor: "Pattern",
  box: "Boxes",
  text: "Text",
  bar: "Title bars",
  barText: "Title text",
  link: "Links",
  line: "Borders",
} as const;

export type ColorKey = keyof typeof COLORS;
export type Theme = Record<ColorKey, string> & {
  pattern: keyof typeof PATTERNS;
  font: keyof typeof FONTS;
  headFont: keyof typeof FONTS;
  corners: keyof typeof CORNERS;
  /** Storage path of an uploaded background, which covers the pattern. */
  image: string | null;
};

const preset = (name: string, note: string, theme: Omit<Theme, "image">) => ({
  name,
  note,
  theme: { ...theme, image: null } as Theme,
});

export const PRESETS = {
  auxville: preset("Move-in ready", "The house paint", {
    page: "#c4e3f7",
    patternColor: "#b3d9f2",
    pattern: "checks",
    box: "#ffffff",
    text: "#17153b",
    bar: "#2438d6",
    barText: "#ffffff",
    link: "#2438d6",
    line: "#2438d6",
    font: "modern",
    headFont: "modern",
    corners: "soft",
  }),
  "block-party": preset("Block Party", "Marigold and hot sauce", {
    page: "#ffc01e",
    patternColor: "#ffae00",
    pattern: "stripes",
    box: "#fffbea",
    text: "#3a1300",
    bar: "#d3220f",
    barText: "#ffffff",
    link: "#b31a08",
    line: "#d3220f",
    font: "comic",
    headFont: "bubble",
    corners: "round",
  }),
  "beauty-supply": preset("Beauty Supply", "Gloss, gels and gold hoops", {
    page: "#ff9fce",
    patternColor: "#ff84bf",
    pattern: "hearts",
    box: "#fff5fa",
    text: "#4a0632",
    bar: "#c9006b",
    barText: "#ffffff",
    link: "#b0005d",
    line: "#e8a400",
    font: "modern",
    headFont: "script",
    corners: "round",
  }),
  homecoming: preset("Homecoming", "Tailgate starts at noon", {
    page: "#5a0f2e",
    patternColor: "#6c173a",
    pattern: "stripes",
    box: "#fff3d9",
    text: "#350619",
    bar: "#f0b323",
    barText: "#350619",
    link: "#8a1444",
    line: "#f0b323",
    font: "modern",
    headFont: "marker",
    corners: "square",
  }),
  "after-hours": preset("After Hours", "Slow jams past midnight", {
    page: "#1b0f4a",
    patternColor: "#4a34a3",
    pattern: "stars",
    box: "#291a66",
    text: "#efeaff",
    bar: "#ff5fae",
    barText: "#1b0f4a",
    link: "#ffb3d8",
    line: "#6b4fe0",
    font: "modern",
    headFont: "neon",
    corners: "soft",
  }),
  "open-mic": preset("Open Mic", "For poets and spoken word", {
    page: "#2d5a4a",
    patternColor: "#356856",
    pattern: "dots",
    box: "#e6f0ea",
    text: "#132a21",
    bar: "#132a21",
    barText: "#e6f0ea",
    link: "#1c6049",
    line: "#132a21",
    font: "typewriter",
    headFont: "typewriter",
    corners: "square",
  }),
  "class-of-06": preset("Class of ’06", "You had to be there", {
    page: "#e4e4e4",
    patternColor: "#d8d8d8",
    pattern: "none",
    box: "#ffffff",
    text: "#000000",
    bar: "#ffcc99",
    barText: "#8a3a00",
    link: "#003399",
    line: "#6699cc",
    font: "verdana",
    headFont: "verdana",
    corners: "square",
  }),
} as const;

export const DEFAULT_THEME = PRESETS.auxville.theme;

const HEX = /^#[0-9a-f]{6}$/i;
const IMAGE_PATH = /^[0-9a-f-]{36}\/[\w.-]{1,100}$/;

/**
 * Themes are stored as JSON that neighbors control, so nothing from them reaches CSS
 * without passing through here. Anything unknown falls back to the default.
 */
export function parseTheme(value: unknown): Theme {
  const input = (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
  const pick = <T extends object>(key: keyof Theme, options: T) => {
    const choice = input[key];
    return (
      typeof choice === "string" && Object.hasOwn(options, choice) ? choice : DEFAULT_THEME[key]
    ) as keyof T;
  };
  const colors = Object.fromEntries(
    (Object.keys(COLORS) as ColorKey[]).map((key) => {
      const color = input[key];
      return [key, typeof color === "string" && HEX.test(color) ? color : DEFAULT_THEME[key]];
    }),
  ) as Record<ColorKey, string>;
  return {
    ...colors,
    pattern: pick("pattern", PATTERNS),
    font: pick("font", FONTS),
    headFont: pick("headFont", FONTS),
    corners: pick("corners", CORNERS),
    image: typeof input.image === "string" && IMAGE_PATH.test(input.image) ? input.image : null,
  };
}

const tile = (color: string, path: string) =>
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72'%3E%3Cg fill='%23${color.slice(1)}'%3E%3Cpath d='${path}'/%3E%3Cpath transform='translate(36 36)' d='${path}'/%3E%3C/g%3E%3C/svg%3E")`;

function patternCss({ pattern, patternColor: c }: Theme): CSSProperties {
  switch (pattern) {
    case "checks":
      return {
        backgroundImage: `repeating-conic-gradient(${c} 0 25%, transparent 0 50%)`,
        backgroundSize: "56px 56px",
      };
    case "stripes":
      return {
        backgroundImage: `repeating-linear-gradient(45deg, ${c} 0 18px, transparent 18px 36px)`,
      };
    case "dots":
      return {
        backgroundImage: `radial-gradient(${c} 26%, transparent 28%)`,
        backgroundSize: "26px 26px",
      };
    case "stars":
      return {
        backgroundImage: tile(c, "M18 6l3 9h9l-7 6 3 9-8-6-8 6 3-9-7-6h9z"),
      };
    case "hearts":
      return {
        backgroundImage: tile(c, "M18 29C4 19 7 8 13 8c3 0 5 3 5 5 0-2 2-5 5-5 6 0 9 11-5 21z"),
      };
    default:
      return {};
  }
}

/** Inline styles that paint an element, and every `.box` inside it, with a theme. */
export function themeStyle(theme: Theme, imageUrl?: string | null): CSSProperties {
  return {
    "--c-page": theme.page,
    "--c-box": theme.box,
    "--c-text": theme.text,
    "--c-bar": theme.bar,
    "--c-bar-text": theme.barText,
    "--c-link": theme.link,
    "--c-line": theme.line,
    "--c-radius": CORNER_SIZE[theme.corners],
    "--c-font": FONTS[theme.font].css,
    "--c-head-font": FONTS[theme.headFont].css,
    backgroundColor: theme.page,
    ...(imageUrl
      ? {
          backgroundImage: `url("${imageUrl}")`,
          backgroundSize: "cover",
          backgroundPosition: "center top",
        }
      : patternCss(theme)),
  } as CSSProperties;
}

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio between two #rrggbb colors, from 1 to 21. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function readabilityWarnings(theme: Theme) {
  const pairs: [string, ColorKey, ColorKey][] = [
    ["Text is hard to read on your boxes.", "text", "box"],
    ["Links are hard to read on your boxes.", "link", "box"],
    ["Title text is hard to read on your title bars.", "barText", "bar"],
  ];
  return pairs.filter(([, a, b]) => contrast(theme[a], theme[b]) < 4.5).map(([message]) => message);
}
