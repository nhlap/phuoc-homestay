import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import { buildSeed, DATA_FILE, UPLOAD_DIR } from "./seed.ts";
import type { Database } from "./types.ts";

let cache: Database | null = null;
let pool: Pool | null = null;
let writeQueue: Promise<void> = Promise.resolve();

function getPool(): Pool | null {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 30_000,
    });
  }
  return pool;
}

export function storageMode(): "postgres" | "json-file" {
  return process.env.DATABASE_URL ? "postgres" : "json-file";
}

function normalize(data: Database): Database {
  if (!data.expenses) data.expenses = [];
  if (!data.experiences) data.experiences = [];
  return data;
}

/** Khởi tạo kết nối lưu trữ: dùng PostgreSQL (Neon) khi có DATABASE_URL, fallback file JSON khi chạy local. */
export async function initStore(): Promise<Database> {
  const pg = getPool();
  if (!pg) {
    return db();
  }

  // Luôn đảm bảo ảnh seed có sẵn trong uploads/ để phục vụ ảnh mặc định
  buildSeed();

  await pg.query(`
    CREATE TABLE IF NOT EXISTS app_state (
      id INT PRIMARY KEY,
      data JSONB NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pg.query(`
    CREATE TABLE IF NOT EXISTS uploaded_media (
      filename TEXT PRIMARY KEY,
      mime TEXT NOT NULL,
      bytes BYTEA NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  const res = await pg.query<{ data: Database }>("SELECT data FROM app_state WHERE id = 1");
  if (res.rows[0]?.data) {
    cache = normalize(res.rows[0].data);
  } else {
    cache = buildSeed();
    await pg.query(
      "INSERT INTO app_state (id, data, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO NOTHING",
      [JSON.stringify(cache)],
    );
  }
  return cache;
}

export function db(): Database {
  if (cache) return cache;
  if (fs.existsSync(DATA_FILE)) {
    cache = normalize(JSON.parse(fs.readFileSync(DATA_FILE, "utf8")) as Database);
  } else {
    cache = buildSeed();
    void save();
  }
  return cache;
}

export function save(): Promise<void> {
  if (!cache) return Promise.resolve();
  const snapshot = JSON.stringify(cache, null, 2);
  const pg = getPool();

  if (pg) {
    writeQueue = writeQueue
      .catch(() => {})
      .then(async () => {
        await pg.query(
          "INSERT INTO app_state (id, data, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data, updated_at = NOW()",
          [snapshot],
        );
      });
    return writeQueue;
  }

  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  const tmp = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmp, snapshot);
  fs.renameSync(tmp, DATA_FILE);
  return Promise.resolve();
}

export async function reset(): Promise<Database> {
  cache = buildSeed();
  await save();
  return cache;
}

export async function saveMedia(filename: string, mime: string, bytes: Buffer): Promise<void> {
  const pg = getPool();
  if (pg) {
    await pg.query(
      "INSERT INTO uploaded_media (filename, mime, bytes) VALUES ($1, $2, $3) ON CONFLICT (filename) DO UPDATE SET mime = EXCLUDED.mime, bytes = EXCLUDED.bytes",
      [filename, mime, bytes],
    );
    return;
  }
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), bytes);
}

export async function getMedia(filename: string): Promise<{ mime: string; bytes: Buffer } | null> {
  const pg = getPool();
  if (!pg) return null;
  const res = await pg.query<{ mime: string; bytes: Buffer }>(
    "SELECT mime, bytes FROM uploaded_media WHERE filename = $1",
    [filename],
  );
  return res.rows[0] ?? null;
}
