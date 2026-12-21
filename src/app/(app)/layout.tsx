import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { getSession } from "@/lib/supabase/server";

/** Everything in this group needs an account. */
export default async function AppLayout({ children }: { children: ReactNode }) {
  const { user } = await getSession();
  if (!user) redirect("/account");
  return children;
}
