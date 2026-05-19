import { config } from "dotenv";
import { z } from "zod";

config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.preprocess(
    (val) => {
      if (val === undefined || val === null || val === "") return undefined;
      const num = Number(val);
      return isNaN(num) ? val : num;
    },
    z.union([z.number(), z.string()]).default(4000)
  ),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z
    .string()
    .optional()
    .transform((v) => (typeof v === "string" && v.trim() !== "" ? v.trim() : undefined)),
  JWT_SECRET: z.string().min(16),
  JWT_EXPIRES_IN: z.string().default("7d"),
  CORS_ORIGIN: z
    .string()
    .default("http://localhost:5173")
    .transform((val) => val.replace(/\/$/, "")),
});

export const env = schema.parse(process.env);
