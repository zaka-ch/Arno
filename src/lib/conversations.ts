import { createClient } from "@/lib/supabase/client";

import { today } from "./dates";

export interface Conversation {
  id: string;
  title: string;
  lastMessageAt: string;
}

/** Supabase returns at most 1000 rows, so read the newest messages first. */
const MAX_MESSAGES = 1000;
const MAX_CONVERSATIONS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** The signed-in user's recent conversations (row-level security hides everyone else's), titled by the oldest message we have of each. */
export async function fetchConversations(): Promise<Conversation[]> {
  const { data, error } = await createClient()
    .from("chat_messages")
    .select("conversation_id, content, created_at")
    .not("conversation_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(MAX_MESSAGES);
  if (error) throw error;

  const conversations = new Map<string, Conversation>();
  for (const { conversation_id: id, content, created_at } of data) {
    const known = conversations.get(id);
    if (known) known.title = content;
    else conversations.set(id, { id, title: content, lastMessageAt: created_at });
  }
  return [...conversations.values()].slice(0, MAX_CONVERSATIONS);
}

export function groupByDate(conversations: Conversation[], now = new Date()) {
  const daysAgo = (days: number) => today(new Date(now.getTime() - days * DAY_MS));
  const labelFor = ({ lastMessageAt }: Conversation) => {
    const day = today(new Date(lastMessageAt));
    if (day >= daysAgo(0)) return "Today";
    if (day === daysAgo(1)) return "Yesterday";
    return day > daysAgo(7) ? "This week" : "Older";
  };

  const groups = new Map<string, Conversation[]>();
  for (const conversation of conversations) {
    const label = labelFor(conversation);
    groups.set(label, [...(groups.get(label) ?? []), conversation]);
  }
  return [...groups];
}
