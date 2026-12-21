import { useSyncExternalStore } from "react";

export type Theme = "light" | "dark" | "system";
export type AccentColor = "yellow" | "red" | "blue" | "white";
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
  accentColor: "yellow",
  fontSize: "medium",
  reducedMotion: false,
  compactMode: false,
};

/** Named after the plate colors; globals.css defines the shades. */
export const ACCENT_COLORS: AccentColor[] = ["yellow", "red", "blue", "white"];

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
      const saved: Appearance = { ...DEFAULTS, ...stored.appearance };
      // Older versions offered other accent colors.
      if (!ACCENT_COLORS.includes(saved.accentColor)) saved.accentColor = DEFAULTS.accentColor;
      current = saved;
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
