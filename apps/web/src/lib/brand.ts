import type { Format, Site } from "./types.ts";

/**
 * One codebase, one deploy per brand: NEXT_PUBLIC_SITE_BRAND picks which formats
 * the public site shows. "laprida" is the in-person school, "cima" the digital
 * network; empty keeps the combined site. It is read at build time.
 */
export type BrandId = "laprida" | "cima" | "all";

export type Brand = {
  id: BrandId;
  name: string;
  formats: Format[];
  title: string;
  description: string;
  logo: string;
  /** Folder under /icons holding this brand's favicons; the combined site uses Red Cima's. */
  icons: "laprida" | "cima";
  ogImage: { url: string; alt: string; width?: number; height?: number };
};

const brands: Record<BrandId, Brand> = {
  laprida: {
    id: "laprida",
    name: "Liceo Laprida",
    formats: ["presencial"],
    title: "Liceo Laprida | Cursos presenciales en San Juan",
    description:
      "Liceo Profesional Laprida. Cursos presenciales con salida laboral en San Juan Capital.",
    logo: "/logo.png",
    icons: "laprida",
    ogImage: { url: "/logo.png", alt: "Liceo Profesional Laprida" },
  },
  cima: {
    id: "cima",
    name: "Red Cima",
    formats: ["hibrido", "virtual"],
    title: "Red Cima | Cursos híbridos y virtuales",
    description: "Red Cima. Formación práctica con salida laboral, en cursos híbridos y virtuales.",
    logo: "/red-cima-logo.png",
    icons: "cima",
    ogImage: {
      url: "/og-red-cima.png",
      alt: "Red Cima. El que sabe sube",
      width: 1200,
      height: 630,
    },
  },
  all: {
    id: "all",
    name: "Red Cima",
    formats: ["presencial", "hibrido", "virtual"],
    title: "Red Cima | Cursos y oficios en San Juan",
    description:
      "Red Cima. Formación práctica y cursos con salida laboral. Presencial en el Liceo Laprida, San Juan, y también híbrido y virtual.",
    logo: "/red-cima-logo.png",
    icons: "cima",
    ogImage: {
      url: "/og-red-cima.png",
      alt: "Red Cima. El que sabe sube",
      width: 1200,
      height: 630,
    },
  },
};

export function resolveBrand(value: string | undefined): Brand {
  return value === "laprida" || value === "cima" ? brands[value] : brands.all;
}

export const siteBrand = resolveBrand(process.env.NEXT_PUBLIC_SITE_BRAND);

/** The two editable sites, and the sections each one keeps on its own (see the API's BRAND_KEYS). */
export type EditableBrand = Exclude<BrandId, "all">;
export const editableBrands: { id: EditableBrand; name: string }[] = [
  { id: "laprida", name: brands.laprida.name },
  { id: "cima", name: brands.cima.name },
];
export const brandSections = [
  "hero",
  "learning",
  "reviews",
  "offers",
  "contact",
  "brand",
  "story",
  "seo",
];

/** Query string that asks the API for one site's content; empty for the combined site. */
export const brandQuery = (brand: BrandId) => (brand === "all" ? "" : `?marca=${brand}`);

export const hasFormat = (format: Format) => siteBrand.formats.includes(format);

const within = (formats: Format[], allowed: Format[]) =>
  formats.filter((format) => allowed.includes(format));

/** Keeps only the courses and areas the brand offers, trimmed to its formats. */
export function scopeSite(site: Site, allowed: Format[]): Site {
  const courses = site.courses.flatMap((course) => {
    const formats = within(course.formats?.length ? course.formats : ["presencial"], allowed);
    return formats.length ? [{ ...course, formats }] : [];
  });
  const categories = site.content.categories.flatMap((category) => {
    if (!category.modes) return allowed.includes("presencial") ? [category] : [];
    const modes = within(category.modes, allowed);
    return modes.length ? [{ ...category, modes }] : [];
  });
  return { ...site, courses, content: { ...site.content, categories } };
}
