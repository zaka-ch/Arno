import Groq from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";
import { NextResponse } from "next/server";

import { chatRequestSchema, type ChatErrorCode, type ChatRequest } from "@/lib/ai/chat-request";
import {
  extractFromMessage,
  extractLastWorkoutTable,
  type ExtractionResult,
} from "@/lib/ai/extract";
import { detectLanguageHint } from "@/lib/ai/language";
import { formatLogTags, removeLogTags } from "@/lib/ai/log-tags";
import { MAX_COMPLETION_TOKENS, reasoningOptions, TEXT_MODEL, VISION_MODEL } from "@/lib/ai/models";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { getPersonalRecords, getProfile, getTodayMeals } from "@/lib/data";
import { startOfToday, today } from "@/lib/dates";
import { sumMacros } from "@/lib/macros";
import type { Profile } from "@/lib/profile";
import { getSession, type ServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const DAILY_MESSAGE_LIMIT = Number(process.env.DAILY_MESSAGE_LIMIT) || 50;
const PHOTO_ONLY_TEXT = "📷 Photo";

const EMPTY_PROFILE: Profile = {
  full_name: null,
  age: null,
  current_weight: null,
  height: null,
  gender: null,
  fitness_goal: null,
  gym_experience: null,
  preferred_split: null,
};

interface SaveSummary {
  savedMeals: ExtractionResult["meals"];
  savedRecords: ExtractionResult["records"];
  savedWeightKg: number | null;
  savedWorkoutName: string | null;
  missingWorkoutTable: boolean;
  failedKinds: string[];
}

export async function POST(request: Request) {
  const { supabase, user } = await getSession();
  if (!user) return failure("UNAUTHORIZED", 401);

  const parsed = chatRequestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return failure("INVALID", 400);
  const { conversationId, messages, image } = parsed.data;

  try {
    if ((await countMessagesToday(supabase, user.id)) >= DAILY_MESSAGE_LIMIT) {
      return failure("DAILY_LIMIT", 429);
    }

    const saveMessage = (role: "user" | "assistant", content: string) =>
      insert(supabase, "chat_messages", {
        user_id: user.id,
        conversation_id: conversationId,
        role,
        content,
      });

    const [profile, records, meals] = await Promise.all([
      getProfile(supabase, user.id),
      getPersonalRecords(supabase, user.id),
      getTodayMeals(supabase, user.id),
    ]);

    // The daily limit counts saved messages, so an unsaved one must not reach Groq.
    const question = messages[messages.length - 1].content.trim();
    if (!(await saveMessage("user", question || PHOTO_ONLY_TEXT))) return failure("FAILED", 500);

    const groq = new Groq();
    const extracted = await extractFromMessage(groq, { messages, image });
    const summary = await persistExtracted(supabase, user.id, conversationId, messages, extracted);

    const activeProfile =
      summary.savedWeightKg !== null
        ? { ...(profile ?? EMPTY_PROFILE), current_weight: summary.savedWeightKg }
        : profile;
    const updatedRecords = [
      ...summary.savedRecords.map((record, index) => ({ id: `new-${index}`, ...record })),
      ...records,
    ];
    const updatedTotals = sumMacros([...meals, ...summary.savedMeals]);

    const model = image ? VISION_MODEL : TEXT_MODEL;
    const completion = await groq.chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: buildSystemPrompt({
            profile: activeProfile,
            records: updatedRecords,
            totals: updatedTotals,
            languageHint: detectLanguageHint(messages),
            saveContext: buildSaveContext(extracted, summary),
          }),
        },
        ...toGroqMessages(messages, image),
      ],
      stream: true,
      temperature: 0.7,
      max_completion_tokens: MAX_COMPLETION_TOKENS,
      ...reasoningOptions(model),
    });

    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        let reply = "";
        let connected = true;
        const send = (text: string) => {
          reply += text;
          if (!connected) return;
          try {
            controller.enqueue(encoder.encode(text));
          } catch {
            connected = false; // The browser left; keep going so the reply is still saved.
          }
        };

        try {
          for await (const chunk of completion) {
            const text = chunk.choices[0]?.delta?.content;
            if (text) send(text);
          }
          if (!reply.trim()) send("⚠️ I couldn't come up with a reply. Please try again.");
        } catch (error) {
          console.error("[chat] stream:", error);
          send("\n\n⚠️ The reply was cut off. Please try again.");
        }

        // If the user asked to generate and save a workout in the same turn, save the generated table.
        if (extracted.saveWorkout.requested && summary.missingWorkoutTable) {
          const generated = extractLastWorkoutTable([{ role: "assistant", content: reply }]);
          if (generated) {
            const workoutName =
              extracted.saveWorkout.name || generated.name || defaultWorkoutName();
            await insert(supabase, "workout_plans", {
              user_id: user.id,
              name: workoutName,
              content: generated.content,
            });
          }
        }

        // Save before closing: the server may stop as soon as the response ends.
        const tags = formatLogTags({
          meals: summary.savedMeals,
          records: summary.savedRecords,
        });
        if (tags) send(`\n${tags}`);

        const persistedReply = [removeLogTags(reply), tags].filter(Boolean).join("\n");
        await saveMessage("assistant", persistedReply);
        if (connected) controller.close();
      },
    });

    return new Response(stream, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  } catch (error) {
    console.error("[chat]", error);
    if (error instanceof Groq.RateLimitError) return failure("BUSY", 429);
    return failure("FAILED", 500);
  }
}

function failure(error: ChatErrorCode, status: number) {
  return NextResponse.json({ error }, { status });
}

function defaultWorkoutName(): string {
  const date = new Date().toLocaleDateString("en-GB", {
    timeZone: "Africa/Algiers",
    day: "numeric",
    month: "short",
  });
  return `Workout, ${date}`;
}

/** Only the newest photo is sent: the text model rejects images, and old ones cost tokens. */
function toGroqMessages(
  messages: ChatRequest["messages"],
  image: string | undefined,
): ChatCompletionMessageParam[] {
  const history = messages.slice(0, -1).map(({ role, content, hasImage }) => ({
    role,
    content: hasImage ? `[user sent an image earlier] ${content}`.trim() : content,
  }));
  const question = messages[messages.length - 1].content;
  if (!image) return [...history, { role: "user", content: question }];

  return [
    ...history,
    {
      role: "user",
      content: [
        { type: "text", text: question || "Take a look at this photo." },
        { type: "image_url", image_url: { url: image } },
      ],
    },
  ];
}

async function countMessagesToday(supabase: ServerClient, userId: string): Promise<number> {
  const { count, error } = await supabase
    .from("chat_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("role", "user")
    .gte("created_at", startOfToday());
  if (error) throw new Error(`Could not check the daily limit: ${error.message}`);
  return count ?? 0;
}

async function findLastWorkoutTable(
  supabase: ServerClient,
  userId: string,
  conversationId: string,
  messages: ChatRequest["messages"],
): Promise<{ name: string | null; content: string } | null> {
  const inWindow = extractLastWorkoutTable(messages);
  if (inWindow) return inWindow;

  const { data, error } = await supabase
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", userId)
    .eq("conversation_id", conversationId)
    .eq("role", "assistant")
    .order("created_at", { ascending: false })
    .limit(10);

  if (error) {
    console.error("[chat] select chat_messages for workout:", error.message);
    return null;
  }
  return data ? extractLastWorkoutTable([...data].reverse()) : null;
}

async function persistExtracted(
  supabase: ServerClient,
  userId: string,
  conversationId: string,
  messages: ChatRequest["messages"],
  extracted: ExtractionResult,
): Promise<SaveSummary> {
  const failedKinds: string[] = [];
  let savedMeals: ExtractionResult["meals"] = [];
  let savedRecords: ExtractionResult["records"] = [];
  let savedWeightKg: number | null = null;
  let savedWorkoutName: string | null = null;
  let missingWorkoutTable = false;

  const tasks: Promise<void>[] = [];

  if (extracted.meals.length > 0) {
    tasks.push(
      insert(
        supabase,
        "calorie_logs",
        extracted.meals.map((meal) => ({ ...meal, user_id: userId, date: today() })),
      ).then((ok) => {
        if (ok) savedMeals = extracted.meals;
        else failedKinds.push("meal");
      }),
    );
  }

  if (extracted.records.length > 0) {
    tasks.push(
      insert(
        supabase,
        "personal_records",
        extracted.records.map((record) => ({ ...record, user_id: userId })),
      ).then((ok) => {
        if (ok) savedRecords = extracted.records;
        else failedKinds.push("personal record");
      }),
    );
  }

  if (extracted.bodyWeightKg !== null) {
    const bodyWeightKg = extracted.bodyWeightKg;
    tasks.push(
      upsertProfileWeight(supabase, userId, bodyWeightKg).then((ok) => {
        if (ok) savedWeightKg = bodyWeightKg;
        else failedKinds.push("body weight");
      }),
    );
  }

  if (extracted.saveWorkout.requested) {
    tasks.push(
      findLastWorkoutTable(supabase, userId, conversationId, messages).then(async (table) => {
        if (!table) {
          missingWorkoutTable = true;
          return;
        }
        const workoutName = extracted.saveWorkout.name || table.name || defaultWorkoutName();
        const ok = await insert(supabase, "workout_plans", {
          user_id: userId,
          name: workoutName,
          content: table.content,
        });
        if (ok) savedWorkoutName = workoutName;
        else failedKinds.push("workout");
      }),
    );
  }

  await Promise.all(tasks);

  return {
    savedMeals,
    savedRecords,
    savedWeightKg,
    savedWorkoutName,
    missingWorkoutTable,
    failedKinds,
  };
}

function buildSaveContext(extracted: ExtractionResult, summary: SaveSummary): string | null {
  const lines: string[] = [];

  if (summary.savedMeals.length > 0) {
    const items = summary.savedMeals
      .map(
        (m) =>
          `${m.meal_name} (${m.calories} kcal, ${m.protein_g}g P, ${m.carbs_g}g C, ${m.fat_g}g F)`,
      )
      .join("; ");
    lines.push(`Saved meal(s) to today's log: ${items}.`);
  }
  if (summary.savedRecords.length > 0) {
    const items = summary.savedRecords
      .map((r) => `${r.exercise} ${r.weight_kg} kg${r.reps ? ` x ${r.reps}` : ""}`)
      .join("; ");
    lines.push(`Saved personal record(s): ${items}.`);
  }
  if (summary.savedWeightKg !== null) {
    lines.push(`Updated athlete body weight to ${summary.savedWeightKg} kg.`);
  }
  if (summary.savedWorkoutName) {
    lines.push(`Saved workout plan "${summary.savedWorkoutName}" to My workouts.`);
  }
  if (summary.missingWorkoutTable) {
    lines.push(
      "The user asked to save a workout, but no workout table exists in this conversation yet. Let them know naturally or offer to create one.",
    );
  }
  if (extracted.missingInfo) {
    lines.push(
      `Essential information is missing (${extracted.missingInfo}). Ask one short question for it so we can log it.`,
    );
  }
  if (summary.failedKinds.length > 0) {
    lines.push(
      `SAVE FAILED ON OUR SIDE for: ${summary.failedKinds.join(", ")}. Tell the user clearly that the save failed on our side. NEVER guess or invent why it failed, and NEVER ask for a format, JSON, or brackets.`,
    );
  }

  return lines.length > 0 ? lines.join("\n") : null;
}

async function upsertProfileWeight(
  supabase: ServerClient,
  userId: string,
  currentWeight: number,
): Promise<boolean> {
  const { error } = await supabase
    .from("profiles")
    .upsert(
      { id: userId, current_weight: currentWeight, updated_at: new Date().toISOString() },
      { onConflict: "id" },
    );
  if (error) console.error("[chat] upsert profiles current_weight:", error.message);
  return !error;
}

/** Supabase reports failures in `error` instead of throwing, so check it every time. */
async function insert(
  supabase: ServerClient,
  table: string,
  rows: Record<string, unknown> | Record<string, unknown>[],
): Promise<boolean> {
  const { error } = await supabase.from(table).insert(rows);
  if (error) console.error(`[chat] insert into ${table}:`, error.message);
  return !error;
}
