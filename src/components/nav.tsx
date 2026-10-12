"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ThemeToggle } from "./theme-toggle";

export function Nav() {
  const [user, setUser] = useState<{ id: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user);
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ?? null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    await createClient().auth.signOut();
    window.location.href = "/";
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur supports-[backdrop-filter]:bg-[var(--surface)]/80">
      <nav className="mx-auto flex max-w-content items-center justify-between px-4 py-3 sm:px-6" aria-label="Main">
        <Link href="/" className="focus-ring flex items-center gap-2 text-lg font-bold text-[var(--text)]">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[var(--primary)] text-sm font-extrabold text-white">
            R
          </span>
          Resume<span className="text-[var(--primary)]">Match</span>
        </Link>
        <div className="flex items-center gap-1">
          <Link
            href="/pricing"
            className="focus-ring hidden px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text)] sm:block"
          >
            Pricing
          </Link>
          <ThemeToggle />
          {loading ? (
            <span className="h-9 w-20" aria-hidden="true" />
          ) : user ? (
            <>
              <Link
                href="/dashboard"
                className="focus-ring px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
              >
                Dashboard
              </Link>
              <button
                onClick={signOut}
                className="focus-ring rounded-[8px] px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="focus-ring px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors hover:text-[var(--text)]"
              >
                Log in
              </Link>
              <Link
                href="/signup"
                className="focus-ring inline-flex items-center rounded-[8px] bg-[var(--primary)] px-4 py-2 text-sm font-medium text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md active:scale-[0.98]"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
