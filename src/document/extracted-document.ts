import { z } from "zod";
import { documentElementSchema } from "./document-element.ts";
import {
  documentIdSchema,
  messageCodeSchema,
  nonEmptyTrimmedStringSchema,
  parserNameSchema,
  timestampSchema,
} from "./primitives.ts";
import { sourceDocumentSchema } from "./source-document.ts";
import { sourceLocationSchema } from "./source-location.ts";

/**
 * Phase 0 extraction judgement.
 * The product pipeline's READY/FAILED vocabulary is a later mapping, not this enum.
 */
export const extractionStatusSchema = z.enum(["success", "partial", "failed"]);

export const extractionMessageSchema = z
  .object({
    code: messageCodeSchema,
    message: nonEmptyTrimmedStringSchema,
    sourceLocation: sourceLocationSchema.optional(),
  })
  .strict();

export const parserIdentitySchema = z
  .object({
    name: parserNameSchema,
    version: nonEmptyTrimmedStringSchema,
  })
  .strict();

/**
 * What one parser produced from one identified source document.
 *
 * `elements` stays in reading order. Text is not joined into a single string.
 * `documentId` repeats `source.documentId` so the extraction names its document
 * even when a caller is holding the result away from the discovery record.
 *
 * Status is the parser's judgement, and it has to agree with the messages:
 * success may include warnings but not errors; partial must explain the gap
 * with a warning or an error; failed must include an error. Recovered elements
 * may still be present when status is `failed`.
 */
export const extractedDocumentSchema = z
  .object({
    documentId: documentIdSchema,
    source: sourceDocumentSchema,
    elements: z.array(documentElementSchema),
    parser: parserIdentitySchema,
    extractedAt: timestampSchema,
    status: extractionStatusSchema,
    warnings: z.array(extractionMessageSchema),
    errors: z.array(extractionMessageSchema),
  })
  .strict()
  .superRefine((document, ctx) => {
    if (document.documentId !== document.source.documentId) {
      ctx.addIssue({
        code: "custom",
        message: "documentId must match source.documentId",
        path: ["documentId"],
      });
    }

    if (document.status === "success" && document.errors.length > 0) {
      ctx.addIssue({
        code: "custom",
        message: "A successful extraction cannot include errors",
        path: ["errors"],
      });
    }

    if (
      document.status === "partial" &&
      document.warnings.length === 0 &&
      document.errors.length === 0
    ) {
      ctx.addIssue({
        code: "custom",
        message: "A partial extraction must include a warning or an error",
        path: ["status"],
      });
    }

    if (document.status === "failed" && document.errors.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "A failed extraction must include an error",
        path: ["errors"],
      });
    }
  });

export type ExtractionStatus = z.infer<typeof extractionStatusSchema>;
export type ExtractionMessage = z.infer<typeof extractionMessageSchema>;
export type ParserIdentity = z.infer<typeof parserIdentitySchema>;
export type ExtractedDocument = z.infer<typeof extractedDocumentSchema>;
