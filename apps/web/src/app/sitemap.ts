import type { MetadataRoute } from "next";
import { siteBrand } from "@/lib/brand";
import { getSite } from "@/lib/site";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { courses } = await getSite();
  return [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    ...siteBrand.formats.map((modality) => ({
      url: `${siteUrl}/cursos?modalidad=${modality}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...courses.map((course) => ({
      url: `${siteUrl}/cursos/${course.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
