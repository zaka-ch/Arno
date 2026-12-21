"use client";

import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  ACCENT_COLORS,
  updateAppearance,
  useAppearance,
  type FontSize,
  type Theme,
} from "@/lib/appearance";
import { cn } from "@/lib/utils";

const THEMES: Theme[] = ["light", "dark", "system"];
const TEXT_SIZES: FontSize[] = ["small", "medium", "large"];

export function AppearanceSection() {
  const { theme, accentColor, fontSize, reducedMotion, compactMode } = useAppearance();

  return (
    <section>
      <h2 className="mb-4 text-2xl font-semibold">Appearance</h2>
      <div className="divide-y divide-border border-y border-border">
        <Choice
          label="Theme"
          options={THEMES}
          value={theme}
          onChange={(value) => updateAppearance({ theme: value })}
        />
        <Choice
          label="Accent"
          options={ACCENT_COLORS}
          value={accentColor}
          onChange={(value) => updateAppearance({ accentColor: value })}
          renderIcon={(color) => (
            <span
              className="size-3.5 rounded-full border border-input"
              style={{ background: `var(--plate-${color})` }}
            />
          )}
        />
        <Choice
          label="Text size"
          options={TEXT_SIZES}
          value={fontSize}
          onChange={(value) => updateAppearance({ fontSize: value })}
        />
        <Toggle
          id="reduced-motion"
          label="Reduce motion"
          description="Turns off animations."
          checked={reducedMotion}
          onChange={(checked) => updateAppearance({ reducedMotion: checked })}
        />
        <Toggle
          id="compact"
          label="Compact layout"
          description="Fits more on the screen."
          checked={compactMode}
          onChange={(checked) => updateAppearance({ compactMode: checked })}
        />
      </div>
    </section>
  );
}

interface ChoiceProps<T extends string> {
  label: string;
  options: T[];
  value: T;
  onChange: (value: T) => void;
  renderIcon?: (option: T) => ReactNode;
}

function Choice<T extends string>({ label, options, value, onChange, renderIcon }: ChoiceProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center justify-between gap-3 py-4"
    >
      <span className="text-sm font-medium">{label}</span>
      <div className="flex flex-wrap gap-1">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onChange(option)}
            className={cn(
              "flex h-10 items-center gap-2 rounded-lg px-3 text-sm capitalize transition-colors",
              option === value
                ? "bg-muted font-medium text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {renderIcon?.(option)}
            {option}
          </button>
        ))}
      </div>
    </div>
  );
}

interface ToggleProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function Toggle({ id, label, description, checked, onChange }: ToggleProps) {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <div>
        <Label htmlFor={id}>{label}</Label>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}
