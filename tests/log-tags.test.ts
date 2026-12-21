import { expect, test } from "vitest";

import { extractLogs, formatLogTags } from "@/lib/ai/log-tags";

const MEAL =
  '[LOG_MEAL:{"meal_name":"3 eggs","calories":233.6,"protein_g":19,"carbs_g":2,"fat_g":16}]';
const RECORD = '[LOG_PR:{"exercise":"Bench press","weight_kg":100,"reps":5}]';

test("reads every tag in a reply", () => {
  const { meals, records } = extractLogs(`مليح!\n${MEAL}\n${RECORD}`);
  // The calories column is an integer, so decimals are rounded.
  expect(meals).toEqual([
    { meal_name: "3 eggs", calories: 234, protein_g: 19, carbs_g: 2, fat_g: 16 },
  ]);
  expect(records).toEqual([{ exercise: "Bench press", weight_kg: 100, reps: 5 }]);
});

test("treats 0 reps as not stated", () => {
  const { records } = extractLogs('[LOG_PR:{"exercise":"Squat","weight_kg":140,"reps":0}]');
  expect(records[0].reps).toBeNull();
});

test("ignores broken or impossible tags", () => {
  const text = '[LOG_MEAL:{oops}] [LOG_PR:{"exercise":"Squat","weight_kg":-5}]';
  expect(extractLogs(text)).toEqual({ meals: [], records: [] });
  expect(formatLogTags(text)).toBe("");
});

test("shows tags as readable lines", () => {
  expect(formatLogTags(`Bravo!\n${RECORD}`)).toBe(
    "Bravo!\n\n\n🏆 **PR logged:** Bench press — 100 kg × 5 reps",
  );
});

test("hides a tag at every point while it is being streamed", () => {
  for (let length = 1; length < RECORD.length; length++) {
    expect(formatLogTags(`Bravo! ${RECORD.slice(0, length)}`)).toBe("Bravo!");
  }
});
