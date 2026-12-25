import { describe, expect, it } from "vitest";
import { extractedDocumentSchema } from "../../src/document/extracted-document.ts";
import { parserSupportsMimeType } from "../../src/document/parser.ts";
import type { DocumentParser, ExtractedDocument, SourceDocument } from "../../src/document/index.ts";
import { docxMimeType, validSourceDocument } from "./fixtures.ts";

const mockParser: DocumentParser = {
  name: "mock-parser",
  version: "0.0.0",
  supportedMimeTypes: ["application/pdf", docxMimeType],
  supports(mimeType: string): boolean {
    return parserSupportsMimeType(this.supportedMimeTypes, mimeType);
  },
  async parse(document: SourceDocument): Promise<ExtractedDocument> {
    return {
      documentId: document.documentId,
      source: document,
      elements: [{ type: "paragraph", text: "Mock extracted paragraph." }],
      parser: { name: this.name, version: this.version },
      extractedAt: "2026-12-18T08:00:00.000Z",
      status: "success",
      warnings: [],
      errors: [],
    };
  },
};

describe("parser interface", () => {
  it("identifies supported media types without accepting parameters or lookalikes", () => {
    expect(mockParser.supportedMimeTypes).toEqual(["application/pdf", docxMimeType]);
    expect(mockParser.supports("application/pdf")).toBe(true);
    expect(mockParser.supports("Application/PDF")).toBe(true);
    expect(mockParser.supports(`  ${docxMimeType}  `)).toBe(true);
    expect(mockParser.supports("application/pdf;charset=binary")).toBe(false);
    expect(mockParser.supports("application/pdfx")).toBe(false);
    expect(mockParser.supports("text/plain")).toBe(false);
    expect(parserSupportsMimeType(mockParser.supportedMimeTypes, "TEXT/PLAIN")).toBe(false);
    expect(parserSupportsMimeType([" Application/PDF "], "application/pdf")).toBe(true);
  });

  it("parses asynchronously into the canonical extracted document", async () => {
    const pending = mockParser.parse(validSourceDocument);
    expect(pending).toBeInstanceOf(Promise);

    const extracted = await pending;
    expect(extractedDocumentSchema.parse(extracted)).toEqual(extracted);
    expect(extracted.parser).toEqual({ name: mockParser.name, version: mockParser.version });
    expect(extracted.source).toEqual(validSourceDocument);
    expect(extracted.elements).toEqual([{ type: "paragraph", text: "Mock extracted paragraph." }]);
  });
});

function assertParser(parser: DocumentParser): DocumentParser {
  return parser;
}

// Supported MIME types are part of the parser contract.
// @ts-expect-error A parser must declare the media types it supports.
assertParser({
  name: "incomplete",
  version: "0",
  supports: () => false,
  async parse() {
    throw new Error("not called");
  },
});
