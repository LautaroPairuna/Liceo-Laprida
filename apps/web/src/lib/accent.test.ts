import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { accentSegments, stripAccent } from "./accent.ts";

describe("accentSegments", () => {
  it("returns plain text as one segment", () => {
    assert.deepEqual(accentSegments("Aprendé un oficio"), [
      { text: "Aprendé un oficio", accent: false },
    ]);
  });

  it("marks the text between a pair of asterisks", () => {
    assert.deepEqual(accentSegments("Empezá algo *propio*."), [
      { text: "Empezá algo ", accent: false },
      { text: "propio", accent: true },
      { text: ".", accent: false },
    ]);
  });

  it("keeps an unbalanced asterisk literally", () => {
    assert.deepEqual(accentSegments("Algo *propio"), [{ text: "Algo *propio", accent: false }]);
  });

  it("returns nothing for an empty string", () => {
    assert.deepEqual(accentSegments(""), []);
  });
});

describe("stripAccent", () => {
  it("removes balanced asterisks only", () => {
    assert.equal(stripAccent("Algo *propio*."), "Algo propio.");
    assert.equal(stripAccent("Algo *propio"), "Algo *propio");
  });
});
