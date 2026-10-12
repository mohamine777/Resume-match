"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, Button, Badge, EmptyState, Skeleton } from "@/components/ui";
import { fetchUsage, type UsageInfo } from "@/lib/usage";
import type { JobAnalysis } from "@/lib/supabase/types";
import { createClient } from "@/lib/supabase/client";
import { Sparkles, History, Settings2, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [recent, setRecent] = useState<JobAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    Promise.all([
      fetchUsage().catch(() => null),
      supabase
        .from("job_analyses")
        .select("id, job_company, job_title, match_score, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
    ]).then(([u, a]) => {
      if (u) setUsage(u);
      if (!a.error && a.data) setRecent(a.data as JobAnalysis[]);
      setLoading(false);
    });
  }, []);

  return (
    <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Dashboard</h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">Overview of your match analyses.</p>
        </div>
        {usage && (
          <Badge tone={usage.remaining === 0 ? "red" : "green"}>
            {usage.remaining} / {usage.limit} analyses left this month ({usage.tier})
          </Badge>
        )}
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <Card hover>
          <Sparkles size={24} className="text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-3 font-semibold text-[var(--text)]">New analysis</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">Upload a resume and paste a job description.</p>
          <Link href="/analyze"><Button className="mt-4">Start</Button></Link>
        </Card>
        <Card hover>
          <History size={24} className="text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-3 font-semibold text-[var(--text)]">History</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">Review your previous analyses.</p>
          <Link href="/history"><Button variant="outline" className="mt-4">Open</Button></Link>
        </Card>
        <Card hover>
          <Settings2 size={24} className="text-[var(--primary)]" aria-hidden="true" />
          <h2 className="mt-3 font-semibold text-[var(--text)]">Account</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">Profile, plan, and privacy settings.</p>
          <Link href="/settings"><Button variant="outline" className="mt-4">Manage</Button></Link>
        </Card>
      </div>

      <h2 className="mt-10 text-lg font-semibold text-[var(--text)]">Recent analyses</h2>
      {loading ? (
        <div className="mt-4 space-y-3" aria-busy="true">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      ) : recent.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title="No analyses yet"
            description="Run your first resume-to-job match to see results here."
            action={<Link href="/analyze"><Button>New analysis</Button></Link>}
          />
        </div>
      ) : (
        <ul className="mt-4 space-y-3">
          {recent.map((a) => (
            <li key={a.id}>
              <Link
                href={`/analysis/${a.id}`}
                className="surface surface-hover flex items-center justify-between p-4"
              >
                <div>
                  <p className="font-medium text-[var(--text)]">{a.job_title ?? "Untitled role"}</p>
                  <p className="text-sm text-[var(--text-muted)]">
                    {a.job_company ?? ""} · {new Date(a.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="flex items-center gap-3">
                  <Badge tone={a.match_score >= 75 ? "green" : a.match_score >= 50 ? "amber" : "red"}>
                    {a.match_score}
                  </Badge>
                  <ArrowRight size={16} className="text-[var(--text-muted)]" aria-hidden="true" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
