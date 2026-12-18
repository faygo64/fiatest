import { describe, expect, it } from "vitest";
import { sourceLocationSchema } from "../../src/document/source-location.ts";

describe("source locations", () => {
  it("accepts a physical PDF page index of zero", () => {
    expect(sourceLocationSchema.parse({ pdfPageIndex: 0 })).toEqual({ pdfPageIndex: 0 });
  });

  it("accepts one determined fact and leaves the other fields absent", () => {
    expect(sourceLocationSchema.parse({ elementIndex: 4 })).toEqual({ elementIndex: 4 });
    expect(sourceLocationSchema.parse({ paragraphId: "4.2(a)" })).toEqual({ paragraphId: "4.2(a)" });
    expect(sourceLocationSchema.parse({ documentPageLabel: "iv" })).toEqual({ documentPageLabel: "iv" });
    expect(sourceLocationSchema.parse({ characterOffsets: { start: 0, end: 0 } })).toEqual({
      characterOffsets: { start: 0, end: 0 },
    });
  });

  it("accepts format-specific metadata without treating it as a page number", () => {
    const location = {
      formatMetadata: {
        bbox: { x: 12, y: 40, width: 200, height: 18 },
        breakKind: "explicit",
      },
    };

    expect(sourceLocationSchema.parse(location)).toEqual(location);
  });

  it("rejects an empty location", () => {
    const result = sourceLocationSchema.safeParse({});
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.some((issue) => issue.message.includes("at least one fact"))).toBe(true);
    }
  });

  it.each([
    ["a negative PDF page index", { pdfPageIndex: -1 }],
    ["a fractional element index", { elementIndex: 1.5 }],
    ["a blank paragraph id", { paragraphId: "  " }],
    ["offsets whose end is before the start", { characterOffsets: { start: 8, end: 3 } }],
    ["a negative offset", { characterOffsets: { start: -1, end: 2 } }],
    ["a bundle page number", { bundlePageNumber: 7 }],
    ["empty format metadata", { formatMetadata: {} }],
    ["format metadata nested more than one level", { formatMetadata: { bbox: { point: { x: 1 } } } }],
  ])("rejects %s", (_label, location) => {
    expect(sourceLocationSchema.safeParse(location).success).toBe(false);
  });
});
