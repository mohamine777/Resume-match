import Link from "next/link";
import { Nav } from "@/components/nav";
import { CheckCircle2, FileText, ListChecks, Upload } from "lucide-react";

export default function Landing() {
  return (
    <>
      <Nav />
      <main>
        {/* Hero */}
        <section className="mx-auto max-w-content px-4 py-20 text-center sm:px-6 sm:py-24">
          <span className="animate-rise inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--primary-soft)] px-3 py-1 text-xs font-medium text-[var(--primary)]">
            <Sparkle />
            Explainable AI match analysis
          </span>
          <h1 className="animate-rise mx-auto mt-6 max-w-3xl text-4xl font-bold tracking-tight text-[var(--text)] sm:text-5xl">
            Know exactly how well your resume fits the job
          </h1>
          <p className="animate-rise mx-auto mt-4 max-w-2xl text-lg text-[var(--text-secondary)]">
            Upload your resume, paste a job description, and get an explainable match score, missing
            keywords, and concrete recommendations — in seconds.
          </p>
          <div className="animate-rise mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/signup"
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--primary)] px-6 py-3 font-medium text-white shadow-sm transition-all hover:bg-[var(--primary-hover)] hover:shadow-md active:scale-[0.98]"
            >
              Start free — 3 analyses/mo
            </Link>
            <Link
              href="/pricing"
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-[8px] border border-[var(--border)] bg-[var(--surface)] px-6 py-3 font-medium text-[var(--text)] transition-colors hover:bg-[var(--surface-muted)] active:scale-[0.98]"
            >
              See pricing
            </Link>
          </div>
          <p className="mt-4 text-xs text-[var(--text-muted)]">
            Estimated alignment between your documents — not a certified ATS score.
          </p>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-content px-4 py-12 sm:px-6">
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { icon: Upload, t: "1. Upload resume", d: "PDF up to 5 MB. Stored privately, readable only by you." },
              { icon: FileText, t: "2. Paste the job", d: "Add role title, company, and job URL (optional)." },
              { icon: ListChecks, t: "3. Get the analysis", d: "Score breakdown, keyword gaps, and prioritized fixes." },
            ].map((f) => (
              <div key={f.t} className="surface surface-hover p-6">
                <f.icon size={24} className="text-[var(--primary)]" aria-hidden="true" />
                <h3 className="mt-3 font-semibold text-[var(--text)]">{f.t}</h3>
                <p className="mt-2 text-sm text-[var(--text-secondary)]">{f.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* What you get */}
        <section className="mx-auto max-w-content px-4 py-12 sm:px-6">
          <h2 className="text-center text-2xl font-semibold text-[var(--text)]">What you get</h2>
          <ul className="mx-auto mt-6 grid max-w-3xl gap-3 text-sm text-[var(--text-secondary)] sm:grid-cols-2">
            {[
              "Overall fit score 0–100 with explanation",
              "Matching & missing skills (absent vs. not evidenced)",
              "Keyword gaps that matter for this role",
              "Experience and education alignment",
              "Concrete resume bullet suggestions",
              "A prioritized 'what to fix first' summary",
            ].map((x) => (
              <li key={x} className="flex items-start gap-2">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                {x}
              </li>
            ))}
          </ul>
          <p className="mx-auto mt-8 max-w-2xl text-center text-sm text-[var(--text-muted)]">
            Your resume content is analyzed using Google Gemini, processed server-side. We never claim
            to predict hiring outcomes or guarantee ATS results.
          </p>
        </section>
      </main>
      <footer className="border-t border-[var(--border)] py-8 text-center text-sm text-[var(--text-muted)]">
        ResumeMatch — estimated alignment, actionable fixes.
      </footer>
    </>
  );
}

function Sparkle() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8L12 2z" />
    </svg>
  );
}
