import { collectReferencedUploads, selectOrphans } from "./orphans.js";

const A = "11111111-1111-1111-1111-111111111111.jpg";
const B = "22222222-2222-2222-2222-222222222222.png";
const C = "33333333-3333-3333-3333-333333333333.webp";
const NOW = Date.UTC(2026, 0, 10);
const HOUR = 3_600_000;

describe("collectReferencedUploads", () => {
  it("finds upload names nested in arrays and objects", () => {
    const refs = collectReferencedUploads({
      hero: { slides: [{ src: `/api/uploads/${A}` }] },
      n: 3,
    });
    expect([...refs]).toEqual([A]);
  });

  it("accepts a plain string such as Course.image", () => {
    expect(collectReferencedUploads(`/api/uploads/${B}`).has(B)).toBe(true);
  });
});

describe("selectOrphans", () => {
  const referenced = new Set([A]);

  it("selects unreferenced files older than 24 hours", () => {
    const files = [{ name: B, mtimeMs: NOW - 25 * HOUR, size: 10 }];
    expect(selectOrphans(files, referenced, NOW)).toEqual(files);
  });

  it("keeps referenced files and recent unreferenced files", () => {
    const files = [
      { name: A, mtimeMs: NOW - 100 * HOUR, size: 1 },
      { name: C, mtimeMs: NOW - 23 * HOUR, size: 1 },
    ];
    expect(selectOrphans(files, referenced, NOW)).toEqual([]);
  });

  it("ignores files that do not match the upload pattern", () => {
    const files = [{ name: "notes.txt", mtimeMs: NOW - 100 * HOUR, size: 1 }];
    expect(selectOrphans(files, referenced, NOW)).toEqual([]);
  });
});
