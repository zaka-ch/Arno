"use client";

import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { ArnoLogo } from "@/components/arno-logo";
import { LoadedBar } from "@/components/loaded-bar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PLATES } from "@/lib/plates";
import { createClient } from "@/lib/supabase/client";

type Mode = "login" | "signup";

const callbackUrl = () => `${window.location.origin}/auth/callback`;

export function AuthForm({ signInFailed }: { signInFailed: boolean }) {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const isSignup = mode === "signup";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsLoading(true);

    const { auth } = createClient();
    const { data, error } =
      mode === "login"
        ? await auth.signInWithPassword({ email, password })
        : await auth.signUp({ email, password, options: { emailRedirectTo: callbackUrl() } });

    if (data.session) {
      // A full page load, so the server sees the new session cookies.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/chat");
      return;
    }
    setIsLoading(false);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Account created! Check your email to confirm it, then sign in.");
      setMode("login");
    }
  }

  async function handleGoogle() {
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callbackUrl() },
    });
    if (error) toast.error(error.message);
  }

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <section className="flex flex-col justify-between gap-6 overflow-hidden bg-sidebar p-6 lg:gap-12 lg:p-12">
        <ArnoLogo className="size-10 shrink-0" />
        <LoadedBar
          plates={PLATES}
          shaft={90}
          className="-ml-6 h-28 self-start sm:h-40 lg:-ml-12 lg:h-auto lg:w-[85%]"
        />
        <div>
          <h1 className="text-3xl leading-tight font-semibold text-balance lg:text-5xl lg:leading-tight">
            Your coach speaks Darja
          </h1>
          <p className="mt-3 max-w-md text-muted-foreground lg:mt-4 lg:text-lg">
            Arabic, French and English too. Arno plans your workouts, counts your meals and
            remembers every PR.
          </p>
        </div>
      </section>

      <section className="flex justify-center p-6 lg:items-center lg:p-12">
        <div className="w-full max-w-sm">
          {signInFailed && (
            <p
              role="alert"
              className="mb-6 rounded-lg bg-destructive px-4 py-3 text-sm text-destructive-foreground"
            >
              That sign-in link did not work or has expired. Please try again.
            </p>
          )}

          <h2 className="mb-6 text-2xl font-semibold">
            {isSignup ? "Create your account" : "Sign in"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                disabled={isLoading}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={isLoading}
                  minLength={6}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-3 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>
            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading && <Loader2 className="animate-spin" />}
              {isSignup ? "Create account" : "Sign in"}
            </Button>
          </form>

          <Button variant="outline" size="lg" className="mt-3 w-full" onClick={handleGoogle}>
            <GoogleLogo /> Continue with Google
          </Button>

          <p className="mt-6 text-sm text-muted-foreground">
            {isSignup ? "Already have an account?" : "New to Arno?"}{" "}
            <button
              type="button"
              onClick={() => setMode(isSignup ? "login" : "signup")}
              className="font-medium text-primary-text underline underline-offset-4"
            >
              {isSignup ? "Sign in" : "Create an account"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden>
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  );
}
