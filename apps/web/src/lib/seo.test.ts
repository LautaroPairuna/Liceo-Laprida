import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolveSeo } from "./seo.ts";

const fallback = { title: "Fallback title", description: "Fallback description" };

describe("resolveSeo", () => {
  it("uses the saved texts, trimmed", () => {
    assert.deepEqual(resolveSeo({ title: " Mío ", description: "Propio" }, fallback), {
      title: "Mío",
      description: "Propio",
    });
  });

  it("falls back per field when blank", () => {
    assert.deepEqual(resolveSeo({ title: "  ", description: "Propio" }, fallback), {
      title: "Fallback title",
      description: "Propio",
    });
    assert.deepEqual(resolveSeo({ title: "Mío", description: "" }, fallback), {
      title: "Mío",
      description: "Fallback description",
    });
  });

  it("falls back entirely when the content is missing", () => {
    assert.deepEqual(resolveSeo(undefined, fallback), fallback);
  });
});
