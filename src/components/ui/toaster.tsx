"use client";

import { Toaster as Sonner } from "sonner";

export function Toaster() {
  return (
    <Sonner
      position="top-center"
      toastOptions={{
        style: {
          background: "var(--foreground)",
          color: "var(--background)",
          border: "none",
          borderRadius: "0.5rem",
          fontFamily: "inherit",
          fontSize: "0.875rem",
        },
      }}
    />
  );
}
