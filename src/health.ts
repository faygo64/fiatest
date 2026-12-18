import { z } from "zod";

export const healthStatusSchema = z
  .object({
    status: z.literal("ok"),
    phase: z.literal("phase-0"),
  })
  .strict();

export type HealthStatus = z.infer<typeof healthStatusSchema>;

export function healthCheck(): HealthStatus {
  return healthStatusSchema.parse({
    status: "ok",
    phase: "phase-0",
  });
}
