"use client";

import { ArrowLeft, LogOut, Palette, User } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Profile } from "@/lib/profile";
import { signOut } from "@/lib/sign-out";
import { cn } from "@/lib/utils";

import { AccountSection } from "./account-section";
import { AppearanceSection } from "./appearance-section";

const TABS = [
  { id: "account", label: "Account", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
] as const;

interface SettingsViewProps {
  profile: Profile | null;
  email: string;
}

export function SettingsView({ profile, email }: SettingsViewProps) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("account");

  return (
    <div className="mx-auto min-h-dvh max-w-4xl p-4">
      <header className="mb-6 flex items-center gap-3">
        <Button asChild variant="ghost" size="icon">
          <Link href="/chat" aria-label="Back to chat">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">Settings</h1>
      </header>

      <div className="gap-8 md:flex">
        <nav className="mb-6 flex gap-2 md:w-56 md:shrink-0 md:flex-col">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              aria-current={tab === id ? "page" : undefined}
              onClick={() => setTab(id)}
              className={cn(
                "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                tab === id ? "bg-muted" : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="size-4" /> {label}
            </button>
          ))}
          <button
            type="button"
            onClick={signOut}
            className="ml-auto flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground md:ml-0"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </nav>

        <main className="min-w-0 flex-1">
          {tab === "account" ? (
            <AccountSection profile={profile} email={email} />
          ) : (
            <AppearanceSection />
          )}
        </main>
      </div>
    </div>
  );
}
