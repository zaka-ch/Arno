import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import type { ReactNode } from "react";

import { AppearanceEffect } from "@/components/appearance-effect";
import { Toaster } from "@/components/ui/toaster";

import "@fontsource-variable/readex-pro";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Arno — AI Fitness Coach", template: "Arno — %s" },
  description: "Your AI-powered fitness coach for workouts, nutrition, and progress tracking.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full font-sans">
        <AppearanceEffect />
        {children}
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
