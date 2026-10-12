"use client";

import { useEffect, useState } from "react";
import { Card, Button, Input, Label, Badge, Skeleton } from "@/components/ui";
export const dynamic = "force-dynamic";

import { createClient } from "@/lib/supabase/client";
import { fetchUsage, type UsageInfo } from "@/lib/usage";
import { FileText, Trash2, ArrowRight, ShieldCheck } from "lucide-react";

interface ResumeRow { id: string; file_name: string; file_size: number; created_at: string }

export default function SettingsPage() {
  const supabase = createClient();
  const [profile, setProfile] = useState<{ full_name: string; email: string } | null>(null);
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [usage, setUsage] = useState<UsageInfo | null>(null);
  const [busy, setBusy] = useState(true);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [pwMsg, setPwMsg] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    (async () => {
      const prof = (await supabase
        .from("profiles")
        .select("full_name, email")
        .single()) as unknown as { data: { full_name: string; email: string } | null };
      const res = (await supabase
        .from("resumes")
        .select("id, file_name, file_size, created_at")
        .order("created_at", { ascending: false })) as unknown as { data: ResumeRow[] | null };
      const u = await fetchUsage().catch(() => null);
      if (prof.data) {
        setProfile(prof.data);
        setFullName(prof.data.full_name ?? "");
      }
      if (res.data) setResumes(res.data);
      if (u) setUsage(u);
      setBusy(false);
    })();
  }, [supabase]);

  async function onSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    const { error } = await supabase
      .from("profiles")
      .update({ full_name: fullName } as never)
      .eq("id", (await supabase.auth.getUser()).data.user!.id);
    setSavedMsg(error ? "Could not save profile." : "Profile updated ✓");
  }

  async function onChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setPwMsg(error ? error.message : "Password updated ✓");
    setNewPassword("");
  }

  async function onDeleteResume(resumeId: string) {
    if (!confirm("Delete this resume and its stored file?")) return;
    await fetch(`/api/resume/${resumeId}`, { method: "DELETE" });
    setResumes((prev) => prev.filter((r) => r.id !== resumeId));
  }

  if (busy) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6" aria-busy="true">
        <Skeleton className="h-8 w-40" />
        <div className="mt-6 space-y-6">
          <Skeleton className="h-48" />
          <Skeleton className="h-40" />
          <Skeleton className="h-32" />
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)] sm:text-3xl">Settings</h1>

      <Card>
        <h2 className="font-semibold text-[var(--text)]">Profile</h2>
        <form onSubmit={onSaveProfile} className="mt-4 space-y-4">
          <div>
            <Label htmlFor="fn">Full name</Label>
            <Input id="fn" value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="em">Email</Label>
            <Input id="em" value={profile?.email ?? ""} disabled className="bg-[var(--surface-muted)]" />
          </div>
          {savedMsg && <p role="status" className="text-sm text-[var(--accent)]">{savedMsg}</p>}
          <Button type="submit">Save profile</Button>
        </form>
      </Card>

      <Card>
        <h2 className="font-semibold text-[var(--text)]">Change password</h2>
        <form onSubmit={onChangePassword} className="mt-4 space-y-4">
          <div>
            <Label htmlFor="pw">New password</Label>
            <Input
              id="pw"
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </div>
          {pwMsg && <p role="status" className="text-sm text-[var(--accent)]">{pwMsg}</p>}
          <Button type="submit" variant="outline">Update password</Button>
        </form>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[var(--text)]">Plan</h2>
          {usage && <Badge tone={usage.tier === "pro" ? "blue" : "slate"}>{usage.tier}</Badge>}
        </div>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {usage
            ? `${usage.used} / ${usage.limit} analyses used this month.`
            : "Usage data unavailable."}
        </p>
        <a
          href="/pricing"
          className="focus-ring mt-3 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline"
        >
          View plans <ArrowRight size={14} aria-hidden="true" />
        </a>
      </Card>

      <Card>
        <h2 className="font-semibold text-[var(--text)]">Saved resumes &amp; privacy</h2>
        <p className="mt-1 flex items-start gap-2 text-xs text-[var(--text-secondary)]">
          <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          Resumes are stored in a private bucket and served only via short-lived signed URLs you request.
          Deleting a resume also deletes its analyses.
        </p>
        {resumes.length === 0 ? (
          <p className="mt-3 text-sm text-[var(--text-muted)]">No saved resumes.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {resumes.map((r) => (
              <li
                key={r.id}
                className="flex items-center justify-between rounded-[8px] border border-[var(--border)] p-3 text-sm"
              >
                <a
                  href={`/api/resume/${r.id}/file`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="focus-ring inline-flex items-center gap-2 text-[var(--primary)] hover:underline"
                >
                  <FileText size={14} aria-hidden="true" />
                  {r.file_name}
                </a>
                <span className="flex items-center gap-3">
                  <span className="text-xs text-[var(--text-muted)]">
                    {(r.file_size / 1024).toFixed(0)} KB · {new Date(r.created_at).toLocaleDateString()}
                  </span>
                  <button
                    onClick={() => onDeleteResume(r.id)}
                    aria-label={`Delete ${r.file_name}`}
                    className="focus-ring rounded-[8px] p-1.5 text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </main>
  );
}
