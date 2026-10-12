import { describe, it, expect } from "vitest";
import { looksLikePdf, analysisInputSchema } from "@/lib/validation";

describe("PDF magic-byte detection", () => {
  it("accepts a buffer starting with %PDF-", () => {
    const buf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37]);
    expect(looksLikePdf(buf)).toBe(true);
  });

  it("rejects plain text uploads renamed as PDFs", () => {
    const text = new TextEncoder().encode("my resume is not actually a pdf file content");
    expect(looksLikePdf(text)).toBe(false);
  });

  it("rejects empty buffers", () => {
    expect(looksLikePdf(new Uint8Array())).toBe(false);
  });

  it("rejects a 4-byte %PDF (no hyphen)", () => {
    const buf = new Uint8Array([0x25, 0x50, 0x44, 0x46]);
    expect(looksLikePdf(buf)).toBe(false);
  });
});

describe("analysis input schema", () => {
  const valid = {
    resumeId: "5d2c5a90-b5e6-4d54-8f3b-a2b5c4d6e7f8",
    jobDescription: "a".repeat(60),
  };

  it("accepts minimal valid input", () => {
    expect(analysisInputSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects non-UUID resume ids (path traversal on id fields)", () => {
    expect(analysisInputSchema.safeParse({ ...valid, resumeId: "abc" }).success).toBe(false);
    expect(
      analysisInputSchema.safeParse({ ...valid, resumeId: "../etc/passwd" }).success
    ).toBe(false);
  });

  it("rejects too-short job descriptions", () => {
    expect(analysisInputSchema.safeParse({ ...valid, jobDescription: "too short" }).success).toBe(false);
  });

  it("rejects oversized job descriptions", () => {
    expect(
      analysisInputSchema.safeParse({ ...valid, jobDescription: "x".repeat(20001) }).success
    ).toBe(false);
  });

  it("rejects invalid url for jobUrl", () => {
    expect(analysisInputSchema.safeParse({ ...valid, jobUrl: "not-a-url" }).success).toBe(false);
  });

  it("accepts empty-string jobUrl (explicitly cleared)", () => {
    expect(analysisInputSchema.safeParse({ ...valid, jobUrl: "" }).success).toBe(true);
  });
});
