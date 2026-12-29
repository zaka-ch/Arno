"use server";

import { revalidatePath } from "next/cache";

import { profileSchema, type ProfileDraft } from "@/lib/profile";
import { getSession } from "@/lib/supabase/server";

/** Validates and saves the profile. Returns an error message, or null on success. */
export async function saveProfile(draft: ProfileDraft): Promise<string | null> {
  const parsed = profileSchema.safeParse(draft);
  if (!parsed.success) return parsed.error.issues[0].message;

  const { supabase, user } = await getSession();
  if (!user) return "Your session has expired. Please sign in again.";

  const { error } = await supabase
    .from("profiles")
    .upsert({ ...parsed.data, id: user.id, updated_at: new Date().toISOString() });
  if (error) {
    console.error("[saveProfile]", error.message);
    return "Your profile could not be saved. Please try again.";
  }

  revalidatePath("/", "layout");
  return null;
}
