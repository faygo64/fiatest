import { config as loadEnv } from "dotenv";
import { healthCheck } from "./health.ts";

loadEnv({ quiet: true });

console.log(JSON.stringify(healthCheck()));
