import { expect, test } from "vitest";

import { isBarbellLift, platesPerSide } from "@/lib/plates";

const sizes = (weightKg: number) => platesPerSide(weightKg).map(({ kg }) => kg);

test("loads each side of a 20 kg bar, heaviest plates first", () => {
  expect(sizes(100)).toEqual([25, 15]);
  expect(sizes(142.5)).toEqual([25, 25, 10, 1.25]);
  expect(sizes(20)).toEqual([]);
  expect(sizes(12)).toEqual([]);
});

test("draws a bar only for barbell lifts", () => {
  expect(isBarbellLift("Bench press")).toBe(true);
  expect(isBarbellLift("Incline dumbbell press")).toBe(false);
  expect(isBarbellLift("Leg press")).toBe(false);
  expect(isBarbellLift("Biceps curl")).toBe(false);
});
