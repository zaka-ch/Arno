import { X } from "lucide-react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { calculateTargets, type Macros } from "@/lib/macros";
import type { Profile } from "@/lib/profile";
import { cn } from "@/lib/utils";

const MACROS = [
  { key: "protein_g", label: "Protein", color: "var(--plate-red)" },
  { key: "carbs_g", label: "Carbs", color: "var(--plate-yellow)" },
  { key: "fat_g", label: "Fat", color: "var(--plate-blue)" },
] as const;

const NOTHING_EATEN: Macros = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };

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
      aria-label="Today's food"
      className={cn(
        "fixed inset-y-0 right-0 z-30 w-80 max-w-full overflow-y-auto border-l border-border bg-sidebar transition-transform duration-300",
        !isOpen && "translate-x-full",
      )}
    >
      <div className="flex h-14 items-center justify-between px-5">
        <h2 className="font-semibold">Today&apos;s food</h2>
        <Button variant="ghost" size="icon-sm" aria-label="Close today's food" onClick={onClose}>
          <X />
        </Button>
      </div>

      <div className="px-5 py-4">
        {targets ? (
          <Progress eaten={totals ?? NOTHING_EATEN} targets={targets} />
        ) : (
          <p className="text-sm text-muted-foreground">
            Add your age in{" "}
            <Link href="/settings" className="text-primary-text underline">
              Settings
            </Link>{" "}
            to see your daily targets.
          </p>
        )}
      </div>
    </aside>
  );
}

function Progress({ eaten, targets }: { eaten: Macros; targets: Macros }) {
  const caloriesLeft = targets.calories - eaten.calories;

  return (
    <>
      <p className="text-4xl font-semibold tabular-nums">
        {Math.abs(caloriesLeft).toLocaleString("en")}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        kcal {caloriesLeft >= 0 ? "left" : "over"}, {eaten.calories.toLocaleString("en")} eaten of{" "}
        {targets.calories.toLocaleString("en")}
      </p>

      <dl className="mt-8 space-y-5">
        {MACROS.map(({ key, label, color }) => (
          <div key={key}>
            <div className="flex justify-between text-sm">
              <dt>{label}</dt>
              <dd className="text-muted-foreground tabular-nums">
                <span className="font-medium text-foreground">{Math.round(eaten[key])}</span> of{" "}
                {targets[key]} g
              </dd>
            </div>
            <div aria-hidden className="mt-2 h-2.5 overflow-hidden rounded-xs bg-muted">
              <div
                className="h-full transition-[width] duration-500"
                style={{
                  background: color,
                  width: `${Math.min((eaten[key] / targets[key]) * 100, 100)}%`,
                }}
              />
            </div>
          </div>
        ))}
      </dl>

      <p className="mt-8 text-xs text-muted-foreground">
        Tell Arno what you ate and it counts here. Targets are estimates from your profile.
      </p>
    </>
  );
}
