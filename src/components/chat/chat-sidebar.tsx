"use client";

import {
  ChevronDown,
  Dumbbell,
  LogOut,
  MessageSquarePlus,
  Settings,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";

import { ArnoLogo } from "@/components/arno-logo";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { groupByDate, type Conversation } from "@/lib/conversations";
import type { PersonalRecord, SavedWorkout } from "@/lib/data";
import { signOut } from "@/lib/sign-out";
import { cn } from "@/lib/utils";

import { WorkoutDialog } from "./workout-dialog";

interface ChatSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  name: string;
  email: string;
  /** Null while loading. */
  conversations: Conversation[] | null;
  activeConversationId: string;
  /** Blocks switching conversations while Arno is replying. */
  disabled: boolean;
  onNewChat: () => void;
  onSelectConversation: (id: string) => void;
  records: PersonalRecord[];
  workouts: SavedWorkout[];
  onDeleteWorkout: (id: string) => void;
}

export function ChatSidebar({
  isOpen,
  onClose,
  name,
  email,
  conversations,
  activeConversationId,
  disabled,
  onNewChat,
  onSelectConversation,
  records,
  workouts,
  onDeleteWorkout,
}: ChatSidebarProps) {
  const [openWorkout, setOpenWorkout] = useState<SavedWorkout | null>(null);

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-20 bg-background/60 lg:hidden" onClick={onClose} />
      )}

      <aside
        inert={!isOpen}
        className={cn(
          "fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-transform duration-300",
          !isOpen && "-translate-x-full",
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-sidebar-border px-4">
          <ArnoLogo className="size-8" />
          <Button variant="ghost" size="icon-sm" aria-label="Close sidebar" onClick={onClose}>
            <X />
          </Button>
        </div>

        <div className="p-3">
          <Button
            variant="outline"
            className="w-full justify-start"
            disabled={disabled}
            onClick={onNewChat}
          >
            <MessageSquarePlus /> New chat
          </Button>
        </div>

        <nav aria-label="Conversations" className="min-h-0 flex-1 overflow-y-auto px-2">
          <ConversationList
            conversations={conversations}
            activeId={activeConversationId}
            disabled={disabled}
            onSelect={onSelectConversation}
          />
        </nav>

        <SidebarSection
          icon={Dumbbell}
          title="My workouts"
          empty="Save a workout table from the chat to find it here."
        >
          {workouts.map((workout) => (
            <button
              key={workout.id}
              type="button"
              onClick={() => setOpenWorkout(workout)}
              className="block w-full truncate rounded-md px-2 py-1.5 text-left hover:bg-sidebar-accent"
            >
              {workout.name}
            </button>
          ))}
        </SidebarSection>

        <SidebarSection icon={Trophy} title="My PRs" empty="No PRs yet. Tell Arno about a lift!">
          {records.map(({ id, exercise, weight_kg, reps }) => (
            <div key={id} className="flex justify-between gap-2 px-2 py-1.5">
              <span className="truncate capitalize">{exercise}</span>
              <span className="shrink-0 font-bold text-primary">
                {weight_kg} kg{reps ? ` ×${reps}` : ""}
              </span>
            </div>
          ))}
        </SidebarSection>

        <div className="flex items-center gap-2 border-t border-sidebar-border p-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-bold text-primary-foreground">
            {name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1 text-xs">
            <p className="truncate font-semibold">{name}</p>
            <p className="truncate text-muted-foreground">{email}</p>
          </div>
          <Button asChild variant="ghost" size="icon-sm">
            <Link href="/settings" aria-label="Settings">
              <Settings />
            </Link>
          </Button>
          <Button variant="ghost" size="icon-sm" aria-label="Sign out" onClick={signOut}>
            <LogOut />
          </Button>
        </div>
      </aside>

      {openWorkout && (
        <WorkoutDialog
          workout={openWorkout}
          onClose={() => setOpenWorkout(null)}
          onDelete={() => {
            onDeleteWorkout(openWorkout.id);
            setOpenWorkout(null);
          }}
        />
      )}
    </>
  );
}

interface ConversationListProps {
  conversations: Conversation[] | null;
  activeId: string;
  disabled: boolean;
  onSelect: (id: string) => void;
}

function ConversationList({ conversations, activeId, disabled, onSelect }: ConversationListProps) {
  if (!conversations) {
    return (
      <div className="space-y-2 px-1">
        {[1, 2, 3, 4].map((row) => (
          <Skeleton key={row} className="h-8" />
        ))}
      </div>
    );
  }
  if (conversations.length === 0) {
    return (
      <p className="py-10 text-center text-xs text-muted-foreground">
        No conversations yet. Start chatting to begin!
      </p>
    );
  }
  return groupByDate(conversations).map(([label, group]) => (
    <section key={label} className="mb-2">
      <h2 className="px-3 py-1 text-xs font-semibold text-muted-foreground">{label}</h2>
      {group.map(({ id, title }) => (
        <button
          key={id}
          type="button"
          dir="auto"
          disabled={disabled}
          aria-current={id === activeId ? "true" : undefined}
          onClick={() => onSelect(id)}
          className={cn(
            "block w-full truncate rounded-lg px-3 py-2 text-start text-xs font-medium transition-colors hover:bg-sidebar-accent disabled:opacity-60",
            id === activeId && "bg-sidebar-accent text-primary",
          )}
        >
          {title}
        </button>
      ))}
    </section>
  ));
}

interface SidebarSectionProps {
  icon: LucideIcon;
  title: string;
  empty: string;
  children: ReactNode[];
}

function SidebarSection({ icon: Icon, title, empty, children }: SidebarSectionProps) {
  return (
    <details className="group border-t border-sidebar-border px-3 py-2 text-xs">
      <summary className="flex cursor-pointer list-none items-center gap-1.5 py-1.5 font-semibold text-muted-foreground hover:text-sidebar-foreground">
        <Icon className="size-3.5 text-primary" />
        {title}
        <ChevronDown className="ml-auto size-3 transition-transform group-open:rotate-180" />
      </summary>
      <div className="max-h-40 overflow-y-auto">
        {children.length > 0 ? (
          children
        ) : (
          <p className="py-2 text-center text-muted-foreground">{empty}</p>
        )}
      </div>
    </details>
  );
}
