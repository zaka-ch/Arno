import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";
export type AccentColor = "lime" | "cyan" | "orange" | "pink" | "violet";
export type FontSize = "small" | "medium" | "large";

export interface Appearance {
  theme: Theme;
  accentColor: AccentColor;
  fontSize: FontSize;
  reducedMotion: boolean;
  compactMode: boolean;
}

const STORAGE_KEY = "arno-settings";

const DEFAULTS: Appearance = {
  theme: "dark",
  accentColor: "lime",
  fontSize: "medium",
  reducedMotion: false,
  compactMode: false,
};

export const ACCENT_COLORS: Record<AccentColor, { primary: string; foreground: string }> = {
  lime: { primary: "oklch(0.85 0.2 130)", foreground: "oklch(0.1 0.02 130)" },
  cyan: { primary: "oklch(0.78 0.15 200)", foreground: "oklch(0.1 0.02 200)" },
  orange: { primary: "oklch(0.75 0.18 50)", foreground: "oklch(0.1 0.02 50)" },
  pink: { primary: "oklch(0.72 0.2 350)", foreground: "oklch(0.1 0.02 350)" },
  violet: { primary: "oklch(0.7 0.2 290)", foreground: "oklch(0.98 0 0)" },
};

export const FONT_SIZES: Record<FontSize, string> = {
  small: "14px",
  medium: "16px",
  large: "18px",
};

// A tiny store over localStorage: every component sees the same settings.
let current: Appearance | null = null;
const listeners = new Set<() => void>();

function read(): Appearance {
  if (!current) {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}");
      current = { ...DEFAULTS, ...stored.appearance };
    } catch {
      current = DEFAULTS;
    }
  }
  return current as Appearance;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export function updateAppearance(changes: Partial<Appearance>) {
  current = { ...read(), ...changes };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ appearance: current }));
  } catch {
    // Storage can be blocked; the change still applies until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(subscribe, read, () => DEFAULTS);
}
