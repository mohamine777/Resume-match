import "server-only";
import { buildUserPrompt, SYSTEM_INSTRUCTIONS } from "./prompt";
import { analysisOutputSchema, type AnalysisOutput } from "./schema";

const GEMINI_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/models";
const DEFAULT_MODEL = "gemini-2.5-flash";
const TIMEOUT_MS = 60_000;
const MAX_RETRIES = 2;

export class GeminiError extends Error {
  constructor(
    message: string,
    public status: number = 500,
    public cause?: unknown
  ) {
    super(message);
    this.name = "GeminiError";
  }
}

function getModel(): string {
  return process.env.GEMINI_MODEL?.trim() || DEFAULT_MODEL;
}

function getApiKey(): string {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new GeminiError(
      "GEMINI_API_KEY is not configured. Add it to your environment.",
      503
    );
  }
  return key;
}

export async function generateAnalysis(
  resumeText: string,
  jobDescription: string,
  meta: { company?: string; title?: string }
): Promise<AnalysisOutput> {
  const apiKey = getApiKey();
  const model = getModel();
  const body = JSON.stringify({
    system_instruction: { parts: [{ text: SYSTEM_INSTRUCTIONS }] },
    contents: [
      {
        role: "user",
        parts: [{ text: buildUserPrompt(resumeText, jobDescription, meta) }],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json", // structured output
      temperature: 0.3,
      maxOutputTokens: 4096,
    },
  });

  let lastError: GeminiError | null = null;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const res = await fetch(`${GEMINI_ENDPOINT}/${model}:generateContent`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body,
        signal: controller.signal,
      });

      if (res.status === 429 || res.status >= 500) {
        lastError = new GeminiError(
          `Gemini transient error (HTTP ${res.status}), attempt ${attempt + 1}`,
          503
        );
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 800 * Math.pow(2, attempt)));
          continue;
        }
        throw lastError;
      }

      if (!res.ok) {
        const errBody = await res.text().catch(() => "");
        throw new GeminiError(
          `Gemini request failed: HTTP ${res.status}${errBody ? ` — ${errBody.slice(0, 300)}` : ""}`,
          res.status === 401 || res.status === 403 ? 503 : 502
        );
      }

      const json = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text = json.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";

      if (!text) {
        throw new GeminiError("Gemini returned an empty response", 502);
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        // Some models wrap JSON in markdown fences even with responseMimeType — strip and retry once.
        const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```$/i, "").trim();
        try {
          parsed = JSON.parse(cleaned);
        } catch {
          throw new GeminiError("Gemini returned malformed JSON", 502);
        }
      }

      const result = analysisOutputSchema.safeParse(parsed);
      if (!result.success) {
        throw new GeminiError(
          `Gemini response failed schema validation: ${result.error.issues
            .slice(0, 3)
            .map((i) => `${i.path.join(".")}: ${i.message}`)
            .join("; ")}`,
          502
        );
      }

      return result.data;
    } catch (err) {
      if (err instanceof GeminiError) throw err;
      if (err instanceof Error && err.name === "AbortError") {
        throw new GeminiError("Gemini request timed out", 504);
      }
      throw new GeminiError("Gemini request failed", 502, err);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError ?? new GeminiError("Gemini request failed after retries", 503);
}
