import { resolve } from "node:path";
import { runIngestion } from "../../src/ingestion/runner/ingestion-runner.ts";

function argumentValue(flag: string, fallback: string): string {
  const index = process.argv.indexOf(flag);
  if (index === -1) {
    return fallback;
  }
  const value = process.argv[index + 1];
  if (value === undefined || value.startsWith("--")) {
    throw new Error(`Missing value for ${flag}`);
  }
  return value;
}

const corpusDir = resolve(argumentValue("--corpus", "tests/fixtures/synthetic-employment-corpus"));
const outputDir = resolve(argumentValue("--output", "outputs/ingestion"));

const result = await runIngestion({ corpusDir, outputDir });
const { counts } = result.report;

console.log(
  JSON.stringify(
    {
      outputDir,
      discovered: counts.discovered,
      success: counts.success,
      partial: counts.partial,
      failed: counts.failed,
      unsupported: counts.unsupported,
      report: resolve(outputDir, "report.json"),
    },
    null,
    2,
  ),
);

if (counts.failed > 0 || counts.unsupported > 0 || counts.partial > 0) {
  process.exitCode = 1;
}
