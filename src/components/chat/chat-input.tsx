"use client";

import { Paperclip, Send, Sparkles, TrendingUp, Utensils, X, Zap } from "lucide-react";
import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { MAX_MESSAGE_LENGTH } from "@/lib/ai/chat-request";
import { toResizedJpeg } from "@/lib/images";

const QUICK_ACTIONS = [
  {
    icon: Sparkles,
    label: "Generate workout",
    prompt: "Create a personalized workout plan for me based on my goal and fitness level.",
  },
  { icon: Utensils, label: "Log meal", prompt: "I just ate " },
  { icon: TrendingUp, label: "Track PR", prompt: "New PR: " },
  {
    icon: Zap,
    label: "Recovery tips",
    prompt: "Give me your best recovery tips after an intense training session.",
  },
];

interface ChatInputProps {
  onSend: (message: string, image?: string) => void;
  disabled: boolean;
  /** Off on the welcome screen, which has suggestions of its own. */
  showQuickActions: boolean;
}

export function ChatInput({ onSend, disabled, showQuickActions }: ChatInputProps) {
  const [text, setText] = useState("");
  const [image, setImage] = useState<string>();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canSend = !disabled && Boolean(text.trim() || image);

  function submit() {
    if (!canSend) return;
    onSend(text.trim(), image);
    setText("");
    setImage(undefined);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // So the same photo can be picked again.
    if (!file) return;
    try {
      setImage(await toResizedJpeg(file));
    } catch {
      toast.error("That photo could not be opened. Try a JPEG or PNG.");
    }
  }

  return (
    <div className="shrink-0 p-4">
      <div className="mx-auto max-w-3xl">
        {showQuickActions && (
          <div className="scrollbar-hide mb-3 flex gap-2 overflow-x-auto">
            {QUICK_ACTIONS.map(({ icon: Icon, label, prompt }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setText(prompt);
                  textareaRef.current?.focus();
                }}
                className="flex items-center gap-1.5 rounded-lg border border-border px-3 py-2 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:border-input hover:text-foreground"
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
        )}

        {image && (
          <div className="relative mb-2 w-fit">
            {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
            <img
              src={image}
              alt="Attached photo"
              className="size-20 rounded-lg border border-border object-cover"
            />
            <button
              type="button"
              aria-label="Remove photo"
              onClick={() => setImage(undefined)}
              className="absolute -top-1.5 -right-1.5 rounded-full bg-destructive p-1 text-destructive-foreground"
            >
              <X className="size-3" />
            </button>
          </div>
        )}

        <div className="flex items-end gap-2 rounded-2xl border border-input bg-card p-2 focus-within:border-primary-text">
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFile} />
          <Button
            variant="ghost"
            size="icon"
            aria-label="Attach a photo"
            onClick={() => fileInputRef.current?.click()}
          >
            <Paperclip />
          </Button>
          <textarea
            ref={textareaRef}
            dir="auto"
            rows={1}
            value={text}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="Message"
            placeholder={image ? "Ask Arno about this photo…" : "Ask Arno anything…"}
            className="field-sizing-content max-h-48 min-h-10 min-w-0 flex-1 resize-none bg-transparent py-2 text-base outline-none placeholder:text-muted-foreground"
          />
          <Button size="icon" aria-label="Send" disabled={!canSend} onClick={submit}>
            <Send />
          </Button>
        </div>

        <p className="mt-2 text-center text-xs text-muted-foreground">
          Arno can make mistakes and does not replace a doctor.
        </p>
      </div>
    </div>
  );
}
