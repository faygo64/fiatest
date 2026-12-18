import { describe, expect, it } from "vitest";
import { extractedDocumentSchema } from "../../src/document/extracted-document.ts";
import { validSourceDocument } from "./fixtures.ts";

const warning = {
  code: "repeated_header",
  message: "The running header was not emitted as body text.",
};

const error = {
  code: "page_unreadable",
  message: "Page 3 had no extractable text.",
  sourceLocation: { pdfPageIndex: 2 },
};

function extraction(overrides: Record<string, unknown> = {}) {
  return {
    documentId: validSourceDocument.documentId,
    source: validSourceDocument,
    elements: [
      { type: "page_boundary", sourceLocation: { pdfPageIndex: 0 } },
      { type: "heading", level: 1, text: "Employment agreement" },
      { type: "paragraph", text: "The employment started on 1 March 2024." },
      {
        type: "table",
        rows: [
          {
            cells: [
              { text: "Pay", columnSpan: 1, rowSpan: 1 },
              { text: "4,200", columnSpan: 1, rowSpan: 1 },
            ],
          },
        ],
      },
    ],
    parser: { name: "mock-parser", version: "0.0.0" },
    extractedAt: "2026-12-18T08:00:00.000Z",
    status: "success",
    warnings: [],
    errors: [],
    ...overrides,
  };
}

describe("extracted documents", () => {
  it("accepts a successful extraction and preserves element order", () => {
    const document = extraction();
    const parsed = extractedDocumentSchema.parse(document);

    expect(parsed).toEqual(document);
    expect(parsed.elements.map((element) => element.type)).toEqual([
      "page_boundary",
      "heading",
      "paragraph",
      "table",
    ]);
  });

  it("accepts a success that discloses a warning", () => {
    const document = extraction({ warnings: [warning] });
    expect(extractedDocumentSchema.parse(document).status).toBe("success");
  });

  it("accepts a partial extraction that explains the gap", () => {
    const document = extraction({
      status: "partial",
      warnings: [warning],
      elements: [{ type: "paragraph", text: "Recovered opening paragraph." }],
    });

    expect(extractedDocumentSchema.parse(document).status).toBe("partial");
  });

  it("accepts a partial extraction whose gap is an error", () => {
    const document = extraction({ status: "partial", errors: [error] });
    expect(extractedDocumentSchema.parse(document).errors).toEqual([error]);
  });

  it("accepts a failed extraction that still carries recovered elements", () => {
    const document = extraction({
      status: "failed",
      errors: [error],
      warnings: [warning],
    });

    expect(extractedDocumentSchema.parse(document).elements).toHaveLength(4);
  });

  it("accepts an extraction message with no source location", () => {
    const document = extraction({
      status: "failed",
      errors: [{ code: "unsupported_mime_type", message: "No parser accepted the media type." }],
      elements: [],
    });

    expect(extractedDocumentSchema.parse(document).errors[0]?.sourceLocation).toBeUndefined();
  });

  it("rejects a success that includes an error", () => {
    const result = extractedDocumentSchema.safeParse(extraction({ errors: [error] }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes("cannot include errors"))).toBe(true);
    }
  });

  it("rejects a partial extraction that does not explain the gap", () => {
    const result = extractedDocumentSchema.safeParse(extraction({ status: "partial" }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes("warning or an error"))).toBe(true);
    }
  });

  it("rejects a failed extraction that has no error", () => {
    const result = extractedDocumentSchema.safeParse(extraction({ status: "failed", warnings: [warning] }));
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes("must include an error"))).toBe(true);
    }
  });

  it("rejects the product READY status, a mismatched document id, and an unknown field", () => {
    expect(extractedDocumentSchema.safeParse(extraction({ status: "READY" })).success).toBe(false);
    expect(
      extractedDocumentSchema.safeParse(extraction({ documentId: "other-document" })).success,
    ).toBe(false);
    expect(extractedDocumentSchema.safeParse(extraction({ chunkId: "chunk-1" })).success).toBe(false);
  });
});
