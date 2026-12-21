import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** Google sign-in and email confirmation links land here. */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/chat`);
    console.error("[auth/callback]", error.message);
  }
  return NextResponse.redirect(`${origin}/account?error=sign_in_failed`);
}
