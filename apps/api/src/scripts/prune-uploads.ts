import { readdir, stat, unlink } from "node:fs/promises";
import { join } from "node:path";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { env } from "../config/env.js";
import { PrismaClient } from "../generated/prisma/client.js";
import { collectReferencedUploads, selectOrphans, type UploadFile } from "../uploads/orphans.js";

const apply = process.argv.includes("--apply");
const prisma = new PrismaClient({ adapter: new PrismaMariaDb(env.DATABASE_URL) });

try {
  const [courses, contents] = await Promise.all([
    prisma.course.findMany({ select: { image: true } }),
    prisma.siteContent.findMany({ select: { value: true } }),
  ]);
  const referenced = collectReferencedUploads(contents.map((row) => row.value));
  for (const course of courses) collectReferencedUploads(course.image, referenced);

  const files: UploadFile[] = [];
  for (const name of await readdir(env.UPLOADS_DIR)) {
    const info = await stat(join(env.UPLOADS_DIR, name));
    if (info.isFile()) files.push({ name, mtimeMs: info.mtimeMs, size: info.size });
  }

  const orphans = selectOrphans(files, referenced, Date.now());
  const bytes = orphans.reduce((sum, file) => sum + file.size, 0);
  for (const file of orphans) console.log(`[uploads] huérfana: ${file.name} (${file.size} B)`);
  console.log(`[uploads] ${orphans.length} huérfanas, ${bytes} B en total`);

  if (!apply) {
    console.log("[uploads] simulacro: nada se borró. Usá --apply para eliminarlas.");
  } else {
    for (const file of orphans) await unlink(join(env.UPLOADS_DIR, file.name));
    console.log(`[uploads] ${orphans.length} archivos eliminados`);
  }
} finally {
  await prisma.$disconnect();
}
