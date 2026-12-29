import { z } from "zod";

export const FITNESS_GOALS = [
  "Muscle Gain (Bulking)",
  "Fat Loss (Cutting)",
  "Recomposition",
  "Maintenance",
  "Strength & Power",
  "General Fitness",
] as const;

export const GYM_LEVELS = [
  "Beginner (0-1 year)",
  "Intermediate (1-3 years)",
  "Advanced (3+ years)",
] as const;

export const SPLITS = [
  "Push Pull Legs (PPL)",
  "Arnold Split",
  "Upper / Lower",
  "Bro Split",
  "Full Body",
  "Let Arno decide",
] as const;

export const GENDERS = ["male", "female", "prefer_not_to_say"] as const;

export const GENDER_LABELS: Record<Gender, string> = {
  male: "Male",
  female: "Female",
  prefer_not_to_say: "Prefer not to say",
};

export type Gender = (typeof GENDERS)[number];

/** A row of the `profiles` table. Columns stay null until onboarding is done. */
export interface Profile {
  full_name: string | null;
  age: number | null;
  current_weight: number | null;
  height: number | null;
  gender: Gender | null;
  fitness_goal: string | null;
  gym_experience: string | null;
  preferred_split: string | null;
}

export const profileSchema = z.object({
  full_name: z.string().trim().min(1, "Please enter your name.").max(80, "That name is too long."),
  age: z.coerce
    .number("Please enter a valid age.")
    .int("Please enter your age in whole years.")
    .min(10, "Please enter an age between 10 and 100.")
    .max(100, "Please enter an age between 10 and 100."),
  current_weight: z.coerce
    .number("Please enter a valid weight.")
    .min(30, "Please enter a weight between 30 and 300 kg.")
    .max(300, "Please enter a weight between 30 and 300 kg."),
  height: z.coerce
    .number("Please enter a valid height.")
    .min(100, "Please enter a height between 100 and 250 cm.")
    .max(250, "Please enter a height between 100 and 250 cm."),
  gender: z.enum(GENDERS, "Please select an option for gender."),
  fitness_goal: z.enum(FITNESS_GOALS, "Please select your goal."),
  gym_experience: z.enum(GYM_LEVELS, "Please select your level."),
  preferred_split: z.enum(SPLITS, "Please select your split."),
});

export type ProfileField = keyof Profile;

/** What the form holds: every field is text until it is validated. */
export type ProfileDraft = Record<ProfileField, string>;

/** Older versions of the app saved short codes for these fields. */
const LEGACY_VALUES: Record<string, string> = {
  bulk: "Muscle Gain (Bulking)",
  cut: "Fat Loss (Cutting)",
  maintenance: "Maintenance",
  beginner: "Beginner (0-1 year)",
  intermediate: "Intermediate (1-3 years)",
  advanced: "Advanced (3+ years)",
  ppl: "Push Pull Legs (PPL)",
  arnold: "Arnold Split",
  upper_lower: "Upper / Lower",
  bro: "Bro Split",
  full_body: "Full Body",
  "I need Arno to decide": "Let Arno decide",
};

export function normalizeProfile(row: Profile): Profile {
  const upgrade = (value: string | null) => (value ? (LEGACY_VALUES[value] ?? value) : null);
  return {
    ...row,
    fitness_goal: upgrade(row.fitness_goal),
    gym_experience: upgrade(row.gym_experience),
    preferred_split: upgrade(row.preferred_split),
  };
}

export function toDraft(profile: Profile | null): ProfileDraft {
  return {
    full_name: profile?.full_name ?? "",
    age: profile?.age ? String(profile.age) : "",
    current_weight: profile?.current_weight ? String(profile.current_weight) : "",
    height: profile?.height ? String(profile.height) : "",
    gender: profile?.gender ?? "prefer_not_to_say",
    fitness_goal: profile?.fitness_goal ?? FITNESS_GOALS[0],
    gym_experience: profile?.gym_experience ?? GYM_LEVELS[0],
    preferred_split: profile?.preferred_split ?? SPLITS[0],
  };
}

/** Returns the first problem among `fields`, or null when they are all valid. */
export function findProfileError(draft: ProfileDraft, fields: ProfileField[]): string | null {
  for (const field of fields) {
    const result = profileSchema.shape[field].safeParse(draft[field]);
    if (!result.success) return result.error.issues[0].message;
  }
  return null;
}

/** Whether Arno knows enough to coach. Age is left out: older accounts may lack it. */
export function isProfileComplete(profile: Profile | null): boolean {
  return Boolean(
    profile?.full_name &&
    profile.current_weight &&
    profile.height &&
    profile.fitness_goal &&
    profile.gym_experience &&
    profile.preferred_split,
  );
}
