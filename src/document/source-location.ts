import { z } from "zod";
import { nonEmptyTrimmedStringSchema } from "./primitives.ts";

const formatMetadataKeySchema = z
  .string()
  .min(1)
  .refine((key) => key === key.trim() && !/\s/.test(key), {
    message: "Format metadata keys must not contain whitespace",
  });

const formatMetadataScalarSchema = z.union([z.string(), z.number(), z.boolean(), z.null()]);

const formatMetadataObjectSchema = z
  .record(formatMetadataKeySchema, formatMetadataScalarSchema)
  .refine((value) => Object.keys(value).length > 0, {
    message: "Nested format metadata must contain at least one field",
  });

/**
 * Shallow JSON bag for facts a particular format can prove.
 * One nested object or a scalar array is enough for a bounding box.
 * Deeper trees are rejected so this bag does not become a second schema.
 */
export const formatMetadataSchema = z
  .record(
    formatMetadataKeySchema,
    z.union([formatMetadataScalarSchema, z.array(formatMetadataScalarSchema), formatMetadataObjectSchema]),
  )
  .refine((value) => Object.keys(value).length > 0, {
    message: "Format metadata must contain at least one field",
  });

/**
 * Half-open interval `[start, end)` of UTF-16 code units.
 * The carrying element's text decides whether the indexes are in range.
 */
export const characterOffsetsSchema = z
  .object({
    start: z.number().int().nonnegative(),
    end: z.number().int().nonnegative(),
  })
  .strict()
  .refine((offsets) => offsets.start <= offsets.end, {
    message: "Character offset start must be less than or equal to end",
    path: ["start"],
  });

/**
 * A location the parser could actually determine.
 *
 * Specification v0.3 keeps three page concepts apart: the physical PDF page
 * index, the PDF's own page label, and the document's printed page label.
 * Bundle page numbers are not parser output. Omit a field rather than guess it.
 * An empty object is rejected: omit the location instead of sending one.
 *
 * `elementIndex` is the paragraph or element index in the source. It is not
 * the position of the element in the extracted `elements` array.
 */
export const sourceLocationSchema = z
  .object({
    pdfPageIndex: z.number().int().nonnegative().optional(),
    pdfPageLabel: nonEmptyTrimmedStringSchema.optional(),
    documentPageLabel: nonEmptyTrimmedStringSchema.optional(),
    paragraphId: nonEmptyTrimmedStringSchema.optional(),
    elementIndex: z.number().int().nonnegative().optional(),
    blockId: nonEmptyTrimmedStringSchema.optional(),
    characterOffsets: characterOffsetsSchema.optional(),
    formatMetadata: formatMetadataSchema.optional(),
  })
  .strict()
  .refine(
    (location) =>
      location.pdfPageIndex !== undefined ||
      location.pdfPageLabel !== undefined ||
      location.documentPageLabel !== undefined ||
      location.paragraphId !== undefined ||
      location.elementIndex !== undefined ||
      location.blockId !== undefined ||
      location.characterOffsets !== undefined ||
      location.formatMetadata !== undefined,
    { message: "A source location must include at least one fact the parser determined" },
  );

export type FormatMetadata = z.infer<typeof formatMetadataSchema>;
export type CharacterOffsets = z.infer<typeof characterOffsetsSchema>;
export type SourceLocation = z.infer<typeof sourceLocationSchema>;
