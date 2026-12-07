import type { SiteContent } from "./types.ts";

export type SeoTexts = { title: string; description: string };

/** Google texts from the saved content; a blank or missing field falls back to the brand's own. */
export function resolveSeo(
  seo: Partial<SiteContent["seo"]> | undefined,
  fallback: SeoTexts,
): SeoTexts {
  return {
    title: seo?.title?.trim() || fallback.title,
    description: seo?.description?.trim() || fallback.description,
  };
}
