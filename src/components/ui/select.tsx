import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

import { fieldStyles } from "./input";

interface SelectProps extends ComponentProps<"select"> {
  options: readonly { value: string; label: string }[];
}

/** A native select, styled like Input. */
export function Select({ options, className, ...props }: SelectProps) {
  return (
    <select className={cn(fieldStyles, className)} {...props}>
      {options.map(({ value, label }) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
