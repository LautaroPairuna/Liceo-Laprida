import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveBrand } from "./brand.ts";
import { buildManifest } from "./manifest.ts";

describe("buildManifest", () => {
  it("names the app after the Laprida brand and never mentions Red Cima", () => {
    const manifest = buildManifest(resolveBrand("laprida"));
    assert.equal(manifest.name, "Liceo Laprida");
    assert.equal(manifest.short_name, "Liceo Laprida");
    assert.ok(!JSON.stringify(manifest).includes("Cima"));
    assert.deepEqual(
      manifest.icons?.map((icon) => icon.src),
      ["/icons/laprida/icon-192.png", "/icons/laprida/icon-512.png"],
    );
  });

  it("uses the Red Cima identity for cima and for the combined site", () => {
    for (const value of ["cima", undefined]) {
      const manifest = buildManifest(resolveBrand(value));
      assert.equal(manifest.name, "Red Cima");
      assert.equal(manifest.icons?.[0].src, "/icons/cima/icon-192.png");
    }
  });

  it("keeps the shared install settings", () => {
    const manifest = buildManifest(resolveBrand("laprida"));
    assert.equal(manifest.description, resolveBrand("laprida").description);
    assert.equal(manifest.lang, "es-AR");
    assert.equal(manifest.start_url, "/");
    assert.equal(manifest.display, "standalone");
    assert.equal(manifest.theme_color, "#ffffff");
    assert.equal(manifest.background_color, "#ffffff");
    assert.deepEqual(
      manifest.icons?.map((icon) => [icon.sizes, icon.type, icon.purpose]),
      [
        ["192x192", "image/png", "any"],
        ["512x512", "image/png", "any"],
      ],
    );
  });
});
