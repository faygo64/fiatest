import { describe, expect, it } from "vitest";
import {
  documentElementSchema,
  headingElementSchema,
  pageBoundaryElementSchema,
  paragraphElementSchema,
  tableElementSchema,
} from "../../src/document/document-element.ts";

describe("document elements", () => {
  it("accepts a paragraph and keeps its text unchanged", () => {
    const paragraph = {
      type: "paragraph" as const,
      text: "  The employee\nresigned.  ",
      sourceLocation: {
        pdfPageIndex: 0,
        pdfPageLabel: "1",
        documentPageLabel: "1",
        paragraphId: "1",
        elementIndex: 0,
        blockId: "p-1",
        characterOffsets: { start: 2, end: 14 },
      },
    };

    expect(paragraphElementSchema.parse(paragraph)).toEqual(paragraph);
  });

  it("accepts a paragraph with no source location", () => {
    const paragraph = { type: "paragraph" as const, text: "" };
    expect(paragraphElementSchema.parse(paragraph)).toEqual(paragraph);
  });

  it("accepts a heading with an outline level and a heading with none", () => {
    const levelled = { type: "heading" as const, level: 2, text: "Background" };
    const unlevelled = { type: "heading" as const, text: "Schedule" };

    expect(headingElementSchema.parse(levelled)).toEqual(levelled);
    expect(headingElementSchema.parse(unlevelled)).toEqual(unlevelled);
    expect(headingElementSchema.parse({ ...levelled, level: 9 }).level).toBe(9);
  });

  it("accepts a page boundary with a known page and one whose page is unknown", () => {
    const known = {
      type: "page_boundary" as const,
      sourceLocation: { pdfPageIndex: 1, documentPageLabel: "2" },
    };
    const unknown = { type: "page_boundary" as const };

    expect(pageBoundaryElementSchema.parse(known)).toEqual(known);
    expect(pageBoundaryElementSchema.parse(unknown)).toEqual(unknown);
  });

  it("preserves element order", () => {
    const elements = [
      { type: "page_boundary" as const, sourceLocation: { pdfPageIndex: 0 } },
      { type: "heading" as const, level: 1, text: "Agreement" },
      { type: "paragraph" as const, text: "The parties agree." },
      {
        type: "table" as const,
        rows: [{ cells: [{ text: "Date", columnSpan: 1, rowSpan: 1 }] }],
      },
    ];

    expect(documentElementSchema.array().parse(elements).map((element) => element.type)).toEqual([
      "page_boundary",
      "heading",
      "paragraph",
      "table",
    ]);
  });

  it("rejects an unknown element type, a bad heading level, and offsets past the text", () => {
    expect(documentElementSchema.safeParse({ type: "footnote", text: "See below." }).success).toBe(false);
    expect(headingElementSchema.safeParse({ type: "heading", level: 0, text: "Title" }).success).toBe(false);
    expect(headingElementSchema.safeParse({ type: "heading", level: 10, text: "Title" }).success).toBe(false);
    expect(
      paragraphElementSchema.safeParse({
        type: "paragraph",
        text: "Hello",
        sourceLocation: { characterOffsets: { start: 0, end: 6 } },
      }).success,
    ).toBe(false);
  });

  it("rejects an offset that splits a surrogate pair", () => {
    const result = paragraphElementSchema.safeParse({
      type: "paragraph",
      text: "🙂a",
      sourceLocation: { characterOffsets: { start: 1, end: 2 } },
    });

    expect(result.success).toBe(false);
  });

  it("accepts an offset that covers a whole surrogate pair", () => {
    const paragraph = {
      type: "paragraph" as const,
      text: "🙂a",
      sourceLocation: { characterOffsets: { start: 0, end: 2 } },
    };

    expect(paragraphElementSchema.parse(paragraph)).toEqual(paragraph);
  });
});

describe("table structure", () => {
  const table = {
    type: "table" as const,
    sourceLocation: { pdfPageIndex: 2 },
    rows: [
      {
        cells: [
          { text: "Date", columnSpan: 1, rowSpan: 1 },
          { text: "Event", columnSpan: 1, rowSpan: 1 },
        ],
      },
      {
        cells: [
          {
            text: "1 March 2024",
            columnSpan: 2,
            rowSpan: 1,
            sourceLocation: { characterOffsets: { start: 0, end: 12 } },
          },
        ],
      },
    ],
  };

  it("keeps rows, cells, and spans", () => {
    expect(tableElementSchema.parse(table)).toEqual(table);
  });

  it("accepts a table and a cell with no source location", () => {
    const bare = {
      type: "table" as const,
      rows: [{ cells: [{ text: "", columnSpan: 1, rowSpan: 1 }] }],
    };

    expect(tableElementSchema.parse(bare)).toEqual(bare);
  });

  it("rejects an empty table, an empty row, and a non-positive span", () => {
    expect(tableElementSchema.safeParse({ type: "table", rows: [] }).success).toBe(false);
    expect(
      tableElementSchema.safeParse({
        type: "table",
        rows: [{ cells: [] }],
      }).success,
    ).toBe(false);
    expect(
      tableElementSchema.safeParse({
        type: "table",
        rows: [{ cells: [{ text: "Date", columnSpan: 0, rowSpan: 1 }] }],
      }).success,
    ).toBe(false);
  });

  it("rejects character offsets on the table itself and on a page boundary", () => {
    expect(
      tableElementSchema.safeParse({
        ...table,
        sourceLocation: { characterOffsets: { start: 0, end: 4 } },
      }).success,
    ).toBe(false);
    expect(
      pageBoundaryElementSchema.safeParse({
        type: "page_boundary",
        sourceLocation: { characterOffsets: { start: 0, end: 1 } },
      }).success,
    ).toBe(false);
  });
});
