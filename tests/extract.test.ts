import { expect, test } from "vitest";

import {
  EMPTY_EXTRACTION,
  extractLastWorkoutTable,
  parseExtractionJson,
} from "@/lib/ai/extract";
import { detectLanguageHint, isShortNeutralMessage } from "@/lib/ai/language";

test("parses valid meals, PRs, body weight, and workout save requests", () => {
  const raw = JSON.stringify({
    meals: [
      {
        meal_name: "2 eggs and bread",
        calories: 254.6,
        protein_g: 15.24,
        carbs_g: 22.8,
        fat_g: 11.4,
      },
    ],
    records: [{ exercise: "Bench press", weight_kg: 100, reps: 5 }],
    body_weight_kg: 78.4,
    save_workout: { requested: true, name: "Push Day" },
    missing_info: null,
  });

  expect(parseExtractionJson(raw)).toEqual({
    meals: [
      {
        meal_name: "2 eggs and bread",
        calories: 255,
        protein_g: 15.2,
        carbs_g: 22.8,
        fat_g: 11.4,
      },
    ],
    records: [{ exercise: "Bench press", weight_kg: 100, reps: 5 }],
    bodyWeightKg: 78.4,
    saveWorkout: { requested: true, name: "Push Day" },
    missingInfo: null,
  });
});

test("handles markdown-fenced JSON and boolean save_workout", () => {
  const raw = '```json\n{"meals":[],"records":[],"body_weight_kg":null,"save_workout":true,"missing_info":null}\n```';
  expect(parseExtractionJson(raw)).toEqual({
    ...EMPTY_EXTRACTION,
    saveWorkout: { requested: true, name: null },
  });
});

test("rejects PRs missing a positive weight and surfaces missingInfo", () => {
  const raw = JSON.stringify({
    meals: [],
    records: [{ exercise: "Bench press", weight_kg: 0, reps: 5 }],
    body_weight_kg: null,
    save_workout: { requested: false, name: null },
    missing_info: null,
  });

  expect(parseExtractionJson(raw)).toEqual({
    ...EMPTY_EXTRACTION,
    missingInfo: "weight lifted for Bench press",
  });
});

test("ignores non-essential missing_info like sets, reps, or workout name", () => {
  const raw = JSON.stringify({
    meals: [],
    records: [{ exercise: "Bench press", weight_kg: 100, reps: 5 }],
    body_weight_kg: null,
    save_workout: [],
    missing_info: ["sets", "workout name not provided"],
  });

  expect(parseExtractionJson(raw)).toEqual({
    ...EMPTY_EXTRACTION,
    records: [{ exercise: "Bench press", weight_kg: 100, reps: 5 }],
  });
});

test("rejects out-of-range body weight and malformed JSON safely", () => {
  expect(parseExtractionJson("not json at all")).toEqual(EMPTY_EXTRACTION);
  expect(
    parseExtractionJson(
      JSON.stringify({
        meals: [{ meal_name: "", calories: 100 }],
        records: [{ exercise: "Squat", weight_kg: -10 }],
        body_weight_kg: 999,
        save_workout: false,
      }),
    ),
  ).toEqual({
    ...EMPTY_EXTRACTION,
    missingInfo: "weight lifted for Squat",
  });
});

test("extractLastWorkoutTable returns the last table and heading in assistant history", () => {
  const table1 = "| Exercise | Sets | Reps | Rest |\n| --- | --- | --- | --- |\n| Squat | 4 | 6 | 3 min |";
  const table2 =
    "| Exercise | Sets | Reps | Rest |\n| --- | --- | --- | --- |\n| Bench press | 4 | 8 | 2 min |\n| Tricep dips | 3 | 10 | 90s |";

  const messages = [
    { role: "assistant", content: `### Leg Day\n${table1}` },
    { role: "user", content: "Give me upper body too" },
    { role: "assistant", content: `Here you go:\n\n### Upper Body\n${table2}\n\nLet me know!` },
    { role: "user", content: "Save this workout" },
  ];

  expect(extractLastWorkoutTable(messages)).toEqual({
    name: "Upper Body",
    content: table2,
  });
});

test("extractLastWorkoutTable ignores user messages and returns null when none exists", () => {
  expect(
    extractLastWorkoutTable([
      { role: "user", content: "| Exercise | Sets |\n| --- | --- |\n| Bench | 3 |" },
      { role: "assistant", content: "Nice table, want me to adjust it?" },
    ]),
  ).toBeNull();
});

test("detectLanguageHint keeps previous language and script for short neutral replies like ok", () => {
  expect(isShortNeutralMessage("ok")).toBe(true);
  expect(isShortNeutralMessage("100")).toBe(true);
  expect(isShortNeutralMessage("rfedt 100 f bench")).toBe(false);

  const afterFrench = detectLanguageHint([
    { role: "user", content: "Combien de protéines par jour ?" },
    { role: "assistant", content: "Environ 150 g par jour." },
    { role: "user", content: "ok" },
  ]);
  expect(afterFrench).toContain("Combien de protéines");

  const afterDarjaLatin = detectLanguageHint([
    { role: "user", content: "rfedt 100 f bench 5 fois" },
    { role: "assistant", content: "Bsahtek khoya!" },
    { role: "user", content: "ok" },
  ]);
  expect(afterDarjaLatin).toContain("Latin letters ONLY");

  const afterDarjaArabic = detectLanguageHint([
    { role: "user", content: "كليت زوج بيضات وخبز" },
    { role: "assistant", content: "بصحتك خويا" },
    { role: "user", content: "ok" },
  ]);
  expect(afterDarjaArabic).toContain("Arabic script ONLY");
});
