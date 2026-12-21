import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

interface SelectProps extends ComponentProps<"select"> {
  options: readonly { value: string; label: string }[];
}

/** A native select, styled like Input. */
export function Select({ options, className, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    >
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
