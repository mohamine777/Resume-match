import { NextResponse } from "next/server";
import { requireUser, badRequest, serverError } from "@/lib/api-helpers";
import { analysisInputSchema } from "@/lib/validation";
import { generateAnalysis, GeminiError } from "@/lib/gemini/client";
import type { Database } from "@/lib/supabase/types";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return badRequest("Invalid JSON body");
  }

  const parsed = analysisInputSchema.safeParse(body);
  if (!parsed.success) {
    return badRequest("Invalid input", parsed.error.flatten());
  }
  const input = parsed.data;

  try {
    // ---- 1. Atomic credit consumption (prevents race/concurrent bypass)
    const { data: remaining, error: rpcErr } = await supabase.rpc("consume_analysis_credits");
    if (rpcErr) {
      console.error("consume_analysis_credits error:", rpcErr.message); // no PII
      return serverError("Could not verify plan usage. Try again.");
    }
    if (remaining === 0) {
      return NextResponse.json(
        { error: "monthly_limit_reached", message: "You have used all free analyses this month." },
        { status: 402 }
      );
    }

    // ---- 2. Ownership-checked resume fetch (RLS double-guards this)
    const { data: resumeRow, error: resErr } = await supabase
      .from("resumes")
      .select("id, user_id, extracted_text, file_name")
      .eq("id", input.resumeId)
      .single();
    const resume = resumeRow as {
      id: string;
      user_id: string;
      extracted_text: string;
      file_name: string;
    } | null;

    if (resErr || !resume) {
      return NextResponse.json({ error: "Resume not found" }, { status: 404 });
    }
    if (resume.user_id !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    if (!resume.extracted_text?.trim()) {
      return badRequest("Resume has no extractable text. Re-upload a text-based PDF.");
    }

    // ---- 3. Gemini analysis (server-side only)
    const analysis = await generateAnalysis(resume.extracted_text, input.jobDescription, {
      company: input.company,
      title: input.title,
    });

    // ---- 4. Persist (row is bound to the authenticated user; RLS enforces too)
    const row = {
      resume_id: resume.id,
      job_company: input.company || null,
      job_title: input.title || null,
      job_url: input.jobUrl || null,
      match_score: analysis.match_score,
      score_explanation: analysis.score_explanation,
      matching_skills: analysis.matching_skills,
      missing_skills: analysis.missing_skills,
      matched_keywords: analysis.matched_keywords,
      missing_keywords: analysis.missing_keywords,
      experience_alignment: analysis.experience_alignment,
      education_alignment: analysis.education_alignment ?? null,
      strengths: analysis.strengths,
      recommendations: analysis.recommendations,
      bullet_suggestions: analysis.bullet_suggestions,
      summary: analysis.summary,
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
    };

    const { data: savedRow, error: saveErr } = await supabase
      .from("job_analyses")
      .insert(row as never)
      .select("id, created_at")
      .single();
    const saved = savedRow as { id: string; created_at: string } | null;

    if (saveErr || !saved) {
      console.error("save analysis error:", saveErr?.message ?? "unknown");
      return serverError("Analysis generation succeeded, but saving failed. Try again.");
    }

    return NextResponse.json({
      analysisId: saved.id,
      createdAt: saved.created_at,
      remainingThisMonth: remaining,
      analysis,
    });
  } catch (err) {
    if (err instanceof GeminiError) {
      return NextResponse.json(
        { error: "ai_unavailable", message: err.message },
        { status: err.status >= 500 ? err.status : 502 }
      );
    }
    console.error("analysis route error:", err instanceof Error ? err.message : "unknown");
    return serverError();
  }
}

// Unused import type guard (kept for Database reference in future extension)
export type _DB = Database;
