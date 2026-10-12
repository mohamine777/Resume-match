import { requireUser, notFound, forbidden, serverError } from "@/lib/api-helpers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * DELETE /api/analysis/[id] — user deletes their own analysis record.
 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const { id } = await ctx.params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return notFound("Invalid id");

  const { data: existingRow, error: feErr } = await supabase
    .from("job_analyses")
    .select("id, user_id")
    .eq("id", id)
    .single();
  const existing = existingRow as { id: string; user_id: string } | null;

  if (feErr || !existing) return notFound("Analysis not found");
  if (existing.user_id !== userId) return forbidden();

  const { error } = await supabase.from("job_analyses").delete().eq("id", id);
  if (error) return serverError("Could not delete analysis");

  return NextResponse.json({ deleted: true });
}
