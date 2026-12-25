import type { ExtractedDocument, SourceDocument } from "./types.ts";

/**
 * Contract for a format parser.
 *
 * The input is a source document that has already been identified.
 * Discovery, file reading, and the parsing library stay outside this type.
 * `supports` must agree with `supportedMimeTypes`.
 */
export interface DocumentParser {
  readonly name: string;
  readonly version: string;
  readonly supportedMimeTypes: readonly string[];
  supports(mimeType: string): boolean;
  parse(document: SourceDocument): Promise<ExtractedDocument>;
}

/** Trimmed, case-insensitive media-type match. Parameters such as `;charset=binary` do not match. */
export function parserSupportsMimeType(
  supportedMimeTypes: readonly string[],
  mimeType: string,
): boolean {
  const candidate = mimeType.trim().toLowerCase();
  return supportedMimeTypes.some(
    (supported) => supported.trim().toLowerCase() === candidate,
  );
}
