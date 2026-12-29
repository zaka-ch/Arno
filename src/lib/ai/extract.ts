import Groq from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";
import { z } from "zod";

import type { ChatRequest } from "./chat-request";
import { removeLogTags, type MealLog, type RecordLog } from "./log-tags";
import { EXTRACTION_MODEL, reasoningOptions, VISION_MODEL } from "./models";

const nonNegMacro = z.coerce.number().finite().min(0).max(2000).catch(0);
const roundTenth = (value: number) => Math.round(value * 10) / 10;

export const extractedMealSchema = z.object({
  meal_name: z.string().trim().min(1).max(200),
  calories: z.coerce.number().finite().min(0).max(20_000).transform(Math.round),
  protein_g: nonNegMacro.transform(roundTenth),
  carbs_g: nonNegMacro.transform(roundTenth),
  fat_g: nonNegMacro.transform(roundTenth),
});

export const extractedRecordSchema = z.object({
  exercise: z.string().trim().min(1).max(200),
  weight_kg: z.coerce.number().finite().gt(0).max(1000).transform(roundTenth),
  reps: z.preprocess(
    (value) => (value === 0 || value === "" || value === undefined ? null : value),
    z.coerce.number().int().min(1).max(1000).nullable().catch(null),
  ),
});

const bodyWeightSchema = z.coerce
  .number()
  .finite()
  .min(30)
  .max(300)
  .transform(roundTenth);

export interface SaveWorkoutRequest {
  requested: boolean;
  name: string | null;
}

export interface ExtractionResult {
  meals: MealLog[];
  records: RecordLog[];
  bodyWeightKg: number | null;
  saveWorkout: SaveWorkoutRequest;
  missingInfo: string | null;
}

export const EMPTY_EXTRACTION: ExtractionResult = {
  meals: [],
  records: [],
  bodyWeightKg: null,
  saveWorkout: { requested: false, name: null },
  missingInfo: null,
};

const NON_ESSENTIAL_MISSING = /^(none|null|n\/a|sets|reps|workout name.*)$/i;

const EXTRACTION_PROMPT = `You extract structured fitness log events from the FINAL user message in English, French, Arabic, or Algerian Darja (Arabic script or Latin/Arabizi script).

If earlier messages are shown, use them ONLY as context to resolve references (e.g. if Arno asked "What weight did you lift on bench press?" and the user replies "100 kg for 5", extract Bench press 100 kg x 5). NEVER re-extract items already stated in earlier messages.

Return ONLY valid JSON matching this exact shape:
{
  "meals": [
    { "meal_name": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number }
  ],
  "records": [
    { "exercise": string, "weight_kg": number, "reps": number | null }
  ],
  "body_weight_kg": number | null,
  "save_workout": { "requested": boolean, "name": string | null },
  "missing_info": string | null
}

Rules:
1. meals: Only when the user says they ALREADY ate or drank something (e.g. "I ate 3 eggs", "كليت زوج بيضات وخبز", "j'ai mangé du poulet"). Estimate realistic calories, protein_g, carbs_g, fat_g if not provided. Never leave calories at 0 for caloric food. If they only say "I ate" without naming any food, leave meals [] and set missing_info to "what you ate".
2. records: Only when the user reports a lift/PR they ACTUALLY completed (e.g. "rfedt 100 f bench 5 fois", "squat 140 kg"). Write "exercise" in clear English (e.g. "Bench press", "Squat", "Deadlift") so records can be compared. "weight_kg" must be > 0. "reps" is optional (null if not stated). "sets" is NOT needed. If they report lifting/a PR without stating the weight (e.g. "rfedt f bench lyoum", "new bench PR!"), leave it out of records and set missing_info to "weight lifted for <exercise>".
3. body_weight_kg: Only when the user states their current body weight (e.g. "my weight is 78 now", "وزني ولا 78", "je pèse 78 kg"). Do NOT extract target/goal weights or barbell weights.
4. save_workout: Set requested=true ONLY when the user asks to save a workout or program from the conversation (e.g. "Save this workout", "enregistre cet entraînement", "سجل هاد التمرين"). "name" is optional (null if they didn't specify a name). Never put workout name in missing_info.
5. NEVER extract questions ("how many calories in 3 eggs?"), hypotheticals ("if I bench 100..."), future plans ("tomorrow I'll eat...", "I want to weigh 75"), or examples. For those, return empty arrays, body_weight_kg: null, save_workout: { requested: false, name: null }, missing_info: null.`;

function stripJsonFences(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1].trim() : trimmed;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function parseSaveWorkout(raw: unknown): SaveWorkoutRequest {
  if (raw === true) return { requested: true, name: null };
  const obj = asRecord(raw);
  if (!obj || obj.requested !== true) return { requested: false, name: null };
  const name = typeof obj.name === "string" ? obj.name.trim().slice(0, 100) || null : null;
  return { requested: true, name };
}

function parseMissingInfo(raw: unknown, fallbackMissing: string | null): string | null {
  const items = Array.isArray(raw)
    ? raw.filter((item): item is string => typeof item === "string")
    : typeof raw === "string"
      ? [raw]
      : [];

  const meaningful = items
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && !NON_ESSENTIAL_MISSING.test(item));

  if (meaningful.length > 0) return meaningful.join(", ").slice(0, 200);
  return fallbackMissing;
}

/** Validates raw JSON text from Groq into a safe, typed ExtractionResult. */
export function parseExtractionJson(raw: string): ExtractionResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(stripJsonFences(raw));
  } catch {
    return EMPTY_EXTRACTION;
  }

  const root = asRecord(parsed);
  if (!root) return EMPTY_EXTRACTION;

  const meals: MealLog[] = [];
  if (Array.isArray(root.meals)) {
    for (const item of root.meals) {
      const result = extractedMealSchema.safeParse(item);
      if (result.success) meals.push(result.data);
    }
  }

  const records: RecordLog[] = [];
  let missingWeightFor: string | null = null;
  if (Array.isArray(root.records)) {
    for (const item of root.records) {
      const result = extractedRecordSchema.safeParse(item);
      if (result.success) {
        records.push(result.data);
        continue;
      }
      const obj = asRecord(item);
      const exercise = typeof obj?.exercise === "string" ? obj.exercise.trim() : "";
      if (exercise && !missingWeightFor) {
        missingWeightFor = `weight lifted for ${exercise}`;
      }
    }
  }

  const weightParsed =
    root.body_weight_kg === null || root.body_weight_kg === undefined
      ? null
      : bodyWeightSchema.safeParse(root.body_weight_kg);
  const bodyWeightKg = weightParsed?.success ? weightParsed.data : null;

  const saveWorkout = parseSaveWorkout(root.save_workout);
  const missingInfo = parseMissingInfo(root.missing_info, missingWeightFor);

  return { meals, records, bodyWeightKg, saveWorkout, missingInfo };
}

const TABLE_SEPARATOR = /^\|(?:\s*:?-+:?\s*\|)+\s*$/;

function cleanHeading(line: string): string | null {
  const trimmed = line.trim();
  const heading = trimmed.match(/^#{1,4}\s+(.+)$/) ?? trimmed.match(/^\*\*(.+?)\*\*$/);
  if (!heading) return null;
  const cleaned = heading[1].replace(/[*_`]/g, "").trim().slice(0, 100);
  return cleaned || null;
}

/** Finds the most recent markdown workout table in assistant messages. */
export function extractLastWorkoutTable(
  messages: { role: string; content: string }[],
): { name: string | null; content: string } | null {
  for (let i = messages.length - 1; i >= 0; i--) {
    const message = messages[i];
    if (message.role !== "assistant") continue;

    const lines = removeLogTags(message.content).split(/\r?\n/);
    const tables: { start: number; end: number }[] = [];

    for (let line = 0; line < lines.length - 2; line++) {
      if (
        lines[line].trim().startsWith("|") &&
        TABLE_SEPARATOR.test(lines[line + 1].trim()) &&
        lines[line + 2].trim().startsWith("|")
      ) {
        let end = line + 2;
        while (end + 1 < lines.length && lines[end + 1].trim().startsWith("|")) end++;
        tables.push({ start: line, end });
        line = end;
      }
    }

    if (tables.length === 0) continue;

    const last = tables[tables.length - 1];
    const content = lines
      .slice(last.start, last.end + 1)
      .map((line) => line.trim())
      .join("\n");

    let name: string | null = null;
    for (let lookback = last.start - 1; lookback >= Math.max(0, last.start - 2); lookback--) {
      const candidate = cleanHeading(lines[lookback]);
      if (candidate) {
        name = candidate;
        break;
      }
      if (lines[lookback].trim()) break;
    }

    return { name, content };
  }

  return null;
}

function buildExtractionMessages(
  messages: ChatRequest["messages"],
  image: string | undefined,
): ChatCompletionMessageParam[] {
  const recent = messages.slice(-4);
  const contextMessages: ChatCompletionMessageParam[] = recent.slice(0, -1).map((msg) => ({
    role: msg.role,
    content: msg.hasImage ? `[earlier image] ${msg.content}`.trim() : msg.content,
  }));

  const last = recent[recent.length - 1];
  const finalUserMessage: ChatCompletionMessageParam = image
    ? {
        role: "user",
        content: [
          { type: "text", text: last.content || "Photo attached with no text." },
          { type: "image_url", image_url: { url: image } },
        ],
      }
    : { role: "user", content: last.content };

  return [
    { role: "system", content: EXTRACTION_PROMPT },
    ...contextMessages,
    finalUserMessage,
  ];
}

async function runExtractionCall(
  groq: Groq,
  model: string,
  messages: ChatRequest["messages"],
  image: string | undefined,
): Promise<ExtractionResult> {
  const completion = await groq.chat.completions.create({
    model,
    messages: buildExtractionMessages(messages, image),
    response_format: { type: "json_object" },
    temperature: 0,
    max_completion_tokens: 1024,
    ...reasoningOptions(model),
  });

  const content = completion.choices[0]?.message?.content;
  return content ? parseExtractionJson(content) : EMPTY_EXTRACTION;
}

/** Runs a dedicated Groq JSON-mode call to extract saveable items from the user's message. */
export async function extractFromMessage(
  groq: Groq,
  { messages, image }: { messages: ChatRequest["messages"]; image?: string },
): Promise<ExtractionResult> {
  const model = image ? VISION_MODEL : EXTRACTION_MODEL;

  try {
    return await runExtractionCall(groq, model, messages, image);
  } catch (error) {
    if (error instanceof Groq.RateLimitError) throw error;
    console.error("[extract] Groq extraction failed:", error);
    // If vision JSON mode failed and the user also typed text, retry with the text extractor.
    const lastText = messages[messages.length - 1]?.content.trim();
    if (image && lastText) {
      try {
        return await runExtractionCall(groq, EXTRACTION_MODEL, messages, undefined);
      } catch (fallbackError) {
        if (fallbackError instanceof Groq.RateLimitError) throw fallbackError;
        console.error("[extract] Text fallback failed:", fallbackError);
      }
    }
    return EMPTY_EXTRACTION;
  }
}
