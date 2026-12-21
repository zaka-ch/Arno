import { useRef, useState } from "react";
import { toast } from "sonner";

import { MAX_HISTORY, type ChatErrorCode, type ChatRequest } from "@/lib/ai/chat-request";
import { createClient } from "@/lib/supabase/client";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  /** Kept in this tab only; photos are not stored. */
  image?: string;
  /** An error shown as a reply. It is never sent back to Arno. */
  isError?: boolean;
}

const ERROR_TEXT: Record<ChatErrorCode, string> = {
  UNAUTHORIZED: "Your session has expired. Please sign in again.",
  INVALID: "That message could not be sent. Try a shorter text or a smaller photo.",
  DAILY_LIMIT: "You have reached today's message limit. Come back tomorrow! 💪",
  BUSY: "Arno is busy right now. Wait a minute and try again.",
  FAILED: "Something went wrong. Please try again.",
};

/** The open conversation. `onReply` runs after each complete reply. */
export function useChat(onReply: () => void) {
  const [conversationId, setConversationId] = useState(() => crypto.randomUUID() as string);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isReplying, setIsReplying] = useState(false);
  // Lets a slow response notice that another conversation was opened meanwhile.
  const openConversation = useRef(conversationId);

  function open(id: string) {
    openConversation.current = id;
    setConversationId(id);
    setMessages([]);
  }

  async function loadConversation(id: string) {
    open(id);
    const { data, error } = await createClient()
      .from("chat_messages")
      .select("id, role, content")
      .eq("conversation_id", id)
      .order("created_at");
    if (openConversation.current !== id) return;
    if (error) toast.error("That conversation could not be loaded.");
    else setMessages(data as Message[]);
  }

  async function send(content: string, image?: string) {
    const question: Message = { id: crypto.randomUUID(), role: "user", content, image };
    const reply: Message = { id: crypto.randomUUID(), role: "assistant", content: "" };
    const history = [...messages, question];
    setMessages([...history, reply]);
    setIsReplying(true);

    const updateReply = (changes: Partial<Message>) =>
      setMessages((current) =>
        current.map((message) => (message.id === reply.id ? { ...message, ...changes } : message)),
      );

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(toRequest(conversationId, history, image)),
      });
      if (!response.ok || !response.body) {
        const code = await readErrorCode(response);
        updateReply({ content: ERROR_TEXT[code], isError: true });
        return;
      }

      let text = "";
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let part = await reader.read(); !part.done; part = await reader.read()) {
        text += part.value;
        updateReply({ content: text });
      }
      onReply();
    } catch {
      updateReply({ content: ERROR_TEXT.FAILED, isError: true });
    } finally {
      setIsReplying(false);
    }
  }

  return {
    conversationId,
    messages,
    isReplying,
    send,
    loadConversation,
    startConversation: () => open(crypto.randomUUID()),
  };
}

function toRequest(conversationId: string, history: Message[], image?: string): ChatRequest {
  return {
    conversationId,
    image,
    messages: history
      .filter((message) => !message.isError)
      .slice(-MAX_HISTORY)
      .map(({ role, content, image }) => ({ role, content, hasImage: Boolean(image) })),
  };
}

async function readErrorCode(response: Response): Promise<ChatErrorCode> {
  const body = await response.json().catch(() => null);
  return body?.error in ERROR_TEXT ? body.error : "FAILED";
}
