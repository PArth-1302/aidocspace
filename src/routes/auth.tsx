import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";

import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { isInviteToken } from "@/lib/documents";

type Mode = "signin" | "signup";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { mode?: Mode; invite?: string } => {
    const invite = search["invite"];
    return {
      ...(search["mode"] === "signup" ? { mode: "signup" as const } : {}),
      ...(isInviteToken(invite) ? { invite } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Sign in — DocSpace" },
      { name: "description", content: "Sign in or create your DocSpace account." },
      { property: "og:title", content: "Sign in — DocSpace" },
      { property: "og:description", content: "Sign in or create your DocSpace account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function friendlyError(message: string): string {
  const text = message.toLowerCase();
  if (text.includes("invalid login credentials")) return "That email or password is not right.";
  if (text.includes("email not confirmed"))
    return "Please confirm your email first. Check your inbox for the link.";
  if (text.includes("already registered")) return "An account with that email already exists.";
  if (text.includes("pwned") || text.includes("weak"))
    return "That password is too easy to guess. Please choose a stronger one.";
  if (text.includes("rate limit")) return "Too many attempts. Please wait a moment and try again.";
  return message;
}

function AuthPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const mode: Mode = search.mode ?? "signin";
  const invite = search.invite;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmEmail, setConfirmEmail] = useState<string | null>(null);

  // After signing in, an invite link is used first; otherwise people land on their documents.
  const goOn = useCallback(
    () =>
      invite
        ? navigate({ to: "/invite/$token", params: { token: invite }, replace: true })
        : navigate({ to: "/documents", replace: true }),
    [navigate, invite],
  );

  // Someone who is already signed in goes straight on.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void goOn();
    });
  }, [goOn]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setBusy(true);
    try {
      if (mode === "signup") {
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin,
            data: { display_name: name.trim() },
          },
        });
        if (signUpError) throw signUpError;
        if (!data.session) {
          setConfirmEmail(email.trim());
          return;
        }
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (signInError) throw signInError;
      }
      await goOn();
    } catch (caught) {
      setError(friendlyError(caught instanceof Error ? caught.message : "Something went wrong."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center bg-background px-4 py-12">
      <Link to="/" aria-label="DocSpace home">
        <Brand />
      </Link>

      <div className="mt-10 w-full max-w-sm rounded-lg border bg-card p-8">
        {confirmEmail ? (
          <div className="text-center">
            <MailCheck className="mx-auto size-8 text-primary" aria-hidden="true" />
            <h1 className="mt-4 font-serif text-2xl font-medium">Check your email</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              We sent a confirmation link to <span className="text-foreground">{confirmEmail}</span>
              . Open it to finish creating your account, then sign in.
            </p>
            <Button asChild variant="outline" className="mt-6 w-full">
              <Link to="/auth" onClick={() => setConfirmEmail(null)}>
                Back to sign in
              </Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="font-serif text-2xl font-medium">
              {mode === "signup" ? "Create your account" : "Welcome back"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {invite
                ? mode === "signup"
                  ? "Create an account to open the document you were invited to."
                  : "Sign in to open the document you were invited to."
                : mode === "signup"
                  ? "Start writing and sharing in a minute."
                  : "Sign in to get back to your documents."}
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div className="space-y-1.5">
                  <Label htmlFor="name">Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    maxLength={80}
                    required
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  minLength={8}
                  required
                />
                {mode === "signup" && (
                  <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                )}
              </div>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={busy}>
                {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              {mode === "signup" ? "Already have an account? " : "New to DocSpace? "}
              <Link
                to="/auth"
                search={{
                  ...(mode === "signup" ? {} : { mode: "signup" as const }),
                  ...(invite ? { invite } : {}),
                }}
                onClick={() => setError(null)}
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                {mode === "signup" ? "Sign in" : "Create an account"}
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
