/**
 * Site colour themes. The admin picks one for the whole site; each has a light and a dark
 * palette, so visitors keep their light / dark button. Safe to import on server and client.
 * To add a theme: add an entry here. Nothing else needs to change.
 */
export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  fg: string;
  muted: string;
  border: string;
  accent: string;
  accentFg: string;
  accentSoft: string;
  /** Activity heatmap, less → more. */
  heat: [string, string, string, string];
};

export type SiteTheme = { id: string; name: string; description: string; light: Palette; dark: Palette };

export const THEMES: SiteTheme[] = [
  {
    id: "ember",
    name: "Ember",
    description: "Warm paper and bright orange. The original Neo look.",
    // Same values as the fallback in globals.css.
    light: {
      bg: "#f6f5f1", surface: "#ffffff", surface2: "#efeee9", fg: "#141413", muted: "#6b6a65", border: "#e2e0d9",
      accent: "#ff4f1a", accentFg: "#ffffff", accentSoft: "#ffe6dc", heat: ["#ff9a75", "#ff6a36", "#e5420e", "#a8300a"],
    },
    dark: {
      bg: "#0c0c0b", surface: "#141413", surface2: "#1d1d1b", fg: "#edece8", muted: "#8f8d86", border: "#2a2926",
      accent: "#ff6a3d", accentFg: "#0c0c0b", accentSoft: "#3a1a10", heat: ["#8a3417", "#c4471c", "#ff6a3d", "#ffa585"],
    },
  },
  {
    id: "ocean",
    name: "Ocean",
    description: "Cool and calm blue. Easy on long reading sessions.",
    light: {
      bg: "#f4f6f9", surface: "#ffffff", surface2: "#ebeff4", fg: "#0f172a", muted: "#586275", border: "#dbe1ea",
      accent: "#1d64d8", accentFg: "#ffffff", accentSoft: "#dde9fb", heat: ["#7fb0f5", "#4a8ae8", "#1d64d8", "#123f8a"],
    },
    dark: {
      bg: "#0a0e16", surface: "#111724", surface2: "#19202f", fg: "#e8edf6", muted: "#8a94a8", border: "#252e40",
      accent: "#5b9dff", accentFg: "#07101f", accentSoft: "#14294a", heat: ["#285391", "#3a74c9", "#5b9dff", "#a9ccff"],
    },
  },
  {
    id: "forest",
    name: "Forest",
    description: "Soft green, like a fresh terminal.",
    light: {
      bg: "#f4f6f2", surface: "#ffffff", surface2: "#eaefe6", fg: "#131a12", muted: "#57614f", border: "#dbe2d6",
      accent: "#1c7541", accentFg: "#ffffff", accentSoft: "#dcefe2", heat: ["#62b581", "#3c985f", "#1c7541", "#0f4a27"],
    },
    dark: {
      bg: "#0a0e0a", surface: "#111711", surface2: "#19211a", fg: "#e7eee5", muted: "#879383", border: "#263027",
      accent: "#4ccf82", accentFg: "#06130b", accentSoft: "#12301f", heat: ["#1f5f3a", "#308a57", "#4ccf82", "#9ce9ba"],
    },
  },
  {
    id: "violet",
    name: "Violet",
    description: "Rich purple with a modern feel.",
    light: {
      bg: "#f6f5fa", surface: "#ffffff", surface2: "#eeecf6", fg: "#16131f", muted: "#605b70", border: "#e1deec",
      accent: "#6d3fd9", accentFg: "#ffffff", accentSoft: "#ebe3fc", heat: ["#ae93ee", "#8c66e4", "#6d3fd9", "#46248f"],
    },
    dark: {
      bg: "#0e0c14", surface: "#15121e", surface2: "#1d1929", fg: "#ece9f5", muted: "#918ba3", border: "#2b2639",
      accent: "#a785ff", accentFg: "#110a24", accentSoft: "#271b47", heat: ["#55409a", "#7a5ccd", "#a785ff", "#cdbcff"],
    },
  },
  {
    id: "rose",
    name: "Rose",
    description: "Bold pink-red on a warm background.",
    light: {
      bg: "#faf5f5", surface: "#ffffff", surface2: "#f4ecec", fg: "#1c1315", muted: "#6c5c5f", border: "#ecdfe1",
      accent: "#c4225a", accentFg: "#ffffff", accentSoft: "#fbdfe8", heat: ["#ee86a8", "#dc4f7f", "#c4225a", "#84143b"],
    },
    dark: {
      bg: "#120b0d", surface: "#1a1114", surface2: "#23181b", fg: "#f4e9eb", muted: "#a08c90", border: "#352529",
      accent: "#ff6f9c", accentFg: "#1f070e", accentSoft: "#43152a", heat: ["#862a4a", "#bc3d69", "#ff6f9c", "#ffb0c8"],
    },
  },
  {
    id: "ink",
    name: "Ink",
    description: "Black and white only. Very minimal.",
    light: {
      bg: "#f5f5f4", surface: "#ffffff", surface2: "#ececea", fg: "#111111", muted: "#62625f", border: "#dededb",
      accent: "#1a1a1a", accentFg: "#ffffff", accentSoft: "#e4e4e1", heat: ["#a8a8a5", "#7b7b78", "#4c4c49", "#161616"],
    },
    dark: {
      bg: "#0b0b0b", surface: "#131313", surface2: "#1c1c1c", fg: "#ededed", muted: "#8d8d8d", border: "#292929",
      accent: "#f2f2f2", accentFg: "#0b0b0b", accentSoft: "#262626", heat: ["#4a4a4a", "#7c7c7c", "#b4b4b4", "#f2f2f2"],
    },
  },
];

export const DEFAULT_THEME = THEMES[0];

export const findTheme = (id: unknown) => THEMES.find((t) => t.id === id) ?? null;

function declarations(p: Palette) {
  const vars: Record<string, string> = {
    "--bg": p.bg,
    "--surface": p.surface,
    "--surface-2": p.surface2,
    "--fg": p.fg,
    "--muted": p.muted,
    "--border": p.border,
    "--accent": p.accent,
    "--accent-fg": p.accentFg,
    "--accent-soft": p.accentSoft,
  };
  p.heat.forEach((color, i) => (vars[`--heat-${i + 1}`] = color));
  return Object.entries(vars)
    .map(([name, value]) => `${name}:${value}`)
    .join(";");
}

/** CSS that overrides globals.css (the `html` prefix makes these selectors win). */
export const themeCss = (theme: SiteTheme) =>
  `html:root{${declarations(theme.light)}}html.dark{${declarations(theme.dark)}}`;
