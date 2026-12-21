import { today } from "./dates";
import type { Macros } from "./macros";
import { normalizeProfile, type Profile } from "./profile";
import type { ServerClient } from "./supabase/server";

export interface PersonalRecord {
  id: string;
  exercise: string;
  weight_kg: number;
  reps: number | null;
}

export interface SavedWorkout {
  id: string;
  name: string;
  content: string;
  created_at: string;
}

function logError(query: string, error: { message: string } | null) {
  if (error) console.error(`[data] ${query}:`, error.message);
}

export async function getProfile(supabase: ServerClient, userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select(
      "full_name, age, current_weight, height, gender, fitness_goal, gym_experience, preferred_split",
    )
    .eq("id", userId)
    .maybeSingle<Profile>();
  // Throw: treating a failed read as "no profile" would send people back to onboarding.
  if (error) throw new Error(`Could not load the profile: ${error.message}`);
  return data && normalizeProfile(data);
}

/** The heaviest lift per exercise. */
export async function getPersonalRecords(
  supabase: ServerClient,
  userId: string,
): Promise<PersonalRecord[]> {
  const { data, error } = await supabase
    .from("personal_records")
    .select("id, exercise, weight_kg, reps")
    .eq("user_id", userId)
    .order("weight_kg", { ascending: false })
    .order("reps", { ascending: false, nullsFirst: false })
    .returns<PersonalRecord[]>();
  logError("personal_records", error);

  const best = new Map<string, PersonalRecord>();
  for (const record of data ?? []) {
    const exercise = record.exercise.trim().toLowerCase();
    if (!best.has(exercise)) best.set(exercise, record);
  }
  return [...best.values()];
}

export async function getTodayTotals(supabase: ServerClient, userId: string): Promise<Macros> {
  const { data, error } = await supabase
    .from("calorie_logs")
    .select("calories, protein_g, carbs_g, fat_g")
    .eq("user_id", userId)
    .eq("date", today())
    .returns<Macros[]>();
  logError("calorie_logs", error);

  const totals: Macros = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  for (const meal of data ?? []) {
    totals.calories += meal.calories;
    totals.protein_g += meal.protein_g;
    totals.carbs_g += meal.carbs_g;
    totals.fat_g += meal.fat_g;
  }
  return totals;
}

export async function getSavedWorkouts(
  supabase: ServerClient,
  userId: string,
): Promise<SavedWorkout[]> {
  const { data, error } = await supabase
    .from("workout_plans")
    .select("id, name, content, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(50)
    .returns<SavedWorkout[]>();
  logError("workout_plans", error);
  return data ?? [];
}
