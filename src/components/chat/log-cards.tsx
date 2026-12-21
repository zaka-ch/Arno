import { LoadedBar } from "@/components/loaded-bar";
import type { MealLog, RecordLog } from "@/lib/ai/log-tags";
import { isBarbellLift, platesPerSide } from "@/lib/plates";

/** Shown in the chat when Arno logs a personal record. */
export function RecordCard({ record }: { record: RecordLog }) {
  const { exercise, weight_kg, reps } = record;
  return (
    <div className="mt-4 flex max-w-md items-center gap-4 overflow-hidden rounded-lg bg-card p-5">
      <div className="min-w-0 flex-1">
        <p className="text-sm text-muted-foreground">New PR</p>
        <p className="mt-1 text-3xl font-semibold whitespace-nowrap tabular-nums">
          {weight_kg} kg{reps ? ` × ${reps}` : ""}
        </p>
        <p className="mt-1 first-letter:uppercase">{exercise}</p>
      </div>
      {isBarbellLift(exercise) && (
        <LoadedBar animated plates={platesPerSide(weight_kg)} className="h-24 max-w-1/2" />
      )}
    </div>
  );
}

/** Shown in the chat when Arno logs a meal. */
export function MealCard({ meal }: { meal: MealLog }) {
  return (
    <div className="mt-4 flex max-w-md items-baseline justify-between gap-4 rounded-lg bg-card p-5">
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">Added to today</p>
        <p className="mt-1 font-medium">{meal.meal_name}</p>
        <p className="mt-1 text-sm text-muted-foreground tabular-nums">
          {meal.protein_g} g protein, {meal.carbs_g} g carbs, {meal.fat_g} g fat
        </p>
      </div>
      <p className="shrink-0 text-xl font-semibold tabular-nums">{meal.calories} kcal</p>
    </div>
  );
}
