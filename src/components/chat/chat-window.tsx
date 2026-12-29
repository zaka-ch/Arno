"use client";

import { Menu, Utensils } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  deleteEntry,
  loadTrainingData,
  saveWorkout,
  type EntryKind,
  type TrainingData,
} from "@/app/actions/training";
import { Button } from "@/components/ui/button";
import { useChat } from "@/hooks/use-chat";
import { useIsDesktop } from "@/hooks/use-is-desktop";
import { fetchConversations, type Conversation } from "@/lib/conversations";
import type { Profile } from "@/lib/profile";
import { cn } from "@/lib/utils";

import { ChatInput } from "./chat-input";
import { ChatSidebar } from "./chat-sidebar";
import { MacrosPanel } from "./macros-panel";
import { MessageList } from "./message-list";

interface ChatWindowProps {
  profile: Profile;
  email: string;
}

export function ChatWindow({ profile, email }: ChatWindowProps) {
  const isDesktop = useIsDesktop();
  // Until it is toggled, the sidebar follows the screen size.
  const [sidebarToggled, setSidebarToggled] = useState<boolean | null>(null);
  const [macrosOpen, setMacrosOpen] = useState(false);
  const sidebarOpen = sidebarToggled ?? isDesktop;

  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [training, setTraining] = useState<TrainingData | null>(null);
  const activeProfile = training?.profile ?? profile;

  const refresh = useCallback(() => {
    fetchConversations()
      .then(setConversations)
      .catch(() => setConversations((current) => current ?? []));
    loadTrainingData()
      .then(setTraining)
      .catch(() => toast.error("Your training data could not be loaded."));
  }, []);
  useEffect(refresh, [refresh]);

  const chat = useChat(refresh);

  const scrollRef = useRef<HTMLDivElement>(null);
  // Follow the reply, unless the user has scrolled up to read something.
  const isAtBottom = useRef(true);
  useEffect(() => {
    const list = scrollRef.current;
    if (list && isAtBottom.current) list.scrollTop = list.scrollHeight;
  }, [chat.messages]);

  function send(content: string, image?: string) {
    isAtBottom.current = true;
    void chat.send(content, image);
  }

  function openConversation(action: () => void) {
    isAtBottom.current = true;
    action();
    if (!isDesktop) setSidebarToggled(false);
  }

  async function handleSaveWorkout(content: string) {
    const date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    if (await saveWorkout(`Workout, ${date}`, content)) {
      toast.success("Saved to My workouts.");
      refresh();
    } else {
      toast.error("That workout could not be saved.");
    }
  }

  async function handleDelete(kind: EntryKind, id: string) {
    if (await deleteEntry(kind, id)) refresh();
    else toast.error("That could not be deleted.");
  }

  return (
    <div className="h-dvh">
      <ChatSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarToggled(false)}
        name={activeProfile.full_name ?? ""}
        email={email}
        conversations={conversations}
        activeConversationId={chat.conversationId}
        disabled={chat.isReplying}
        onNewChat={() => openConversation(chat.startConversation)}
        onSelectConversation={(id) => openConversation(() => void chat.loadConversation(id))}
        records={training?.records ?? []}
        workouts={training?.workouts ?? []}
        onDelete={handleDelete}
      />

      <main
        className={cn(
          "flex h-full flex-col transition-[margin] duration-300",
          sidebarOpen && "lg:ml-72",
          macrosOpen && "lg:mr-80",
        )}
      >
        <header className="flex h-14 shrink-0 items-center gap-3 px-4">
          {!sidebarOpen && (
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Open sidebar"
              onClick={() => setSidebarToggled(true)}
            >
              <Menu />
            </Button>
          )}
          <h1 className="font-semibold">Arno</h1>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Today's food"
            aria-expanded={macrosOpen}
            className={cn("ml-auto", macrosOpen && "bg-muted")}
            onClick={() => setMacrosOpen(!macrosOpen)}
          >
            <Utensils />
          </Button>
        </header>

        <div
          ref={scrollRef}
          onScroll={({ currentTarget: list }) => {
            isAtBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80;
          }}
          className="min-h-0 flex-1 overflow-y-auto"
        >
          <div className="mx-auto h-full max-w-3xl px-4 pt-8">
            <MessageList
              firstName={activeProfile.full_name?.split(" ")[0] ?? ""}
              messages={chat.messages}
              isReplying={chat.isReplying}
              onSuggestion={send}
              onSaveWorkout={handleSaveWorkout}
            />
          </div>
        </div>

        <ChatInput
          onSend={send}
          disabled={chat.isReplying}
          showQuickActions={chat.messages.length > 0}
        />
      </main>

      <MacrosPanel
        isOpen={macrosOpen}
        onClose={() => setMacrosOpen(false)}
        profile={activeProfile}
        meals={training?.meals ?? []}
        onDeleteMeal={(id) => handleDelete("meal", id)}
      />
    </div>
  );
}
