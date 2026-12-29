import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";

export async function signOut() {
  const { error } = await createClient().auth.signOut();
  if (error) {
    toast.error("You could not be signed out. Please try again.");
    return;
  }
  // A full page load, so nothing from the old session stays in memory.
  // eslint-disable-next-line @next/next/no-location-assign-relative-destination
  window.location.assign("/account");
}
