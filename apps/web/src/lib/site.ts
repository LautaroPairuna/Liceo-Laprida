import "server-only";
import { cache } from "react";
import { brandQuery, scopeSite, siteBrand } from "./brand";
import type { Site } from "./types";

export const SITE_TAG = "site";

const apiUrl = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

export const getSite = cache(async (): Promise<Site> => {
  const response = await fetch(`${apiUrl}/api/site${brandQuery(siteBrand.id)}`, {
    next: { revalidate: 300, tags: [SITE_TAG] },
  });
  if (!response.ok) throw new Error(`[sitio] la API respondió ${response.status}`);
  return scopeSite(await response.json(), siteBrand.formats);
});

export async function getCourse(id: string) {
  const { courses, content } = await getSite();
  const course = courses.find((item) => item.id === id);
  return course ? { course, content, courses } : null;
}
