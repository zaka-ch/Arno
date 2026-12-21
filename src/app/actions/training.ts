"use server";

import { z } from "zod";

import {
  getPersonalRecords,
  getSavedWorkouts,
  getTodayTotals,
  type PersonalRecord,
  type SavedWorkout,
} from "@/lib/data";
import type { Macros } from "@/lib/macros";
import { getSession } from "@/lib/supabase/server";

export interface TrainingData {
  totals: Macros;
  records: PersonalRecord[];
  workouts: SavedWorkout[];
}

/** Everything the chat panels show, or null when signed out. */
export async function loadTrainingData(): Promise<TrainingData | null> {
  const { supabase, user } = await getSession();
  if (!user) return null;

  const [totals, records, workouts] = await Promise.all([
    getTodayTotals(supabase, user.id),
    getPersonalRecords(supabase, user.id),
    getSavedWorkouts(supabase, user.id),
  ]);
  return { totals, records, workouts };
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

/** Returns whether the workout was deleted. */
export async function deleteWorkout(id: string): Promise<boolean> {
  const { supabase, user } = await getSession();
  if (!user) return false;

  const { error } = await supabase
    .from("workout_plans")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) console.error("[deleteWorkout]", error.message);
  return !error;
}
