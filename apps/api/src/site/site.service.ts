import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { env } from "../config/env.js";
import { PrismaService } from "../database/prisma.service.js";
import { toCourseRow } from "../database/seed-data.js";
import type { Prisma } from "../generated/prisma/client.js";
import { contentStorageKey, resolveContent, type SiteBrand } from "./brand-content.js";
import { brandDefaults } from "./brand-defaults.js";
import { type CourseInput, toCourseData, toPublicCourse, uniqueSlug } from "./courses.js";
import { seedData } from "./defaults.js";
import { notifyWebRevalidate } from "./web-revalidator.js";

export const CONTENT_KEYS = [
  "hero",
  "learning",
  "story",
  "reviews",
  "contact",
  "offers",
  "categories",
  "catalogCopy",
  "brand",
  "seo",
] as const;
export type ContentKey = (typeof CONTENT_KEYS)[number];

export const SITE_CACHE_TTL_MS = 60_000;

type ContentRows = { key: string; value: Prisma.JsonValue }[];
type PublicCourses = ReturnType<typeof toPublicCourse>[];
type CacheEntry<T> = { expiresAt: number; value: Promise<T> };

@Injectable()
export class SiteService {
  // In-process cache: assumes a single API instance; the TTL covers outside writes.
  private contentCache?: CacheEntry<ContentRows>;
  private coursesCache?: CacheEntry<PublicCourses>;
  private generation = 0;

  constructor(private readonly prisma: PrismaService) {}

  private invalidate() {
    this.generation++;
    this.contentCache = undefined;
    this.coursesCache = undefined;
  }

  private async write<T>(operation: () => Promise<T>): Promise<T> {
    let result: T;
    try {
      result = await operation();
    } finally {
      this.invalidate();
    }
    notifyWebRevalidate(env);
    return result;
  }

  private cached<T>(
    entry: CacheEntry<T> | undefined,
    load: () => Promise<T>,
    store: (entry: CacheEntry<T> | undefined) => void,
  ): Promise<T> {
    if (entry && entry.expiresAt > Date.now()) return entry.value;
    const generation = this.generation;
    const value = load();
    const fresh = { expiresAt: Date.now() + SITE_CACHE_TTL_MS, value };
    // A load that started before a write must not be cached after it.
    if (generation === this.generation) store(fresh);
    value.catch(() => {
      if (generation === this.generation) store(undefined);
    });
    return value;
  }

  async site(brand?: SiteBrand) {
    const [content, courses] = await Promise.all([this.content(brand), this.courses()]);
    return { content, courses };
  }

  async content(brand?: SiteBrand) {
    const rows = await this.cached(
      this.contentCache,
      () => this.prisma.siteContent.findMany({ select: { key: true, value: true } }),
      (entry) => {
        this.contentCache = entry;
      },
    );
    return resolveContent(rows, CONTENT_KEYS, seedData().content, brand);
  }

  async courses() {
    return this.cached(
      this.coursesCache,
      async () => {
        const rows = await this.prisma.course.findMany({
          orderBy: [{ position: "asc" }, { createdAt: "asc" }],
        });
        return rows.map(toPublicCourse);
      },
      (entry) => {
        this.coursesCache = entry;
      },
    );
  }

  async course(id: string) {
    const row = await this.prisma.course.findUnique({ where: { id } });
    if (!row) throw new NotFoundException("Ese curso no está en el catálogo.");
    return toPublicCourse(row);
  }

  async updateContent(key: ContentKey, value: Prisma.InputJsonValue, brand?: SiteBrand) {
    const storageKey = contentStorageKey(key, brand);
    await this.write(() =>
      this.prisma.siteContent.upsert({
        where: { key: storageKey },
        create: { key: storageKey, value },
        update: { value },
      }),
    );
    return value;
  }

  async restoreContent(key: ContentKey, brand?: SiteBrand) {
    const branded = brand ? brandDefaults[brand]?.[key] : undefined;
    const value = (branded ?? seedData().content[key]) as Prisma.InputJsonValue;
    return this.updateContent(key, value, brand);
  }

  async createCourse(input: CourseInput) {
    const taken = new Set(
      (await this.prisma.course.findMany({ select: { id: true } })).map((row) => row.id),
    );
    const first = await this.prisma.course.findFirst({
      orderBy: { position: "asc" },
      select: { position: true },
    });
    const row = await this.write(() =>
      this.prisma.course.create({
        data: {
          ...toCourseData(input),
          id: uniqueSlug(input.title, taken),
          position: (first?.position ?? 0) - 1,
        },
      }),
    );
    return toPublicCourse(row);
  }

  async updateCourse(id: string, input: CourseInput) {
    await this.course(id);
    const row = await this.write(() =>
      this.prisma.course.update({ where: { id }, data: toCourseData(input) }),
    );
    return toPublicCourse(row);
  }

  async removeCourse(id: string) {
    await this.course(id);
    await this.write(() => this.prisma.course.delete({ where: { id } }));
  }

  async restoreCourses() {
    const rows = seedData().courses.map(toCourseRow);
    const ids = rows.map((row) => row.id);
    await this.write(() =>
      this.prisma.$transaction([
        this.prisma.course.deleteMany({ where: { id: { notIn: ids } } }),
        ...rows.map(({ id, ...data }) =>
          this.prisma.course.upsert({ where: { id }, create: { id, ...data }, update: data }),
        ),
      ]),
    );
    return this.courses();
  }

  assertContentKey(key: string): ContentKey {
    if (!CONTENT_KEYS.includes(key as ContentKey)) {
      throw new BadRequestException("Esa sección no existe.");
    }
    return key as ContentKey;
  }
}
