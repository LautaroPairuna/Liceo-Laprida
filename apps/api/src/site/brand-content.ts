import { BadRequestException } from "@nestjs/common";
import { brandDefaults } from "./brand-defaults.js";
import type { Format } from "./courses.js";

/** The two public sites deployed from this codebase. */
export const SITE_BRANDS = ["laprida", "cima"] as const;
export type SiteBrand = (typeof SITE_BRANDS)[number];

/** Formats each site sells. Mirrors the web's brand formats (apps/web/src/lib/brand.ts). */
export const BRAND_FORMATS: Record<SiteBrand, readonly Format[]> = {
  laprida: ["presencial"],
  cima: ["hibrido", "virtual"],
};

/** Whether a deploy sells a format; with no brand (combined site) every format is sold. */
export function brandOffers(brand: SiteBrand | undefined, format: Format) {
  return brand === undefined || BRAND_FORMATS[brand].includes(format);
}

/**
 * Sections each site edits on its own. They are stored as "<brand>:<key>"; until a
 * site saves its own version it shows the shared "<key>" row, so no data moves.
 */
export const BRAND_KEYS = [
  "hero",
  "learning",
  "reviews",
  "offers",
  "contact",
  "brand",
  "story",
  "seo",
] as const;

export function contentStorageKey(key: string, brand: SiteBrand | undefined) {
  return brand && (BRAND_KEYS as readonly string[]).includes(key) ? `${brand}:${key}` : key;
}

export function resolveContent<K extends string>(
  rows: { key: string; value: unknown }[],
  keys: readonly K[],
  defaults: Record<K, unknown>,
  brand: SiteBrand | undefined,
) {
  const stored = new Map(rows.map((row) => [row.key, row.value]));
  return Object.fromEntries(
    keys.map((key) => [
      key,
      stored.get(contentStorageKey(key, brand)) ??
        (brand ? brandDefaults[brand][key] : undefined) ??
        stored.get(key) ??
        defaults[key],
    ]),
  ) as Record<K, unknown>;
}

export function parseBrand(value: unknown): SiteBrand | undefined {
  if (value === undefined || value === "") return undefined;
  if (!SITE_BRANDS.includes(value as SiteBrand)) {
    throw new BadRequestException("Ese sitio no existe.");
  }
  return value as SiteBrand;
}
