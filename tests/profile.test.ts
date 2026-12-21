import { expect, test } from "vitest";

import { startOfToday, today } from "@/lib/dates";
import { calculateTargets } from "@/lib/macros";
import {
  findProfileError,
  isProfileComplete,
  normalizeProfile,
  toDraft,
  type Profile,
} from "@/lib/profile";

const PROFILE: Profile = {
  full_name: "Zaka",
  age: 22,
  current_weight: 75,
  height: 178,
  gender: "male",
  fitness_goal: "Maintenance",
  gym_experience: "Beginner (0-1 year)",
  preferred_split: "Full Body",
};

test("calculates targets with Mifflin-St Jeor", () => {
  // (10*75 + 6.25*178 - 5*22 + 5) * 1.55
  expect(calculateTargets(PROFILE)?.calories).toBe(2724);
  expect(calculateTargets({ ...PROFILE, fitness_goal: "Fat Loss (Cutting)" })?.calories).toBe(2324);
  expect(calculateTargets({ ...PROFILE, age: null })).toBeNull();
});

test("upgrades the short codes older versions saved", () => {
  const profile = normalizeProfile({ ...PROFILE, fitness_goal: "bulk", preferred_split: "ppl" });
  expect(profile.fitness_goal).toBe("Muscle Gain (Bulking)");
  expect(profile.preferred_split).toBe("Push Pull Legs (PPL)");
});

test("requires real numbers in the form", () => {
  const draft = toDraft(PROFILE);
  expect(findProfileError(draft, ["age", "current_weight", "height"])).toBeNull();
  expect(findProfileError({ ...draft, current_weight: "" }, ["current_weight"])).toMatch(/weight/);
});

test("does not send older accounts without an age back to onboarding", () => {
  expect(isProfileComplete({ ...PROFILE, age: null })).toBe(true);
  expect(isProfileComplete({ ...PROFILE, height: null })).toBe(false);
});

test("starts the day at midnight in Algeria", () => {
  const justAfterMidnight = new Date("2026-12-20T23:30:00Z");
  expect(today(justAfterMidnight)).toBe("2026-12-21");
  expect(startOfToday(justAfterMidnight)).toBe("2026-12-20T23:00:00.000Z");
});
