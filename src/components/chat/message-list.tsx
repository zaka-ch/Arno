import { Calculator, Copy, Dumbbell, Pill, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { ArnoLogo } from "@/components/arno-logo";
import { Button } from "@/components/ui/button";
import type { Message } from "@/hooks/use-chat";
import { formatLogTags } from "@/lib/ai/log-tags";
import { cn } from "@/lib/utils";

import { Markdown } from "./markdown";

interface MessageListProps {
  messages: Message[];
  isReplying: boolean;
  onSuggestion: (text: string) => void;
  onSaveWorkout: (table: string) => void;
}

export function MessageList({
  messages,
  isReplying,
  onSuggestion,
  onSaveWorkout,
}: MessageListProps) {
  if (messages.length === 0) return <Welcome onSuggestion={onSuggestion} />;

  return (
    <div className="space-y-6">
      {messages.map((message, index) =>
        message.role === "user" ? (
          <UserMessage key={message.id} message={message} />
        ) : (
          <Reply
            key={message.id}
            message={message}
            isStreaming={isReplying && index === messages.length - 1}
            onSaveWorkout={onSaveWorkout}
          />
        ),
      )}
    </div>
  );
}

function UserMessage({ message }: { message: Message }) {
  return (
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl border border-primary/20 bg-primary/10 px-4 py-3">
      {message.image && (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL
        <img src={message.image} alt="Attached photo" className="max-h-60 rounded-lg" />
      )}
      {message.content && (
        <p dir="auto" className={cn("text-sm whitespace-pre-wrap", message.image && "mt-2")}>
          {message.content}
        </p>
      )}
    </div>
  );
}

interface ReplyProps {
  message: Message;
  isStreaming: boolean;
  onSaveWorkout: (table: string) => void;
}

function Reply({ message, isStreaming, onSaveWorkout }: ReplyProps) {
  const text = formatLogTags(message.content);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied.");
    } catch {
      toast.error("Couldn't copy. Try selecting the text instead.");
    }
  }

  return (
    <div className="flex gap-4">
      <ArnoLogo className="size-8 shrink-0" />
      <div className="min-w-0 max-w-2xl">
        <div className="rounded-2xl border border-border bg-card px-4 py-3">
          {text ? (
            <Markdown onSaveTable={isStreaming ? undefined : onSaveWorkout}>{text}</Markdown>
          ) : (
            isStreaming && <TypingDots />
          )}
        </div>
        {!isStreaming && !message.isError && (
          <Button variant="ghost" size="icon-sm" aria-label="Copy" className="mt-1" onClick={copy}>
            <Copy />
          </Button>
        )}
      </div>
    </div>
  );
}

function TypingDots() {
  return (
    <div role="status" aria-label="Arno is typing" className="flex gap-1.5 py-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-2 animate-bounce rounded-full bg-primary"
          style={{ animationDelay: `${delay}ms` }}
        />
      ))}
    </div>
  );
}

const SUGGESTIONS = [
  { icon: Dumbbell, text: "Create a PPL workout split for me" },
  { icon: Calculator, text: "Calculate my daily macros" },
  { icon: TrendingUp, text: "Help me track my bench press PR" },
  { icon: Pill, text: "Best supplements for muscle recovery?" },
];

function Welcome({ onSuggestion }: { onSuggestion: (text: string) => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <ArnoLogo className="mb-8 size-20" />
      <h2 className="mb-3 text-3xl font-bold">Welcome to ARNO</h2>
      <p className="mb-10 max-w-md text-muted-foreground">
        Your AI fitness coach. Ask about workouts, nutrition or supplements, or log a meal or a PR,
        in Darja, Arabic, French or English.
      </p>
      <div className="grid w-full max-w-xl gap-3 sm:grid-cols-2">
        {SUGGESTIONS.map(({ icon: Icon, text }) => (
          <button
            key={text}
            type="button"
            onClick={() => onSuggestion(text)}
            className="flex items-start gap-3 rounded-xl border border-border bg-card/50 p-4 text-left text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-card hover:text-foreground"
          >
            <Icon className="size-5 shrink-0" /> {text}
          </button>
        ))}
      </div>
    </div>
  );
}
