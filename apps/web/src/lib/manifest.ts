import type { MetadataRoute } from "next";
import type { Brand } from "./brand.ts";

/** Web app manifest for one brand: its name, description and transparent icon set. */
export function buildManifest(brand: Brand): MetadataRoute.Manifest {
  return {
    name: brand.name,
    short_name: brand.name,
    description: brand.description,
    lang: "es-AR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    theme_color: "#ffffff",
    background_color: "#ffffff",
    icons: [192, 512].map((size) => ({
      src: `/icons/${brand.icons}/icon-${size}.png`,
      sizes: `${size}x${size}`,
      type: "image/png",
      purpose: "any" as const,
    })),
  };
}
