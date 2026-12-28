import { createHash } from "node:crypto";
import { readdir, readFile, realpath, stat } from "node:fs/promises";
import { basename, extname, relative, resolve, sep } from "node:path";
import { sourceDocumentSchema } from "../../document/source-document.ts";
import type { SourceDocument } from "../../document/types.ts";

const PDF_MIME_TYPE = "application/pdf";
const DOCX_MIME_TYPE = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const DOCUMENT_ID_FROM_FILENAME = /^(DOC-\d{3})(?:[._-].+)?$/i;
const IGNORED_NAME = /^(?:\.|.*readme.*|thumbs\.db$)/i;

const MIME_BY_EXTENSION: Record<string, string> = {
  ".pdf": PDF_MIME_TYPE,
  ".docx": DOCX_MIME_TYPE,
  ".txt": "text/plain",
  ".md": "text/markdown",
  ".json": "application/json",
};

export type DiscoveredCorpusFile = {
  documentId: string;
  filename: string;
  absolutePath: string;
  sourceRef: string;
};

export type CorpusDiscoveryResult = {
  corpusDir: string;
  files: DiscoveredCorpusFile[];
};

function isInsideDirectory(root: string, candidate: string): boolean {
  const relativePath = relative(root, candidate);
  return relativePath === "" || (relativePath !== ".." && !relativePath.startsWith(`..${sep}`));
}

function sourceRefFor(absolutePath: string): string {
  const relativePath = relative(process.cwd(), absolutePath);
  if (relativePath.length > 0 && !relativePath.startsWith("..")) {
    return relativePath;
  }
  return absolutePath;
}

/**
 * Stable document identity from the corpus filename.
 * `DOC-001_employment_agreement_extracts.pdf` becomes `DOC-001`.
 * Enumeration order is never used.
 */
export function documentIdFromFilename(filename: string): string {
  const stem = filename.slice(0, filename.length - extname(filename).length);
  const match = DOCUMENT_ID_FROM_FILENAME.exec(stem);
  if (match?.[1] !== undefined) {
    return match[1].toUpperCase();
  }
  if (/^[A-Za-z0-9][A-Za-z0-9._:-]*$/.test(stem)) {
    return stem;
  }
  throw new Error(`Cannot derive a stable document id from filename "${filename}".`);
}

export function mimeTypeFromFilename(filename: string): string {
  return MIME_BY_EXTENSION[extname(filename).toLowerCase()] ?? "application/octet-stream";
}

export function sha256Hex(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function shouldIgnore(name: string): boolean {
  return IGNORED_NAME.test(name);
}

export async function discoverCorpusDocuments(corpusDir: string): Promise<CorpusDiscoveryResult> {
  const resolvedCorpus = await realpath(resolve(corpusDir));
  const corpusStat = await stat(resolvedCorpus);
  if (!corpusStat.isDirectory()) {
    throw new Error(`Corpus path is not a directory: ${corpusDir}`);
  }

  const entries = await readdir(resolvedCorpus, { withFileTypes: true });
  const files: DiscoveredCorpusFile[] = [];
  const seenIds = new Map<string, string>();

  for (const entry of entries) {
    if (shouldIgnore(entry.name) || entry.isDirectory()) {
      continue;
    }
    if (!entry.isFile() && !entry.isSymbolicLink()) {
      continue;
    }

    const absolutePath = await realpath(resolve(resolvedCorpus, entry.name));
    if (!isInsideDirectory(resolvedCorpus, absolutePath)) {
      throw new Error(`Refusing path outside the corpus directory: ${entry.name}`);
    }
    const fileStat = await stat(absolutePath);
    if (!fileStat.isFile()) {
      continue;
    }

    const filename = basename(absolutePath);
    const documentId = documentIdFromFilename(filename);
    const previous = seenIds.get(documentId);
    if (previous !== undefined) {
      throw new Error(`Duplicate document id ${documentId} from "${previous}" and "${filename}".`);
    }
    seenIds.set(documentId, filename);
    files.push({
      documentId,
      filename,
      absolutePath,
      sourceRef: sourceRefFor(absolutePath),
    });
  }

  files.sort((left, right) => {
    const byId = left.documentId.localeCompare(right.documentId, "en");
    return byId !== 0 ? byId : left.filename.localeCompare(right.filename, "en");
  });

  return { corpusDir: resolvedCorpus, files };
}

export async function identifySourceDocument(
  file: DiscoveredCorpusFile,
  discoveredAt: string,
): Promise<SourceDocument> {
  const bytes = await readFile(file.absolutePath);
  return sourceDocumentSchema.parse({
    documentId: file.documentId,
    filename: file.filename,
    mimeType: mimeTypeFromFilename(file.filename),
    sizeBytes: bytes.byteLength,
    checksumSha256: sha256Hex(bytes),
    sourceRef: file.sourceRef,
    discoveredAt,
  });
}
