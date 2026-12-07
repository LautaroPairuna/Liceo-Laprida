const base = {
  DATABASE_URL: "postgresql://user:pass@localhost:5432/db",
  BETTER_AUTH_SECRET: "a".repeat(32),
};

vi.hoisted(() => {
  process.env.DATABASE_URL ??= "postgresql://user:pass@localhost:5432/db";
  process.env.BETTER_AUTH_SECRET ??= "a".repeat(32);
});

describe("parseEnv SITE_BRAND", () => {
  it("reads the brand from NEXT_PUBLIC_SITE_BRAND", async () => {
    const { parseEnv } = await import("./env.js");
    expect(parseEnv({ ...base, NEXT_PUBLIC_SITE_BRAND: "cima" }).SITE_BRAND).toBe("cima");
    expect(parseEnv({ ...base, NEXT_PUBLIC_SITE_BRAND: "laprida" }).SITE_BRAND).toBe("laprida");
  });

  it("is undefined (combined site) when empty or missing", async () => {
    const { parseEnv } = await import("./env.js");
    expect(parseEnv({ ...base, NEXT_PUBLIC_SITE_BRAND: "" }).SITE_BRAND).toBeUndefined();
    expect(parseEnv(base).SITE_BRAND).toBeUndefined();
  });

  it("rejects an unknown brand with a clear message", async () => {
    const { parseEnv } = await import("./env.js");
    expect(() => parseEnv({ ...base, NEXT_PUBLIC_SITE_BRAND: "otra" })).toThrow(
      /NEXT_PUBLIC_SITE_BRAND/,
    );
  });
});

describe("parseEnv revalidation", () => {
  it("treats REVALIDATE_SECRET and WEB_INTERNAL_URL as optional, empty meaning unset", async () => {
    const { parseEnv } = await import("./env.js");
    const empty = parseEnv({ ...base, REVALIDATE_SECRET: "", WEB_INTERNAL_URL: "" });
    expect(empty.REVALIDATE_SECRET).toBeUndefined();
    expect(empty.WEB_INTERNAL_URL).toBeUndefined();
    const set = parseEnv({
      ...base,
      REVALIDATE_SECRET: "x",
      WEB_INTERNAL_URL: "http://127.0.0.1:3000",
    });
    expect(set.REVALIDATE_SECRET).toBe("x");
    expect(set.WEB_INTERNAL_URL).toBe("http://127.0.0.1:3000");
    expect(() => parseEnv({ ...base, WEB_INTERNAL_URL: "nope" })).toThrow(/WEB_INTERNAL_URL/);
  });
});
