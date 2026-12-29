/** Plate sizes in kg, heaviest first, in their competition colors. */
export const PLATES = [
  { kg: 25, color: "red", height: 100, width: 18 },
  { kg: 20, color: "blue", height: 100, width: 16 },
  { kg: 15, color: "yellow", height: 100, width: 14 },
  { kg: 10, color: "green", height: 100, width: 12 },
  { kg: 5, color: "white", height: 62, width: 10 },
  { kg: 2.5, color: "red", height: 50, width: 8 },
  { kg: 1.25, color: "white", height: 40, width: 6 },
] as const;

export type Plate = (typeof PLATES)[number];

const BAR_KG = 20;
const BARBELL_LIFT = /bench|squat|deadlift|press|row|clean|snatch|thrust|barbell/i;
const OTHER_EQUIPMENT = /dumbbell|\bdb\b|machine|cable|smith|leg press|kettlebell|goblet/i;

/** The plates on each side of a 20 kg bar, from the inside out. */
export function platesPerSide(weightKg: number): Plate[] {
  let remaining = (weightKg - BAR_KG) / 2;
  const plates: Plate[] = [];
  for (const plate of PLATES) {
    while (remaining >= plate.kg) {
      plates.push(plate);
      remaining -= plate.kg;
    }
  }
  return plates;
}

export function isBarbellLift(exercise: string): boolean {
  return BARBELL_LIFT.test(exercise) && !OTHER_EQUIPMENT.test(exercise);
}
