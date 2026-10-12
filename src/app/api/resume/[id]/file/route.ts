import { requireUser, notFound, forbidden, serverError } from "@/lib/api-helpers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * GET /api/resume/[id]/file — short-lived signed URL for a resume.
 * Ownership strictly enforced; documents never become public.
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound("Invalid id");

  const { data: resumeRow, error } = await supabase
    .from("resumes")
    .select("storage_path, user_id")
    .eq("id", id)
    .single();
  const resume = resumeRow as { storage_path: string; user_id: string } | null;

  if (error || !resume) return notFound("Resume not found");
  if (resume.user_id !== userId) return forbidden();

  const { data, error: signErr } = await supabase.storage
    .from("resumes")
    .createSignedUrl(resume.storage_path, 60); // 60s short-lived

  if (signErr || !data) return serverError("Could not sign URL");

  return NextResponse.json({ url: data.signedUrl, expiresIn: 60 });
}
