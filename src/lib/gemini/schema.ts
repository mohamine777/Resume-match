import { z } from "zod";

export const missingSkillSchema = z.object({
  name: z.string().min(1).max(100),
  absent: z.boolean(),
  not_evidenced: z.boolean(),
  note: z.string().max(500).optional(),
});

export const experienceAlignmentSchema = z.object({
  role: z.string().min(1).max(200),
  alignment: z.enum(["strong", "partial", "weak"]),
  evidence: z.string().max(500).nullable().optional(),
});

export const educationAlignmentSchema = z.object({
  requirement: z.string().min(1).max(300),
  status: z.enum(["met", "not_evidenced", "missing"]),
  note: z.string().max(500).optional(),
});

export const bulletSuggestionSchema = z.object({
  original: z.string().max(500).nullable().optional(),
  suggestion: z.string().min(1).max(500),
  reason: z.string().min(1).max(500),
});

export const analysisOutputSchema = z.object({
  match_score: z.number().int().min(0).max(100),
  score_explanation: z.string().min(1).max(2000),
  matching_skills: z.array(z.string().min(1).max(100)).max(50),
  missing_skills: z.array(missingSkillSchema).max(30),
  matched_keywords: z.array(z.string().min(1).max(100)).max(50),
  missing_keywords: z.array(z.string().min(1).max(100)).max(50),
  experience_alignment: z.array(experienceAlignmentSchema).max(15),
  education_alignment: educationAlignmentSchema.nullable().optional(),
  strengths: z.array(z.string().min(1).max(500)).max(15),
  recommendations: z.array(z.string().min(1).max(500)).max(15),
  bullet_suggestions: z.array(bulletSuggestionSchema).max(10),
  summary: z.string().min(1).max(1000),
});

export type AnalysisOutput = z.infer<typeof analysisOutputSchema>;
