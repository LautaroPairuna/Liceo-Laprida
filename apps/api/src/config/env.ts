import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import { SITE_BRANDS, type SiteBrand } from "../site/brand-content.js";

for (const file of [resolve(process.cwd(), "../../.env"), resolve(process.cwd(), ".env")]) {
  if (existsSync(file)) process.loadEnvFile(file);
}

const optionalSecret = z
  .string()
  .optional()
  .transform((value) => value || undefined);

const siteBrand = z.preprocess(
  (value) => value || undefined,
  z
    .enum(SITE_BRANDS, { error: `Debe ser ${SITE_BRANDS.join(" o ")} (o quedar vacía).` })
    .optional(),
);

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url(),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(5),
  REDIS_URL: z.url().default("redis://localhost:6379"),
  PUBLIC_SITE_URL: z.url().default("http://localhost:3000"),
  BETTER_AUTH_SECRET: z.string().min(32),
  UPLOADS_DIR: z.string().default("./uploads"),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(5_000_000),
  TRUSTED_PROXIES: z
    .string()
    .default("127.0.0.1,::1,10.0.0.0/8,172.16.0.0/12,192.168.0.0/16")
    .transform((value) =>
      value
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  MP_ACCESS_TOKEN: optionalSecret,
  MP_WEBHOOK_SECRET: optionalSecret,
  ADMIN_TEMP_PASSWORD: optionalSecret,
  /** Shared with the web: lets the API ask it to drop its cached site data after an admin save. */
  REVALIDATE_SECRET: optionalSecret,
  WEB_INTERNAL_URL: z.preprocess((value) => value || undefined, z.url().optional()),
  /** Same variable the web build reads: the brand this container serves and charges for. */
  NEXT_PUBLIC_SITE_BRAND: siteBrand,
});

export type Env = z.infer<typeof schema> & { SITE_BRAND: SiteBrand | undefined };

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = schema.safeParse(source);
  if (!result.success) {
    throw new Error(`Variables de entorno inválidas:\n${z.prettifyError(result.error)}`);
  }
  return { ...result.data, SITE_BRAND: result.data.NEXT_PUBLIC_SITE_BRAND };
}

export const env = parseEnv(process.env);
