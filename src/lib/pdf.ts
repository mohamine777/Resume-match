import { extractText, getDocumentProxy } from "unpdf";

/**
 * Extract text from a PDF buffer using unpdf (works in Node/Next server
 * runtimes without native binaries).
 */
export async function extractPdfText(buf: Uint8Array): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(buf)); // copy defensively
  const { text } = await extractText(pdf, { mergePages: true });
  const combined = Array.isArray(text) ? text.join("\n\n") : text;
  return combined.replace(/\u0000/g, "").trim();
}
