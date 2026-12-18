import { describe, expect, it } from "vitest";
import { sourceDocumentSchema } from "../../src/document/source-document.ts";
import { checksumSha256, validSourceDocument } from "./fixtures.ts";

describe("source document metadata", () => {
  it("accepts an identified source document", () => {
    expect(sourceDocumentSchema.parse(validSourceDocument)).toEqual(validSourceDocument);
  });

  it("accepts a zero-byte file, a numeric offset, and a macron in the file name", () => {
    const document = {
      ...validSourceDocument,
      filename: "Pōwhiri notes.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: 0,
      discoveredAt: "2026-12-18T20:00:00+13:00",
    };

    expect(sourceDocumentSchema.parse(document)).toEqual(document);
  });

  it("rejects metadata that is missing a required field", () => {
    const { documentId: _documentId, ...withoutId } = validSourceDocument;
    expect(sourceDocumentSchema.safeParse(withoutId).success).toBe(false);
  });

  it.each([
    ["a document id with a space", { documentId: "employment agreement" }],
    ["a blank document id", { documentId: "" }],
    ["a path used as a file name", { filename: "matters/agreement.pdf" }],
    ["a blank file name", { filename: "  " }],
    ["an uppercase media type", { mimeType: "Application/PDF" }],
    ["a media type with a parameter", { mimeType: "application/pdf;charset=binary" }],
    ["an uppercase checksum", { checksumSha256: checksumSha256.toUpperCase() }],
    ["a short checksum", { checksumSha256: "abcd" }],
    ["a negative file size", { sizeBytes: -1 }],
    ["a fractional file size", { sizeBytes: 1.5 }],
    ["a blank source reference", { sourceRef: "   " }],
    ["a timestamp without a zone", { discoveredAt: "2026-12-18T07:00:00" }],
    ["an unknown field", { matterId: "matter-1" }],
  ])("rejects %s", (_label, overrides) => {
    expect(sourceDocumentSchema.safeParse({ ...validSourceDocument, ...overrides }).success).toBe(false);
  });
});
