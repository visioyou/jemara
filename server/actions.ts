// Actions for Jemara: akun belajar, sesi, progres modul, hasil kuis,
// dan reset password. Katalog materi ada di client; server menyimpan
// state milik user saja.

import { defineAction, z, type ActionsModule, type Ctx } from "./runtime";
import { and, desc, eq, gt, isNull, ne } from "drizzle-orm";
import * as schema from "./schema";

const userSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string(),
  emailVerified: z.boolean(),
  role: z.enum(["user", "admin"]),
  avatarUrl: z.string().nullable(),
  streak: z.number(),
  lastActiveDate: z.string().nullable(),
  createdAt: z.string(),
});
type PublicUser = z.infer<typeof userSchema>;

const authResponse = z.union([
  z.object({
    ok: z.literal(true),
    token: z.string(),
    user: userSchema,
    verificationCode: z.string().nullable(),
  }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type AuthResult = z.infer<typeof authResponse>;

const meResponse = z.union([
  z.object({
    ok: z.literal(true),
    user: userSchema,
    isOwner: z.boolean(),
    canAdmin: z.boolean(),
    xp: z.number(),
    todayXp: z.number(),
    dailyTarget: z.number(),
    announcement: z.string(),
    completedModules: z.array(z.string()),
    reviewItems: z.array(
      z.object({ word: z.string(), moduleId: z.string(), misses: z.number() }),
    ),
    flashcardKnown: z.array(z.string()),
    forumPostCount: z.number(),
    quizResults: z.array(
      z.object({
        id: z.number(),
        category: z.string(),
        score: z.number(),
        total: z.number(),
        xp: z.number(),
        level: z.string().nullable(),
        createdAt: z.string(),
      }),
    ),
  }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type MeResult = z.infer<typeof meResponse>;

const codeResponse = z.union([
  z.object({ ok: z.literal(true), code: z.string(), expiresInMinutes: z.number() }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type CodeResult = z.infer<typeof codeResponse>;

const leaderboardResponse = z.union([
  z.object({
    ok: z.literal(true),
    entries: z.array(
      z.object({
        rank: z.number(),
        name: z.string(),
        xp: z.number(),
        isMe: z.boolean(),
        avatarUrl: z.string().nullable(),
      }),
    ),
    myRank: z.number().nullable(),
    myXp: z.number(),
  }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type LeaderboardResult = z.infer<typeof leaderboardResponse>;

const communityResponse = z.union([
  z.object({
    ok: z.literal(true),
    announcement: z.string(),
    topics: z.array(
      z.object({
        id: z.number(),
        title: z.string(),
        body: z.string(),
        author: z.string(),
        authorAvatarUrl: z.string().nullable(),
        isMine: z.boolean(),
        createdAt: z.string(),
        replies: z.array(
          z.object({
            id: z.number(),
            body: z.string(),
            author: z.string(),
            authorAvatarUrl: z.string().nullable(),
            createdAt: z.string(),
          }),
        ),
      }),
    ),
    classes: z.array(
      z.object({
        id: z.number(),
        title: z.string(),
        mentor: z.string(),
        schedule: z.string(),
        description: z.string(),
        isExample: z.boolean(),
        interested: z.boolean(),
        interestCount: z.number(),
      }),
    ),
  }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type CommunityResult = z.infer<typeof communityResponse>;

const announcementResponse = z.object({ announcement: z.string() });
type AnnouncementResult = z.infer<typeof announcementResponse>;

const adminResponse = z.union([
  z.object({
    ok: z.literal(true),
    announcement: z.string(),
    myRole: z.enum(["admin"]),
    stats: z.object({
      users: z.number(),
      verifiedUsers: z.number(),
      modulesCompleted: z.number(),
      quizzes: z.number(),
      topics: z.number(),
      classInterests: z.number(),
    }),
    users: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
        email: z.string(),
        emailVerified: z.boolean(),
        role: z.enum(["user", "admin"]),
        avatarUrl: z.string().nullable(),
        isActive: z.boolean(),
        xp: z.number(),
        modulesCompleted: z.number(),
        createdAt: z.string(),
      }),
    ),
    classes: z.array(
      z.object({
        id: z.number(),
        title: z.string(),
        mentor: z.string(),
        schedule: z.string(),
        description: z.string(),
        isExample: z.boolean(),
        interestCount: z.number(),
      }),
    ),
    topics: z.array(
      z.object({ id: z.number(), title: z.string(), author: z.string(), replyCount: z.number() }),
    ),
    logs: z.array(
      z.object({
        id: z.number(),
        actorName: z.string(),
        action: z.string(),
        detail: z.string(),
        createdAt: z.string(),
      }),
    ),
  }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type AdminResult = z.infer<typeof adminResponse>;

const DAILY_TARGET = 20;
const LEVEL_XP: Record<string, number> = { Pemula: 10, Menengah: 15, Lanjut: 20 };

const simpleResponse = z.union([
  z.object({ ok: z.literal(true) }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type SimpleResult = z.infer<typeof simpleResponse>;

const resetRequestResponse = z.union([
  z.object({ ok: z.literal(true), code: z.string(), expiresInMinutes: z.number() }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);
type ResetRequestResult = z.infer<typeof resetRequestResponse>;

const nameField = z.string().trim().min(2, "Nama minimal 2 karakter.").max(60, "Nama maksimal 60 karakter.");
const emailField = z.string().trim().min(3, "Email wajib diisi.").max(120, "Email terlalu panjang.");
const passwordField = z
  .string()
  .min(6, "Password minimal 6 karakter.")
  .max(72, "Password maksimal 72 karakter.");
const tokenField = z.string().min(1).max(200);
const todayField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid.");

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function hashResetCode(code: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(code));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomResetCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + ((buf[0] ?? 0) % 900000));
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function randomHex(bytes: number): string {
  const buf = new Uint8Array(bytes);
  crypto.getRandomValues(buf);
  return [...buf].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hashPassword(salt: string, password: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      salt: new TextEncoder().encode(salt),
      iterations: 120_000,
      hash: "SHA-256",
    },
    key,
    256,
  );
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function effectiveRole(row: typeof schema.users.$inferSelect): "user" | "admin" {
  // Role hanya dari data akun. Akun yang daftar sendiri selalu pengguna umum.
  // Admin hanya akun yang memang diberi role admin (dibuat lewat bun run create-admin).
  return row.role === "admin" ? "admin" : "user";
}

async function avatarUrlOf(
  ctx: Ctx,
  row: { avatarBlobKey: string | null } | null | undefined,
): Promise<string | null> {
  if (!row?.avatarBlobKey) return null;
  try {
    return await ctx.blobs.getUrl(row.avatarBlobKey);
  } catch {
    return null;
  }
}

async function publicUser(ctx: Ctx, row: typeof schema.users.$inferSelect): Promise<PublicUser> {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    emailVerified: row.emailVerified === 1,
    role: effectiveRole(row),
    avatarUrl: await avatarUrlOf(ctx, row),
    streak: row.streak,
    lastActiveDate: row.lastActiveDate,
    createdAt: row.createdAt.toISOString(),
  };
}

async function findUserByEmail(ctx: Ctx, email: string) {
  const db = ctx.db<typeof schema>();
  const rows = await db.select().from(schema.users).where(eq(schema.users.email, email)).limit(1);
  return rows[0] ?? null;
}

const SESSION_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

async function userFromToken(ctx: Ctx, token: string) {
  const db = ctx.db<typeof schema>();
  const sessions = await db.select().from(schema.sessions).where(eq(schema.sessions.token, token)).limit(1);
  const session = sessions[0];
  if (!session) return null;
  if (Date.now() - session.createdAt.getTime() > SESSION_MAX_AGE_MS) {
    await db.delete(schema.sessions).where(eq(schema.sessions.token, token));
    return null;
  }
  const rows = await db.select().from(schema.users).where(eq(schema.users.id, session.userId)).limit(1);
  const user = rows[0] ?? null;
  if (!user || user.isActive !== 1) {
    await db.delete(schema.sessions).where(eq(schema.sessions.token, token));
    return null;
  }
  return user;
}

async function createSession(ctx: Ctx, userId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const token = randomHex(32);
  await db.insert(schema.sessions).values({ token, userId });
  return token;
}

/** Perbarui streak berdasarkan tanggal lokal client (YYYY-MM-DD). */
async function touchStreak(
  ctx: Ctx,
  user: typeof schema.users.$inferSelect,
  today: string,
): Promise<typeof schema.users.$inferSelect> {
  if (user.lastActiveDate === today) {
    if (user.streak >= 1) return user;
    const db = ctx.db<typeof schema>();
    await db.update(schema.users).set({ streak: 1 }).where(eq(schema.users.id, user.id));
    return { ...user, streak: 1 };
  }
  const [y = 1970, m = 1, d = 1] = today.split("-").map(Number);
  const yesterday = new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10);
  const streak = user.lastActiveDate === yesterday ? user.streak + 1 : 1;
  const db = ctx.db<typeof schema>();
  await db
    .update(schema.users)
    .set({ streak, lastActiveDate: today })
    .where(eq(schema.users.id, user.id));
  return { ...user, streak, lastActiveDate: today };
}

async function awardXp(
  ctx: Ctx,
  userId: number,
  amount: number,
  source: string,
  today: string,
  sourceKey?: string,
): Promise<void> {
  if (amount <= 0) return;
  const db = ctx.db<typeof schema>();
  if (sourceKey) {
    const existing = await db
      .select()
      .from(schema.xpEvents)
      .where(and(eq(schema.xpEvents.userId, userId), eq(schema.xpEvents.sourceKey, sourceKey)))
      .limit(1);
    if (existing[0]) return;
  }
  await db.insert(schema.xpEvents).values({ userId, amount, source, sourceKey: sourceKey ?? null, day: today });
}

async function issueVerificationCode(ctx: Ctx, userId: number): Promise<string> {
  const db = ctx.db<typeof schema>();
  const code = randomResetCode();
  const codeHash = await hashResetCode(code);
  await db.batch([
    db
      .update(schema.verificationCodes)
      .set({ usedAt: new Date() })
      .where(and(eq(schema.verificationCodes.userId, userId), isNull(schema.verificationCodes.usedAt))),
    db.insert(schema.verificationCodes).values({
      userId,
      code: codeHash,
      expiresAt: new Date(Date.now() + 30 * 60 * 1000),
    }),
  ]);
  return code;
}

async function getAnnouncement(ctx: Ctx): Promise<string> {
  const db = ctx.db<typeof schema>();
  const rows = await db
    .select()
    .from(schema.appSettings)
    .where(eq(schema.appSettings.key, "announcement"))
    .limit(1);
  return rows[0]?.value ?? "";
}

async function upsertReviewItem(ctx: Ctx, userId: number, word: string, moduleId: string): Promise<void> {
  const db = ctx.db<typeof schema>();
  const existing = await db
    .select()
    .from(schema.reviewItems)
    .where(and(eq(schema.reviewItems.userId, userId), eq(schema.reviewItems.word, word)))
    .limit(1);
  const row = existing[0];
  if (row) {
    await db
      .update(schema.reviewItems)
      .set({ misses: row.misses + 1, moduleId, updatedAt: new Date() })
      .where(eq(schema.reviewItems.id, row.id));
  } else {
    await db.insert(schema.reviewItems).values({ userId, word, moduleId, misses: 1 });
  }
}

type AdminGuard =
  | { ok: true; user: typeof schema.users.$inferSelect; role: "admin" }
  | { ok: false; error: string };

async function requireAdmin(ctx: Ctx, token: string): Promise<AdminGuard> {
  const user = await userFromToken(ctx, token);
  if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
  const role = effectiveRole(user);
  if (role === "user") return { ok: false, error: "Area admin hanya untuk admin Jemara." };
  return { ok: true, user, role };
}

async function logAdmin(
  ctx: Ctx,
  actor: typeof schema.users.$inferSelect,
  action: string,
  detail: string,
): Promise<void> {
  const db = ctx.db<typeof schema>();
  await db.insert(schema.adminLogs).values({
    actorId: actor.id,
    actorName: actor.name,
    action,
    detail,
  });
}

export const Actions = {
  register: defineAction({
    description: "Mendaftarkan akun belajar Jemara baru dan langsung membuat sesi login.",
    request: z.object({ name: nameField, email: emailField, password: passwordField, today: todayField }),
    response: authResponse,
    async handler(ctx, args): Promise<AuthResult> {
      const email = normalizeEmail(args.email);
      if (!EMAIL_RE.test(email)) return { ok: false, error: "Format email tidak valid." };
      const existing = await findUserByEmail(ctx, email);
      if (existing) return { ok: false, error: "Email ini sudah terdaftar. Coba masuk saja." };
      const salt = randomHex(16);
      const passwordHash = await hashPassword(salt, args.password);
      const db = ctx.db<typeof schema>();
      const [inserted] = await db
        .insert(schema.users)
        .values({
          name: args.name.trim(),
          email,
          passwordHash,
          salt,
          role: "user",
          streak: 1,
          lastActiveDate: args.today,
        })
        .returning();
      if (!inserted) return { ok: false, error: "Pendaftaran gagal, coba lagi ya." };
      const token = await createSession(ctx, inserted.id);
      const verificationCode = await issueVerificationCode(ctx, inserted.id);
      ctx.invalidateQueries();
      return { ok: true, token, user: await publicUser(ctx, inserted), verificationCode };
    },
  }),

  login: defineAction({
    description: "Masuk ke akun Jemara dengan email dan password.",
    request: z.object({ email: emailField, password: z.string().min(1, "Password wajib diisi.").max(72), today: todayField }),
    response: authResponse,
    async handler(ctx, args): Promise<AuthResult> {
      const email = normalizeEmail(args.email);
      const user = await findUserByEmail(ctx, email);
      if (!user) return { ok: false, error: "Email belum terdaftar. Daftar dulu yuk." };
      const hash = await hashPassword(user.salt, args.password);
      if (hash !== user.passwordHash) return { ok: false, error: "Password salah. Coba lagi ya." };
      if (user.isActive !== 1)
        return { ok: false, error: "Akunmu sedang dinonaktifkan oleh admin Jemara. Hubungi admin Jemara untuk mengaktifkannya lagi." };
      const touched = await touchStreak(ctx, user, args.today);
      const token = await createSession(ctx, user.id);
      ctx.invalidateQueries();
      return { ok: true, token, user: await publicUser(ctx, touched), verificationCode: null };
    },
  }),

  logout: defineAction({
    description: "Keluar dari sesi login Jemara saat ini.",
    request: z.object({ token: tokenField }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const db = ctx.db<typeof schema>();
      await db.delete(schema.sessions).where(eq(schema.sessions.token, args.token));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  me: defineAction({
    description:
      "Mengambil profil user yang login beserta XP, target harian, progres modul, daftar perlu diulang, flashcard, dan riwayat kuis.",
    request: z.object({ token: tokenField, today: todayField }),
    response: meResponse,
    async handler(ctx, args): Promise<MeResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user || user.isActive !== 1) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const [progress, quizzes, events, reviews, flashcards, topics, announcement] = await Promise.all([
        db.select().from(schema.moduleProgress).where(eq(schema.moduleProgress.userId, user.id)),
        db
          .select()
          .from(schema.quizResults)
          .where(eq(schema.quizResults.userId, user.id))
          .orderBy(desc(schema.quizResults.id))
          .limit(50),
        db.select().from(schema.xpEvents).where(eq(schema.xpEvents.userId, user.id)),
        db
          .select()
          .from(schema.reviewItems)
          .where(eq(schema.reviewItems.userId, user.id))
          .orderBy(desc(schema.reviewItems.misses)),
        db.select().from(schema.flashcardProgress).where(eq(schema.flashcardProgress.userId, user.id)),
        db.select().from(schema.forumTopics).where(eq(schema.forumTopics.userId, user.id)),
        getAnnouncement(ctx),
      ]);
      return {
        ok: true,
        user: await publicUser(ctx, user),
        isOwner: ctx.viewer?.isOwner === true,
        canAdmin: effectiveRole(user) !== "user",
        xp: events.reduce((sum, e) => sum + e.amount, 0),
        todayXp: events.filter((e) => e.day === args.today).reduce((sum, e) => sum + e.amount, 0),
        dailyTarget: DAILY_TARGET,
        announcement,
        completedModules: progress.map((row) => row.moduleId),
        reviewItems: reviews.map((r) => ({ word: r.word, moduleId: r.moduleId, misses: r.misses })),
        flashcardKnown: flashcards.filter((f) => f.known === 1).map((f) => f.word),
        forumPostCount: topics.length,
        quizResults: quizzes.map((q) => ({
          id: q.id,
          category: q.category,
          score: q.score,
          total: q.total,
          xp: q.xp,
          level: q.level,
          createdAt: q.createdAt.toISOString(),
        })),
      };
    },
  }),

  requestPasswordReset: defineAction({
    description:
      "Membuat kode reset password 6 digit; kode hanya ditampilkan kepada admin Jemara, bukan kepada pengunjung.",
    request: z.object({ email: emailField }),
    response: resetRequestResponse,
    async handler(ctx, args): Promise<ResetRequestResult> {
      // Kode reset adalah kredensial: secara bawaan kode tidak pernah
      // ditampilkan ke pengunjung, supaya orang lain tidak bisa mengambil
      // alih akun belajar hanya dengan mengetahui alamat emailnya.
      // Pemilik instalasi bisa mengaktifkan JEMARA_SHOW_RESET_CODES=1
      // untuk pemakaian lokal/pribadi (lihat README).
      if (ctx.viewer?.isOwner !== true) {
        return {
          ok: false,
          error:
            "Kode reset hanya ditampilkan kepada admin Jemara. Minta bantuan admin untuk mereset password akunmu.",
        };
      }
      const email = normalizeEmail(args.email);
      if (!EMAIL_RE.test(email)) return { ok: false, error: "Format email tidak valid." };
      const user = await findUserByEmail(ctx, email);
      if (!user) return { ok: false, error: "Email belum terdaftar di Jemara." };
      const db = ctx.db<typeof schema>();
      const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const recent = await db
        .select()
        .from(schema.resetCodes)
        .where(and(eq(schema.resetCodes.userId, user.id), gt(schema.resetCodes.createdAt, hourAgo)));
      if (recent.length >= 5) {
        return { ok: false, error: "Terlalu banyak permintaan kode reset. Coba lagi dalam satu jam." };
      }
      const code = randomResetCode();
      const codeHash = await hashResetCode(code);
      await db.batch([
        db
          .update(schema.resetCodes)
          .set({ usedAt: new Date() })
          .where(and(eq(schema.resetCodes.userId, user.id), isNull(schema.resetCodes.usedAt))),
        db.insert(schema.resetCodes).values({
          userId: user.id,
          code: codeHash,
          expiresAt: new Date(Date.now() + 15 * 60 * 1000),
        }),
      ]);
      return { ok: true, code, expiresInMinutes: 15 };
    },
  }),

  resetPassword: defineAction({
    description: "Mengganti password memakai kode reset 6 digit yang masih berlaku.",
    request: z.object({
      email: emailField,
      code: z.string().trim().min(6, "Kode reset 6 digit.").max(6, "Kode reset 6 digit."),
      newPassword: passwordField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const email = normalizeEmail(args.email);
      const user = await findUserByEmail(ctx, email);
      if (!user) return { ok: false, error: "Email belum terdaftar di Jemara." };
      const db = ctx.db<typeof schema>();
      const codes = await db
        .select()
        .from(schema.resetCodes)
        .where(and(eq(schema.resetCodes.userId, user.id), isNull(schema.resetCodes.usedAt)))
        .orderBy(desc(schema.resetCodes.id))
        .limit(1);
      const row = codes[0];
      if (!row) return { ok: false, error: "Kode reset tidak ditemukan atau sudah dipakai. Minta kode baru ya." };
      if (row.expiresAt.getTime() < Date.now()) return { ok: false, error: "Kode reset sudah kedaluwarsa. Minta kode baru ya." };
      const codeHash = await hashResetCode(args.code.trim());
      if (codeHash !== row.code) {
        const attempts = row.attempts + 1;
        await db
          .update(schema.resetCodes)
          .set({ attempts, usedAt: attempts >= 5 ? new Date() : null })
          .where(eq(schema.resetCodes.id, row.id));
        return {
          ok: false,
          error:
            attempts >= 5
              ? "Kode salah 5 kali, kode reset dihanguskan. Minta kode baru ya."
              : "Kode reset salah. Periksa lagi digitnya ya.",
        };
      }
      const salt = randomHex(16);
      const passwordHash = await hashPassword(salt, args.newPassword);
      await db.batch([
        db.update(schema.users).set({ passwordHash, salt }).where(eq(schema.users.id, user.id)),
        db.update(schema.resetCodes).set({ usedAt: new Date() }).where(eq(schema.resetCodes.id, row.id)),
        db.delete(schema.sessions).where(eq(schema.sessions.userId, user.id)),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  setModuleCompleted: defineAction({
    description: "Menandai modul materi selesai atau membatalkan tandanya, lalu memperbarui streak belajar.",
    request: z.object({
      token: tokenField,
      moduleId: z.string().trim().min(1).max(80),
      completed: z.boolean(),
      today: todayField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      if (args.completed) {
        const existing = await db
          .select()
          .from(schema.moduleProgress)
          .where(and(eq(schema.moduleProgress.userId, user.id), eq(schema.moduleProgress.moduleId, args.moduleId)))
          .limit(1);
        if (!existing[0]) {
          await db.insert(schema.moduleProgress).values({ userId: user.id, moduleId: args.moduleId });
        }
        await awardXp(ctx, user.id, 50, "modul", args.today, `module:${args.moduleId}`);
        await touchStreak(ctx, user, args.today);
      } else {
        await db
          .delete(schema.moduleProgress)
          .where(and(eq(schema.moduleProgress.userId, user.id), eq(schema.moduleProgress.moduleId, args.moduleId)));
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  saveQuizResult: defineAction({
    description:
      "Menyimpan hasil kuis/latihan, memberi XP sesuai level, dan memasukkan kata yang salah ke daftar perlu diulang.",
    request: z.object({
      token: tokenField,
      category: z.string().trim().min(1).max(80),
      score: z.number().int().min(0).max(100),
      total: z.number().int().min(1).max(100),
      level: z.enum(["Pemula", "Menengah", "Lanjut"]).optional(),
      wrongWords: z
        .array(z.object({ word: z.string().trim().min(1).max(80), moduleId: z.string().trim().min(1).max(80) }))
        .max(30)
        .optional(),
      today: todayField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      if (args.score > args.total) return { ok: false, error: "Skor tidak valid." };
      const xp = args.score * (LEVEL_XP[args.level ?? "Pemula"] ?? 10);
      const db = ctx.db<typeof schema>();
      await db.insert(schema.quizResults).values({
        userId: user.id,
        category: args.category,
        score: args.score,
        total: args.total,
        xp,
        level: args.level ?? null,
      });
      await awardXp(ctx, user.id, xp, "kuis", args.today);
      for (const wrong of args.wrongWords ?? []) {
        await upsertReviewItem(ctx, user.id, wrong.word, wrong.moduleId);
      }
      await touchStreak(ctx, user, args.today);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  updateProfile: defineAction({
    description: "Mengubah nama tampilan user Jemara.",
    request: z.object({ token: tokenField, name: nameField }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      await db.update(schema.users).set({ name: args.name.trim() }).where(eq(schema.users.id, user.id));
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  uploadAvatar: defineAction({
    description: "Mengunggah atau mengganti foto profil pengguna Jemara yang sedang login.",
    request: z.object({
      token: tokenField,
      dataBase64: z.string().min(1).max(1_600_000, "Foto terlalu besar. Pilih foto lain ya."),
      mimeType: z.enum(["image/jpeg", "image/png", "image/webp"], {
        message: "Format foto harus JPG, PNG, atau WebP.",
      }),
    }),
    response: z.union([
      z.object({ ok: z.literal(true), avatarUrl: z.string() }),
      z.object({ ok: z.literal(false), error: z.string() }),
    ]),
    async handler(ctx, args) {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false as const, error: "Sesi berakhir. Masuk lagi ya." };
      let bytes: Uint8Array;
      try {
        const binary = atob(args.dataBase64);
        bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0));
      } catch {
        return { ok: false as const, error: "Foto tidak bisa dibaca. Coba pilih foto lain ya." };
      }
      if (bytes.length === 0 || bytes.length > 1_000_000) {
        return { ok: false as const, error: "Foto terlalu besar. Ukuran maksimal 1 MB setelah diproses." };
      }
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
      const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      const isWebp =
        bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
      const matches =
        (args.mimeType === "image/jpeg" && isJpeg) ||
        (args.mimeType === "image/png" && isPng) ||
        (args.mimeType === "image/webp" && isWebp);
      if (!matches) {
        return { ok: false as const, error: "Format foto harus JPG, PNG, atau WebP." };
      }
      const ext = args.mimeType === "image/png" ? "png" : args.mimeType === "image/webp" ? "webp" : "jpg";
      const key = `avatars/user-${user.id}-${randomHex(8)}.${ext}`;
      await ctx.blobs.put(key, bytes, { contentType: args.mimeType });
      const db = ctx.db<typeof schema>();
      await db.update(schema.users).set({ avatarBlobKey: key }).where(eq(schema.users.id, user.id));
      if (user.avatarBlobKey && user.avatarBlobKey !== key) {
        try {
          await ctx.blobs.delete(user.avatarBlobKey);
        } catch {
          // Foto lama gagal dihapus tidak menggagalkan unggahan baru.
        }
      }
      ctx.invalidateQueries();
      return { ok: true as const, avatarUrl: await ctx.blobs.getUrl(key) };
    },
  }),

  removeAvatar: defineAction({
    description: "Menghapus foto profil pengguna Jemara yang sedang login.",
    request: z.object({ token: tokenField }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      await db.update(schema.users).set({ avatarBlobKey: null }).where(eq(schema.users.id, user.id));
      if (user.avatarBlobKey) {
        try {
          await ctx.blobs.delete(user.avatarBlobKey);
        } catch {
          // Baris akun sudah bersih, blob lama boleh tertinggal.
        }
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  changePassword: defineAction({
    description: "Mengganti password dari halaman pengaturan setelah memverifikasi password lama.",
    request: z.object({
      token: tokenField,
      currentPassword: z.string().min(1, "Password saat ini wajib diisi.").max(72),
      newPassword: passwordField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const hash = await hashPassword(user.salt, args.currentPassword);
      if (hash !== user.passwordHash) return { ok: false, error: "Password saat ini salah." };
      const salt = randomHex(16);
      const passwordHash = await hashPassword(salt, args.newPassword);
      const db = ctx.db<typeof schema>();
      await db.batch([
        db.update(schema.users).set({ passwordHash, salt }).where(eq(schema.users.id, user.id)),
        db
          .delete(schema.sessions)
          .where(and(eq(schema.sessions.userId, user.id), ne(schema.sessions.token, args.token))),
      ]);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
  saveFlashcard: defineAction({
    description:
      "Menyimpan status hafal flashcard; yang sudah hafal memberi XP dan keluar dari daftar perlu diulang, yang belum masuk daftar itu.",
    request: z.object({
      token: tokenField,
      word: z.string().trim().min(1).max(80),
      moduleId: z.string().trim().min(1).max(80),
      known: z.boolean(),
      today: todayField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.flashcardProgress)
        .where(and(eq(schema.flashcardProgress.userId, user.id), eq(schema.flashcardProgress.word, args.word)))
        .limit(1);
      const row = existing[0];
      if (row) {
        await db
          .update(schema.flashcardProgress)
          .set({ known: args.known ? 1 : 0, moduleId: args.moduleId, updatedAt: new Date() })
          .where(eq(schema.flashcardProgress.id, row.id));
      } else {
        await db.insert(schema.flashcardProgress).values({
          userId: user.id,
          word: args.word,
          moduleId: args.moduleId,
          known: args.known ? 1 : 0,
        });
      }
      if (args.known) {
        await awardXp(ctx, user.id, 2, "flashcard", args.today, `flash:${args.word}`);
        await db
          .delete(schema.reviewItems)
          .where(and(eq(schema.reviewItems.userId, user.id), eq(schema.reviewItems.word, args.word)));
      } else {
        await upsertReviewItem(ctx, user.id, args.word, args.moduleId);
      }
      await touchStreak(ctx, user, args.today);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  leaderboard: defineAction({
    description: "Papan peringkat pengguna umum Jemara berdasarkan total XP, admin tidak dimasukkan.",
    request: z.object({ token: tokenField }),
    response: leaderboardResponse,
    async handler(ctx, args): Promise<LeaderboardResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const [users, events] = await Promise.all([
        db.select().from(schema.users),
        db.select().from(schema.xpEvents),
      ]);
      const xpByUser = new Map<number, number>();
      for (const e of events) xpByUser.set(e.userId, (xpByUser.get(e.userId) ?? 0) + e.amount);
      // Admin tidak masuk papan peringkat, hanya pengguna umum.
      const ranked = users
        .filter((u) => effectiveRole(u) === "user")
        .map((u) => ({ id: u.id, name: u.name, xp: xpByUser.get(u.id) ?? 0, row: u }))
        .sort((a, b) => b.xp - a.xp || a.name.localeCompare(b.name));
      const myIndex = ranked.findIndex((r) => r.id === user.id);
      const entries = await Promise.all(
        ranked.slice(0, 20).map(async (r, i) => ({
          rank: i + 1,
          name: r.name,
          xp: r.xp,
          isMe: r.id === user.id,
          avatarUrl: await avatarUrlOf(ctx, r.row),
        })),
      );
      return {
        ok: true,
        entries,
        myRank: myIndex >= 0 ? myIndex + 1 : null,
        myXp: xpByUser.get(user.id) ?? 0,
      };
    },
  }),

  getAnnouncement: defineAction({
    description: "Mengambil pengumuman Jemara yang diatur admin untuk landing page dan dashboard.",
    request: z.object({}),
    response: announcementResponse,
    async handler(ctx): Promise<AnnouncementResult> {
      return { announcement: await getAnnouncement(ctx) };
    },
  }),

  listCommunity: defineAction({
    description: "Mengambil topik forum beserta balasannya, daftar kelas/mentor, dan pengumuman komunitas Jemara.",
    request: z.object({ token: tokenField }),
    response: communityResponse,
    async handler(ctx, args): Promise<CommunityResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const [topics, replies, users, classRows, interests, announcement] = await Promise.all([
        db.select().from(schema.forumTopics).orderBy(desc(schema.forumTopics.id)).limit(50),
        db.select().from(schema.forumReplies).orderBy(schema.forumReplies.id),
        db.select().from(schema.users),
        db.select().from(schema.classes).orderBy(schema.classes.id),
        db.select().from(schema.classInterests),
        getAnnouncement(ctx),
      ]);
      const nameOf = (id: number) => users.find((u) => u.id === id)?.name ?? "Pengguna Jemara";
      const avatarOf = new Map<number, string | null>();
      await Promise.all(
        users.map(async (u) => {
          avatarOf.set(u.id, await avatarUrlOf(ctx, u));
        }),
      );
      return {
        ok: true,
        announcement,
        topics: topics.map((t) => ({
          id: t.id,
          title: t.title,
          body: t.body,
          author: nameOf(t.userId),
          authorAvatarUrl: avatarOf.get(t.userId) ?? null,
          isMine: t.userId === user.id,
          createdAt: t.createdAt.toISOString(),
          replies: replies
            .filter((r) => r.topicId === t.id)
            .map((r) => ({
              id: r.id,
              body: r.body,
              author: nameOf(r.userId),
              authorAvatarUrl: avatarOf.get(r.userId) ?? null,
              createdAt: r.createdAt.toISOString(),
            })),
        })),
        classes: classRows.map((c) => ({
          id: c.id,
          title: c.title,
          mentor: c.mentor,
          schedule: c.schedule,
          description: c.description,
          isExample: c.isExample === 1,
          interested: interests.some((i) => i.classId === c.id && i.userId === user.id),
          interestCount: interests.filter((i) => i.classId === c.id).length,
        })),
      };
    },
  }),

  createTopic: defineAction({
    description: "Membuat topik diskusi baru di forum komunitas Jemara.",
    request: z.object({
      token: tokenField,
      title: z.string().trim().min(3, "Judul topik minimal 3 karakter.").max(120),
      body: z.string().trim().min(3, "Isi topik minimal 3 karakter.").max(2000),
      today: todayField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      await db.insert(schema.forumTopics).values({ userId: user.id, title: args.title, body: args.body });
      await touchStreak(ctx, user, args.today);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  createReply: defineAction({
    description: "Membalas topik diskusi di forum komunitas Jemara.",
    request: z.object({
      token: tokenField,
      topicId: z.number().int().positive(),
      body: z.string().trim().min(1, "Balasan wajib diisi.").max(2000),
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const topic = await db
        .select()
        .from(schema.forumTopics)
        .where(eq(schema.forumTopics.id, args.topicId))
        .limit(1);
      if (!topic[0]) return { ok: false, error: "Topik tidak ditemukan." };
      await db.insert(schema.forumReplies).values({ topicId: args.topicId, userId: user.id, body: args.body });
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  deleteTopic: defineAction({
    description: "Menghapus topik forum milik sendiri, atau topik apa pun bila admin Jemara.",
    request: z.object({ token: tokenField, topicId: z.number().int().positive() }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const topic = await db
        .select()
        .from(schema.forumTopics)
        .where(eq(schema.forumTopics.id, args.topicId))
        .limit(1);
      const row = topic[0];
      if (!row) return { ok: false, error: "Topik tidak ditemukan." };
      if (row.userId !== user.id && effectiveRole(user) === "user") {
        return { ok: false, error: "Kamu hanya bisa menghapus topikmu sendiri." };
      }
      await db.batch([
        db.delete(schema.forumReplies).where(eq(schema.forumReplies.topicId, args.topicId)),
        db.delete(schema.forumTopics).where(eq(schema.forumTopics.id, args.topicId)),
      ]);
      if (row.userId !== user.id)
        await logAdmin(ctx, user, "Hapus topik forum", `Menghapus topik "${row.title}".`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  toggleClassInterest: defineAction({
    description: "Menandai atau membatalkan minat mengikuti kelas/mentor di komunitas Jemara.",
    request: z.object({ token: tokenField, classId: z.number().int().positive() }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.classInterests)
        .where(and(eq(schema.classInterests.userId, user.id), eq(schema.classInterests.classId, args.classId)))
        .limit(1);
      const row = existing[0];
      if (row) {
        await db.delete(schema.classInterests).where(eq(schema.classInterests.id, row.id));
      } else {
        await db.insert(schema.classInterests).values({ userId: user.id, classId: args.classId });
      }
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  requestEmailVerification: defineAction({
    description:
      "Membuat kode verifikasi email 6 digit dan menampilkannya kepada pengguna yang sedang login (belum dikirim via email sungguhan).",
    request: z.object({ token: tokenField }),
    response: codeResponse,
    async handler(ctx, args): Promise<CodeResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      if (user.emailVerified === 1) return { ok: false, error: "Emailmu sudah terverifikasi." };
      const code = await issueVerificationCode(ctx, user.id);
      return { ok: true, code, expiresInMinutes: 30 };
    },
  }),

  verifyEmail: defineAction({
    description: "Memverifikasi email pengguna yang login memakai kode 6 digit dan memberi bonus XP sekali.",
    request: z.object({
      token: tokenField,
      code: z.string().trim().min(6, "Kode verifikasi 6 digit.").max(6, "Kode verifikasi 6 digit."),
      today: todayField,
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const user = await userFromToken(ctx, args.token);
      if (!user) return { ok: false, error: "Sesi berakhir. Masuk lagi ya." };
      if (user.emailVerified === 1) return { ok: false, error: "Emailmu sudah terverifikasi." };
      const db = ctx.db<typeof schema>();
      const codes = await db
        .select()
        .from(schema.verificationCodes)
        .where(and(eq(schema.verificationCodes.userId, user.id), isNull(schema.verificationCodes.usedAt)))
        .orderBy(desc(schema.verificationCodes.id))
        .limit(1);
      const row = codes[0];
      if (!row) return { ok: false, error: "Kode verifikasi tidak ditemukan. Minta kode baru ya." };
      if (row.expiresAt.getTime() < Date.now()) {
        return { ok: false, error: "Kode verifikasi sudah kedaluwarsa. Minta kode baru ya." };
      }
      const codeHash = await hashResetCode(args.code.trim());
      if (codeHash !== row.code) {
        const attempts = row.attempts + 1;
        await db
          .update(schema.verificationCodes)
          .set({ attempts, usedAt: attempts >= 5 ? new Date() : null })
          .where(eq(schema.verificationCodes.id, row.id));
        return {
          ok: false,
          error:
            attempts >= 5
              ? "Kode salah 5 kali, kode verifikasi dihanguskan. Minta kode baru ya."
              : "Kode verifikasi salah. Periksa lagi digitnya ya.",
        };
      }
      await db.batch([
        db.update(schema.users).set({ emailVerified: 1 }).where(eq(schema.users.id, user.id)),
        db.update(schema.verificationCodes).set({ usedAt: new Date() }).where(eq(schema.verificationCodes.id, row.id)),
      ]);
      await awardXp(ctx, user.id, 20, "verifikasi", args.today, "email-verified");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminOverview: defineAction({
    description:
      "Dashboard admin Jemara (admin): statistik, pengguna tanpa password, kelas, forum, dan log aktivitas.",
    request: z.object({ token: tokenField }),
    response: adminResponse,
    async handler(ctx, args): Promise<AdminResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      const db = ctx.db<typeof schema>();
      const [users, events, progress, quizzes, topics, replies, classRows, interests, announcement, logs] =
        await Promise.all([
          db.select().from(schema.users),
          db.select().from(schema.xpEvents),
          db.select().from(schema.moduleProgress),
          db.select().from(schema.quizResults),
          db.select().from(schema.forumTopics).orderBy(desc(schema.forumTopics.id)),
          db.select().from(schema.forumReplies),
          db.select().from(schema.classes).orderBy(schema.classes.id),
          db.select().from(schema.classInterests),
          getAnnouncement(ctx),
          db.select().from(schema.adminLogs).orderBy(desc(schema.adminLogs.id)).limit(100),
        ]);
      const xpByUser = new Map<number, number>();
      for (const e of events) xpByUser.set(e.userId, (xpByUser.get(e.userId) ?? 0) + e.amount);
      const nameOf = (id: number) => users.find((u) => u.id === id)?.name ?? "Pengguna Jemara";
      return {
        ok: true,
        announcement,
        myRole: guard.role,
        stats: {
          users: users.length,
          verifiedUsers: users.filter((u) => u.emailVerified === 1).length,
          modulesCompleted: progress.length,
          quizzes: quizzes.length,
          topics: topics.length,
          classInterests: interests.length,
        },
        users: await Promise.all(
          users.map(async (u) => ({
            id: u.id,
            name: u.name,
            email: u.email,
            emailVerified: u.emailVerified === 1,
            role: u.role === "user" ? ("user" as const) : ("admin" as const),
            avatarUrl: await avatarUrlOf(ctx, u),
            isActive: u.isActive === 1,
            xp: xpByUser.get(u.id) ?? 0,
            modulesCompleted: progress.filter((p) => p.userId === u.id).length,
            createdAt: u.createdAt.toISOString(),
          })),
        ),
        classes: classRows.map((c) => ({
          id: c.id,
          title: c.title,
          mentor: c.mentor,
          schedule: c.schedule,
          description: c.description,
          isExample: c.isExample === 1,
          interestCount: interests.filter((i) => i.classId === c.id).length,
        })),
        topics: topics.map((t) => ({
          id: t.id,
          title: t.title,
          author: nameOf(t.userId),
          replyCount: replies.filter((r) => r.topicId === t.id).length,
        })),
        logs: logs.map((l) => ({
          id: l.id,
          actorName: l.actorName,
          action: l.action,
          detail: l.detail,
          createdAt: l.createdAt.toISOString(),
        })),
      };
    },
  }),

  adminSaveClass: defineAction({
    description: "Admin Jemara menambah atau mengubah jadwal kelas/mentor.",
    request: z.object({
      token: tokenField,
      id: z.number().int().positive().optional(),
      title: z.string().trim().min(3).max(120),
      mentor: z.string().trim().min(2).max(80),
      schedule: z.string().trim().min(3).max(120),
      description: z.string().trim().min(3).max(500),
      isExample: z.boolean(),
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      const db = ctx.db<typeof schema>();
      const values = {
        title: args.title,
        mentor: args.mentor,
        schedule: args.schedule,
        description: args.description,
        isExample: args.isExample ? 1 : 0,
      };
      if (args.id) {
        await db.update(schema.classes).set(values).where(eq(schema.classes.id, args.id));
      } else {
        await db.insert(schema.classes).values(values);
      }
      await logAdmin(ctx, guard.user, args.id ? "Ubah kelas" : "Tambah kelas", `Kelas "${args.title}" (${args.isExample ? "contoh" : "sungguhan"}).`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminDeleteClass: defineAction({
    description: "Admin Jemara menghapus jadwal kelas/mentor.",
    request: z.object({ token: tokenField, classId: z.number().int().positive() }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      const db = ctx.db<typeof schema>();
      const classRow = await db.select().from(schema.classes).where(eq(schema.classes.id, args.classId)).limit(1);
      await db.batch([
        db.delete(schema.classInterests).where(eq(schema.classInterests.classId, args.classId)),
        db.delete(schema.classes).where(eq(schema.classes.id, args.classId)),
      ]);
      await logAdmin(ctx, guard.user, "Hapus kelas", `Menghapus kelas "${classRow[0]?.title ?? args.classId}".`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSetAnnouncement: defineAction({
    description: "Admin Jemara mengubah pengumuman yang tampil di landing page dan dashboard.",
    request: z.object({ token: tokenField, announcement: z.string().trim().max(280) }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      const db = ctx.db<typeof schema>();
      const existing = await db
        .select()
        .from(schema.appSettings)
        .where(eq(schema.appSettings.key, "announcement"))
        .limit(1);
      if (existing[0]) {
        await db
          .update(schema.appSettings)
          .set({ value: args.announcement })
          .where(eq(schema.appSettings.key, "announcement"));
      } else {
        await db.insert(schema.appSettings).values({ key: "announcement", value: args.announcement });
      }
      await logAdmin(ctx, guard.user, "Ubah pengumuman", args.announcement ? `Pengumuman: "${args.announcement}"` : "Pengumuman dikosongkan.");
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSetRole: defineAction({
    description: "Admin Jemara mengubah role pengguna menjadi admin atau pengguna umum.",
    request: z.object({
      token: tokenField,
      userId: z.number().int().positive(),
      role: z.enum(["user", "admin"]),
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      if (args.userId === guard.user.id)
        return { ok: false, error: "Kamu tidak bisa mengubah role akunmu sendiri." };
      const db = ctx.db<typeof schema>();
      const target = await db.select().from(schema.users).where(eq(schema.users.id, args.userId)).limit(1);
      if (!target[0]) return { ok: false, error: "Pengguna tidak ditemukan." };
      await db.update(schema.users).set({ role: args.role }).where(eq(schema.users.id, args.userId));
      await logAdmin(ctx, guard.user, "Ubah role", `${target[0].name} (${target[0].email}) menjadi ${args.role === "admin" ? "admin" : "pengguna umum"}.`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminSetActive: defineAction({
    description: "Admin menonaktifkan atau mengaktifkan akun pengguna Jemara.",
    request: z.object({
      token: tokenField,
      userId: z.number().int().positive(),
      isActive: z.boolean(),
    }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      if (args.userId === guard.user.id)
        return { ok: false, error: "Kamu tidak bisa menonaktifkan akunmu sendiri." };
      const db = ctx.db<typeof schema>();
      const target = await db.select().from(schema.users).where(eq(schema.users.id, args.userId)).limit(1);
      if (!target[0]) return { ok: false, error: "Pengguna tidak ditemukan." };
      await db
        .update(schema.users)
        .set({ isActive: args.isActive ? 1 : 0 })
        .where(eq(schema.users.id, args.userId));
      if (!args.isActive)
        await db.delete(schema.sessions).where(eq(schema.sessions.userId, args.userId));
      await logAdmin(ctx, guard.user, args.isActive ? "Aktifkan akun" : "Nonaktifkan akun", `${target[0].name} (${target[0].email}).`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),

  adminResetProgress: defineAction({
    description: "Admin mereset seluruh progres belajar seorang pengguna Jemara.",
    request: z.object({ token: tokenField, userId: z.number().int().positive() }),
    response: simpleResponse,
    async handler(ctx, args): Promise<SimpleResult> {
      const guard = await requireAdmin(ctx, args.token);
      if (!guard.ok) return guard;
      const db = ctx.db<typeof schema>();
      const target = await db.select().from(schema.users).where(eq(schema.users.id, args.userId)).limit(1);
      if (!target[0]) return { ok: false, error: "Pengguna tidak ditemukan." };
      await db.batch([
        db.delete(schema.moduleProgress).where(eq(schema.moduleProgress.userId, args.userId)),
        db.delete(schema.quizResults).where(eq(schema.quizResults.userId, args.userId)),
        db.delete(schema.xpEvents).where(eq(schema.xpEvents.userId, args.userId)),
        db.delete(schema.flashcardProgress).where(eq(schema.flashcardProgress.userId, args.userId)),
        db.delete(schema.reviewItems).where(eq(schema.reviewItems.userId, args.userId)),
        db.update(schema.users).set({ streak: 0, lastActiveDate: null }).where(eq(schema.users.id, args.userId)),
      ]);
      await logAdmin(ctx, guard.user, "Reset progres", `Progres ${target[0].name} (${target[0].email}) direset.`);
      ctx.invalidateQueries();
      return { ok: true };
    },
  }),
} satisfies ActionsModule;
