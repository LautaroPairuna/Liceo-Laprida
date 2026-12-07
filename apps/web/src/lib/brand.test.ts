import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { brandQuery, resolveBrand, scopeSite } from "./brand.ts";
import type { Category, Course, Site } from "./types.ts";

const course = (id: string, formats: Course["formats"]) => ({ id, formats }) as Course;
const category = (id: string, modes?: Category["modes"]) => ({ id, modes }) as Category;

const site = {
  content: {
    categories: [
      category("salud", ["presencial"]),
      category("digital", ["hibrido", "virtual"]),
      category("mixta", ["presencial", "virtual"]),
      category("legacy"),
    ],
  },
  courses: [
    course("enfermeria", ["presencial"]),
    course("marketing", ["virtual"]),
    course("contable", ["presencial", "hibrido"]),
    course("sin-formato", []),
  ],
} as unknown as Site;

const ids = (items: { id: string }[]) => items.map((item) => item.id);

describe("resolveBrand icons", () => {
  it("maps each brand to its icon folder, the combined site using Red Cima", () => {
    assert.equal(resolveBrand("laprida").icons, "laprida");
    assert.equal(resolveBrand("cima").icons, "cima");
    assert.equal(resolveBrand(undefined).icons, "cima");
    assert.equal(resolveBrand("all").icons, "cima");
  });
});

describe("resolveBrand", () => {
  it("maps SITE_BRAND values to each brand's formats", () => {
    assert.deepEqual(resolveBrand("laprida").formats, ["presencial"]);
    assert.deepEqual(resolveBrand("cima").formats, ["hibrido", "virtual"]);
  });

  it("keeps the combined site when the variable is empty or unknown", () => {
    assert.deepEqual(resolveBrand(undefined).formats, ["presencial", "hibrido", "virtual"]);
    assert.deepEqual(resolveBrand("otra").formats, ["presencial", "hibrido", "virtual"]);
  });
});

describe("brandQuery", () => {
  it("asks the API for one site's content, or the shared one for the combined site", () => {
    assert.equal(brandQuery("laprida"), "?marca=laprida");
    assert.equal(brandQuery("cima"), "?marca=cima");
    assert.equal(brandQuery("all"), "");
  });
});

describe("scopeSite", () => {
  it("shows Liceo Laprida only its in-person courses and areas", () => {
    const scoped = scopeSite(site, ["presencial"]);

    assert.deepEqual(ids(scoped.courses), ["enfermeria", "contable", "sin-formato"]);
    assert.deepEqual(scoped.courses[1].formats, ["presencial"]);
    assert.deepEqual(ids(scoped.content.categories), ["salud", "mixta", "legacy"]);
    assert.deepEqual(scoped.content.categories[1].modes, ["presencial"]);
  });

  it("shows Red Cima only its hybrid and virtual courses and areas", () => {
    const scoped = scopeSite(site, ["hibrido", "virtual"]);

    assert.deepEqual(ids(scoped.courses), ["marketing", "contable"]);
    assert.deepEqual(scoped.courses[1].formats, ["hibrido"]);
    assert.deepEqual(ids(scoped.content.categories), ["digital", "mixta"]);
    assert.deepEqual(scoped.content.categories[1].modes, ["virtual"]);
  });

  it("leaves the combined site untouched", () => {
    const scoped = scopeSite(site, ["presencial", "hibrido", "virtual"]);

    assert.deepEqual(ids(scoped.courses), ids(site.courses));
    assert.deepEqual(ids(scoped.content.categories), ids(site.content.categories));
  });
});
