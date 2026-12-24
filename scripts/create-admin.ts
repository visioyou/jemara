// Membuat (atau memperbarui) akun admin pertama Jemara.
//
// Repo ini tidak menyertakan akun bawaan dan tidak ada password yang
// ditulis di kode. Pemilik instalasi menentukan sendiri email dan
// password admin lewat environment variable saat menjalankan skrip ini:
//
//   JEMARA_ADMIN_NAME="Admin Jemara" \
//   JEMARA_ADMIN_EMAIL="admin@contoh.id" \
//   JEMARA_ADMIN_PASSWORD="password-kuat-pilihanmu" \
//   bun run create-admin
//
// Kalau emailnya sudah terdaftar, akun itu dijadikan admin dan
// passwordnya diganti dengan yang baru. Sesi lama akun itu dicabut.

import { eq } from "drizzle-orm";
import { db, initDb } from "../server/db";
import * as schema from "../server/schema";

const name = (process.env.JEMARA_ADMIN_NAME ?? "Admin Jemara").trim();
const email = (process.env.JEMARA_ADMIN_EMAIL ?? "").trim().toLowerCase();
const password = process.env.JEMARA_ADMIN_PASSWORD ?? "";

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
  console.error("JEMARA_ADMIN_EMAIL belum diisi atau formatnya tidak valid.");
  process.exit(1);
}
if (password.length < 8) {
  console.error("JEMARA_ADMIN_PASSWORD wajib diisi, minimal 8 karakter.");
  process.exit(1);
}

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Hash yang sama dengan server/actions.ts: PBKDF2-SHA256, 120 ribu iterasi.
async function hashPassword(salt: string, plain: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(plain),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

await initDb();

const salt = randomHex(16);
const passwordHash = await hashPassword(salt, password);
const existing = await db
  .select()
  .from(schema.users)
  .where(eq(schema.users.email, email))
  .limit(1);

if (existing[0]) {
  await db
    .update(schema.users)
    .set({ name, passwordHash, salt, role: "admin", emailVerified: 1, isActive: 1 })
    .where(eq(schema.users.id, existing[0].id));
  await db.delete(schema.sessions).where(eq(schema.sessions.userId, existing[0].id));
  console.log(`Akun ${email} sekarang admin Jemara dan passwordnya sudah diganti.`);
} else {
  await db.insert(schema.users).values({
    name,
    email,
    passwordHash,
    salt,
    role: "admin",
    emailVerified: 1,
    isActive: 1,
    streak: 0,
  });
  console.log(`Akun admin ${email} berhasil dibuat. Masuk lewat halaman Masuk di Jemara.`);
}
