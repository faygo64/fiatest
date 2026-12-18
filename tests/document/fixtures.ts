import type { SourceDocument } from "../../src/document/types.ts";

export const checksumSha256 = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

export const validSourceDocument = {
  documentId: "employment-agreement",
  filename: "Employment Agreement.pdf",
  mimeType: "application/pdf",
  sizeBytes: 120048,
  checksumSha256,
  sourceRef: "tests/fixtures/employment-agreement.pdf",
  discoveredAt: "2026-12-18T07:00:00.000Z",
} satisfies SourceDocument;

export const docxMimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
