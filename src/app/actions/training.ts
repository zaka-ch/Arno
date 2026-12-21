"use server";

import { z } from "zod";

import {
  getPersonalRecords,
  getSavedWorkouts,
  getTodayMeals,
  type Meal,
  type PersonalRecord,
  type SavedWorkout,
} from "@/lib/data";
import { getSession } from "@/lib/supabase/server";

export interface TrainingData {
  meals: Meal[];
  records: PersonalRecord[];
  workouts: SavedWorkout[];
}

/** Everything the chat panels show, or null when signed out. */
export async function loadTrainingData(): Promise<TrainingData | null> {
  const { supabase, user } = await getSession();
  if (!user) return null;

  const [meals, records, workouts] = await Promise.all([
    getTodayMeals(supabase, user.id),
    getPersonalRecords(supabase, user.id),
    getSavedWorkouts(supabase, user.id),
  ]);
  return { meals, records, workouts };
}

const workoutSchema = z.object({
  name: z.string().trim().min(1).max(100),
  content: z.string().trim().min(1).max(20_000),
});

/** Returns whether the workout was saved. */
export async function saveWorkout(name: string, content: string): Promise<boolean> {
  const workout = workoutSchema.safeParse({ name, content });
  const { supabase, user } = await getSession();
  if (!workout.success || !user) return false;

  const { error } = await supabase
    .from("workout_plans")
    .insert({ ...workout.data, user_id: user.id });
  if (error) console.error("[saveWorkout]", error.message);
  return !error;
}

const TABLES = {
  meal: "calorie_logs",
  record: "personal_records",
  workout: "workout_plans",
} as const;

const entrySchema = z.object({ kind: z.enum(["meal", "record", "workout"]), id: z.uuid() });

export type EntryKind = keyof typeof TABLES;

/** Returns whether the meal, record or workout was deleted. */
export async function deleteEntry(kind: EntryKind, id: string): Promise<boolean> {
  const entry = entrySchema.safeParse({ kind, id });
  const { supabase, user } = await getSession();
  if (!entry.success || !user) return false;

  const table = TABLES[entry.data.kind];
  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", entry.data.id)
    .eq("user_id", user.id);
  if (error) console.error(`[deleteEntry] ${table}:`, error.message);
  return !error;
}
