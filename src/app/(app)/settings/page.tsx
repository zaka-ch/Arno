import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { SettingsView } from "@/components/settings/settings-view";
import { getProfile } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { supabase, user } = await getSession();
  if (!user) redirect("/account");

  return <SettingsView profile={await getProfile(supabase, user.id)} email={user.email ?? ""} />;
}
