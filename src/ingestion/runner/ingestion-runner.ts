import { mkdir, rm } from "node:fs/promises";
import { join, relative, resolve } from "node:path";
import { extractedDocumentSchema } from "../../document/extracted-document.ts";
import {
  LiteParsePdfParser,
  PDF_MIME_TYPE,
} from "../../document/liteparse-pdf-parser.ts";
import type { DocumentParser } from "../../document/parser.ts";
import type { ExtractedDocument, SourceDocument } from "../../document/types.ts";
import {
  discoverCorpusDocuments,
  identifySourceDocument,
} from "../discovery/corpus-discovery.ts";
import { writeJsonFile } from "../persist/json-output.ts";
import {
  buildIngestionReport,
  type IngestionDocumentReport,
  type IngestionReport,
} from "../reporting/ingestion-report.ts";

export type IngestionRunOptions = {
  corpusDir: string;
  outputDir: string;
  parser?: DocumentParser;
  now?: () => Date;
};

export type IngestionRunResult = {
  report: IngestionReport;
  documents: ExtractedDocument[];
};

function outputRef(outputDir: string, filename: string): string {
  const relativePath = relative(process.cwd(), resolve(outputDir, filename));
  if (relativePath.length > 0 && !relativePath.startsWith("..")) {
    return relativePath;
  }
  return resolve(outputDir, filename);
}

function unsupportedDocument(
  source: SourceDocument,
  parser: DocumentParser,
  extractedAt: string,
): ExtractedDocument {
  return extractedDocumentSchema.parse({
    documentId: source.documentId,
    source,
    elements: [],
    parser: { name: parser.name, version: parser.version },
    extractedAt,
    status: "failed",
    warnings: [],
    errors: [
      {
        code: "unsupported_mime_type",
        message: `No parser accepted the media type ${source.mimeType}.`,
      },
    ],
  });
}

export async function runIngestion(options: IngestionRunOptions): Promise<IngestionRunResult> {
  const parser = options.parser ?? new LiteParsePdfParser({ now: options.now });
  const now = options.now ?? (() => new Date());
  const discoveredAt = now().toISOString();
  const discovery = await discoverCorpusDocuments(options.corpusDir);
  const documentsDir = join(options.outputDir, "documents");

  await rm(documentsDir, { recursive: true, force: true });
  await mkdir(documentsDir, { recursive: true });

  const extractedDocuments: ExtractedDocument[] = [];
  const reportDocuments: IngestionDocumentReport[] = [];

  for (const file of discovery.files) {
    const source = await identifySourceDocument(file, discoveredAt);
    const extracted = parser.supports(source.mimeType)
      ? await parser.parse(source)
      : unsupportedDocument(source, parser, now().toISOString());
    const validated = extractedDocumentSchema.parse(extracted);
    const outputFile = join("documents", `${source.documentId}.json`);
    await writeJsonFile(join(options.outputDir, outputFile), validated);

    extractedDocuments.push(validated);
    reportDocuments.push({
      documentId: source.documentId,
      filename: source.filename,
      mimeType: source.mimeType,
      checksumSha256: source.checksumSha256,
      status: validated.status,
      unsupported: validated.errors.some((error) => error.code === "unsupported_mime_type"),
      outputFile: outputRef(options.outputDir, outputFile),
      warnings: validated.warnings,
      errors: validated.errors,
    });
  }

  const report = buildIngestionReport({
    generatedAt: now().toISOString(),
    corpusDir: discovery.corpusDir,
    outputDir: resolve(options.outputDir),
    parser: { name: parser.name, version: parser.version },
    documents: reportDocuments,
  });
  await writeJsonFile(join(options.outputDir, "report.json"), report);

  return { report, documents: extractedDocuments };
}

export { PDF_MIME_TYPE };
