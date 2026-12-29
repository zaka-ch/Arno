import { redirect } from "next/navigation";

/** proxy.ts sends guests on to /account. */
export default function RootPage() {
  redirect("/chat");
}
