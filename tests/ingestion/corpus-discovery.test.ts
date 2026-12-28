import { mkdir, mkdtemp, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  discoverCorpusDocuments,
  documentIdFromFilename,
  identifySourceDocument,
  mimeTypeFromFilename,
} from "../../src/ingestion/discovery/corpus-discovery.ts";

async function tempCorpus(): Promise<string> {
  return mkdtemp(join(tmpdir(), "fia-corpus-"));
}

describe("corpus discovery", () => {
  it("derives stable document ids from DOC filenames", () => {
    expect(documentIdFromFilename("DOC-001_employment_agreement_extracts.pdf")).toBe("DOC-001");
    expect(documentIdFromFilename("DOC-019_post_termination_correspondence.pdf")).toBe("DOC-019");
    expect(mimeTypeFromFilename("notes.PDF")).toBe("application/pdf");
  });

  it("discovers documents in stable id order and ignores readme and hidden files", async () => {
    const corpusDir = await tempCorpus();
    await writeFile(join(corpusDir, "DOC-002_later.pdf"), "two");
    await writeFile(join(corpusDir, "DOC-001_first.pdf"), "one");
    await writeFile(join(corpusDir, "fia-corpus-readme.pdf"), "readme");
    await writeFile(join(corpusDir, ".DS_Store"), "hidden");
    await mkdir(join(corpusDir, "nested"));
    await writeFile(join(corpusDir, "nested", "DOC-099_ignored.pdf"), "nested");

    const discovered = await discoverCorpusDocuments(corpusDir);
    expect(discovered.files.map((file) => file.documentId)).toEqual(["DOC-001", "DOC-002"]);
    expect(discovered.files.map((file) => file.filename)).toEqual([
      "DOC-001_first.pdf",
      "DOC-002_later.pdf",
    ]);
  });

  it("identifies checksum, size, and mime type from the original bytes", async () => {
    const corpusDir = await tempCorpus();
    await writeFile(join(corpusDir, "DOC-001_first.pdf"), "abc");
    const discovered = await discoverCorpusDocuments(corpusDir);
    const file = discovered.files[0];
    expect(file).toBeDefined();
    if (file === undefined) {
      return;
    }

    const source = await identifySourceDocument(file, "2026-12-28T04:00:00.000Z");
    expect(source).toMatchObject({
      documentId: "DOC-001",
      filename: "DOC-001_first.pdf",
      mimeType: "application/pdf",
      sizeBytes: 3,
      checksumSha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    });
  });

  it("discovers the synthetic employment corpus without the readme PDF", async () => {
    const discovered = await discoverCorpusDocuments("tests/fixtures/synthetic-employment-corpus");
    expect(discovered.files.map((file) => file.documentId)).toEqual([
      "DOC-001",
      "DOC-002",
      "DOC-003",
      "DOC-004",
      "DOC-005",
      "DOC-006",
      "DOC-007",
      "DOC-008",
      "DOC-009",
      "DOC-010",
      "DOC-011",
      "DOC-012",
      "DOC-013",
      "DOC-014",
      "DOC-015",
      "DOC-016",
      "DOC-017",
      "DOC-018",
      "DOC-019",
    ]);
    expect(discovered.files.every((file) => file.filename.endsWith(".pdf"))).toBe(true);
  });

  it("refuses a symlink that resolves outside the corpus directory", async () => {
    const corpusDir = await tempCorpus();
    const outsideDir = await tempCorpus();
    const outsideFile = join(outsideDir, "DOC-001_outside.pdf");
    await writeFile(outsideFile, "outside");
    await symlink(outsideFile, join(corpusDir, "DOC-001_outside.pdf"));

    await expect(discoverCorpusDocuments(corpusDir)).rejects.toThrow(/outside the corpus directory/);
  });
});
