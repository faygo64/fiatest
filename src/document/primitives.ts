import { z } from "zod";

/** ISO 8601 timestamp with `Z` or a numeric offset. A zone-less timestamp is rejected. */
export const timestampSchema = z.iso.datetime({ offset: true });

/** Text that is present and has no leading or trailing whitespace. */
export const nonEmptyTrimmedStringSchema = z
  .string()
  .min(1)
  .refine((value) => value === value.trim(), {
    message: "Must not include leading or trailing whitespace",
  });

/** Lowercase SHA-256 hex digest. One spelling, so checksums compare equal. */
export const sha256ChecksumSchema = z.string().regex(/^[a-f0-9]{64}$/, {
  message: "Must be a 64-character lowercase SHA-256 hex digest",
});

/**
 * Canonical media type: lowercase type/subtype, no parameters.
 * `application/pdf` and the DOCX media type both match.
 */
export const mimeTypeSchema = z.string().regex(/^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/, {
  message: "Must be a lowercase type/subtype media type without parameters",
});

/**
 * Stable document id for manifests and filenames.
 * UUIDs fit. They are not required: Phase 0 ids are not fixed as UUIDs.
 */
export const documentIdSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._:-]*$/, {
  message: "Must be a stable token of letters, digits, and . _ : -",
});

/** Lowercase identifier for a parser implementation, such as `pdf-text`. */
export const parserNameSchema = z.string().regex(/^[a-z0-9][a-z0-9._-]*$/, {
  message: "Must be a lowercase parser identifier",
});

/** Machine-readable snake_case code for a warning or error. */
export const messageCodeSchema = z.string().regex(/^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/, {
  message: "Must be a lowercase snake_case code",
});

/** Original file name only. The directory or storage key lives on `sourceRef`. */
export const filenameSchema = nonEmptyTrimmedStringSchema.refine(
  (value) => !value.includes("/") && !value.includes("\\") && !value.includes("\0"),
  { message: "Must be a file name, not a path" },
);

/** Byte length of the original file. Zero is allowed: an empty file can still be discovered. */
export const fileSizeBytesSchema = z.number().int().nonnegative();
