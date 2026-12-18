import { z } from "zod";
import {
  documentIdSchema,
  filenameSchema,
  fileSizeBytesSchema,
  mimeTypeSchema,
  sha256ChecksumSchema,
  timestampSchema,
  nonEmptyTrimmedStringSchema,
} from "./primitives.ts";

/**
 * An original source document that has been identified.
 * This records what was found. It does not record extraction results,
 * expected page counts, or corpus-manifest labels.
 */
export const sourceDocumentSchema = z
  .object({
    documentId: documentIdSchema,
    filename: filenameSchema,
    mimeType: mimeTypeSchema,
    sizeBytes: fileSizeBytesSchema,
    checksumSha256: sha256ChecksumSchema,
    sourceRef: nonEmptyTrimmedStringSchema,
    discoveredAt: timestampSchema,
  })
  .strict();

export type SourceDocument = z.infer<typeof sourceDocumentSchema>;
