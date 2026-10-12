"use client";
export const dynamic = "force-dynamic";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Card, Badge, ScoreRing, Spinner, ProgressBar, Button, Skeleton, ErrorBanner } from "@/components/ui";
import type { JobAnalysis } from "@/lib/supabase/types";
import { createClient } from "@/lib/supabase/client";
import {
  CheckCircle2,
  AlertTriangle,
  Download,
  RotateCcw,
  GraduationCap,
  Briefcase,
  KeyRound,
  Star,
} from "lucide-react";

export default function AnalysisDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [analysis, setAnalysis] = useState<JobAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("job_analyses")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data, error }) => {
        if (error || !data) setNotFound(true);
        else setAnalysis(data as JobAnalysis);
        setLoading(false);
      });
  }, [id]);

  if (loading) {
    return (
      <main className="mx-auto max-w-content px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="h-4 w-32" />
        <div className="mt-6 surface p-8">
          <Skeleton className="mx-auto h-36 w-36 rounded-full" />
          <Skeleton className="mx-auto mt-4 h-4 w-48" />
        </div>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      </main>
    );
  }

  if (notFound || !analysis) {
    return (
      <main className="py-20 text-center">
        <ErrorBanner>
          <span className="sr-only">Error: </span>
          Analysis not found or you do not have access to it.
        </ErrorBanner>
        <Link href="/history" className="mt-4 inline-block text-[var(--primary)] hover:underline">
          Back to history
        </Link>
      </main>
    );
  }

  const a = analysis;
  const score = a.match_score;

  // Summary metrics derived from the same data (no backend change).
  const skillsMatched = a.matching_skills.length;
  const skillsTotal = skillsMatched + a.missing_skills.length;
  const skillsPct = skillsTotal ? Math.round((skillsMatched / skillsTotal) * 100) : 0;
  const kwMatched = a.matched_keywords.length;
  const kwTotal = kwMatched + a.missing_keywords.length;
  const kwPct = kwTotal ? Math.round((kwMatched / kwTotal) * 100) : 0;
  const strongExp = (a.experience_alignment ?? []).filter((e) => e.alignment === "strong").length;
  const expTotal = a.experience_alignment?.length ?? 0;
  const expPct = expTotal ? Math.round((strongExp / expTotal) * 100) : 0;

  function downloadReport() {
    const lines: string[] = [
      "ResumeMatch — Analysis Report",
      `Role: ${a.job_title ?? "Untitled"}`,
      `Company: ${a.job_company ?? "-"}`,
      `Date: ${new Date(a.created_at).toLocaleString()}`,
      `Match score: ${score}/100`,
      "",
      `Score explanation: ${a.score_explanation}`,
      "",
      "Matching skills: " + (a.matching_skills.join(", ") || "none"),
      "",
      "Missing skills:",
      ...a.missing_skills.map((m) => `- ${m.name} (${m.absent ? "absent" : "not evidenced"})${m.note ? `: ${m.note}` : ""}`),
      "",
      "Keywords found: " + (a.matched_keywords.join(", ") || "none"),
      "Missing keywords: " + (a.missing_keywords.join(", ") || "none"),
      "",
      "Recommendations:",
      ...a.recommendations.map((r, i) => `${i + 1}. ${r}`),
      "",
      "Disclaimer: estimated alignment between documents — not an ATS certification nor a hiring prediction.",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `resumematch-report-${score}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="mx-auto max-w-content px-4 py-10 animate-rise sm:px-6">
      <Link href="/history" className="text-sm text-[var(--text-secondary)] hover:text-[var(--text)]">
        ← Back to history
      </Link>

      {/* Score hero */}
      <div className="surface mt-4 flex flex-col items-center gap-6 p-8 sm:flex-row sm:justify-between sm:p-10">
        <div className="text-center sm:text-left">
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
            {a.job_title ?? "Analysis"}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {a.job_company ?? ""}
            {a.job_company && " · "}
            {new Date(a.created_at).toLocaleString()} · model {a.model}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
            <Button onClick={downloadReport} variant="outline">
              <Download size={16} aria-hidden="true" /> Download report
            </Button>
            <Button onClick={() => router.push("/analyze")}>
              <RotateCcw size={16} aria-hidden="true" /> Analyze another resume
            </Button>
          </div>
        </div>
        <ScoreRing score={score} size={160} />
      </div>
      <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
        {a.score_explanation}
      </p>

      {/* Summary cards */}
      <div className="mt-8 grid gap-6 sm:grid-cols-3">
        <Card hover>
          <div className="flex items-center gap-2">
            <Star size={18} className="text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[var(--text-secondary)]">Skills Match</h2>
          </div>
          <p className="mt-2 text-3xl font-bold text-[var(--text)]">{skillsPct}%</p>
          <ProgressBar className="mt-3" value={skillsPct} tone={skillsPct >= 75 ? "green" : skillsPct >= 50 ? "amber" : "red"} />
          <p className="mt-2 text-xs text-[var(--text-muted)]">{skillsMatched} of {skillsTotal} skills matched</p>
        </Card>
        <Card hover>
          <div className="flex items-center gap-2">
            <Briefcase size={18} className="text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[var(--text-secondary)]">Experience Match</h2>
          </div>
          <p className="mt-2 text-3xl font-bold text-[var(--text)]">{expPct}%</p>
          <ProgressBar className="mt-3" value={expPct} tone={expPct >= 75 ? "green" : expPct >= 50 ? "amber" : "red"} />
          <p className="mt-2 text-xs text-[var(--text-muted)]">{strongExp} of {expTotal} roles strongly aligned</p>
        </Card>
        <Card hover>
          <div className="flex items-center gap-2">
            <KeyRound size={18} className="text-[var(--primary)]" aria-hidden="true" />
            <h2 className="text-sm font-medium text-[var(--text-secondary)]">Keywords Match</h2>
          </div>
          <p className="mt-2 text-3xl font-bold text-[var(--text)]">{kwPct}%</p>
          <ProgressBar className="mt-3" value={kwPct} tone={kwPct >= 75 ? "green" : kwPct >= 50 ? "amber" : "red"} />
          <p className="mt-2 text-xs text-[var(--text-muted)]">{kwMatched} of {kwTotal} keywords found</p>
        </Card>
      </div>

      {/* Matched vs missing skills */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="flex items-center gap-2 font-semibold text-[var(--accent)]">
            <CheckCircle2 size={18} aria-hidden="true" /> Matched Skills
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {a.matching_skills.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">None detected.</p>
            ) : (
              a.matching_skills.map((s) => (
                <Badge key={s} tone="green">{s}</Badge>
              ))
            )}
          </div>
        </Card>
        <Card>
          <h2 className="flex items-center gap-2 font-semibold text-[var(--danger)]">
            <AlertTriangle size={18} aria-hidden="true" /> Missing Skills
          </h2>
          <ul className="mt-3 space-y-2">
            {a.missing_skills.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">No gaps found.</p>
            ) : (
              a.missing_skills.map((m) => (
                <li key={m.name} className="text-sm">
                  <Badge tone={m.absent ? "red" : "amber"}>{m.absent ? "Absent" : "Not evidenced"}</Badge>{" "}
                  <strong className="text-[var(--text)]">{m.name}</strong>
                  {m.note && <span className="text-[var(--text-secondary)]"> — {m.note}</span>}
                </li>
              ))
            )}
          </ul>
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            &quot;Absent&quot; = not in the resume at all. &quot;Not evidenced&quot; = may exist in your experience but isn&apos;t shown in the resume.
          </p>
        </Card>
      </div>

      {/* Keywords */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="font-semibold text-[var(--text)]">Keywords found</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {a.matched_keywords.map((k) => (
              <Badge key={k}>{k}</Badge>
            ))}
          </div>
        </Card>
        <Card>
          <h2 className="font-semibold text-[var(--text)]">Missing keywords</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {a.missing_keywords.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)]">None found.</p>
            ) : (
              a.missing_keywords.map((k) => (
                <Badge key={k} tone="red">{k}</Badge>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Suggestions to improve */}
      <Card className="mt-8">
        <h2 className="font-semibold text-[var(--text)]">Suggestions to Improve</h2>
        <ol className="mt-3 space-y-3">
          {a.recommendations.map((r, i) => (
            <li key={i} className="flex items-start gap-3 text-sm text-[var(--text-secondary)]">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--primary-soft)] text-xs font-semibold text-[var(--primary)]">
                {i + 1}
              </span>
              <span>{r}</span>
            </li>
          ))}
        </ol>
        <p className="mt-3 text-xs text-[var(--text-muted)]">
          Prioritized fixes from the model — verify claims before use.
        </p>
      </Card>

      {a.experience_alignment && a.experience_alignment.length > 0 && (
        <Card className="mt-8">
          <h2 className="font-semibold text-[var(--text)]">Experience alignment</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {a.experience_alignment.map((e, i) => (
              <li key={i} className="flex gap-2">
                <Badge tone={e.alignment === "strong" ? "green" : e.alignment === "partial" ? "amber" : "red"}>
                  {e.alignment}
                </Badge>
                <span className="text-[var(--text)]">
                  <strong>{e.role}</strong>
                  {e.evidence ? ` — ${e.evidence}` : ""}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {a.education_alignment && (
        <Card className="mt-8">
          <h2 className="flex items-center gap-2 font-semibold text-[var(--text)]">
            <GraduationCap size={18} aria-hidden="true" /> Education / qualification
          </h2>
          <p className="mt-2 text-sm">
            <Badge tone={a.education_alignment.status === "met" ? "green" : "amber"}>
              {a.education_alignment.status}
            </Badge>{" "}
            {a.education_alignment.requirement}
            {a.education_alignment.note && (
              <span className="text-[var(--text-secondary)]"> — {a.education_alignment.note}</span>
            )}
          </p>
        </Card>
      )}

      <Card className="mt-8">
        <h2 className="font-semibold text-[var(--text)]">Strengths</h2>
        <ul className="mt-3 space-y-2 text-sm text-[var(--text-secondary)]">
          {a.strengths.map((s, i) => (
            <li key={i} className="flex items-start gap-2">
              <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
              {s}
            </li>
          ))}
        </ul>
      </Card>

      {a.bullet_suggestions && a.bullet_suggestions.length > 0 && (
        <Card className="mt-8">
          <h2 className="font-semibold text-[var(--text)]">Suggested bullet improvements</h2>
          <ul className="mt-3 space-y-4 text-sm">
            {a.bullet_suggestions.map((b, i) => (
              <li key={i} className="rounded-[8px] bg-[var(--surface-muted)] p-3">
                {b.original && <p className="text-[var(--text-muted)] line-through">{b.original}</p>}
                <p className="mt-1 font-medium text-[var(--text)]">{b.suggestion}</p>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{b.reason}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-[var(--text-muted)]">
            Suggestions are grounded in your resume — verify claims before use.
          </p>
        </Card>
      )}

      {/* Fix these first */}
      <div className="surface mt-8 border-l-4 bg-[var(--primary-soft)] p-6">
        <h2 className="font-semibold text-[var(--primary)]">Fix these first</h2>
        <p className="mt-2 text-sm text-[var(--text)]">{a.summary}</p>
      </div>

      <p className="mt-8 text-center text-xs text-[var(--text-muted)]">
        This is an estimated alignment between your resume and the job description — it does not
        predict hiring success or certify ATS results.
      </p>
    </main>
  );
}
