import { z } from "zod";

/** The body of POST /api/chat, shared by the browser and the server. */

export const MAX_HISTORY = 10;
export const MAX_MESSAGE_LENGTH = 8000;
/** Vercel rejects request bodies above 4.5 MB. */
const MAX_IMAGE_LENGTH = 4_000_000;

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string(),
  hasImage: z.boolean().default(false),
});

export const chatRequestSchema = z
  .object({
    conversationId: z.uuid(),
    /** Oldest first; the last one is the message being sent. */
    messages: z.array(messageSchema).min(1).max(MAX_HISTORY),
    /** The photo attached to the last message. */
    image: z.string().startsWith("data:image/").max(MAX_IMAGE_LENGTH).optional(),
  })
  .refine(({ messages, image }) => {
    const last = messages[messages.length - 1];
    return (
      last.role === "user" &&
      last.content.length <= MAX_MESSAGE_LENGTH &&
      Boolean(last.content.trim() || image)
    );
  }, "The last message must be a non-empty user message.");

export type ChatRequest = z.input<typeof chatRequestSchema>;
export type ChatErrorCode = "UNAUTHORIZED" | "INVALID" | "DAILY_LIMIT" | "BUSY" | "FAILED";
