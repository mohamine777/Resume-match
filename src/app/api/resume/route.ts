import { NextResponse } from "next/server";
import { requireUser, badRequest, serverError } from "@/lib/api-helpers";
import { MAX_RESUME_BYTES, looksLikePdf } from "@/lib/validation";
import { extractPdfText } from "@/lib/pdf";

export const runtime = "nodejs";
export const maxDuration = 30;

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth.ok) return auth.res;
  const { supabase, userId } = auth;

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return badRequest("Expected multipart/form-data upload");
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return badRequest("Missing 'file' field");
  }

  // --- Server-side validation (never trust client MIME/filename) ---
  if (file.size === 0) return badRequest("File is empty");
  if (file.size > MAX_RESUME_BYTES) {
    return badRequest(`File exceeds the ${Math.round(MAX_RESUME_BYTES / 1024 / 1024)} MB limit`);
  }

  const buf = new Uint8Array(await file.arrayBuffer());
  if (!looksLikePdf(buf)) {
    return badRequest("Only valid PDF files are accepted");
  }

  // --- Extract text server-side; reject scanned/unreadable PDFs gracefully ---
  let text: string;
  try {
    text = await extractPdfText(buf);
  } catch {
    return badRequest(
      "Could not read text from this PDF. It may be corrupted, password-protected, or a scanned image."
    );
  }
  if (text.trim().length < 100) {
    return badRequest(
      "Could not extract readable text from this PDF. It appears to be a scanned image without a text layer."
    );
  }

  // --- Private bucket upload: <user_id>/<uuid>.pdf — file never public ---
  const storagePath = `${userId}/${crypto.randomUUID()}.pdf`;
  const { error: upErr } = await supabase.storage
    .from("resumes")
    .upload(storagePath, buf, {
      contentType: "application/pdf",
      upsert: false,
    });

  if (upErr) {
    console.error("storage upload error:", upErr.message);
    return serverError("Upload to storage failed");
  }

  // --- Save metadata row
  const { data: savedRow, error: dbErr } = await supabase
    .from("resumes")
    .insert({
        user_id: userId,
        file_name: file.name.slice(0, 255),
        file_size: file.size,
        mime_type: "application/pdf",
        storage_path: storagePath,
        extracted_text: text, // retained as product requirement for analysis re-runs
      } as never)
      .select("id, file_name, created_at")
      .single();
    const saved = savedRow as { id: string; file_name: string; created_at: string } | null;

  if (dbErr || !saved) {
    // Clean up orphaned object
    await supabase.storage.from("resumes").remove([storagePath]);
    console.error("resume db insert error:", dbErr?.message ?? "unknown");
    return serverError("Could not save resume metadata");
  }

  return NextResponse.json({ resumeId: saved.id, fileName: saved.file_name });
}
