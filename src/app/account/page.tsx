import type { Metadata } from "next";

import { AuthForm } from "@/components/auth/auth-form";

export const metadata: Metadata = { title: "Sign in" };

/** proxy.ts sends signed-in users on to /chat. */
export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const { error } = await searchParams;
  return <AuthForm signInFailed={Boolean(error)} />;
}
