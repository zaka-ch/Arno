import type { Profile } from "./profile";

export interface Macros {
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
}

export function sumMacros(items: Macros[]): Macros {
  const total: Macros = { calories: 0, protein_g: 0, carbs_g: 0, fat_g: 0 };
  for (const item of items) {
    total.calories += item.calories;
    total.protein_g += item.protein_g;
    total.carbs_g += item.carbs_g;
    total.fat_g += item.fat_g;
  }
  return total;
}

const MODERATE_ACTIVITY = 1.55;
const PROTEIN_PER_KG = 2.2;
const FAT_CALORIE_SHARE = 0.25;
const MIN_CARBS_G = 50;

const CALORIE_ADJUSTMENT: Record<string, number> = {
  "Muscle Gain (Bulking)": 300,
  "Fat Loss (Cutting)": -400,
  "Strength & Power": 100,
};

/** Daily targets from the Mifflin-St Jeor formula, assuming moderate activity. */
export function calculateTargets(profile: Profile | null): Macros | null {
  if (!profile?.current_weight || !profile.height || !profile.age) return null;

  const { current_weight: weight, height, age, gender, fitness_goal } = profile;
  // Without a stated gender, use the midpoint of the male (+5) and female (-161) constants.
  const genderOffset = gender === "male" ? 5 : gender === "female" ? -161 : -78;
  const bmr = 10 * weight + 6.25 * height - 5 * age + genderOffset;

  const calories = Math.round(
    bmr * MODERATE_ACTIVITY + (CALORIE_ADJUSTMENT[fitness_goal ?? ""] ?? 0),
  );
  const protein_g = Math.round(weight * PROTEIN_PER_KG);
  const fat_g = Math.round((calories * FAT_CALORIE_SHARE) / 9);
  const carbs_g = Math.max(Math.round((calories - protein_g * 4 - fat_g * 9) / 4), MIN_CARBS_G);

  return { calories, protein_g, carbs_g, fat_g };
}
