import { mkdtemp, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { extractedDocumentSchema } from "../../src/document/extracted-document.ts";
import { LiteParsePdfParser } from "../../src/document/liteparse-pdf-parser.ts";
import { ingestionReportSchema } from "../../src/ingestion/reporting/ingestion-report.ts";
import { runIngestion } from "../../src/ingestion/runner/ingestion-runner.ts";

const corpusDir = "tests/fixtures/synthetic-employment-corpus";

function comparableDocument(document: unknown) {
  const parsed = extractedDocumentSchema.parse(document);
  return {
    ...parsed,
    extractedAt: "omitted",
    source: { ...parsed.source, discoveredAt: "omitted" },
  };
}

describe("ingestion runner", () => {
  it("writes canonical JSON and a report for a small local corpus", async () => {
    const localCorpus = await mkdtemp(join(tmpdir(), "fia-ingest-corpus-"));
    const outputDir = await mkdtemp(join(tmpdir(), "fia-ingest-out-"));
    await writeFile(
      join(localCorpus, "DOC-001_single.pdf"),
      await readFile("tests/fixtures/pdf/single-page.pdf"),
    );
    await writeFile(join(localCorpus, "DOC-002_notes.txt"), "unsupported notes");

    const result = await runIngestion({
      corpusDir: localCorpus,
      outputDir,
      now: () => new Date("2026-12-28T04:00:00.000Z"),
    });

    expect(ingestionReportSchema.parse(result.report)).toEqual(result.report);
    expect(result.report.counts).toEqual({
      discovered: 2,
      success: 1,
      partial: 0,
      failed: 0,
      unsupported: 1,
    });
    expect(result.report.documents.map((document) => document.documentId)).toEqual(["DOC-001", "DOC-002"]);

    const extracted = extractedDocumentSchema.parse(
      JSON.parse(await readFile(join(outputDir, "documents", "DOC-001.json"), "utf8")),
    );
    expect(extracted.status).toBe("success");
    expect(extracted.elements[1]).toMatchObject({ type: "heading", text: "Employment Agreement" });

    const unsupported = extractedDocumentSchema.parse(
      JSON.parse(await readFile(join(outputDir, "documents", "DOC-002.json"), "utf8")),
    );
    expect(unsupported.status).toBe("failed");
    expect(unsupported.errors[0]?.code).toBe("unsupported_mime_type");
    expect(unsupported.elements).toEqual([]);
  });

  it("produces equivalent canonical output when the same corpus is ingested twice", async () => {
    const firstDir = await mkdtemp(join(tmpdir(), "fia-ingest-a-"));
    const secondDir = await mkdtemp(join(tmpdir(), "fia-ingest-b-"));
    const parser = new LiteParsePdfParser();

    const first = await runIngestion({ corpusDir, outputDir: firstDir, parser });
    const second = await runIngestion({ corpusDir, outputDir: secondDir, parser });

    expect(first.report.documents.map((document) => document.documentId)).toEqual(
      second.report.documents.map((document) => document.documentId),
    );
    expect(first.report.documents.map((document) => document.checksumSha256)).toEqual(
      second.report.documents.map((document) => document.checksumSha256),
    );
    expect(first.documents.map(comparableDocument)).toEqual(second.documents.map(comparableDocument));
    expect(first.report.counts).toEqual(second.report.counts);
    expect(first.report.documents.map((document) => document.status)).toEqual(
      second.report.documents.map((document) => document.status),
    );
  }, 30_000);
});
