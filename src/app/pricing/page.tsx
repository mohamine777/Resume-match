import { Nav } from "@/components/nav";
import Link from "next/link";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CheckCircle2 } from "lucide-react";

export const dynamic = "force-dynamic";

interface PlanRow {
  tier: "free" | "pro";
  monthly_analysis_limit: number;
  price_usd: number;
  features: string[];
}

export default async function PricingPage() {
  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  let plans: PlanRow[] | null = null;
  let currentPlan: string | null = null;

  if (configured) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.from("plans").select("*").eq("is_active", true).order("price_usd");
    plans = data as PlanRow[] | null;
    const { data: user } = await supabase.auth.getUser();
    if (user.user) {
      const { data: profile } = await supabase.from("profiles").select("plan").single();
      currentPlan = (profile as { plan: string } | null)?.plan ?? null;
    }
  }

  const display: PlanRow[] = plans ?? [
    { tier: "free", monthly_analysis_limit: 3, price_usd: 0, features: ["3 analyses / month"] },
    { tier: "pro", monthly_analysis_limit: 50, price_usd: 9, features: ["50 analyses / month"] },
  ];

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-content px-4 py-16 sm:px-6">
        <h1 className="text-center text-3xl font-bold tracking-tight text-[var(--text)]">Plans</h1>
        <p className="mt-2 text-center text-[var(--text-secondary)]">
          Simple, usage-based plans. Upgrade any time.
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">
          {display.map((p) => {
            const isPro = p.tier === "pro";
            return (
              <div
                key={p.tier}
                className={`surface relative flex flex-col p-8 ${
                  isPro
                    ? "border-[var(--primary)] ring-2 ring-[var(--primary-soft)]"
                    : ""
                }`}
              >
                {isPro && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[var(--primary)] px-3 py-0.5 text-xs font-medium text-white">
                    Most popular
                  </span>
                )}
                <h2 className="text-lg font-semibold capitalize text-[var(--text)]">{p.tier}</h2>
                <p className="mt-2">
                  <span className="text-4xl font-bold text-[var(--text)]">${p.price_usd}</span>
                  <span className="text-[var(--text-muted)]">/mo</span>
                </p>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  {p.monthly_analysis_limit} analyses / month
                </p>
                <ul className="mt-6 flex-1 space-y-2 text-sm text-[var(--text-secondary)]">
                  {p.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                {p.tier === "free" ? (
                  <Link
                    href="/signup"
                    className="focus-ring mt-8 block rounded-[8px] bg-[var(--primary)] px-4 py-2 text-center text-sm font-medium text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md active:scale-[0.98]"
                  >
                    Start free
                  </Link>
                ) : (
                  <div className="mt-8">
                    <button
                      className="w-full cursor-not-allowed rounded-[8px] border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-2 text-sm text-[var(--text-muted)]"
                      disabled
                      title="Checkout is not configured yet"
                    >
                      Upgrade (checkout coming soon)
                    </button>
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Real subscriptions require connecting a payment provider (e.g. Stripe) and a
                      server-side webhook. No simulated payments are performed.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {currentPlan == null && (
          <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
            <Link href="/login" className="focus-ring text-[var(--primary)] hover:underline">
              Log in
            </Link>{" "}
            to see your current plan.
          </p>
        )}

        <section className="mx-auto mt-14 max-w-2xl text-sm text-[var(--text-secondary)]">
          <h2 className="text-lg font-semibold text-[var(--text)]">About billing</h2>
          <p className="mt-2">
            Plan entitlements and monthly limits are stored and enforced server-side (plans table +
            an atomic credit RPC). To activate real Pro subscriptions, connect a payment provider,
            then use its server-side webhook to flip <code>profiles.plan</code> to
            <code>&apos;pro&apos;</code>.
          </p>
        </section>
      </main>
      <footer className="border-t border-[var(--border)] py-8 text-center text-sm text-[var(--text-muted)]">
        ResumeMatch — estimated alignment, actionable fixes.
      </footer>
    </>
  );
}
