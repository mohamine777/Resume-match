import { requireUser, notFound, forbidden, serverError } from "@/lib/api-helpers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * DELETE /api/resume/[id] — removes the storage object and the row.
 * Cascading FK removes related analyses. Ownership enforced twice.
 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound("Invalid id");

  const { data: resumeRow, error } = await supabase
    .from("resumes")
    .select("id, storage_path, user_id")
    .eq("id", id)
    .single();
  const resume = resumeRow as { id: string; storage_path: string; user_id: string } | null;

  if (error || !resume) return notFound("Resume not found");
  if (resume.user_id !== userId) return forbidden();

  const { error: delErr } = await supabase
    .from("resumes")
    .delete()
    .eq("id", id);

  if (delErr) return serverError("Could not delete resume row");

  const { error: stoErr } = await supabase.storage
    .from("resumes")
    .remove([resume.storage_path]);

  if (stoErr) console.error("storage delete error:", stoErr.message); // row already gone

  return NextResponse.json({ deleted: true });
}
