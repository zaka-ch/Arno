import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { AppearanceEffect } from "@/components/appearance-effect";
import { Toaster } from "@/components/ui/toaster";

import "@fontsource-variable/readex-pro";
import "./globals.css";

const DESCRIPTION =
  "An AI gym coach that speaks Darja. Plans your workouts, counts your meals and remembers every PR.";

export const viewport: Viewport = { themeColor: "#12332a" };

export const metadata: Metadata = {
  metadataBase: new URL("https://arnoai.vercel.app"),
  openGraph: {
    type: "website",
    siteName: "Arno",
    title: "Your coach speaks Darja",
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image" },
  title: { default: "Arno — AI Fitness Coach", template: "Arno — %s" },
  description: DESCRIPTION,
};

/** Runs before the first paint, so light-theme users do not see a dark flash. */
const EARLY_THEME = `try {
  const { theme, accentColor } = JSON.parse(localStorage.getItem("arno-settings")).appearance;
  const light = theme === "light" || (theme === "system" && matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.classList.toggle("light", light);
  document.documentElement.dataset.accent = accentColor;
} catch {}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <body className="min-h-full font-sans">
        <script dangerouslySetInnerHTML={{ __html: EARLY_THEME }} />
        <AppearanceEffect />
        {children}
        <Toaster />
        <Analytics />
      </body>
    </html>
  );
}
