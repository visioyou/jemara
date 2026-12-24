<div align="center">

<img src="public/logo.webp" alt="Logo Jemara: tangan terbuka dari potongan puzzle warna-warni" width="120" />

# Jemara

**Tanganmu Bisa Berbicara**

Website belajar bahasa isyarat Indonesia untuk pemula.
Kenali BISINDO dan SIBI lewat sapaan, abjad, angka, dan kosakata sehari-hari,
satu gerakan sekali waktu.

</div>

## Tentang Jemara

Jemara adalah aplikasi web untuk belajar bahasa isyarat Indonesia dari nol.
Pengguna belajar lewat materi bertahap per topik, melihat ilustrasi gerakan
beserta deskripsi dan contoh pemakaiannya, lalu berlatih dengan flashcard,
kuis, tebak visual, dan susun kalimat. Progres belajar tersimpan di akun
masing-masing, lengkap dengan XP, streak harian, dan target belajar.

Saat ini materi Jemara berisi **23 modul**, **157 kosakata**, dan total
**193 isyarat** termasuk abjad A-Z dan angka 1-10. Topiknya meliputi sapaan,
perkenalan diri, keluarga, warna, aktivitas sehari-hari, perasaan, kata
tanya, waktu, nama hari, nama bulan, makanan dan minuman, tempat, sekolah
dan kerja, kesehatan, transportasi, hewan, benda di rumah, anggota tubuh,
serta cuaca dan alam.

Ada dua peran pengguna:

- **Pengguna umum** masuk ke dashboard belajar: materi, latihan, kamus,
  komunitas, papan peringkat, dan profil.
- **Admin** masuk ke dashboard admin: statistik, pengelolaan pengguna,
  jadwal kelas, pengumuman, forum, dan log aktivitas. Admin juga bisa
  membuka semua fitur belajar, tetapi tidak dimasukkan ke papan peringkat.

## Tampilan

### Desktop

**Landing page**

![Landing page Jemara di desktop](docs/screenshots/desktop-landing.png)

**Kamus Isyarat**

![Kamus Isyarat Jemara di desktop](docs/screenshots/desktop-kamus.png)

**Dashboard belajar**

![Dashboard belajar Jemara di desktop](docs/screenshots/desktop-dashboard.png)

### Mobile

<table>
  <tr>
    <td align="center"><strong>Landing page</strong></td>
    <td align="center"><strong>Kamus Isyarat</strong></td>
    <td align="center"><strong>Dashboard belajar</strong></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/mobile-landing.png" alt="Landing page Jemara di mobile" width="260" /></td>
    <td><img src="docs/screenshots/mobile-kamus.png" alt="Kamus Isyarat Jemara di mobile" width="260" /></td>
    <td><img src="docs/screenshots/mobile-dashboard.png" alt="Dashboard belajar Jemara di mobile" width="260" /></td>
  </tr>
</table>

## Fitur

- **Landing page, Tentang, dan Kamus publik** yang bisa dibuka tanpa login.
- **Daftar, masuk, dan lupa password** dengan sesi login yang tersimpan di
  server (berlaku 30 hari, bisa dicabut saat logout atau ganti password).
- **Materi 23 modul** dengan detail tiap isyarat: ilustrasi gerakan
  beranimasi, deskripsi gerakan, contoh pemakaian, label sistem
  (BISINDO/SIBI), dan penanda kata yang masih perlu validasi penutur Tuli.
- **Kamus Isyarat** dengan pencarian kata, filter sistem dan kategori,
  serta pagination.
- **Latihan**: flashcard bolak-balik, kuis pilihan ganda berlevel
  (Pemula, Menengah, Lanjut), tebak visual, susun kalimat, dan daftar
  kata yang perlu diulang.
- **Gamifikasi**: XP, level, streak harian, target harian 20 XP, dan
  papan peringkat khusus pengguna umum.
- **Komunitas**: forum diskusi, jadwal kelas (pengguna bisa menyatakan
  minat), dan pengumuman dari admin.
- **Profil**: unggah, ganti, dan hapus foto profil; ganti nama dan
  password. Foto tampil di navbar, dashboard, forum, dan papan peringkat.
- **Dashboard admin**: statistik pengguna dan aktivitas, aktif/nonaktif
  dan ubah peran pengguna, reset progres, kelola jadwal kelas dan
  pengumuman, moderasi forum, dan log aktivitas admin.
- **Responsif**: tampilan desktop dan mobile, termasuk navigasi bawah
  di layar ponsel.

## Teknologi

- **Frontend**: React 19 (JavaScript/JSX) + Vite, Tailwind CSS 4,
  TanStack Query, ikon Lucide.
- **Backend**: server Bun (TypeScript) dengan endpoint aksi
  `POST /actions`, validasi Zod.
- **Database**: SQLite lokal lewat libSQL + Drizzle ORM. Satu file
  database di folder `data/`, foto profil tersimpan sebagai file di
  `data/uploads/`.
- **Keamanan akun**: password di-hash dengan PBKDF2-SHA256 bersalt
  (120 ribu iterasi), token sesi acak, kode verifikasi dan reset
  password disimpan sebagai hash dan punya batas percobaan.

Jemara awalnya dibangun sebagai web artifact di Muse. Repo ini adalah
versi standalone-nya: lapisan runtime Muse diganti implementasi web biasa
di `src/runtime-client.js` dan `server/runtime.ts`, supaya aplikasi bisa
dijalankan sendiri di komputer atau server mana pun.

## Cara Menjalankan

Prasyarat: [Bun](https://bun.sh) versi 1.3 atau lebih baru.

```bash
# 1. Install dependensi
bun install

# 2. Mode pengembangan (frontend Vite di :5173, server API di :3001)
bun run dev
```

Buka <http://localhost:5173>. Database SQLite dan tiga jadwal kelas contoh
(berlabel "contoh") dibuat otomatis saat server pertama kali jalan.
Pengguna biasa bisa langsung daftar dari halaman Daftar.

Untuk mode produksi, frontend di-build lalu dilayani satu proses server:

```bash
bun run build
bun run start        # http://localhost:3000
```

Port bisa diganti lewat environment variable `PORT`, dan lokasi data
lewat `JEMARA_DATA_DIR` (bawaan: folder `data/`). Lihat `.env.example`.

### Membuat akun admin pertama

Repo ini **tidak menyertakan akun bawaan** dan tidak ada password yang
ditulis di kode. Pemilik instalasi membuat akun adminnya sendiri:

```bash
JEMARA_ADMIN_NAME="Admin Jemara" \
JEMARA_ADMIN_EMAIL="admin@contoh.id" \
JEMARA_ADMIN_PASSWORD="ganti-dengan-password-kuat" \
bun run create-admin
```

Ganti email dan password dengan pilihanmu sendiri. Setelah itu masuk
lewat halaman Masuk, dan kamu akan diarahkan ke dashboard admin.
Menjalankan skrip yang sama untuk email yang sudah terdaftar akan
menjadikan akun itu admin dan mengganti passwordnya.

### Catatan email dan reset password

Jemara belum terhubung ke layanan email sungguhan, jadi:

- Kode verifikasi email ditampilkan di dalam aplikasi setelah mendaftar.
- Kode reset password secara bawaan **tidak pernah ditampilkan** ke
  pengunjung, karena kode itu adalah kredensial: siapa pun yang tahu
  email seseorang bisa mengambil alih akunnya. Untuk instalasi
  lokal/pribadi, pemilik bisa mengaktifkan `JEMARA_SHOW_RESET_CODES=1`
  supaya kode tampil di halaman lupa password. **Jangan aktifkan di
  deployment publik.** Untuk publik, hubungkan layanan email (misalnya
  Resend) dan kirim kode lewat email.

## Struktur Proyek

```text
jemara/
├── index.html              # Halaman utama (meta, judul, favicon)
├── vite.config.js          # Konfigurasi Vite + proxy API saat dev
├── public/
│   └── logo.webp           # Logo Jemara
├── src/                    # Frontend React JavaScript
│   ├── main.jsx            # Entry point React + TanStack Query
│   ├── App.jsx             # Semua halaman dan komponen UI
│   ├── data.js             # Katalog materi: 23 modul, 193 isyarat
│   ├── api.js              # Klien RPC ke server
│   ├── runtime-client.js   # Lapisan klien standalone (RPC, safe-area)
│   ├── theme.css           # Tema, font, animasi tangan, Tailwind
│   └── assets/             # Logo dan font (Onest, Fredoka, Nunito)
├── server/                 # Backend Bun + TypeScript
│   ├── index.ts            # HTTP server: /actions, /uploads, file statis
│   ├── actions.ts          # Logika aplikasi: akun, progres, kuis, admin
│   ├── schema.ts           # Skema database (Drizzle)
│   ├── db.ts               # Inisialisasi SQLite + kelas contoh
│   └── runtime.ts          # Kontrak runtime standalone (defineAction, Ctx)
├── scripts/
│   └── create-admin.ts     # Membuat akun admin pertama dari env
└── docs/
    └── screenshots/        # Screenshot desktop dan mobile untuk README
```

Data pengguna (database SQLite dan foto profil) tersimpan di folder
`data/` yang sudah masuk `.gitignore`. Jangan commit folder itu.

## Catatan Materi

Materi Jemara adalah **materi pengantar** untuk pemula, bukan sumber
belajar resmi:

- Ilustrasi gerakan bersifat **skematis**, bukan video penutur asli.
  Bentuk tangan dan arah gerakan digambar mengikuti pola yang umum
  diajarkan, tetapi detail halus bisa berbeda dari praktik sebenarnya.
- Bentuk isyarat bisa **berbeda antar daerah dan komunitas**. Nama hari,
  misalnya, memakai salah satu bentuk yang umum diajarkan; nama bulan
  diajarkan dengan mengeja abjad jari karena bentuk khususnya berbeda
  antar daerah.
- Kata yang gerakannya belum yakin ditandai di aplikasi sebagai
  **"masih perlu validasi penutur Tuli"**.
- Jemara **belum divalidasi oleh penutur Tuli atau guru bahasa isyarat**.
  Koreksi dari penutur Tuli, guru, dan komunitas sangat diharapkan
  sebelum materi ini dipakai sebagai acuan belajar yang serius.

## Lisensi

Jemara dirilis di bawah [Lisensi MIT](LICENSE). Kamu bebas memakai,
menyalin, mengubah, dan menyebarkan kode ini, termasuk untuk keperluan
komersial, selama pemberitahuan hak cipta dan lisensinya tetap disertakan.
