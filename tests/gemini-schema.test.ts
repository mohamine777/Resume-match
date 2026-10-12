import { describe, it, expect } from "vitest";
import { analysisOutputSchema } from "@/lib/gemini/schema";

const valid = {
  match_score: 72,
  score_explanation: "Weighted across skills (60%), keywords (25%), experience (15%).",
  matching_skills: ["React", "TypeScript"],
  missing_skills: [
    { name: "GraphQL", absent: true, not_evidenced: false },
    { name: "Redis", absent: false, not_evidenced: true, note: "May exist in experience" },
  ],
  matched_keywords: ["agile", "microservices"],
  missing_keywords: ["kubernetes"],
  experience_alignment: [{ role: "Frontend Engineer", alignment: "strong", evidence: "5 yrs at Acme" }],
  education_alignment: { requirement: "BS in CS or equivalent", status: "met", note: "" },
  strengths: ["Solid CI/CD background"],
  recommendations: ["Move TypeScript projects above the fold."],
  bullet_suggestions: [{ original: "Built dashboards", suggestion: "Built dashboards used by 4k users", reason: "Adds quantified impact" }],
  summary: "Add metrics to your top 3 bullets first.",
};

describe("gemini output schema", () => {
  it("accepts a fully valid analysis payload", () => {
    expect(analysisOutputSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects scores outside 0-100", () => {
    expect(analysisOutputSchema.safeParse({ ...valid, match_score: 101 }).success).toBe(false);
    expect(analysisOutputSchema.safeParse({ ...valid, match_score: -1 }).success).toBe(false);
    expect(analysisOutputSchema.safeParse({ ...valid, match_score: 3.5 }).success).toBe(false);
  });

  it("rejects when required fields are missing", () => {
    const { summary: _summary, ...broken } = valid;
    expect(analysisOutputSchema.safeParse(broken).success).toBe(false);
  });

  it("rejects invalid alignment enum values", () => {
    const broken = {
      ...valid,
      experience_alignment: [{ role: "x", alignment: "amazing" }],
    };
    expect(analysisOutputSchema.safeParse(broken).success).toBe(false);
  });

  it("rejects non-string skills arrays", () => {
    expect(analysisOutputSchema.safeParse({ ...valid, matching_skills: [1, 2] }).success).toBe(false);
  });

  it("rejects bullet suggestions missing the reason", () => {
    const broken = { ...valid, bullet_suggestions: [{ original: null, suggestion: "x" }] };
    expect(analysisOutputSchema.safeParse(broken).success).toBe(false);
  });

  it("truncates overly long strings by rejecting them", () => {
    expect(
      analysisOutputSchema.safeParse({ ...valid, summary: "x".repeat(1001) }).success
    ).toBe(false);
  });
});
