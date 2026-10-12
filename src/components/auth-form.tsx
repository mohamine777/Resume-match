"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button, Input, Label, Spinner } from "./ui";

type Mode = "login" | "signup" | "reset";

export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/dashboard";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const disclaimers: Record<Mode, string> = {
    login: "Log in",
    signup: "Create account",
    reset: "Send reset link",
  };

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    const supabase = createClient();
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: { full_name: fullName },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        setNotice("Account created. Check your email for a confirmation link if required.");
      } else if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.push(next);
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth/callback?type=recovery`,
        });
        if (error) throw error;
        setNotice("If an account exists for this email, a reset link was sent.");
      }
    } catch (err) {
      let message = err instanceof Error ? err.message : "Something went wrong";
      const placeholder =
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        process.env.NEXT_PUBLIC_SUPABASE_URL.includes("YOUR-PROJECT-ref");
      const rateLimited =
        message.includes("rate limit") || message.includes("over_email_send_rate_limit");
      if (rateLimited) {
        message =
          "شراء Supabase المجاني يسمح بإرسال بريدين فقط في الساعة، وتم استهلاكها. " +
          "الحل: Supabase Dashboard → Authentication → Sign In / Providers → Email → " +
          "أطفئ Confirm email ثم Save — أو انتظر ساعة وأعد المحاولة.";
      } else if (placeholder || message === "Failed to fetch") {
        message =
          "Supabase is not configured yet. Create a project at supabase.com, apply the SQL " +
          "migrations, then fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY " +
          "in .env.local and restart the dev server — see README.md.";
      }
      setError(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mx-auto w-full max-w-sm space-y-4">
      {mode === "signup" && (
        <div>
          <Label htmlFor="fullName">Full name</Label>
          <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Jane Doe" autoComplete="name" />
        </div>
      )}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </div>
      {mode !== "reset" && (
        <div>
          <Label htmlFor="password">Password</Label>
          <Input
            id="password" type="password" required minLength={8}
            value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="8+ characters" autoComplete={mode === "login" ? "current-password" : "new-password"}
          />
        </div>
      )}
      {error && (
        <p role="alert" className="animate-rise rounded-[8px] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
          {error}
        </p>
      )}
      {notice && (
        <p
          role="status"
          className="animate-rise rounded-[8px] bg-[var(--accent-soft)] px-3 py-2 text-sm text-[var(--accent)]"
        >
          {notice}
        </p>
      )}
      <Button type="submit" disabled={busy} className="w-full">
        {busy ? <Spinner /> : disclaimers[mode]}
      </Button>
      <div className="text-center text-sm text-slate-600">
        {mode === "login" && (
          <>
            <Link href="/reset-password" className="hover:text-slate-900">Forgot password?</Link>
            <span className="mx-2">·</span>
            <Link href="/signup" className="hover:text-slate-900">Create account</Link>
          </>
        )}
        {mode === "signup" && <Link href="/login" className="hover:text-slate-900">Already have an account? Log in</Link>}
        {mode === "reset" && <Link href="/login" className="hover:text-slate-900">Back to log in</Link>}
      </div>
    </form>
  );
}
