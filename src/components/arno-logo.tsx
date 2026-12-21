import type { ComponentProps } from "react";

export function ArnoLogo(props: ComponentProps<"svg">) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300" aria-hidden {...props}>
      <rect width="300" height="300" rx="67" className="fill-foreground" />
      <path
        d="M150 75 L210 225 L188 225 L176 190 L124 190 L112 225 L90 225 Z"
        className="fill-background"
      />
    </svg>
  );
}
