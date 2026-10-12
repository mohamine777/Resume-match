import { z } from "zod";

export const MAX_RESUME_MB = Number(process.env.MAX_RESUME_MB ?? 5);
export const MAX_RESUME_BYTES = MAX_RESUME_MB * 1024 * 1024;
export const MAX_JOB_DESCRIPTION_CHARS = Number(process.env.MAX_JOB_DESCRIPTION_CHARS ?? 20000);

// PDF magic bytes: "%PDF-" (0x25 0x50 0x44 0x46 0x2D)
export function looksLikePdf(buf: Uint8Array): boolean {
  return (
    buf.length >= 5 &&
    buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d
  );
}

export const analysisInputSchema = z.object({
  resumeId: z.string().uuid(),
  jobDescription: z.string().min(50, "Job description looks too short").max(MAX_JOB_DESCRIPTION_CHARS),
  company: z.string().max(200).optional(),
  title: z.string().max(200).optional(),
  jobUrl: z.string().url().max(2000).optional().or(z.literal("")),
});

export type AnalysisInput = z.infer<typeof analysisInputSchema>;
