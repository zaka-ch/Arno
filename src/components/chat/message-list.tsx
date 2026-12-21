import { Calculator, Copy, Dumbbell, Pill, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { Message } from "@/hooks/use-chat";
import { extractLogs, LOG_FAILED_TEXT, removeLogTags } from "@/lib/ai/log-tags";
import { cn } from "@/lib/utils";

import { MealCard, RecordCard } from "./log-cards";
import { Markdown } from "./markdown";

interface MessageListProps {
  firstName: string;
  messages: Message[];
  isReplying: boolean;
  onSuggestion: (text: string) => void;
  onSaveWorkout: (table: string) => void;
}

export function MessageList({
  firstName,
  messages,
  isReplying,
  onSuggestion,
  onSaveWorkout,
}: MessageListProps) {
  if (messages.length === 0) return <Welcome firstName={firstName} onSuggestion={onSuggestion} />;

  return (
    <div className="space-y-8 pb-8">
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
    <div className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-muted px-4 py-3">
      {message.image && (
        // eslint-disable-next-line @next/next/no-img-element -- local data URL
        <img src={message.image} alt="Attached photo" className="max-h-60 rounded-lg" />
      )}
      {message.content && (
        <p dir="auto" className={cn("whitespace-pre-wrap", message.image && "mt-2")}>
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
  const text = removeLogTags(message.content);
  const { meals, records } = extractLogs(message.content);
  const wasLogged = !message.content.includes(LOG_FAILED_TEXT);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Copied.");
    } catch {
      toast.error("Couldn't copy. Try selecting the text instead.");
    }
  }

  if (!message.content) return isStreaming && <TypingDots />;

  return (
    <div>
      <Markdown onSaveTable={isStreaming ? undefined : onSaveWorkout}>{text}</Markdown>
      {wasLogged && (
        <>
          {records.map((record, index) => (
            <RecordCard key={index} record={record} />
          ))}
          {meals.map((meal, index) => (
            <MealCard key={index} meal={meal} />
          ))}
        </>
      )}
      {!isStreaming && !message.isError && (
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label="Copy"
          className="mt-1 -ml-2.5 text-muted-foreground"
          onClick={copy}
        >
          <Copy />
        </Button>
      )}
    </div>
  );
}

function TypingDots() {
  return (
    <div role="status" aria-label="Arno is typing" className="flex gap-1.5 py-1">
      {[0, 150, 300].map((delay) => (
        <span
          key={delay}
          className="size-2 animate-bounce rounded-full bg-primary-text"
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

interface WelcomeProps {
  firstName: string;
  onSuggestion: (text: string) => void;
}

function Welcome({ firstName, onSuggestion }: WelcomeProps) {
  return (
    <div className="flex min-h-full flex-col justify-end sm:justify-center">
      <h2 className="text-3xl leading-tight font-semibold text-balance sm:text-4xl">
        Salam {firstName}, what are we training today?
      </h2>
      <p className="mt-3 max-w-lg text-muted-foreground">
        Ask in Darja, Arabic, French or English. Tell Arno what you ate or lifted and it keeps
        count.
      </p>
      <ul className="mt-8 max-w-lg divide-y divide-border border-y border-border">
        {SUGGESTIONS.map(({ icon: Icon, text }) => (
          <li key={text}>
            <button
              type="button"
              onClick={() => onSuggestion(text)}
              className="flex w-full items-center gap-4 py-3.5 text-left transition-colors hover:text-primary-text"
            >
              <Icon className="size-5 shrink-0 text-muted-foreground" /> {text}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
