import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";
import { documentElementSchema } from "../../src/document/document-element.ts";
import { extractedDocumentSchema } from "../../src/document/extracted-document.ts";
import {
  joinTextItems,
  mapLiteParsePage,
  mapPageError,
  pdfPageIndexFromLiteParse,
  type MapPage,
  type MapPageError,
  type MapTextItem,
} from "../../src/document/liteparse-map.ts";
import { validSourceDocument } from "./fixtures.ts";

function item(text: string, box: Partial<MapTextItem> = {}): MapTextItem {
  return {
    text,
    x: box.x ?? 72,
    y: box.y ?? 100,
    width: box.width ?? 80,
    height: box.height ?? 12,
    ...(box.confidence === undefined ? {} : { confidence: box.confidence }),
  };
}

describe("LiteParse page numbering", () => {
  it("converts 1-based LiteParse pages to zero-based pdfPageIndex", () => {
    expect(pdfPageIndexFromLiteParse(1)).toBe(0);
    expect(pdfPageIndexFromLiteParse(2)).toBe(1);
    expect(pdfPageIndexFromLiteParse(0)).toBeUndefined();
  });

  it("maps a page error onto the zero-based page index", () => {
    expect(mapPageError({ pageNum: 3, message: "Page 3 had no extractable text." })).toEqual({
      code: "page_unreadable",
      message: "Page 3 had no extractable text.",
      sourceLocation: { pdfPageIndex: 2 },
    });
  });
});

describe("text-item joining", () => {
  it("inserts a space between same-line items and a newline between lines", () => {
    const joined = joinTextItems([
      item("The employee started", { y: 91, height: 12 }),
      item("on", { x: 190, y: 93, height: 8 }),
      item("3 March 2024.", { x: 210, y: 91, height: 12 }),
      item("Notice period is four weeks.", { y: 110, height: 12 }),
    ]);

    expect(joined).toBe("The employee started on 3 March 2024.\nNotice period is four weeks.");
  });

  it("preserves punctuation and existing spacing", () => {
    expect(joinTextItems([item("He said “notice”"), item("and 4–6 weeks.")])).toBe(
      "He said “notice” and 4–6 weeks.",
    );
    expect(joinTextItems([item("Hello "), item("world")])).toBe("Hello world");
    expect(joinTextItems([item("Hello"), item(" world")])).toBe("Hello world");
  });

  it("returns an empty string when there are no items", () => {
    expect(joinTextItems([])).toBe("");
  });
});

describe("canonical mapping", () => {
  const page: MapPage = {
    pageNum: 1,
    pageLabel: "i",
    textItems: [
      item("Employment Agreement", { y: 56, height: 20 }),
      item("The employee started on 3 March 2024.", { y: 89, height: 13 }),
      item("Notice period is four weeks.", { y: 107, height: 13 }),
    ],
    blocks: [
      {
        kind: "heading",
        level: 1,
        bbox: { x: 72, y: 56, width: 193, height: 20 },
        textItemIndices: [0],
      },
      {
        kind: "paragraph",
        bbox: { x: 72, y: 89, width: 213, height: 31 },
        textItemIndices: [1, 2],
      },
    ],
  };

  it("uses text items rather than reconstructed block text", () => {
    const mapped = mapLiteParsePage(page);
    expect(mapped.elements.map((element) => element.type)).toEqual([
      "page_boundary",
      "heading",
      "paragraph",
    ]);
    expect(mapped.elements[1]).toMatchObject({
      type: "heading",
      level: 1,
      text: "Employment Agreement",
    });
    expect(mapped.elements[2]).toMatchObject({
      type: "paragraph",
      text: "The employee started on 3 March 2024.\nNotice period is four weeks.",
    });
    expect(documentElementSchema.array().parse(mapped.elements)).toEqual(mapped.elements);
  });

  it("records page provenance, bounding boxes, and element-local offsets", () => {
    const mapped = mapLiteParsePage(page);
    const paragraph = mapped.elements[2];
    expect(paragraph?.type).toBe("paragraph");
    if (paragraph?.type !== "paragraph") {
      return;
    }
    expect(paragraph.sourceLocation).toMatchObject({
      pdfPageIndex: 0,
      pdfPageLabel: "i",
      elementIndex: 1,
      characterOffsets: { start: 0, end: paragraph.text.length },
      formatMetadata: {
        extractionSource: "native",
        bbox: { x: 72, y: 89, width: 213, height: 31 },
        textItemIndices: [1, 2],
      },
    });
  });

  it("maps tables from cell text items and defaults omitted spans to 1", () => {
    const mapped = mapLiteParsePage({
      pageNum: 2,
      textItems: [
        item("Date"),
        item("Event", { x: 200 }),
        item("1 March 2024", { y: 120 }),
        item("Started", { x: 200, y: 120 }),
      ],
      blocks: [
        {
          kind: "merged_table",
          bbox: { x: 72, y: 92, width: 300, height: 40 },
          textItemIndices: [0, 1, 2, 3],
          rows: [
            [
              { textItemIndices: [0], colspan: 2 },
              { textItemIndices: [1] },
            ],
            [
              { textItemIndices: [2], rowspan: 1 },
              { textItemIndices: [3] },
            ],
          ],
        },
      ],
    });

    const table = mapped.elements[1];
    expect(table?.type).toBe("table");
    if (table?.type !== "table") {
      return;
    }
    expect(table.sourceLocation?.characterOffsets).toBeUndefined();
    expect(table.sourceLocation?.pdfPageIndex).toBe(1);
    expect(table.rows[0]?.cells[0]).toMatchObject({
      text: "Date",
      columnSpan: 2,
      rowSpan: 1,
      sourceLocation: { characterOffsets: { start: 0, end: 4 } },
    });
    expect(table.rows[0]?.cells[1]).toMatchObject({
      text: "Event",
      columnSpan: 1,
      rowSpan: 1,
    });
    expect(documentElementSchema.parse(table)).toEqual(table);
  });

  it("preserves unreferenced text items", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [
        item("CONFIDENTIAL - Matter 2024/118", { y: 23, height: 11 }),
        item("The employee started on 3 March 2024.", { y: 61, height: 13 }),
      ],
      blocks: [
        {
          kind: "paragraph",
          textItemIndices: [1],
        },
      ],
    });

    const texts = mapped.elements
      .filter((element) => element.type === "paragraph")
      .map((element) => element.text);
    expect(texts).toEqual([
      "CONFIDENTIAL - Matter 2024/118",
      "The employee started on 3 March 2024.",
    ]);
  });

  it("inserts unreferenced headers and footers into the classified block sequence", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [
        item("CONFIDENTIAL - Matter 2024/118", { y: 23, height: 11 }),
        item("The employee started on 3 March 2024.", { y: 61, height: 13 }),
        item("Page 1 of 3", { y: 743, height: 11 }),
      ],
      blocks: [
        {
          kind: "paragraph",
          bbox: { x: 72, y: 61, width: 213, height: 13 },
          textItemIndices: [1],
        },
      ],
    });

    const texts = mapped.elements
      .filter((element) => element.type === "paragraph")
      .map((element) => element.text);
    expect(texts).toEqual([
      "CONFIDENTIAL - Matter 2024/118",
      "The employee started on 3 March 2024.",
      "Page 1 of 3",
    ]);
  });

  it("joins consecutive unreferenced header lines into one paragraph", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [
        item("CONFIDENTIAL", { y: 23, height: 11 }),
        item("Matter 2024/118", { y: 36, height: 11 }),
        item("The employee started on 3 March 2024.", { y: 61, height: 13 }),
      ],
      blocks: [
        {
          kind: "paragraph",
          bbox: { x: 72, y: 61, width: 213, height: 13 },
          textItemIndices: [2],
        },
      ],
    });

    const texts = mapped.elements
      .filter((element) => element.type === "paragraph")
      .map((element) => element.text);
    expect(texts).toEqual([
      "CONFIDENTIAL\nMatter 2024/118",
      "The employee started on 3 March 2024.",
    ]);
  });

  it("keeps multi-column block order when inserting unreferenced headers and footers", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [
        item("CONFIDENTIAL MATTER", { y: 23, height: 11 }),
        item("Left column paragraph one.", { x: 54, y: 63, height: 12 }),
        item("Right column paragraph one.", { x: 320, y: 63, height: 12 }),
        item("Left column paragraph two.", { x: 54, y: 77, height: 12 }),
        item("Right column paragraph two.", { x: 320, y: 77, height: 12 }),
        item("Page 1 of 2", { y: 747, height: 11 }),
      ],
      blocks: [
        {
          kind: "paragraph",
          bbox: { x: 54, y: 63, width: 180, height: 26 },
          textItemIndices: [1, 3],
        },
        {
          kind: "paragraph",
          bbox: { x: 320, y: 63, width: 180, height: 26 },
          textItemIndices: [2, 4],
        },
      ],
    });

    const texts = mapped.elements
      .filter((element) => element.type === "paragraph")
      .map((element) => element.text);
    expect(texts).toEqual([
      "CONFIDENTIAL MATTER",
      "Left column paragraph one.\nLeft column paragraph two.",
      "Right column paragraph one.\nRight column paragraph two.",
      "Page 1 of 2",
    ]);
  });

  it("distinguishes native, OCR, and mixed text", () => {
    const native = mapLiteParsePage({
      pageNum: 1,
      textItems: [item("Native heading")],
      blocks: [{ kind: "paragraph", textItemIndices: [0] }],
    });
    const ocr = mapLiteParsePage({
      pageNum: 1,
      textItems: [item("Scanned heading", { confidence: 0.96 })],
      blocks: [{ kind: "paragraph", textItemIndices: [0] }],
    });
    const mixed = mapLiteParsePage({
      pageNum: 1,
      textItems: [
        item("Native heading"),
        item("Scanned heading", { y: 140, confidence: 0.91 }),
      ],
      blocks: [
        { kind: "paragraph", textItemIndices: [0] },
        { kind: "paragraph", textItemIndices: [1] },
      ],
    });

    expect(native.elements[1]?.sourceLocation?.formatMetadata?.extractionSource).toBe("native");
    expect(ocr.elements[1]?.sourceLocation?.formatMetadata).toMatchObject({
      extractionSource: "ocr",
      ocrConfidence: 0.96,
    });
    expect(mixed.elements[1]?.sourceLocation?.formatMetadata?.extractionSource).toBe("native");
    expect(mixed.elements[2]?.sourceLocation?.formatMetadata).toMatchObject({
      extractionSource: "ocr",
      ocrConfidence: 0.91,
    });
    expect(ocr.warnings[0]?.code).toBe("ocr_derived_text");
    expect(native.warnings).toEqual([]);
  });

  it("marks a mixed element when one block joins native and OCR items", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [
        item("Native", { confidence: undefined }),
        item("OCR", { x: 140, confidence: 0.88 }),
      ],
      blocks: [{ kind: "paragraph", textItemIndices: [0, 1] }],
    });

    expect(mapped.elements[1]?.sourceLocation?.formatMetadata).toMatchObject({
      extractionSource: "mixed",
      ocrConfidence: 0.88,
    });
  });

  it("keeps a blank page as a boundary without a warning", () => {
    const mapped = mapLiteParsePage({
      pageNum: 2,
      textItems: [],
      blocks: [],
    });

    expect(mapped.elements).toEqual([
      { type: "page_boundary", sourceLocation: { pdfPageIndex: 1 } },
    ]);
    expect(mapped.warnings).toEqual([]);
  });
});

async function readFixture<T>(name: string): Promise<T> {
  return JSON.parse(await readFile(`tests/fixtures/liteparse/${name}`, "utf8")) as T;
}

function extractedFromPages(
  pages: MapPage[],
  extras: {
    status?: "success" | "partial" | "failed";
    errors?: ReturnType<typeof mapPageError>[];
  } = {},
) {
  const mapped = pages.map((page) => mapLiteParsePage(page));
  return extractedDocumentSchema.parse({
    documentId: validSourceDocument.documentId,
    source: validSourceDocument,
    elements: mapped.flatMap((page) => page.elements),
    parser: { name: "liteparse", version: "2.26.0" },
    extractedAt: "2026-12-24T03:00:00.000Z",
    status: extras.status ?? "success",
    warnings: mapped.flatMap((page) => page.warnings),
    errors: extras.errors ?? [],
  });
}

describe("LiteParse fixture mapping", () => {
  it("maps the basic heading and paragraph fixture from text items", async () => {
    const page = await readFixture<MapPage>("basic-page.json");
    const mapped = mapLiteParsePage(page);
    expect(mapped.elements[1]).toMatchObject({ type: "heading", level: 1, text: "Employment Agreement" });
    expect(mapped.elements[2]).toMatchObject({
      type: "paragraph",
      text: "The employee started on 3 March 2024.\nNotice period is four weeks.",
    });
    expect(extractedFromPages([page]).status).toBe("success");
  });

  it("maps multiple pages with zero-based indexes and PDF page labels", async () => {
    const fixture = await readFixture<{ pages: MapPage[] }>("multi-page.json");
    const extracted = extractedFromPages(fixture.pages);
    expect(
      extracted.elements
        .filter((element) => element.type === "page_boundary")
        .map((element) => element.sourceLocation),
    ).toEqual([
      { pdfPageIndex: 0, pdfPageLabel: "i" },
      { pdfPageIndex: 1, pdfPageLabel: "1" },
    ]);
    expect(
      extracted.elements.some((element) => element.sourceLocation?.documentPageLabel !== undefined),
    ).toBe(false);
  });

  it("preserves typographic quotation marks and dashes from the fixture", async () => {
    const page = await readFixture<MapPage>("punctuation.json");
    const mapped = mapLiteParsePage(page);
    expect(mapped.elements[1]).toMatchObject({
      type: "paragraph",
      text: "He said “notice” and the period is 4–6 weeks — then stopped.",
    });
  });

  it("splits a shared table text item with word boxes and keeps wrapped cell lines", async () => {
    const page = await readFixture<MapPage>("table.json");
    const mapped = mapLiteParsePage(page);
    const table = mapped.elements[1];
    expect(table?.type).toBe("table");
    if (table?.type !== "table") {
      return;
    }
    expect(table.sourceLocation?.characterOffsets).toBeUndefined();
    expect(table.rows[0]?.cells.map((cell) => cell.text)).toEqual(["#", "Expectation", "Measure"]);
    expect(table.rows[1]?.cells[0]?.text).toBe("Ratin\ng");
    expect(table.rows[1]?.cells[0]?.sourceLocation?.characterOffsets).toEqual({
      start: 0,
      end: "Ratin\ng".length,
    });
    expect(documentElementSchema.parse(table)).toEqual(table);
  });

  it("records OCR provenance, mixed extraction, and confidence from fixtures", async () => {
    const ocr = mapLiteParsePage(await readFixture<MapPage>("ocr-page.json"));
    const mixed = mapLiteParsePage(await readFixture<MapPage>("mixed-content.json"));

    expect(ocr.warnings[0]?.code).toBe("ocr_derived_text");
    expect(ocr.elements[1]?.sourceLocation?.formatMetadata).toMatchObject({
      extractionSource: "ocr",
      ocrConfidence: 0.96,
    });
    expect(ocr.elements[2]).toMatchObject({
      type: "paragraph",
      text: "The employee started on 3 March 2024.",
    });
    expect(mixed.elements[1]?.sourceLocation?.formatMetadata?.extractionSource).toBe("native");
    expect(mixed.elements[2]?.sourceLocation?.formatMetadata).toMatchObject({
      extractionSource: "ocr",
      ocrConfidence: 0.91,
    });
    expect(mixed.warnings.some((warning) => warning.code === "ocr_derived_text")).toBe(true);
  });

  it("falls back to visual lines when blocks are missing", async () => {
    const mapped = mapLiteParsePage(await readFixture<MapPage>("missing-blocks.json"));
    expect(mapped.elements.map((element) => element.type)).toEqual([
      "page_boundary",
      "paragraph",
      "paragraph",
    ]);
    expect(mapped.elements[1]).toMatchObject({ type: "paragraph", text: "Left column Right column" });
    expect(mapped.elements[2]).toMatchObject({ type: "paragraph", text: "Second line" });
    expect(mapped.warnings[0]?.code).toBe("block_structure_unavailable");
  });

  it("warns when unreferenced text items require structural fallback", async () => {
    const mapped = mapLiteParsePage(await readFixture<MapPage>("unreferenced-items.json"));
    expect(
      mapped.elements.filter((element) => element.type === "paragraph").map((element) => element.text),
    ).toEqual([
      "CONFIDENTIAL - Matter 2024/118",
      "The employee started on 3 March 2024.",
      "Page 1 of 3",
    ]);
    expect(mapped.warnings[0]?.code).toBe("unreferenced_text_items");
  });

  it("keeps UTF-16 offsets on surrogate pairs", async () => {
    const page = await readFixture<MapPage>("surrogate-page.json");
    const mapped = mapLiteParsePage(page);
    const paragraph = mapped.elements[1];
    expect(paragraph?.type).toBe("paragraph");
    if (paragraph?.type !== "paragraph") {
      return;
    }
    expect(paragraph.text).toBe("Witness note 😀 ends here.");
    expect(paragraph.text.length).toBe(paragraph.text.length);
    expect(paragraph.sourceLocation?.characterOffsets).toEqual({
      start: 0,
      end: paragraph.text.length,
    });
    expect(paragraph.text.length).toBeGreaterThan([...paragraph.text].length);
    expect(documentElementSchema.parse(paragraph)).toEqual(paragraph);
  });

  it("maps a page error fixture onto a zero-based index", async () => {
    const error = await readFixture<MapPageError>("page-error.json");
    expect(mapPageError(error)).toEqual({
      code: "page_unreadable",
      message: "Page 2 could not be extracted.",
      sourceLocation: { pdfPageIndex: 1 },
    });
  });

  it("represents partial and failed extraction around mapped pages", async () => {
    const recovered = await readFixture<MapPage>("basic-page.json");
    const pageError = mapPageError(await readFixture<MapPageError>("page-error.json"));
    const partial = extractedFromPages([recovered], { status: "partial", errors: [pageError] });
    const failed = extractedDocumentSchema.parse({
      documentId: validSourceDocument.documentId,
      source: validSourceDocument,
      elements: [],
      parser: { name: "liteparse", version: "2.26.0" },
      extractedAt: "2026-12-24T03:00:00.000Z",
      status: "failed",
      warnings: [],
      errors: [pageError],
    });

    expect(partial.status).toBe("partial");
    expect(partial.errors[0]?.sourceLocation).toEqual({ pdfPageIndex: 1 });
    expect(failed.status).toBe("failed");
  });

  it("preserves list wording and records the original marker without inventing a paragraph id", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [item("• rostering of operational staff;")],
      blocks: [
        {
          kind: "list_item",
          marker: "•",
          ordered: false,
          textItemIndices: [0],
        },
      ],
    });

    expect(mapped.elements[1]).toMatchObject({
      type: "paragraph",
      text: "• rostering of operational staff;",
      sourceLocation: {
        formatMetadata: { listMarker: "•", listOrdered: false },
      },
    });
    expect(mapped.elements[1]?.sourceLocation?.paragraphId).toBeUndefined();
  });

  it("keeps empty table cells instead of dropping the row structure", () => {
    const mapped = mapLiteParsePage({
      pageNum: 1,
      textItems: [item("Employee"), item("Daniel Reeves", { x: 200 })],
      blocks: [
        {
          kind: "table",
          textItemIndices: [0, 1],
          rows: [
            [
              { textItemIndices: [0], bbox: { x: 72, y: 100, width: 80, height: 12 } },
              { textItemIndices: [], bbox: { x: 152, y: 100, width: 40, height: 12 } },
              { textItemIndices: [1], bbox: { x: 192, y: 100, width: 120, height: 12 } },
            ],
          ],
        },
      ],
    });

    const table = mapped.elements[1];
    expect(table?.type).toBe("table");
    if (table?.type !== "table") {
      return;
    }
    expect(table.rows[0]?.cells.map((cell) => cell.text)).toEqual(["Employee", "", "Daniel Reeves"]);
  });
});
