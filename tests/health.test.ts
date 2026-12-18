import { describe, expect, it } from "vitest";
import { healthCheck } from "../src/health.ts";

describe("healthCheck", () => {
  it("reports that the Phase 0 environment is ready", () => {
    expect(healthCheck()).toEqual({
      status: "ok",
      phase: "phase-0",
    });
  });
});
