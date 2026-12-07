// Builds the per-brand icon sets into public/icons/<brand>/.
// Run from apps/web: node scripts/build-icons.mjs
// Favicons are transparent; apple-touch-icon is opaque white (iOS paints transparency black).
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const sharp = require("sharp");

const publicDir = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 };
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 };

/** Cima mark: already transparent, only the margins need trimming. */
async function cimaMark() {
  return sharp(join(publicDir, "red-cima-mark.png")).ensureAlpha().png().toBuffer();
}

/**
 * Laprida isotype: the figure at the left of logo.png (no "LPL" text). It sits on a white
 * circle, so near-white pixels become transparent with a soft ramp, and the white
 * contribution is removed from the edge colors so they do not fringe.
 */
async function lapridaMark() {
  const { data, info } = await sharp(join(publicDir, "logo.png"))
    .extract({ left: 40, top: 20, width: 390, height: 670 })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const LOW = 40; // distance from white below which the pixel is background
  const HIGH = 110; // distance from white above which the pixel is fully opaque
  // Crop-relative corner of the "LPL" lettering (fan tip ends at y~170, text starts at y~320).
  const TEXT_X = 395 - 40;
  const TEXT_Y = 280 - 20;
  for (let i = 0; i < data.length; i += 4) {
    const dist = 255 - Math.min(data[i], data[i + 1], data[i + 2]);
    const x = (i / 4) % info.width;
    const y = Math.floor(i / 4 / info.width);
    const isText = x >= TEXT_X && y >= TEXT_Y; // the "LPL" lettering starts right of the fan
    const a = isText
      ? 0
      : Math.min(1, Math.max(0, (dist - LOW) / (HIGH - LOW))) * (data[i + 3] / 255);
    if (a === 0) {
      data[i] = data[i + 1] = data[i + 2] = data[i + 3] = 0;
      continue;
    }
    for (let c = 0; c < 3; c++) {
      data[i + c] = Math.min(255, Math.max(0, Math.round((data[i + c] - 255 * (1 - a)) / a)));
    }
    data[i + 3] = Math.round(a * 255);
  }
  dropSpecks(data, info.width, info.height);
  return sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } })
    .png()
    .toBuffer();
}

/** Clears small connected blobs (the faint circle outline) and keeps the figure's pieces. */
function dropSpecks(data, width, height) {
  const label = new Int32Array(width * height);
  const sizes = [0];
  const solid = (p) => data[p * 4 + 3] > 0;
  for (let start = 0; start < label.length; start++) {
    if (label[start] || !solid(start)) continue;
    const id = sizes.length;
    const stack = [start];
    label[start] = id;
    let count = 0;
    while (stack.length) {
      const p = stack.pop();
      count++;
      const x = p % width;
      const y = (p - x) / width;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
        const q = ny * width + nx;
        if (!label[q] && solid(q)) {
          label[q] = id;
          stack.push(q);
        }
      }
    }
    sizes.push(count);
  }
  const minSize = Math.max(...sizes) * 0.02;
  for (let p = 0; p < label.length; p++) {
    if (label[p] && sizes[label[p]] < minSize) data.fill(0, p * 4, p * 4 + 4);
  }
}

/** Trims transparent margins and centers the mark on a square canvas with the given padding. */
async function fit(mark, size, padding, background) {
  const trimmed = await sharp(mark).trim({ threshold: 1 }).png().toBuffer();
  const inner = Math.round(size * (1 - 2 * padding));
  const resized = await sharp(trimmed)
    .resize(inner, inner, { fit: "inside", background: CLEAR })
    .png()
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background } })
    .composite([{ input: resized, gravity: "center" }])
    .png()
    .toBuffer();
}

/** ICO container holding PNG images (valid since Vista). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, png }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((image) => image.png)]);
}

const brands = { cima: cimaMark, laprida: lapridaMark };

for (const [brand, load] of Object.entries(brands)) {
  const mark = await load();
  const dir = join(publicDir, "icons", brand);
  await mkdir(dir, { recursive: true });
  const transparent = {};
  for (const size of [16, 32, 192, 512]) {
    transparent[size] = await fit(mark, size, 0.06, CLEAR);
    await writeFile(join(dir, `icon-${size}.png`), transparent[size]);
  }
  await writeFile(
    join(dir, "favicon.ico"),
    ico([16, 32].map((size) => ({ size, png: transparent[size] }))),
  );
  await writeFile(join(dir, "apple-touch-icon.png"), await fit(mark, 180, 0.14, WHITE));
  console.log(`icons/${brand} done`);
}
