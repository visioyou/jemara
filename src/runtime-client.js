// Lapisan klien lokal Jemara (versi standalone untuk GitHub).
//
// Aplikasi Jemara awalnya berjalan di runtime Muse. File ini menggantikan
// bagian klien runtime tersebut dengan implementasi web biasa, supaya repo
// ini bisa dijalankan sendiri dengan Vite + server Bun di folder server/.

import { createElement } from "react";

/**
 * Klien RPC sederhana: `api.namaAksi(args)` mengirim POST { action, args }
 * ke endpoint `/actions` di server Jemara dan mengembalikan hasilnya.
 * Error domain (misalnya password salah) dikembalikan sebagai
 * `{ ok: false, error }` oleh server, bukan sebagai exception.
 */
export function createActionClient() {
  return new Proxy(
    {},
    {
      get(_target, prop) {
        if (typeof prop !== "string") return undefined;
        return async (args = {}) => {
          const res = await fetch("/actions", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ action: prop, args }),
          });
          const data = await res.json().catch(() => null);
          if (!res.ok) {
            throw new Error(data?.error ?? "Server Jemara tidak bisa dihubungi. Coba lagi ya.");
          }
          return data?.result;
        };
      },
    },
  );
}

/** Baca file pilihan pengguna menjadi base64 (untuk unggah foto profil). */
export async function fileToBase64(file) {
  const buffer = new Uint8Array(await file.arrayBuffer());
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < buffer.length; i += chunkSize) {
    binary += String.fromCharCode(...buffer.subarray(i, i + chunkSize));
  }
  return { dataBase64: btoa(binary), mimeType: file.type };
}

/** Penutup area notch di bagian atas layar (safe-area iPhone/Android). */
export function SafeAreaTopScrim({ backgroundColor = "transparent" } = {}) {
  return createElement("div", {
    "aria-hidden": true,
    style: {
      position: "fixed",
      top: 0,
      left: 0,
      right: 0,
      height: "env(safe-area-inset-top)",
      backgroundColor,
      pointerEvents: "none",
      zIndex: 60,
    },
  });
}
