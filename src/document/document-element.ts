import { z } from "zod";
import type { CharacterOffsets } from "./source-location.ts";
import { sourceLocationSchema } from "./source-location.ts";

function isCodeUnitBoundary(text: string, index: number): boolean {
  if (index < 0 || index > text.length) {
    return false;
  }
  if (index === 0 || index === text.length) {
    return true;
  }
  const codeUnit = text.charCodeAt(index);
  return codeUnit < 0xdc00 || codeUnit > 0xdfff;
}

function characterOffsetsFit(text: string, offsets: CharacterOffsets): boolean {
  return (
    offsets.end <= text.length &&
    isCodeUnitBoundary(text, offsets.start) &&
    isCodeUnitBoundary(text, offsets.end)
  );
}

type LocationCarrier = {
  sourceLocation?: { characterOffsets?: CharacterOffsets };
};

function addOffsetIssue(
  ctx: z.core.$RefinementCtx<LocationCarrier>,
  message: string,
): void {
  ctx.addIssue({
    code: "custom",
    message,
    path: ["sourceLocation", "characterOffsets"],
  });
}

/**
 * Offsets, when present, index this element's own `text`.
 * They are UTF-16 code units, the same indexes as `string.length`, and must
 * not split a surrogate pair.
 */
function checkTextOffsets(
  text: string,
  element: LocationCarrier,
  ctx: z.core.$RefinementCtx<LocationCarrier>,
): void {
  const offsets = element.sourceLocation?.characterOffsets;
  if (offsets !== undefined && !characterOffsetsFit(text, offsets)) {
    addOffsetIssue(
      ctx,
      "Character offsets must be in range for the element text and must not split a surrogate pair",
    );
  }
}

function rejectCharacterOffsets(
  element: LocationCarrier,
  ctx: z.core.$RefinementCtx<LocationCarrier>,
  message: string,
): void {
  if (element.sourceLocation?.characterOffsets !== undefined) {
    addOffsetIssue(ctx, message);
  }
}

export const paragraphElementSchema = z
  .object({
    type: z.literal("paragraph"),
    text: z.string(),
    sourceLocation: sourceLocationSchema.optional(),
  })
  .strict()
  .superRefine((element, ctx) => {
    checkTextOffsets(element.text, element, ctx);
  });

/**
 * `level` is the outline level when the format has one, from 1 through 9.
 * It is optional: a heading the parser cannot level is still a heading.
 */
export const headingElementSchema = z
  .object({
    type: z.literal("heading"),
    level: z.number().int().min(1).max(9).optional(),
    text: z.string(),
    sourceLocation: sourceLocationSchema.optional(),
  })
  .strict()
  .superRefine((element, ctx) => {
    checkTextOffsets(element.text, element, ctx);
  });

export const tableCellSchema = z
  .object({
    text: z.string(),
    columnSpan: z.number().int().positive(),
    rowSpan: z.number().int().positive(),
    sourceLocation: sourceLocationSchema.optional(),
  })
  .strict()
  .superRefine((cell, ctx) => {
    checkTextOffsets(cell.text, cell, ctx);
  });

/**
 * Rows need not have the same number of cells. A column span makes a
 * rectangular cell grid the wrong shape.
 */
export const tableRowSchema = z
  .object({
    cells: z.array(tableCellSchema).min(1),
  })
  .strict();

export const tableElementSchema = z
  .object({
    type: z.literal("table"),
    rows: z.array(tableRowSchema).min(1),
    sourceLocation: sourceLocationSchema.optional(),
  })
  .strict()
  .superRefine((element, ctx) => {
    rejectCharacterOffsets(
      element,
      ctx,
      "Character offsets for a table belong on its cells",
    );
  });

/**
 * A point in reading order where a page starts.
 * The page number lives on `sourceLocation` when the parser knows it.
 * A boundary with no location is still valid: the break was detected, the
 * page identity was not.
 */
export const pageBoundaryElementSchema = z
  .object({
    type: z.literal("page_boundary"),
    sourceLocation: sourceLocationSchema.optional(),
  })
  .strict()
  .superRefine((element, ctx) => {
    rejectCharacterOffsets(
      element,
      ctx,
      "A page boundary has no text, so it cannot carry character offsets",
    );
  });

/** Reading order is the array order of this union. Elements are not sorted. */
export const documentElementSchema = z.discriminatedUnion("type", [
  paragraphElementSchema,
  headingElementSchema,
  tableElementSchema,
  pageBoundaryElementSchema,
]);

export type ParagraphElement = z.infer<typeof paragraphElementSchema>;
export type HeadingElement = z.infer<typeof headingElementSchema>;
export type TableCell = z.infer<typeof tableCellSchema>;
export type TableRow = z.infer<typeof tableRowSchema>;
export type TableElement = z.infer<typeof tableElementSchema>;
export type PageBoundaryElement = z.infer<typeof pageBoundaryElementSchema>;
export type DocumentElement = z.infer<typeof documentElementSchema>;
