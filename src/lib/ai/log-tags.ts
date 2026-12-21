import { z } from "zod";

/**
 * Arno logs meals and lifts by ending a reply with tags such as
 * [LOG_PR:{"exercise":"Bench press","weight_kg":100,"reps":5}].
 * The server saves them; the chat shows them as a readable line.
 */

const grams = z.coerce.number().min(0).max(2000).catch(0);

const mealSchema = z.object({
  meal_name: z.string().trim().min(1).max(200),
  calories: z.coerce.number().min(0).max(20_000).transform(Math.round),
  protein_g: grams,
  carbs_g: grams,
  fat_g: grams,
});

const recordSchema = z.object({
  exercise: z.string().trim().min(1).max(200),
  weight_kg: z.coerce.number().min(0).max(1000),
  // 0 means "not stated".
  reps: z.coerce
    .number()
    .int()
    .min(0)
    .max(1000)
    .transform((reps) => reps || null)
    .nullable()
    .catch(null),
});

export type MealLog = z.infer<typeof mealSchema>;
export type RecordLog = z.infer<typeof recordSchema>;

const MEAL_TAG = /\[LOG_MEAL:(\{[^{}]*\})\]/g;
const RECORD_TAG = /\[LOG_PR:(\{[^{}]*\})\]/g;
const UNFINISHED_TAG = /\[(?:L|LO|LOG|LOG_[^\]]*)?$/;

function parseTag<T>(schema: z.ZodType<T>, json: string): T | null {
  try {
    return schema.safeParse(JSON.parse(json)).data ?? null;
  } catch {
    return null;
  }
}

function findTags<T>(text: string, tag: RegExp, schema: z.ZodType<T>): T[] {
  return [...text.matchAll(tag)]
    .map((match) => parseTag(schema, match[1]))
    .filter((log) => log !== null);
}

export function extractLogs(text: string): { meals: MealLog[]; records: RecordLog[] } {
  return {
    meals: findTags(text, MEAL_TAG, mealSchema),
    records: findTags(text, RECORD_TAG, recordSchema),
  };
}

/** Turns tags into readable lines and hides a tag that is still being streamed. */
export function formatLogTags(text: string): string {
  return text
    .replace(MEAL_TAG, (_, json) => {
      const meal = parseTag(mealSchema, json);
      if (!meal) return "";
      return `\n\n📊 **Meal logged:** ${meal.meal_name} — ${meal.calories} kcal, ${meal.protein_g}g protein, ${meal.carbs_g}g carbs, ${meal.fat_g}g fat`;
    })
    .replace(RECORD_TAG, (_, json) => {
      const record = parseTag(recordSchema, json);
      if (!record) return "";
      const reps = record.reps ? ` × ${record.reps} reps` : "";
      return `\n\n🏆 **PR logged:** ${record.exercise} — ${record.weight_kg} kg${reps}`;
    })
    .replace(UNFINISHED_TAG, "")
    .trim();
}
