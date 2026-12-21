import { Analytics } from "@vercel/analytics/next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Toaster } from "sonner";

import { AppearanceEffect } from "@/components/appearance-effect";

import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Arno — AI Fitness Coach", template: "Arno — %s" },
  description: "Your AI-powered fitness coach for workouts, nutrition, and progress tracking.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full font-sans">
        <AppearanceEffect />
        {children}
        <Toaster richColors position="top-center" />
        <Analytics />
      </body>
    </html>
  );
}
