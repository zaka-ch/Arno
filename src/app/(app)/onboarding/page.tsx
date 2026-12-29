import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { OnboardingForm } from "@/components/profile/onboarding-form";
import { getProfile } from "@/lib/data";
import { getSession } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Get started" };

export default async function OnboardingPage() {
  const { supabase, user } = await getSession();
  if (!user) redirect("/account");

  return (
    <main className="flex min-h-dvh items-center justify-center p-4">
      <OnboardingForm profile={await getProfile(supabase, user.id)} />
    </main>
  );
}
