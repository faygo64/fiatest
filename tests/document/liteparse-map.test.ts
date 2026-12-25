import { describe, expect, it } from "vitest";
import { documentElementSchema } from "../../src/document/document-element.ts";
import {
  joinTextItems,
  mapLiteParsePage,
  mapPageError,
  pdfPageIndexFromLiteParse,
  type MapPage,
  type MapTextItem,
} from "../../src/document/liteparse-map.ts";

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
