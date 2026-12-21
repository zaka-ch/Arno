import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/** Shared by Input and Select. 16px text keeps iPhones from zooming in on focus. */
export const fieldStyles =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base placeholder:text-muted-foreground disabled:opacity-50";

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn(fieldStyles, className)} {...props} />;
}
