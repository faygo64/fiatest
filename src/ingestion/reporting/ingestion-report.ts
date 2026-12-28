import { z } from "zod";
import {
  documentIdSchema,
  filenameSchema,
  parserNameSchema,
  sha256ChecksumSchema,
  timestampSchema,
  nonEmptyTrimmedStringSchema,
} from "../../document/primitives.ts";
import { extractionMessageSchema, extractionStatusSchema } from "../../document/extracted-document.ts";

export const ingestionDocumentReportSchema = z
  .object({
    documentId: documentIdSchema,
    filename: filenameSchema,
    mimeType: nonEmptyTrimmedStringSchema,
    checksumSha256: sha256ChecksumSchema,
    status: extractionStatusSchema,
    unsupported: z.boolean(),
    outputFile: nonEmptyTrimmedStringSchema,
    warnings: z.array(extractionMessageSchema),
    errors: z.array(extractionMessageSchema),
  })
  .strict();

export const ingestionReportSchema = z
  .object({
    generatedAt: timestampSchema,
    corpusDir: nonEmptyTrimmedStringSchema,
    outputDir: nonEmptyTrimmedStringSchema,
    parser: z
      .object({
        name: parserNameSchema,
        version: nonEmptyTrimmedStringSchema,
      })
      .strict(),
    counts: z
      .object({
        discovered: z.number().int().nonnegative(),
        success: z.number().int().nonnegative(),
        partial: z.number().int().nonnegative(),
        failed: z.number().int().nonnegative(),
        unsupported: z.number().int().nonnegative(),
      })
      .strict(),
    documents: z.array(ingestionDocumentReportSchema),
  })
  .strict();

export type IngestionDocumentReport = z.infer<typeof ingestionDocumentReportSchema>;
export type IngestionReport = z.infer<typeof ingestionReportSchema>;

export function buildIngestionReport(input: {
  generatedAt: string;
  corpusDir: string;
  outputDir: string;
  parser: { name: string; version: string };
  documents: IngestionDocumentReport[];
}): IngestionReport {
  const counts = {
    discovered: input.documents.length,
    success: input.documents.filter((document) => document.status === "success" && !document.unsupported).length,
    partial: input.documents.filter((document) => document.status === "partial").length,
    failed: input.documents.filter((document) => document.status === "failed" && !document.unsupported).length,
    unsupported: input.documents.filter((document) => document.unsupported).length,
  };

  return ingestionReportSchema.parse({
    generatedAt: input.generatedAt,
    corpusDir: input.corpusDir,
    outputDir: input.outputDir,
    parser: input.parser,
    counts,
    documents: input.documents,
  });
}
