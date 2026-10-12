import { requireUser } from "@/lib/api-helpers";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

/** GET /api/usage — remaining monthly count for the dashboard badge. */
export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  const startOfMonth = new Date();
  startOfMonth.setUTCDate(1);
  startOfMonth.setUTCHours(0, 0, 0, 0);

  const [{ count }, { data: profileRow }] = await Promise.all([
    supabase
      .from("usage_records")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("created_at", startOfMonth.toISOString()),
    supabase.from("profiles").select("plan").eq("id", userId).single(),
  ]);
  const profile = profileRow as { plan: "free" | "pro" } | null;

  let limit = 3;
  const tier = profile?.plan ?? "free";
  if (tier === "pro") limit = 50;
  const { data: planRowRaw } = await supabase
    .from("plans")
    .select("monthly_analysis_limit")
    .eq("tier", tier)
    .single();
  const planRow = planRowRaw as { monthly_analysis_limit: number } | null;
  if (planRow) limit = planRow.monthly_analysis_limit;

  return NextResponse.json({
    used: count ?? 0,
    limit,
    remaining: Math.max(0, limit - (count ?? 0)),
    tier,
  });
}
