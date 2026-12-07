import { STORED_NAME } from "./image-type.js";

export const MIN_ORPHAN_AGE_MS = 24 * 60 * 60 * 1000;

export interface UploadFile {
  name: string;
  mtimeMs: number;
  size: number;
}

const NAME_IN_TEXT = /[a-f0-9-]{36}\.(?:jpg|png|webp)/g;

/** Upload filenames mentioned in any string inside a JSON value. */
export function collectReferencedUploads(value: unknown, found = new Set<string>()): Set<string> {
  if (typeof value === "string") {
    for (const match of value.matchAll(NAME_IN_TEXT)) found.add(match[0]);
  } else if (Array.isArray(value)) {
    for (const item of value) collectReferencedUploads(item, found);
  } else if (value && typeof value === "object") {
    for (const item of Object.values(value)) collectReferencedUploads(item, found);
  }
  return found;
}

/** Unreferenced upload files older than 24 h; other filenames are never returned. */
export function selectOrphans(
  files: UploadFile[],
  referenced: ReadonlySet<string>,
  now: number,
): UploadFile[] {
  return files.filter(
    (file) =>
      STORED_NAME.test(file.name) &&
      !referenced.has(file.name) &&
      now - file.mtimeMs > MIN_ORPHAN_AGE_MS,
  );
}
