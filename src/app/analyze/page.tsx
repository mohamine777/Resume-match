"use client";
export const dynamic = "force-dynamic";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, Button, Input, Label, Textarea, Spinner, Select, ErrorBanner } from "@/components/ui";
import { fetchUsage, type UsageInfo } from "@/lib/usage";
import { createClient } from "@/lib/supabase/client";
import { FileUp, Sparkles, ClipboardList } from "lucide-react";

interface ResumeOption { id: string; file_name: string; created_at: string }

export default function AnalyzePage() {
  const router = useRouter();
  const [resumes, setResumes] = useState<ResumeOption[]>([]);
  const [resumeId, setResumeId] = useState<string>("");
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const [jobDescription, setJobDescription] = useState("");
  const [company, setCompany] = useState("");
  const [title, setTitle] = useState("");
  const [jobUrl, setJobUrl] = useState("");

  const [analysisBusy, setAnalysisBusy] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("resumes")
      .select("id, file_name, created_at")
      .order("created_at", { ascending: false })
      .then(({ data }: { data: ResumeOption[] | null }) => {
        if (data) {
          setResumes(data);
          if (data.length > 0) setResumeId(data[0].id);
        }
      });
    fetchUsage().then(setUsage).catch(() => null);
  }, []);

  async function uploadFile(file: File) {
    setUploadBusy(true);
    setUploadError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/resume", { method: "POST", body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Upload failed");
      // refresh list (unchanged data flow)
      const supabase = createClient();
      const { data } = await supabase
        .from("resumes")
        .select("id, file_name, created_at")
        .order("created_at", { ascending: false });
      if (data) {
        setResumes(data as ResumeOption[]);
        setResumeId((data as ResumeOption[])[0].id);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploadBusy(false);
    }
  }

  // Same handler shape as before for the hidden input.
  async function onUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await uploadFile(file);
    e.target.value = "";
  }

  // Drag & drop UX (routes to the same /api/resume endpoint).
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void uploadFile(file);
  }

  async function onAnalyze() {
    setAnalysisBusy(true);
    setAnalysisError(null);
    try {
      const res = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resumeId, jobDescription, company, title, jobUrl }),
      });
      const json = await res.json();
      if (res.status === 402) {
        router.push("/pricing?limit=1");
        return;
      }
      if (!res.ok) throw new Error(json.message ?? json.error ?? "Analysis failed");
      router.push(`/analysis/${json.analysisId}`);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setAnalysisBusy(false);
    }
  }

  const maxChars = 20000;
  const disableAnalyze = !resumeId || jobDescription.trim().length < 50 || jobDescription.length > maxChars || analysisBusy;

  return (
    <main className="mx-auto max-w-content px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">
          New analysis
        </h1>
        {usage && (
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            {usage.remaining} of {usage.limit} analyses remaining this month.
          </p>
        )}
      </div>

      {analysisBusy ? (
        /* Skeleton loaders while the server analyzes (unchanged logic) */
        <div className="grid gap-6" aria-busy="true" aria-live="polite">
          <Card>
            <SkeletonLine className="h-6 w-1/3" />
            <SkeletonLine className="mt-4 h-32 w-full" />
          </Card>
          <Card>
            <SkeletonLine className="h-6 w-1/4" />
            <SkeletonLine className="mt-4 h-24 w-full" />
          </Card>
          <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
            <Spinner className="text-[var(--primary)]" />
            Analyzing your resume against the job description…
          </div>
        </div>
      ) : (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* 1. Upload resume */}
            <Card className="flex flex-col">
              <div className="flex items-center gap-2">
                <FileUp size={20} className="text-[var(--primary)]" aria-hidden="true" />
                <h2 className="font-semibold text-[var(--text)]">1. Resume (PDF)</h2>
              </div>
              <label
                className={`mt-4 flex flex-1 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragActive
                    ? "border-[var(--primary)] bg-[var(--primary-soft)]"
                    : "border-[var(--border-strong)] hover:border-[var(--primary)]"
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={onDrop}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={onUpload}
                  disabled={uploadBusy}
                  aria-label="Upload resume PDF"
                />
                {uploadBusy ? (
                  <Spinner className="text-[var(--primary)]" />
                ) : (
                  <>
                    <FileUp size={32} className="text-[var(--text-muted)]" aria-hidden="true" />
                    <span className="mt-3 text-sm font-medium text-[var(--text)]">
                      Drag &amp; drop a PDF, or click to browse
                    </span>
                    <span className="mt-1 text-xs text-[var(--text-muted)]">
                      PDF only · Max 5 MB · parsed on our server, never exposed publicly
                    </span>
                  </>
                )}
              </label>
              {uploadError && (
                <div className="mt-3">
                  <ErrorBanner>{uploadError}</ErrorBanner>
                </div>
              )}

              {resumes.length > 0 && (
                <div className="mt-4">
                  <Label htmlFor="resumeId">Use a saved resume</Label>
                  <Select
                    id="resumeId"
                    value={resumeId}
                    onChange={(e) => setResumeId(e.target.value)}
                  >
                    {resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.file_name} — {new Date(r.created_at).toLocaleDateString()}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </Card>

            {/* 2. Job description */}
            <Card className="flex flex-col">
              <div className="flex items-center gap-2">
                <ClipboardList size={20} className="text-[var(--primary)]" aria-hidden="true" />
                <h2 className="font-semibold text-[var(--text)]">2. Job description</h2>
              </div>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <Label htmlFor="title">Role title</Label>
                  <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Senior Frontend Engineer" />
                </div>
                <div>
                  <Label htmlFor="company">Company</Label>
                  <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Acme Inc." />
                </div>
                <div>
                  <Label htmlFor="jobUrl">Job URL (optional)</Label>
                  <Input id="jobUrl" type="url" value={jobUrl} onChange={(e) => setJobUrl(e.target.value)} placeholder="https://..." />
                </div>
              </div>
              <div className="mt-4 flex flex-1 flex-col">
                <Label htmlFor="jd">Paste the full job description</Label>
                <Textarea
                  id="jd"
                  rows={8}
                  required
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value.slice(0, maxChars))}
                  placeholder="Paste the complete job posting here (min 50 characters)…"
                  className="flex-1"
                  aria-describedby="jd-counter"
                />
                <p
                  id="jd-counter"
                  className={`mt-1 text-right text-xs ${
                    jobDescription.length > maxChars ? "text-[var(--danger)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  {jobDescription.length} / {maxChars}
                </p>
              </div>
            </Card>
          </div>

          {analysisError && (
            <div className="mt-4">
              <ErrorBanner>{analysisError}</ErrorBanner>
            </div>
          )}

          <div className="mt-6 flex flex-col items-center justify-center">
            <Button
              onClick={onAnalyze}
              disabled={disableAnalyze}
              className="w-full max-w-sm px-8 py-3 text-base sm:w-auto"
            >
              {analysisBusy ? (
                <>
                  <Spinner className="mr-2" /> Analyzing…
                </>
              ) : (
                <>
                  <Sparkles size={18} aria-hidden="true" /> Analyze match
                </>
              )}
            </Button>
            <p className="mt-4 max-w-md text-center text-xs text-[var(--text-muted)]">
              Estimated alignment between documents — not an ATS certification. Resume content is
              sent to Google Gemini for analysis, processed server-side.
            </p>
          </div>
        </>
      )}
    </main>
  );
}

function SkeletonLine({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden="true" />;
}
