import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { LiteParse, type ParseResult } from "@llamaindex/liteparse";
import { extractedDocumentSchema } from "./extracted-document.ts";
import {
  mapLiteParsePage,
  mapPageError,
  type MapPage,
} from "./liteparse-map.ts";
import { parserSupportsMimeType, type DocumentParser } from "./parser.ts";
import type { ExtractedDocument, ExtractionMessage, ExtractionStatus, SourceDocument } from "./types.ts";

export const LITEPARSE_PDF_PARSER_NAME = "liteparse";
export const LITEPARSE_PDF_PARSER_VERSION = "2.26.0";
export const PDF_MIME_TYPE = "application/pdf";

/**
 * Verified Phase 0 LiteParse settings. Markdown is unused.
 * `emitWordBoxes` is additional: LiteParse 2.26.0 can assign one text item to
 * more than one table cell, and word boxes are required to split that wording
 * without using reconstructed cell text.
 */
export const liteParsePdfConfig = {
  outputFormat: "json",
  extractBlocks: true,
  normalizePunctuation: false,
  keepHeadersFooters: true,
  keepClippedText: true,
  ocrEnabled: true,
  ocrBackend: "tesseract",
  ocrLanguage: "eng",
  continueOnPageError: true,
  ocrFailureFatal: false,
  quiet: true,
  extractImages: false,
  extractScreenshots: false,
  emitWordBoxes: true,
} as const;

export type LiteParsePdfParserOptions = {
  readSource?: (document: SourceDocument) => Promise<Uint8Array>;
  parseBytes?: (bytes: Uint8Array) => Promise<ParseResult>;
  now?: () => Date;
};

function resolveSourcePath(sourceRef: string): string {
  return resolve(sourceRef);
}

function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function readVerifiedSource(document: SourceDocument): Promise<Uint8Array> {
  const bytes = await readFile(resolveSourcePath(document.sourceRef));
  if (bytes.byteLength !== document.sizeBytes) {
    throw new SourceIntegrityError(
      "source_mismatch",
      "The source file size does not match the identified document.",
    );
  }
  if (sha256Hex(bytes) !== document.checksumSha256) {
    throw new SourceIntegrityError(
      "checksum_mismatch",
      "The source file checksum does not match the identified document.",
    );
  }
  return bytes;
}

class SourceIntegrityError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function failedDocument(
  document: SourceDocument,
  parser: { name: string; version: string },
  extractedAt: string,
  error: ExtractionMessage,
  elements: ExtractedDocument["elements"] = [],
  warnings: ExtractionMessage[] = [],
): ExtractedDocument {
  return extractedDocumentSchema.parse({
    documentId: document.documentId,
    source: document,
    elements,
    parser,
    extractedAt,
    status: "failed",
    warnings,
    errors: [error],
  });
}

function statusFor(errors: ExtractionMessage[], recoveredText: boolean): ExtractionStatus {
  if (errors.length === 0) {
    return "success";
  }
  return recoveredText ? "partial" : "failed";
}

function hasRecoveredText(elements: ExtractedDocument["elements"]): boolean {
  return elements.some((element) => {
    if (element.type === "paragraph" || element.type === "heading") {
      return element.text.length > 0;
    }
    if (element.type === "table") {
      return element.rows.some((row) => row.cells.some((cell) => cell.text.length > 0));
    }
    return false;
  });
}

function toMapPage(page: ParseResult["pages"][number]): MapPage {
  return {
    pageNum: page.pageNum,
    ...(page.pageLabel === undefined ? {} : { pageLabel: page.pageLabel }),
    textItems: page.textItems.map((item) => ({
      text: item.text,
      x: item.x,
      y: item.y,
      width: item.width,
      height: item.height,
      ...(typeof item.confidence === "number" ? { confidence: item.confidence } : {}),
      ...(item.words === undefined
        ? {}
        : {
            words: item.words.map((word) => ({
              text: word.text,
              x: word.x,
              y: word.y,
              width: word.width,
              height: word.height,
              ...(typeof word.confidence === "number" ? { confidence: word.confidence } : {}),
            })),
          }),
    })),
    ...(page.blocks === undefined
      ? {}
      : {
          blocks: page.blocks.map((block) => ({
            kind: block.kind,
            ...(block.level === undefined ? {} : { level: block.level }),
            ...(block.bbox === undefined ? {} : { bbox: block.bbox }),
            textItemIndices: block.textItemIndices,
            ...(block.marker === undefined ? {} : { marker: block.marker }),
            ...(block.ordered === undefined ? {} : { ordered: block.ordered }),
            ...(block.header === undefined ? {} : { header: block.header }),
            ...(block.rows === undefined ? {} : { rows: block.rows }),
          })),
        }),
  };
}

function isProgrammingError(error: unknown): boolean {
  return (
    error instanceof TypeError ||
    error instanceof ReferenceError ||
    error instanceof RangeError ||
    error instanceof SyntaxError
  );
}

function classifyParseError(error: unknown): ExtractionMessage {
  const message = error instanceof Error ? error.message.trim() : "The PDF could not be parsed.";
  const lowered = message.toLowerCase();
  if (lowered.includes("password") || lowered.includes("encrypted")) {
    return {
      code: "encrypted_document",
      message: message.length > 0 ? message : "The PDF is encrypted and requires a password.",
    };
  }
  return {
    code: "parse_failed",
    message: message.length > 0 ? message : "The PDF could not be parsed.",
  };
}

function missingPageErrors(result: ParseResult): ExtractionMessage[] {
  const seen = new Set<number>();
  for (const page of result.pages) {
    const pageIndex = page.pageNum - 1;
    if (pageIndex >= 0) {
      seen.add(pageIndex);
    }
  }
  for (const error of result.pageErrors) {
    const pageIndex = error.pageNum - 1;
    if (pageIndex >= 0) {
      seen.add(pageIndex);
    }
  }

  const missing: ExtractionMessage[] = [];
  for (let pageIndex = 0; pageIndex < result.totalPages; pageIndex += 1) {
    if (!seen.has(pageIndex)) {
      missing.push({
        code: "page_unreadable",
        message: `Page ${pageIndex + 1} was not returned by the parser.`,
        sourceLocation: { pdfPageIndex: pageIndex },
      });
    }
  }
  return missing;
}

/**
 * PDF parser that keeps LiteParse behind the canonical document contract.
 * `sourceRef` is a local filesystem path. The identified size and checksum
 * are verified before extraction.
 */
export class LiteParsePdfParser implements DocumentParser {
  readonly name = LITEPARSE_PDF_PARSER_NAME;
  readonly version = LITEPARSE_PDF_PARSER_VERSION;
  readonly supportedMimeTypes = [PDF_MIME_TYPE] as const;

  readonly #readSource: (document: SourceDocument) => Promise<Uint8Array>;
  readonly #parseBytes: (bytes: Uint8Array) => Promise<ParseResult>;
  readonly #now: () => Date;
  readonly #engine: LiteParse;

  constructor(options: LiteParsePdfParserOptions = {}) {
    this.#engine = new LiteParse(liteParsePdfConfig);
    this.#readSource = options.readSource ?? readVerifiedSource;
    this.#parseBytes =
      options.parseBytes ??
      (async (bytes) => {
        return this.#engine.parse(Buffer.from(bytes));
      });
    this.#now = options.now ?? (() => new Date());
  }

  supports(mimeType: string): boolean {
    return parserSupportsMimeType(this.supportedMimeTypes, mimeType);
  }

  resolvedConfig() {
    return this.#engine.getConfig();
  }

  async parse(document: SourceDocument): Promise<ExtractedDocument> {
    const extractedAt = this.#now().toISOString();
    const parser = { name: this.name, version: this.version };

    if (!this.supports(document.mimeType)) {
      return failedDocument(document, parser, extractedAt, {
        code: "unsupported_mime_type",
        message: "No parser accepted the media type.",
      });
    }

    let bytes: Uint8Array;
    try {
      bytes = await this.#readSource(document);
    } catch (error) {
      if (error instanceof SourceIntegrityError) {
        return failedDocument(document, parser, extractedAt, {
          code: error.code,
          message: error.message,
        });
      }
      return failedDocument(document, parser, extractedAt, {
        code: "source_unreadable",
        message: "The source file could not be read.",
      });
    }

    let result: ParseResult;
    try {
      result = await this.#parseBytes(bytes);
    } catch (error) {
      if (isProgrammingError(error)) {
        throw error;
      }
      return failedDocument(document, parser, extractedAt, classifyParseError(error));
    }

    const elements: ExtractedDocument["elements"] = [];
    const warnings: ExtractionMessage[] = [];
    for (const page of result.pages) {
      const mapped = mapLiteParsePage(toMapPage(page));
      elements.push(...mapped.elements);
      warnings.push(...mapped.warnings);
    }

    const errors = [...result.pageErrors.map(mapPageError), ...missingPageErrors(result)];
    const status = statusFor(errors, hasRecoveredText(elements));

    return extractedDocumentSchema.parse({
      documentId: document.documentId,
      source: document,
      elements,
      parser,
      extractedAt,
      status,
      warnings,
      errors,
    });
  }
}
