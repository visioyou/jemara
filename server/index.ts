// Server Jemara (standalone): satu proses Bun yang melayani
//   POST /actions      -> semua aksi aplikasi (akun, progres, kuis, forum, admin)
//   GET  /uploads/...  -> foto profil pengguna
//   GET  /*            -> hasil build frontend di dist/ (mode produksi)
//
// Saat pengembangan, frontend dijalankan Vite (port 5173) dan meneruskan
// /actions + /uploads ke server ini (port 3001). Lihat README.

import { existsSync } from "node:fs";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { Actions } from "./actions";
import { db, initDb, uploadsDir } from "./db";
import type { ActionsModule, Ctx } from "./runtime";

const rootDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const distDir = join(rootDir, "dist");
const port = Number(process.env.PORT ?? 3000);

// Kode reset password adalah kredensial. Secara bawaan kode tidak pernah
// ditampilkan ke pengunjung. Pemilik instalasi pribadi/lokal bisa
// mengaktifkan JEMARA_SHOW_RESET_CODES=1 supaya kode tampil di halaman
// lupa password, dengan risiko siapa pun yang tahu email seseorang bisa
// mengambil alih akunnya. Jangan aktifkan di deployment publik.
const showResetCodes = process.env.JEMARA_SHOW_RESET_CODES === "1";

function safeUploadPath(key: string): string | null {
  const path = normalize(join(uploadsDir, key));
  return path.startsWith(uploadsDir) ? path : null;
}

const ctx: Ctx = {
  db: () => db as never,
  blobs: {
    async put(key, bytes) {
      const path = safeUploadPath(key);
      if (!path) throw new Error("Kunci file tidak valid.");
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, bytes);
    },
    async getUrl(key) {
      return `/uploads/${key}`;
    },
    async delete(key) {
      const path = safeUploadPath(key);
      if (path) await unlink(path).catch(() => undefined);
    },
  },
  viewer: { isOwner: showResetCodes },
  invalidateQueries() {
    // Klien standalone memakai TanStack Query dan menyegarkan datanya
    // sendiri setelah mutasi, jadi tidak ada yang perlu dilakukan di sini.
  },
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function handleAction(req: Request): Promise<Response> {
  let payload: { action?: unknown; args?: unknown };
  try {
    payload = (await req.json()) as typeof payload;
  } catch {
    return json({ error: "Permintaan tidak valid." }, 400);
  }
  const name = typeof payload.action === "string" ? payload.action : "";
  const def = (Actions as ActionsModule)[name];
  if (!def) return json({ error: "Aksi tidak dikenal." }, 404);

  const parsed = def.request.safeParse(payload.args ?? {});
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return json({ error: first?.message ?? "Data yang dikirim tidak valid." }, 400);
  }
  try {
    const result = await def.handler(ctx, parsed.data);
    return json({ result: def.response.parse(result) });
  } catch (err) {
    console.error(`Aksi ${name} gagal:`, err);
    return json({ error: "Terjadi kesalahan di server. Coba lagi ya." }, 500);
  }
}

async function serveUpload(pathname: string): Promise<Response> {
  const key = decodeURIComponent(pathname.replace(/^\/uploads\//, ""));
  const path = safeUploadPath(key);
  if (!path || !existsSync(path)) return new Response("Tidak ditemukan", { status: 404 });
  return new Response(Bun.file(path), {
    headers: {
      "x-content-type-options": "nosniff",
      "content-security-policy": "sandbox",
      "cache-control": "public, max-age=86400",
    },
  });
}

async function serveStatic(pathname: string): Promise<Response> {
  const rel = pathname === "/" ? "index.html" : pathname.replace(/^\//, "");
  const path = normalize(join(distDir, rel));
  if (path.startsWith(distDir) && existsSync(path) && !path.endsWith("/")) {
    const file = Bun.file(path);
    if (file.size > 0 || rel === "index.html") return new Response(file);
  }
  // Rute aplikasi memakai hash (#/kamus, #/dashboard), jadi fallback ke
  // index.html cukup untuk semua alamat lain.
  const index = join(distDir, "index.html");
  if (existsSync(index)) return new Response(Bun.file(index));
  return new Response(
    "Frontend Jemara belum di-build. Jalankan `bun run build` dulu, atau `bun run dev` untuk pengembangan.",
    { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
  );
}

await initDb();

const server = Bun.serve({
  port,
  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === "/actions") {
      if (req.method !== "POST") return json({ error: "Metode tidak didukung." }, 405);
      return handleAction(req);
    }
    if (url.pathname.startsWith("/uploads/")) return serveUpload(url.pathname);
    if (req.method !== "GET" && req.method !== "HEAD") {
      return new Response("Metode tidak didukung", { status: 405 });
    }
    return serveStatic(url.pathname);
  },
});

console.log(`Jemara berjalan di http://localhost:${server.port}`);
if (showResetCodes) {
  console.log("Peringatan: JEMARA_SHOW_RESET_CODES aktif, kode reset password ditampilkan ke pengunjung.");
}
