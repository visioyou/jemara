// Lapisan runtime lokal Jemara (versi standalone untuk GitHub).
//
// Logika aplikasi di server/actions.ts awalnya berjalan di runtime Muse.
// File ini menyediakan kontrak yang sama (defineAction, z, Ctx) di atas
// stack web biasa: Bun + SQLite (libSQL) + file lokal untuk foto profil,
// supaya repo ini bisa dijalankan sendiri tanpa layanan khusus.

import type { LibSQLDatabase } from "drizzle-orm/libsql";
import { z } from "zod";

export { z };

export interface BlobStore {
  put(key: string, bytes: Uint8Array, opts: { contentType: string }): Promise<void>;
  getUrl(key: string): Promise<string>;
  delete(key: string): Promise<void>;
}

export interface Ctx {
  db<TSchema extends Record<string, unknown>>(): LibSQLDatabase<TSchema>;
  blobs: BlobStore;
  viewer?: { isOwner?: boolean };
  invalidateQueries(): void;
}

export interface ActionDef<TRequest extends z.ZodType, TResponse extends z.ZodType> {
  description: string;
  request: TRequest;
  response: TResponse;
  handler: (ctx: Ctx, args: z.infer<TRequest>) => Promise<z.infer<TResponse>>;
}

export function defineAction<TRequest extends z.ZodType, TResponse extends z.ZodType>(
  def: ActionDef<TRequest, TResponse>,
): ActionDef<TRequest, TResponse> {
  return def;
}

export type ActionsModule = Record<string, ActionDef<z.ZodType, z.ZodType>>;
