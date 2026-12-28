import fs from "node:fs";
import path from "node:path";
import { buildSeed } from "./seed.ts";
import { DATA_FILE } from "./seed.ts";
import type { Database } from "./types.ts";

/**
 * Lưu trữ tạm bằng file JSON cho bản thử localhost.
 * Khi chuyển sang repo chính, thay module này bằng Prisma + Postgres; các route giữ nguyên.
 */
let cache: Database | null = null;

export function db(): Database {
  if (cache) return cache;
  if (fs.existsSync(DATA_FILE)) {
    cache = JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Database;
    if (!cache.expenses) cache.expenses = [];
    if (!cache.experiences) cache.experiences = [];
  } else {
    cache = buildSeed();
    save();
  }
  return cache;
}

export function save(): void {
  if (!cache) return;
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
  fs.renameSync(tmp, DATA_FILE);
}

export function reset(): Database {
  cache = buildSeed();
  save();
  return cache;
}
