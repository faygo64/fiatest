import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { extractedDocumentSchema } from "../../src/document/extracted-document.ts";
import {
  LiteParsePdfParser,
  liteParsePdfConfig,
} from "../../src/document/liteparse-pdf-parser.ts";
import type { ExtractedDocument, SourceDocument } from "../../src/document/index.ts";
import { docxMimeType } from "./fixtures.ts";

const parser = new LiteParsePdfParser({
  now: () => new Date("2026-12-24T03:00:00.000Z"),
});

async function sourceFor(relativePath: string, overrides: Partial<SourceDocument> = {}): Promise<SourceDocument> {
  const bytes = await readFile(relativePath);
  return {
    documentId: "fixture-document",
    filename: relativePath.split("/").at(-1) ?? "fixture.pdf",
    mimeType: "application/pdf",
    sizeBytes: bytes.byteLength,
    checksumSha256: createHash("sha256").update(bytes).digest("hex"),
    sourceRef: relativePath,
    discoveredAt: "2026-12-24T02:00:00.000Z",
    ...overrides,
  };
}

function paragraphTexts(document: ExtractedDocument): string[] {
  return document.elements.flatMap((element) => {
    if (element.type === "paragraph" || element.type === "heading") {
      return [element.text];
    }
    return [];
  });
}

describe("LiteParse PDF parser", () => {
  it("declares the parser contract", () => {
    expect(parser.name).toBe("liteparse");
    expect(parser.version).toBe("2.26.0");
    expect(parser.supportedMimeTypes).toEqual(["application/pdf"]);
    expect(parser.supports("application/pdf")).toBe(true);
    expect(parser.supports("Application/PDF")).toBe(true);
    expect(parser.supports("application/pdf;charset=binary")).toBe(false);
    expect(parser.supports(docxMimeType)).toBe(false);
  });

  it("uses the verified LiteParse configuration", () => {
    const config = parser.resolvedConfig();
    expect(config.outputFormat).toBe(liteParsePdfConfig.outputFormat);
    expect(config.extractBlocks).toBe(true);
    expect(config.normalizePunctuation).toBe(false);
    expect(config.keepHeadersFooters).toBe(true);
    expect(config.keepClippedText).toBe(true);
    expect(config.ocrEnabled).toBe(true);
    expect(config.ocrBackend).toBe("tesseract");
    expect(config.ocrLanguage).toBe("eng");
    expect(config.continueOnPageError).toBe(true);
    expect(config.ocrFailureFatal).toBe(false);
    expect(config.quiet).toBe(true);
    expect(config.extractImages).toBe(false);
    expect(config.extractScreenshots).toBe(false);
    expect(config.emitWordBoxes).toBe(true);
  });

  it("rejects an unsupported media type without reading the source", async () => {
    const extracted = await parser.parse(
      await sourceFor("tests/fixtures/pdf/single-page.pdf", { mimeType: docxMimeType }),
    );

    expect(extractedDocumentSchema.parse(extracted).status).toBe("failed");
    expect(extracted.errors[0]?.code).toBe("unsupported_mime_type");
    expect(extracted.elements).toEqual([]);
  });

  it("extracts a single-page heading and paragraphs from text items", async () => {
    const extracted = await parser.parse(await sourceFor("tests/fixtures/pdf/single-page.pdf"));

    expect(extractedDocumentSchema.parse(extracted)).toEqual(extracted);
    expect(extracted.status).toBe("success");
    expect(extracted.parser).toEqual({ name: "liteparse", version: "2.26.0" });
    expect(extracted.elements[0]).toMatchObject({
      type: "page_boundary",
      sourceLocation: { pdfPageIndex: 0 },
    });
    expect(extracted.elements[1]).toMatchObject({
      type: "heading",
      text: "Employment Agreement",
    });
    expect(paragraphTexts(extracted)).toContain(
      "The employee started on 3 March 2024.\nNotice period is four weeks.",
    );
    expect(paragraphTexts(extracted).join("\n")).not.toContain(
      "The employee started on 3 March 2024. Notice period is four weeks.",
    );
  });

  it("preserves typographic punctuation", async () => {
    const extracted = await parser.parse(await sourceFor("tests/fixtures/pdf/punctuation.pdf"));
    expect(paragraphTexts(extracted)).toEqual(["He said “notice” and the period is 4–6 weeks."]);
  });

  it("numbers multi-page documents from zero and keeps page labels", async () => {
    const twoPage = await parser.parse(await sourceFor("tests/fixtures/pdf/two-page.pdf"));
    const labelled = await parser.parse(await sourceFor("tests/fixtures/pdf/page-labels.pdf"));

    const twoPageIndexes = twoPage.elements
      .filter((element) => element.type === "page_boundary")
      .map((element) => element.sourceLocation?.pdfPageIndex);
    expect(twoPageIndexes).toEqual([0, 1]);
    expect(paragraphTexts(twoPage)).toContain("Page two: the dismissal letter is dated 12 June 2025.");

    const labels = labelled.elements
      .filter((element) => element.type === "page_boundary")
      .map((element) => element.sourceLocation?.pdfPageLabel);
    expect(labels).toEqual(["i", "1"]);
    expect(
      labelled.elements
        .filter((element) => element.type === "page_boundary")
        .map((element) => element.sourceLocation?.pdfPageIndex),
    ).toEqual([0, 1]);
  });

  it("keeps running headers and footers", async () => {
    const extracted = await parser.parse(await sourceFor("tests/fixtures/pdf/headers.pdf"));
    const texts = paragraphTexts(extracted);
    expect(texts).toContain("CONFIDENTIAL - Matter 2024/118");
    expect(texts).toContain("Page 1 of 3");
    expect(texts).toContain("The employee started on 3 March 2024.");
  });

  it("extracts a table with cell offsets and default spans", async () => {
    const extracted = await parser.parse(await sourceFor("tests/fixtures/pdf/table.pdf"));
    const table = extracted.elements.find((element) => element.type === "table");
    expect(table?.type).toBe("table");
    if (table?.type !== "table") {
      return;
    }
    expect(table.sourceLocation?.pdfPageIndex).toBe(0);
    expect(table.sourceLocation?.characterOffsets).toBeUndefined();
    expect(table.rows.flatMap((row) => row.cells.map((cell) => cell.text))).toEqual([
      "Date",
      "Event",
      "1 March 2024",
      "Employment started",
    ]);
    expect(table.rows[0]?.cells[0]?.columnSpan).toBe(1);
    expect(table.rows[0]?.cells[0]?.sourceLocation?.characterOffsets).toEqual({ start: 0, end: 4 });
  });

  it("preserves a blank page without treating it as a failure", async () => {
    const blank = await parser.parse(await sourceFor("tests/fixtures/pdf/blank.pdf"));
    const mixed = await parser.parse(await sourceFor("tests/fixtures/pdf/text-then-blank.pdf"));

    expect(blank.status).toBe("success");
    expect(blank.warnings).toEqual([]);
    expect(blank.errors).toEqual([]);
    expect(blank.elements).toEqual([
      { type: "page_boundary", sourceLocation: { pdfPageIndex: 0 } },
    ]);

    expect(mixed.status).toBe("success");
    expect(mixed.warnings).toEqual([]);
    expect(
      mixed.elements.filter((element) => element.type === "page_boundary").map((element) => element.sourceLocation),
    ).toEqual([{ pdfPageIndex: 0 }, { pdfPageIndex: 1 }]);
  });

  it("repeats scanned OCR extraction with the same canonical text", async () => {
    const source = await sourceFor("tests/fixtures/pdf/scanned.pdf");
    const first = await parser.parse(source);
    const second = await parser.parse(source);
    expect(paragraphTexts(first)).toEqual(paragraphTexts(second));
    expect(first.warnings.map((warning) => warning.code)).toEqual(second.warnings.map((warning) => warning.code));
  }, 30_000);

  it("records OCR provenance on a scanned page", async () => {
    const extracted = await parser.parse(await sourceFor("tests/fixtures/pdf/scanned.pdf"));
    expect(extracted.status).toBe("success");
    expect(extracted.warnings.some((warning) => warning.code === "ocr_derived_text")).toBe(true);
    const textElements = extracted.elements.filter(
      (element) => element.type === "paragraph" || element.type === "heading",
    );
    expect(textElements.length).toBeGreaterThan(0);
    expect(
      textElements.every((element) => element.sourceLocation?.formatMetadata?.extractionSource === "ocr"),
    ).toBe(true);
    expect(paragraphTexts(extracted).join("\n")).toContain("Employment Agreement");
  }, 30_000);

  it("distinguishes native and OCR text on a mixed page", async () => {
    const extracted = await parser.parse(await sourceFor("tests/fixtures/pdf/mixed.pdf"));
    const sources = extracted.elements.flatMap((element) => {
      if (element.type === "paragraph" || element.type === "heading") {
        return [element.sourceLocation?.formatMetadata?.extractionSource];
      }
      return [];
    });

    expect(extracted.warnings.some((warning) => warning.code === "ocr_derived_text")).toBe(true);
    expect(sources).toContain("native");
    expect(sources).toContain("ocr");
    expect(paragraphTexts(extracted)).toContain("Native heading on mixed page.");
  }, 30_000);

  it("fails a corrupt PDF and an encrypted PDF with actionable errors", async () => {
    const corrupt = await parser.parse(await sourceFor("tests/fixtures/pdf/corrupt.pdf"));
    const encrypted = await parser.parse(await sourceFor("tests/fixtures/pdf/encrypted.pdf"));

    expect(corrupt.status).toBe("failed");
    expect(corrupt.errors[0]?.code).toBe("parse_failed");
    expect(encrypted.status).toBe("failed");
    expect(encrypted.errors[0]?.code).toBe("encrypted_document");
  });

  it("fails when the source checksum does not match", async () => {
    const extracted = await parser.parse(
      await sourceFor("tests/fixtures/pdf/single-page.pdf", {
        checksumSha256: "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
      }),
    );

    expect(extracted.status).toBe("failed");
    expect(extracted.errors[0]?.code).toBe("checksum_mismatch");
  });

  it("maps injected page errors onto partial or failed status", async () => {
    const partialParser = new LiteParsePdfParser({
      now: () => new Date("2026-12-24T03:00:00.000Z"),
      parseBytes: async () => ({
        totalPages: 2,
        pages: [
          {
            pageNum: 1,
            width: 612,
            height: 792,
            text: "Recovered",
            markdown: "",
            textItems: [{ text: "Recovered", x: 72, y: 72, width: 80, height: 12 }],
            blocks: [{ kind: "paragraph", textItemIndices: [0] }],
          },
        ],
        outline: [],
        pageErrors: [{ pageNum: 2, message: "Page 2 could not be extracted." }],
        text: "Recovered",
        images: [],
        screenshots: [],
        imageErrorCount: 0,
      }),
    });
    const failedParser = new LiteParsePdfParser({
      now: () => new Date("2026-12-24T03:00:00.000Z"),
      parseBytes: async () => ({
        totalPages: 1,
        pages: [],
        outline: [],
        pageErrors: [{ pageNum: 1, message: "Page 1 could not be extracted." }],
        text: "",
        images: [],
        screenshots: [],
        imageErrorCount: 0,
      }),
    });

    const source = await sourceFor("tests/fixtures/pdf/single-page.pdf");
    const partial = await partialParser.parse(source);
    const failed = await failedParser.parse(source);

    expect(partial.status).toBe("partial");
    expect(partial.errors[0]).toMatchObject({
      code: "page_unreadable",
      sourceLocation: { pdfPageIndex: 1 },
    });
    expect(failed.status).toBe("failed");
    expect(failed.errors[0]?.sourceLocation).toEqual({ pdfPageIndex: 0 });
  });

  it("rethrows unexpected programming errors from the parse seam", async () => {
    const brokenParser = new LiteParsePdfParser({
      parseBytes: async () => {
        throw new TypeError("mapper exploded");
      },
    });

    await expect(brokenParser.parse(await sourceFor("tests/fixtures/pdf/single-page.pdf"))).rejects.toThrow(
      TypeError,
    );
  });

  it("splits shared table items in the synthetic corpus without using reconstructed cell text", async () => {
    const review = await parser.parse(
      await sourceFor("tests/fixtures/synthetic-employment-corpus/DOC-002_performance_review.pdf"),
    );
    const plan = await parser.parse(
      await sourceFor("tests/fixtures/synthetic-employment-corpus/DOC-009_performance_improvement_plan.pdf"),
    );

    const reviewTable = review.elements.find((element) => element.type === "table");
    expect(reviewTable?.type).toBe("table");
    if (reviewTable?.type !== "table") {
      return;
    }
    const ratingCell = reviewTable.rows
      .flatMap((row) => row.cells)
      .find((cell) => cell.text === "Ratin\ng" || cell.text === "Ratin g" || cell.text === "Rating");
    expect(ratingCell?.text).toBe("Ratin\ng");
    expect(reviewTable.rows.flatMap((row) => row.cells.map((cell) => cell.text))).not.toContain("Ratin g");

    const planTable = plan.elements.find((element) => element.type === "table");
    expect(planTable?.type).toBe("table");
    if (planTable?.type !== "table") {
      return;
    }
    const headerRow = planTable.rows.find((row) => row.cells.some((cell) => cell.text === "Expectation"));
    expect(headerRow?.cells.map((cell) => cell.text)).toEqual(["#", "Expectation", "Measure"]);
    expect(extractedDocumentSchema.parse(review)).toEqual(review);
    expect(extractedDocumentSchema.parse(plan)).toEqual(plan);
  });
});
