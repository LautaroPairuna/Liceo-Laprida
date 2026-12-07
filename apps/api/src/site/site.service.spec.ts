import type { PrismaService } from "../database/prisma.service.js";
import type { Course } from "../generated/prisma/client.js";
import { brandDefaults } from "./brand-defaults.js";
import type { CourseInput } from "./courses.js";
import { seedData } from "./defaults.js";
import { SITE_CACHE_TTL_MS, SiteService } from "./site.service.js";

const envMock = vi.hoisted(() => ({
  WEB_INTERNAL_URL: "http://web.test" as string | undefined,
  REVALIDATE_SECRET: "sec" as string | undefined,
}));
vi.mock("../config/env.js", () => ({ env: envMock }));

const course = {
  id: "excel",
  title: "Excel",
  category: "informatica",
  durationMonths: 3,
  hours: 72,
  formats: ["presencial"],
  ministry: false,
  practices: true,
  seats: 20,
  shift: "Tarde",
  matricula: 1,
  cuota: 1,
  requirements: [],
  start: new Date("2027-03-08T00:00:00.000Z"),
  image: "/x.webp",
  summary: "s",
  description: "d",
  outcomes: [],
  modules: [],
  position: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
} as Course;

function setup() {
  const prisma = {
    siteContent: {
      findMany: vi.fn().mockResolvedValue([{ key: "hero", value: { title: "Hola" } }]),
      upsert: vi.fn().mockResolvedValue({}),
    },
    course: {
      findMany: vi.fn().mockResolvedValue([course]),
      findFirst: vi.fn().mockResolvedValue(null),
      findUnique: vi.fn().mockResolvedValue(course),
      create: vi.fn().mockResolvedValue(course),
      update: vi.fn().mockResolvedValue(course),
      delete: vi.fn().mockResolvedValue(course),
      deleteMany: vi.fn().mockReturnValue("deleteMany"),
      upsert: vi.fn().mockReturnValue("upsert"),
    },
    $transaction: vi.fn().mockResolvedValue([]),
  };
  const service = new SiteService(prisma as unknown as PrismaService);
  return { prisma, service };
}

const input = { title: "Excel" } as unknown as CourseInput;

describe("SiteService cache", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("serves a second read within the TTL without hitting the DB", async () => {
    const { prisma, service } = setup();

    const first = await service.site();
    const second = await service.site();

    expect(second).toEqual(first);
    expect(first.content.hero).toEqual({ title: "Hola" });
    expect(first.courses).toHaveLength(1);
    expect(prisma.siteContent.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.course.findMany).toHaveBeenCalledTimes(1);
  });

  it("still resolves content per brand from the same cached rows", async () => {
    const { prisma, service } = setup();
    prisma.siteContent.findMany.mockResolvedValue([
      { key: "contact", value: "shared" },
      { key: "cima:contact", value: "cima" },
    ]);

    expect((await service.content("cima")).contact).toBe("cima");
    expect((await service.content("laprida")).contact).toBe("shared");
    expect(prisma.siteContent.findMany).toHaveBeenCalledTimes(1);
  });

  it("reads the DB again after the TTL", async () => {
    const { prisma, service } = setup();
    await service.site();

    vi.advanceTimersByTime(SITE_CACHE_TTL_MS - 1);
    await service.site();
    expect(prisma.course.findMany).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2);
    await service.site();
    expect(prisma.course.findMany).toHaveBeenCalledTimes(2);
    expect(prisma.siteContent.findMany).toHaveBeenCalledTimes(2);
  });

  const writes: [string, (service: SiteService) => Promise<unknown>][] = [
    ["updateContent", (s) => s.updateContent("hero", { title: "Nuevo" })],
    ["restoreContent", (s) => s.restoreContent("hero")],
    ["createCourse", (s) => s.createCourse(input)],
    ["updateCourse", (s) => s.updateCourse("excel", input)],
    ["removeCourse", (s) => s.removeCourse("excel")],
    ["restoreCourses", (s) => s.restoreCourses()],
  ];

  it.each(writes)("%s invalidates the cache so the next read hits the DB", async (_name, write) => {
    const { prisma, service } = setup();
    await service.site();
    prisma.siteContent.findMany.mockClear();
    prisma.course.findMany.mockClear();

    await write(service);
    await service.site();

    expect(prisma.siteContent.findMany).toHaveBeenCalledTimes(1);
    expect(prisma.course.findMany.mock.calls.length).toBeGreaterThanOrEqual(1);
  });

  it("does not cache a read that started before a write", async () => {
    const { prisma, service } = setup();
    let release!: (rows: unknown[]) => void;
    prisma.course.findMany.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));

    const stale = service.courses();
    await service.removeCourse("excel");
    release([course]);
    await stale;
    prisma.course.findMany.mockResolvedValue([]);

    expect(await service.courses()).toEqual([]);
  });

  it("does not cache a failed read", async () => {
    const { prisma, service } = setup();
    prisma.course.findMany.mockRejectedValueOnce(new Error("db down"));

    await expect(service.courses()).rejects.toThrow("db down");
    expect(await service.courses()).toHaveLength(1);
  });
});

describe("SiteService restoreContent", () => {
  const stored = (prisma: ReturnType<typeof setup>["prisma"]) =>
    prisma.siteContent.upsert.mock.calls[0]?.[0] as {
      where: { key: string };
      create: { key: string; value: unknown };
      update: { value: unknown };
    };

  it("restores the brand default for story on laprida", async () => {
    const { prisma, service } = setup();
    await service.restoreContent("story", "laprida");

    const call = stored(prisma);
    expect(call.where.key).toBe("laprida:story");
    expect(call.create.key).toBe("laprida:story");
    expect(call.create.value).toEqual(brandDefaults.laprida.story);
    expect(call.update.value).toEqual(brandDefaults.laprida.story);
    expect(JSON.stringify(call.create.value)).not.toContain("Red Cima");
  });

  it("restores the brand default for brand on laprida", async () => {
    const { prisma, service } = setup();
    await service.restoreContent("brand", "laprida");

    const call = stored(prisma);
    expect(call.where.key).toBe("laprida:brand");
    expect((call.create.value as { name: string }).name).toBe("Liceo Laprida");
  });

  it("falls back to the seed when the brand has no default for the key", async () => {
    const { prisma, service } = setup();
    await service.restoreContent("contact", "laprida");

    const call = stored(prisma);
    expect(call.where.key).toBe("laprida:contact");
    expect(call.create.value).toEqual(seedData().content.contact);
  });

  it("restores the seed story under the plain key without a brand", async () => {
    const { prisma, service } = setup();
    await service.restoreContent("story");

    const call = stored(prisma);
    expect(call.where.key).toBe("story");
    expect(call.create.value).toEqual(seedData().content.story);
  });
});

describe("SiteService web revalidation", () => {
  const fetchMock = vi.fn();
  beforeEach(() => {
    envMock.WEB_INTERNAL_URL = "http://web.test";
    envMock.REVALIDATE_SECRET = "sec";
    fetchMock.mockReset().mockResolvedValue({ ok: true, status: 204 });
    vi.stubGlobal("fetch", fetchMock);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("notifies the web once after a successful write", async () => {
    const { service } = setup();
    await service.removeCourse("excel");

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://web.test/revalidate");
    expect(init.method).toBe("POST");
    expect(init.headers).toEqual({ "x-revalidate-secret": "sec" });
  });

  it("does not notify when the write fails", async () => {
    const { prisma, service } = setup();
    prisma.course.delete.mockRejectedValue(new Error("db"));

    await expect(service.removeCourse("excel")).rejects.toThrow("db");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not fail the write when the web is down or answers 500", async () => {
    const { service } = setup();
    fetchMock.mockRejectedValueOnce(new Error("down"));
    await expect(service.removeCourse("excel")).resolves.not.toThrow();
    fetchMock.mockResolvedValueOnce({ ok: false, status: 500 });
    await expect(service.removeCourse("excel")).resolves.not.toThrow();
  });

  it("skips silently when the env is not configured", async () => {
    envMock.REVALIDATE_SECRET = undefined;
    const { service } = setup();
    await service.removeCourse("excel");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
