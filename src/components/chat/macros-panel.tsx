import { X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { calculateTargets, type Macros } from "@/lib/macros";
import type { Profile } from "@/lib/profile";
import { cn } from "@/lib/utils";

const ROWS: { key: keyof Macros; label: string; unit: string }[] = [
  { key: "calories", label: "Calories", unit: "kcal" },
  { key: "protein_g", label: "Protein", unit: "g" },
  { key: "carbs_g", label: "Carbs", unit: "g" },
  { key: "fat_g", label: "Fat", unit: "g" },
];

interface MacrosPanelProps {
  isOpen: boolean;
  onClose: () => void;
  profile: Profile;
  /** What was eaten today. Null while loading. */
  totals: Macros | null;
}

export function MacrosPanel({ isOpen, onClose, profile, totals }: MacrosPanelProps) {
  const targets = calculateTargets(profile);

  return (
    <aside
      inert={!isOpen}
      aria-label="Today's macros"
      className={cn(
        "fixed inset-y-0 right-0 z-30 w-80 overflow-y-auto border-l border-sidebar-border bg-sidebar p-4 text-sidebar-foreground transition-transform duration-300",
        !isOpen && "translate-x-full",
      )}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-semibold">Today&apos;s macros</h2>
        <Button variant="ghost" size="icon-sm" aria-label="Close macros" onClick={onClose}>
          <X />
        </Button>
      </div>

      {targets ? (
        <>
          <div className="space-y-3">
            {ROWS.map(({ key, label, unit }) => {
              const eaten = Math.round(totals?.[key] ?? 0);
              const target = targets[key];
              return (
                <div key={key} className="rounded-xl border border-border bg-card p-4">
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium">{label}</span>
                    <span>
                      <strong>{eaten}</strong> / {target} {unit}
                    </span>
                  </div>
                  <progress
                    aria-label={label}
                    value={Math.min(eaten, target)}
                    max={target}
                    className="block h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-primary [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-primary"
                  />
                </div>
              );
            })}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            Targets are an estimate for {profile.current_weight} kg, {profile.height} cm and{" "}
            {profile.age} years (Mifflin-St Jeor, moderate activity).
          </p>
        </>
      ) : (
        <p className="text-sm text-muted-foreground">
          Add your age in{" "}
          <Link href="/settings" className="text-primary underline">
            Settings
          </Link>{" "}
          to see your daily targets.
        </p>
      )}
    </aside>
  );
}
