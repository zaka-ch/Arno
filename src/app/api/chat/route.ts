import Groq from "groq-sdk";
import type { ChatCompletionMessageParam } from "groq-sdk/resources/chat/completions";
import { NextResponse } from "next/server";

import { chatRequestSchema, type ChatErrorCode, type ChatRequest } from "@/lib/ai/chat-request";
import { extractLogs, LOG_FAILED_TEXT } from "@/lib/ai/log-tags";
import { MAX_COMPLETION_TOKENS, reasoningOptions, TEXT_MODEL, VISION_MODEL } from "@/lib/ai/models";
import { buildSystemPrompt } from "@/lib/ai/prompt";
import { getPersonalRecords, getProfile, getTodayMeals } from "@/lib/data";
import { startOfToday, today } from "@/lib/dates";
import { sumMacros } from "@/lib/macros";
import { getSession, type ServerClient } from "@/lib/supabase/server";

export const maxDuration = 60;

const DAILY_MESSAGE_LIMIT = Number(process.env.DAILY_MESSAGE_LIMIT) || 50;
const PHOTO_ONLY_TEXT = "📷 Photo";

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

    const model = image ? VISION_MODEL : TEXT_MODEL;
    const completion = await new Groq().chat.completions.create({
      model,
      messages: [
        {
          role: "system",
          content: buildSystemPrompt({ profile, records, totals: sumMacros(meals) }),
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

        // Save before closing: the server may stop as soon as the response ends.
        if (!(await saveLogs(supabase, user.id, reply))) {
          send(`\n\n${LOG_FAILED_TEXT}`);
        }
        await saveMessage("assistant", reply);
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

async function saveLogs(supabase: ServerClient, userId: string, reply: string): Promise<boolean> {
  const { meals, records } = extractLogs(reply);
  const results = await Promise.all([
    meals.length === 0 ||
      insert(
        supabase,
        "calorie_logs",
        meals.map((meal) => ({ ...meal, user_id: userId, date: today() })),
      ),
    records.length === 0 ||
      insert(
        supabase,
        "personal_records",
        records.map((record) => ({ ...record, user_id: userId })),
      ),
  ]);
  return results.every(Boolean);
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
