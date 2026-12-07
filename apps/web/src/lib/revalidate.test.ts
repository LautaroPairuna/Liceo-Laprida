import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidRevalidateSecret } from "./revalidate.ts";

describe("isValidRevalidateSecret", () => {
  it("accepts the same secret", () => {
    assert.equal(isValidRevalidateSecret("s3cret-value", "s3cret-value"), true);
  });

  it("rejects a different secret of the same length", () => {
    assert.equal(isValidRevalidateSecret("s3cret-value", "s3cret-valuf"), false);
  });

  it("rejects a secret of a different length", () => {
    assert.equal(isValidRevalidateSecret("s3cret-value", "s3cret"), false);
    assert.equal(isValidRevalidateSecret("s3cret", "s3cret-value"), false);
  });

  it("rejects when the expected secret is empty or unset", () => {
    assert.equal(isValidRevalidateSecret("", ""), false);
    assert.equal(isValidRevalidateSecret(undefined, "x"), false);
  });

  it("rejects a missing received secret", () => {
    assert.equal(isValidRevalidateSecret("s3cret", null), false);
  });
});
