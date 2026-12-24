// Database lokal Jemara: satu file SQLite di folder data/.
//
// Saat server pertama kali jalan, tabel dibuat otomatis dari skema di
// server/schema.ts dan tiga jadwal kelas contoh dimasukkan (berlabel
// "contoh", bisa diubah/dihapus admin). Tidak ada akun bawaan dan tidak
// ada data pengguna yang disertakan di repo ini. Akun admin pertama
// dibuat sendiri oleh pemilik instalasi lewat `bun run create-admin`.

import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as schema from "./schema";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
export const dataDir = process.env.JEMARA_DATA_DIR ?? join(rootDir, "data");
export const uploadsDir = join(dataDir, "uploads");

mkdirSync(uploadsDir, { recursive: true });

const client = createClient({ url: `file:${join(dataDir, "jemara.db")}` });
export const db = drizzle(client, { schema });

const CREATE_TABLES = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  email_verified INTEGER NOT NULL DEFAULT 0,
  role TEXT NOT NULL DEFAULT 'user',
  avatar_blob_key TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  streak INTEGER NOT NULL DEFAULT 0,
  last_active_date TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS module_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  module_id TEXT NOT NULL,
  completed_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS quiz_results (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  category TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  xp INTEGER NOT NULL DEFAULT 0,
  level TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS reset_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  code TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS xp_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  amount INTEGER NOT NULL,
  source TEXT NOT NULL,
  source_key TEXT,
  day TEXT,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS flashcard_progress (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  word TEXT NOT NULL,
  module_id TEXT NOT NULL,
  known INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS review_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  word TEXT NOT NULL,
  module_id TEXT NOT NULL,
  misses INTEGER NOT NULL DEFAULT 1,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS forum_topics (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS forum_replies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  topic_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  body TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  mentor TEXT NOT NULL,
  schedule TEXT NOT NULL,
  description TEXT NOT NULL,
  is_example INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS class_interests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  class_id INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS verification_codes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  code TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at INTEGER NOT NULL,
  used_at INTEGER,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER NOT NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`;

// Jadwal kelas contoh supaya halaman Komunitas tidak kosong saat pertama
// jalan. Semuanya berlabel contoh dan bisa diubah/dihapus dari panel admin.
const EXAMPLE_CLASSES = [
  {
    title: "Kelas Sapaan untuk Pemula",
    mentor: "Mentor Jemara (contoh)",
    schedule: "Sabtu, 10.00-11.00 WIB",
    description:
      "Contoh jadwal: praktik sapaan dan perkenalan diri bersama mentor. Jadwal asli diatur pemilik Jemara di panel admin.",
  },
  {
    title: "Klub Latihan Abjad & Angka",
    mentor: "Mentor Jemara (contoh)",
    schedule: "Rabu, 19.00-20.00 WIB",
    description:
      "Contoh jadwal: latihan mengeja nama dan angka dengan teman belajar. Jadwal asli diatur pemilik Jemara di panel admin.",
  },
  {
    title: "Sesi Tanya Jawab BISINDO vs SIBI",
    mentor: "Mentor Jemara (contoh)",
    schedule: "Minggu, 16.00-17.00 WIB",
    description:
      "Contoh jadwal: diskusi perbedaan BISINDO dan SIBI serta variasi daerah. Jadwal asli diatur pemilik Jemara di panel admin.",
  },
];

let initialized: Promise<void> | null = null;

export function initDb(): Promise<void> {
  if (!initialized) {
    initialized = (async () => {
      await client.executeMultiple(CREATE_TABLES);
      const existing = await db.select({ id: schema.classes.id }).from(schema.classes).limit(1);
      if (existing.length === 0) {
        await db.insert(schema.classes).values(
          EXAMPLE_CLASSES.map((c) => ({ ...c, isExample: 1 })),
        );
      }
    })();
  }
  return initialized;
}
