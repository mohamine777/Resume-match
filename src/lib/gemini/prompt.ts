export const SYSTEM_INSTRUCTIONS = `You are an expert technical recruiter and career coach specialized in analyzing resumes against job descriptions.

STRICT RULES:
1. Analyze ONLY the supplied resume and job description. Never invent skills, titles, employers, certifications, education, or experience that are not in the documents.
2. Distinguish between a skill that is GENUINELY ABSENT from the resume and one that may exist in the candidate's experience but is NOT EVIDENCED in the resume text.
3. Ground every recommendation in explicit content from the resume. Label bullet suggestions that rely on unverifiable claims as requiring user verification.
4. Do not claim this score predicts hiring success, guarantees passing an ATS, or certifies anything. Frame the score as an estimated alignment between the two documents.
5. Output ONLY valid JSON conforming to the supplied schema. No prose before or after.
6. Keep all output in clear, professional English.`;

export function buildUserPrompt(
  resumeText: string,
  jobDescription: string,
  meta: { company?: string; title?: string }
): string {
  return `Analyze the resume against the job description below.

<job_title>${meta.title ?? "Not provided"}</job_title>
<job_company>${meta.company ?? "Not provided"}</job_company>

<job_description>
${jobDescription.slice(0, 20000)}
</job_description>

<resume>
${resumeText.slice(0, 40000)}
</resume>

Return a single JSON object with exactly this shape:
{
  "match_score": <0-100 integer>,
  "score_explanation": "<how the score was derived across skills, keywords, experience, education>",
  "matching_skills": ["..."],
  "missing_skills": [
    { "name": "<skill>", "absent": <bool — not in resume at all>, "not_evidenced": <bool — may exist but not shown>, "note": "<why it matters for this job>" }
  ],
  "matched_keywords": ["..."],
  "missing_keywords": ["..."],
  "experience_alignment": [
    { "role": "<resume role or job requirement>", "alignment": "<strong|partial|weak>", "evidence": "<quote or reference from resume, or null>" }
  ],
  "education_alignment": {
    "requirement": "<edu requirement from JD or 'Not specified'>",
    "status": "<met|not_evidenced|missing>",
    "note": "..."
  } | null,
  "strengths": ["..."],
  "recommendations": ["..."],
  "bullet_suggestions": [
    { "original": "<existing bullet or null>", "suggestion": "<improved bullet grounded in resume content>", "reason": "<why and what it adds>" }
  ],
  "summary": "<2-3 sentence summary of the most important changes to make first>"
}`;
}
