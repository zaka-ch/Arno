"use client";

import { useLayoutEffect } from "react";

import { ACCENT_COLORS, FONT_SIZES, useAppearance } from "@/lib/appearance";

/** Applies the saved appearance settings to the page. */
export function AppearanceEffect() {
  const { theme, accentColor, fontSize, reducedMotion, compactMode } = useAppearance();

  useLayoutEffect(() => {
    const root = document.documentElement;
    const { primary, foreground } = ACCENT_COLORS[accentColor];
    root.style.setProperty("--primary", primary);
    root.style.setProperty("--primary-foreground", foreground);
    root.style.fontSize = FONT_SIZES[fontSize];
    root.classList.toggle("reduce-motion", reducedMotion);
    root.classList.toggle("compact", compactMode);
  }, [accentColor, fontSize, reducedMotion, compactMode]);

  useLayoutEffect(() => {
    const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const isDark = theme === "dark" || (theme === "system" && systemDark.matches);
      document.documentElement.classList.toggle("dark", isDark);
      document.documentElement.classList.toggle("light", !isDark);
    };
    applyTheme();
    systemDark.addEventListener("change", applyTheme);
    return () => systemDark.removeEventListener("change", applyTheme);
  }, [theme]);

  return null;
}
