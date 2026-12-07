import {
  BRAND_FORMATS,
  brandOffers,
  contentStorageKey,
  parseBrand,
  resolveContent,
} from "./brand-content.js";
import { brandDefaults } from "./brand-defaults.js";

// "contact" is per-brand but has no brand defaults, so rows and the seed decide.
const defaults = { contact: { title: "Default" }, categories: { title: "Historia" } };
const keys = ["contact", "categories"] as const;

describe("contentStorageKey", () => {
  it("prefixes per-site sections with the brand", () => {
    expect(contentStorageKey("hero", "cima")).toBe("cima:hero");
    expect(contentStorageKey("story", "laprida")).toBe("laprida:story");
    expect(contentStorageKey("contact", "laprida")).toBe("laprida:contact");
  });

  it("keeps shared sections and brandless requests on the plain key", () => {
    expect(contentStorageKey("categories", "cima")).toBe("categories");
    expect(contentStorageKey("categories", "laprida")).toBe("categories");
    expect(contentStorageKey("hero", undefined)).toBe("hero");
  });
});

describe("resolveContent", () => {
  it("prefers the brand's own row, then the shared row, then the default", () => {
    const rows = [
      { key: "contact", value: { title: "Compartido" } },
      { key: "cima:contact", value: { title: "Solo Cima" } },
    ];

    expect(resolveContent(rows, keys, defaults, "cima").contact).toEqual({ title: "Solo Cima" });
    expect(resolveContent(rows, keys, defaults, "laprida").contact).toEqual({ title: "Compartido" });
    expect(resolveContent([], keys, defaults, "laprida").contact).toEqual({ title: "Default" });
  });

  it("returns the shared content when no brand is asked for", () => {
    const rows = [
      { key: "contact", value: { title: "Compartido" } },
      { key: "cima:contact", value: { title: "Solo Cima" } },
    ];

    expect(resolveContent(rows, keys, defaults, undefined).contact).toEqual({ title: "Compartido" });
  });

  it("ignores another brand's row for shared sections", () => {
    const rows = [{ key: "cima:categories", value: { title: "No debería" } }];

    expect(resolveContent(rows, keys, defaults, "cima").categories).toEqual({ title: "Historia" });
  });
});

describe("resolveContent brand defaults", () => {
  const sharedRows = [
    { key: "brand", value: { name: "Red Cima", short: "RC", tagline: "T" } },
    { key: "story", value: { title: "Red Cima reúne" } },
  ];
  const sharedKeys = ["brand", "story"] as const;
  const sharedDefaults = { brand: { name: "Red Cima" }, story: { title: "Red Cima reúne" } };

  it("gives laprida its own defaults over the shared rows", () => {
    const content = resolveContent(sharedRows, sharedKeys, sharedDefaults, "laprida");

    expect(content.brand).toMatchObject({ name: "Liceo Laprida", short: "LL" });
    expect(JSON.stringify(content.story)).not.toContain("Red Cima");
  });

  it("lets a stored brand row win over the brand default", () => {
    const rows = [...sharedRows, { key: "laprida:story", value: { title: "Propia" } }];

    expect(resolveContent(rows, sharedKeys, sharedDefaults, "laprida").story).toEqual({
      title: "Propia",
    });
  });

  it("keeps the shared row for cima and for the combined site", () => {
    expect(resolveContent(sharedRows, sharedKeys, sharedDefaults, "cima").story).toEqual({
      title: "Red Cima reúne",
    });
    expect(resolveContent(sharedRows, sharedKeys, sharedDefaults, undefined).brand).toEqual(
      sharedRows[0]?.value,
    );
  });

  it("never mentions Cima in the laprida defaults", () => {
    expect(JSON.stringify(brandDefaults.laprida)).not.toMatch(/cima/i);
  });
});

describe("resolveContent seo", () => {
  const keys = ["seo"] as const;

  it("returns each brand's own Google texts by default", () => {
    expect(resolveContent([], keys, { seo: undefined }, "laprida").seo).toEqual({
      title: "Liceo Laprida | Cursos presenciales en San Juan",
      description:
        "Liceo Profesional Laprida. Cursos presenciales con salida laboral en San Juan Capital.",
    });
    expect(resolveContent([], keys, { seo: undefined }, "cima").seo).toEqual({
      title: "Red Cima | Cursos híbridos y virtuales",
      description: "Red Cima. Formación práctica con salida laboral, en cursos híbridos y virtuales.",
    });
  });

  it("lets a saved brand row win", () => {
    const rows = [{ key: "cima:seo", value: { title: "Mío", description: "Propio" } }];
    expect(resolveContent(rows, keys, { seo: undefined }, "cima").seo).toEqual({
      title: "Mío",
      description: "Propio",
    });
  });

  it("stores seo per brand", () => {
    expect(contentStorageKey("seo", "laprida")).toBe("laprida:seo");
  });
});

describe("parseBrand", () => {
  it("accepts the two brands and an absent value", () => {
    expect(parseBrand("laprida")).toBe("laprida");
    expect(parseBrand("cima")).toBe("cima");
    expect(parseBrand(undefined)).toBeUndefined();
    expect(parseBrand("")).toBeUndefined();
  });

  it("rejects an unknown brand", () => {
    expect(() => parseBrand("otra")).toThrow("Ese sitio no existe.");
  });
});

describe("brandOffers", () => {
  it("maps each brand to the formats it sells", () => {
    expect(BRAND_FORMATS.laprida).toEqual(["presencial"]);
    expect(BRAND_FORMATS.cima).toEqual(["hibrido", "virtual"]);
  });

  it("accepts only the brand's formats, and anything without a brand", () => {
    expect(brandOffers("laprida", "presencial")).toBe(true);
    expect(brandOffers("laprida", "virtual")).toBe(false);
    expect(brandOffers("cima", "hibrido")).toBe(true);
    expect(brandOffers("cima", "presencial")).toBe(false);
    expect(brandOffers(undefined, "virtual")).toBe(true);
  });
});

describe("resolveContent hero", () => {
  const keys = ["hero"] as const;
  const shared = [
    {
      key: "hero",
      value: { notes: ["Turnos mañana, tarde y noche", "Modalidad presencial, híbrida y virtual"] },
    },
  ];

  it("gives each brand its own hero notes when it has no row", () => {
    const laprida = resolveContent(shared, keys, { hero: undefined }, "laprida").hero as {
      title: string;
      notes: string[];
    };
    const cima = resolveContent(shared, keys, { hero: undefined }, "cima").hero as {
      title: string;
      notes: string[];
    };

    expect(laprida.notes).toEqual([
      "Inscripciones abiertas",
      "Turnos mañana, tarde y noche",
      "Sede en San Juan Capital",
    ]);
    expect(cima.notes).toEqual([
      "Inscripciones abiertas",
      "Campus disponible las 24 h",
      "Clases en vivo por Zoom",
    ]);
    expect(laprida.title).toBe("Aprendé un oficio. Empezá algo *propio*.");
    expect(cima.title).toBe("Aprendé un oficio. Empezá algo *propio*.");
    expect(JSON.stringify(laprida)).not.toMatch(/h[ií]brid|virtual|cima/i);
  });

  it("lets a saved brand hero win", () => {
    const rows = [...shared, { key: "cima:hero", value: { notes: ["Propia"] } }];

    expect(resolveContent(rows, keys, { hero: undefined }, "cima").hero).toEqual({
      notes: ["Propia"],
    });
  });
});
