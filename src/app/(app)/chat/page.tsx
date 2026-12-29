import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { ChatWindow } from "@/components/chat/chat-window";
import { getProfile } from "@/lib/data";
import { isProfileComplete } from "@/lib/profile";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Chat" };

export default async function ChatPage() {
  const { supabase, user } = await getSession();
  if (!user) redirect("/account");

  const profile = await getProfile(supabase, user.id);
  if (!profile || !isProfileComplete(profile)) redirect("/onboarding");

  return <ChatWindow profile={profile} email={user.email ?? ""} />;
}
