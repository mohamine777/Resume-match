"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, EmptyState, Button, Skeleton } from "@/components/ui";
import type { JobAnalysis } from "@/lib/supabase/types";
import { createClient } from "@/lib/supabase/client";
import { Trash2 } from "lucide-react";

export default function HistoryPage() {
  const [items, setItems] = useState<JobAnalysis[] | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("job_analyses")
      .select("id, job_company, job_title, match_score, created_at, resume_id, resumes(file_name)")
      .order("created_at", { ascending: false })
      .then(({ data }) => setItems((data ?? []) as JobAnalysis[]));
  }, []);

  async function onDelete(id: string) {
    if (!confirm("Delete this analysis? This cannot be undone.")) return;
    await fetch(`/api/analysis/${id}`, { method: "DELETE" });
    setItems((prev) => (prev ?? []).filter((x) => x.id !== id));
  }

  if (!items) {
    return (
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="h-8 w-48" />
        <div className="mt-6 space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Analysis history</h1>
      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="Nothing here yet"
            description="Run your first analysis to build up your history."
            action={<Link href="/analyze"><Button>New analysis</Button></Link>}
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {items.map((a) => (
            <li key={a.id} className="surface flex items-center justify-between gap-4 p-4">
              <Link href={`/analysis/${a.id}`} className="flex-1">
                <p className="font-medium text-[var(--text)]">{a.job_title ?? "Untitled role"}</p>
                <p className="text-sm text-[var(--text-muted)]">
                  {a.job_company ?? ""}
                  {a.job_company && " · "}
                  {new Date(a.created_at).toLocaleString()}
                </p>
              </Link>
              <div className="flex items-center gap-3">
                <Badge tone={a.match_score >= 75 ? "green" : a.match_score >= 50 ? "amber" : "red"}>
                  {a.match_score}
                </Badge>
                <Button
                  variant="ghost"
                  onClick={() => onDelete(a.id)}
                  aria-label={`Delete analysis for ${a.job_title ?? "untitled role"}`}
                  className="px-2"
                >
                  <Trash2 size={16} className="text-[var(--danger)]" aria-hidden="true" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
