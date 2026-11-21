# SplitSync

> Pelacak latihan gym mobile-first (360px) dengan perhitungan progressive overload, pemantauan tren berat badan, dan analisis nutrisi makanan lewat foto AI.

<!-- TODO: ganti dengan screenshot/GIF aplikasi (Beranda, Logger, Grafik Berat, Scan Makanan) -->
![Screenshot SplitSync](docs/images/preview.png)

**Demo:** <!-- TODO: link deploy produksi -->  |  **Repo:** <!-- TODO: link repository GitHub -->

---

## Fitur Utama

- **Beranda Ringkasan Harian (`/`):** Menampilkan tiga kartu independen (*Latihan*, *Berat Badan*, dan *Makanan Hari Ini*) lengkap dengan state loading, error terisolasi per kartu, serta status sesi aktif `< 24 jam`.
- **Hub Latihan Bertab (`/workout/start`):** Tiga tab sinkron dengan URL (`Mulai`, `Gerakan`, `Riwayat`), tombol lanjut sesi aktif, pembuatan sesi baru dari rutinitas kustom, katalog 30+ gerakan dengan pencarian & filter 11 kelompok otot, serta riwayat sesi berhalaman (10 entri per halaman).
- **Split Logger (`/workout/:sessionId`):** Pencatatan set (`kg`, `reps`, waktu istirahat), edit & hapus set secara atomik (`delete_workout_set`), dan timer istirahat di atas navigasi bawah.
- **Progressive Overload Engine:** Menampilkan performa sesi terakhir, saran target set berikutnya (`double progression`), grafik perkembangan beban & estimasi 1RM (`Recharts`), serta penanda Personal Record (PR).
- **Weight Goal Monitor (`/weight`):** Pencatatan berat harian (maksimal 1 entri per tanggal), rata-rata bergerak 7 hari, laju per minggu, grafik tren vs garis target, dan riwayat berhalaman (10 entri per halaman).
- **AI Meal Analyzer & Catatan Nutrisi (`/nutrition`, `/nutrition/scan`, `/nutrition/new`):** Kompresi foto di browser (`1024px` JPEG), analisis kalori & makronutrisi lewat Edge Function + Gemini API (batas 10 scan/hari zona `Asia/Jakarta`), form review yang dapat diedit sebelum disimpan, opsi unggah foto ke Storage privat, catat manual, dan progres kalori/protein harian terhadap target profil.
- **Profil & Keamanan Akses (`/profile`, `/admin/exercises`):** Pengaturan target berat badan dan target kalori/protein harian, panel admin CRUD katalog gerakan, Row Level Security (RLS) per user di seluruh tabel & Storage, serta penangkal sesi kedaluwarsa global, `ErrorBoundary`, halaman 404, dan banner offline.

---

## Tech Stack

| Bagian | Teknologi |
|---|---|
| Frontend | React 19 (Vite 8), Tailwind CSS v4, React Router v7 |
| Form & validasi | React Hook Form, Zod |
| State server & cache | TanStack Query |
| Grafik & ikon | Recharts, Lucide React |
| Backend | Supabase (PostgreSQL, Auth, RLS, Storage, Edge Functions Deno) |
| AI | Google Gemini REST API (`generateContent` dengan structured JSON output) |
| Pengujian | Vitest, ESLint, skrip audit RLS Node (`@supabase/supabase-js`) |

---

## Diagram Relasi Database (ERD)

```mermaid
erDiagram
  auth_users ||--|| profiles : "1-1 auto trigger"
  profiles ||--o{ routines : owns
  routines ||--o{ routine_exercises : contains
  master_exercises ||--o{ routine_exercises : referenced_by
  profiles ||--o{ workout_sessions : logs
  routines ||--o{ workout_sessions : optional_template
  workout_sessions ||--o{ workout_logs : contains
  master_exercises ||--o{ workout_logs : exercises
  profiles ||--o{ weight_logs : tracks
  profiles ||--o{ meal_logs : records
  profiles ||--o{ ai_scans : consumes
```

Detail lengkap tabel, constraint, RLS policy, index, dan fungsi RPC tersedia di [docs/DATABASE.md](file:///d:/splitsync/docs/DATABASE.md) serta arsitektur aplikasi di [docs/ARCHITECTURE.md](file:///d:/splitsync/docs/ARCHITECTURE.md).

---

## Prasyarat

- **Node.js 20.6+** (dibutuhkan untuk flag `--env-file` pada `npm run test:rls`) dan **npm**
- Proyek **Supabase** (`SUPABASE_URL` dan `SUPABASE_PUBLISHABLE_KEY`)
- **Gemini API Key** dari Google AI Studio *(hanya wajib jika menjalankan fitur scan foto makanan AI; catatan manual tetap berjalan tanpa API key Gemini)*

---

## Instalasi

```bash
git clone <url-repo>
cd splitsync
npm install
```

Buat file `.env` di root proyek (<!-- TODO: tambahkan .env.example jika ingin memudahkan klon baru -->):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

### Variabel Environment Frontend (`.env`)

| Variabel | Keterangan |
|---|---|
| `VITE_SUPABASE_URL` | URL API proyek Supabase kamu (`https://<project-ref>.supabase.co`) |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_...`) proyek Supabase untuk klien browser |

> **Penting:** Jangan menaruh `GEMINI_API_KEY` atau `service_role` / `secret key` apa pun di `.env` frontend (`VITE_*`), karena variabel `VITE_*` dibundle ke kode browser.

---

## Setup Database, Seed & Akun Admin

### 1. Jalankan Migration Berurutan

Pastikan seluruh migration di `supabase/migrations/` dijalankan berurutan:

1. `0001_profiles.sql` — tabel `profiles`, trigger user baru, `is_admin()`, RLS, column privilege `role`
2. `0002_exercises.sql` — tabel `master_exercises`, unique name index, RLS baca semua & tulis admin
3. `0003_routines.sql` — tabel `routines`, `routine_exercises`, RLS, RPC `save_routine`
4. `0004_workout.sql` — tabel `workout_sessions`, `workout_logs`, unique set index, RLS
5. `0005_delete_workout_set.sql` — RPC `delete_workout_set` (hapus & urut ulang nomor set atomik)
6. `0006_progression.sql` — default tanggal WIB & RPC `get_last_performance`, `get_exercise_progress`
7. `0007_weight.sql` — tabel `weight_logs` (20–400 kg, 1 entri/hari WIB), RLS
8. `0008_meals.sql` — tabel `meal_logs`, `ai_scans`, RPC `consume_scan()`, dan bucket privat `meal-photos`

Lewat Supabase CLI setelah `npx supabase login` dan `npx supabase link --project-ref <project-ref>`:

```bash
npx supabase db push
```

*(Atau jalankan isi file `0001`–`0008` satu per satu secara berurutan lewat **Supabase Dashboard → SQL Editor**.)*

### 2. Isi Seed Katalog Gerakan

Jalankan isi [supabase/seed.sql](file:///d:/splitsync/supabase/seed.sql) lewat SQL Editor Supabase untuk mengisi 30 gerakan awal pada 11 kelompok otot.

### 3. Menjadikan Akun sebagai Admin

Kolom `profiles.role` tidak bisa diubah lewat API klien oleh user biasa. Untuk memberi akses `/admin/exercises`, jalankan query berikut di **SQL Editor**:

```sql
update profiles
set role = 'admin'
where id = '<uuid-user-kamu>';
```

*(UUID user dapat dilihat di **Authentication → Users** pada dashboard Supabase.)*

---

## Deploy Edge Function & Secrets

Fungsi analisis foto makanan berada di [supabase/functions/analyze-meal/index.ts](file:///d:/splitsync/supabase/functions/analyze-meal/index.ts).

### Daftar Secrets Edge Function

| Nama Secret | Wajib | Keterangan |
|---|---|---|
| `GEMINI_API_KEY` | Ya | API key dari Google AI Studio (dikirim lewat header `x-goog-api-key`) |
| `GEMINI_MODEL` | Ya | ID model Gemini aktif (mis. `gemini-3.5-flash-lite` atau `gemini-3.8-flash`) |
| `ALLOWED_ORIGINS` | Opsional | Daftar origin CORS dipisah koma (bawaan: `http://localhost:5173`) |

### Set Secret & Deploy

```bash
npx supabase secrets set \
  GEMINI_API_KEY="AIza_atau_AQ_key_kamu" \
  GEMINI_MODEL="gemini-3.5-flash-lite" \
  ALLOWED_ORIGINS="http://localhost:5173"

npx supabase functions deploy analyze-meal --no-verify-jwt
```

> Catatan: `--no-verify-jwt` dipakai agar kompatibel dengan Publishable Key baru (`sb_publishable_...`) / Asymmetric JWT dan preflight `OPTIONS`; autentikasi tetap divalidasi langsung di dalam kode lewat `supabase.auth.getUser()` sebelum mengakses kuota atau AI.

---

## Menjalankan Aplikasi & Pengujian

```bash
npm run dev       # server pengembangan lokal (http://localhost:5173)
npm run build     # build produksi ke folder dist/
npm run preview   # preview hasil build produksi (http://localhost:4173)
npm run lint      # pemeriksaan ESLint
npm test          # seluruh unit test (Vitest)
```

### Menjalankan Audit Keamanan RLS (`test:rls`)

1. Salin [.env.test.example](file:///d:/splitsync/.env.test.example) menjadi `.env.test` (file `.env.test` otomatis diabaikan oleh Git).
2. Isi `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, kredensial dua akun non-admin berbeda (`TEST_A_*` dan `TEST_B_*`, di mana akun B masih memiliki minimal 2 sisa scan AI hari ini), serta opsional akun admin (`TEST_ADMIN_*`).
3. Jalankan:

```bash
npm run test:rls
```

Skrip [scripts/rls-check.mjs](file:///d:/splitsync/scripts/rls-check.mjs) menguji isolasi anon, baca/ubah/hapus lintas akun, injeksi `session_id`/`user_id`, eskalasi `profiles.role`, `master_exercises`, RPC, bucket privat `meal-photos`, dan `consume_scan()`, lalu membersihkan data uji di blok `finally`.

---

## Catatan Privasi

- Saat fitur **Scan Foto Makanan** digunakan, gambar terkompresi (dan `hint` opsional jika diisi) dikirim ke server Supabase Edge Function lalu diteruskan ke **Google Gemini API** untuk dianalisis.
- Foto **tidak** diunggah permanen sebelum pengguna menekan **Simpan makanan**. Jika opsi **"Simpan foto"** dimatikan, tidak ada foto yang disimpan ke Supabase Storage (`photo_path = null`).
- Foto yang tersimpan ditempatkan di bucket privat `meal-photos/{user_id}/{uuid}.jpg` (hanya bisa diakses pemiliknya lewat signed URL sementara berdurasi 1 jam) dan ikut terhapus saat catatan makanan dihapus atau bila proses insert database gagal.
- Log error di Edge Function `analyze-meal` hanya mencatat status HTTP dan nama/kode error, tanpa mencatat isi gambar, API key, maupun isi `hint`.

---

## Keterbatasan yang Diketahui

- **Ringkasan "Terakhir" per rutinitas:** Di tab *Mulai* (`/workout/start`), keterangan `"Terakhir: ..."` dihitung di sisi klien hanya dari maksimal **100 sesi latihan terbaru**; rutinitas yang tidak dipakai dalam 100 sesi terakhir akan tampil `"Belum pernah"`.
- **Kuota Scan AI:** Setiap akun dibatasi **10 kali analisis foto per hari** (reset pukul `00:00 WIB`). Pemanfaatan scan yang gagal validasi model setelah melewati `consume_scan()` tetap dihitung sebagai kuota terpakai.
- **Akurasi Estimasi AI:** Nilai kalori dan makronutrisi hasil foto bersifat perkiraan (*"Estimasi AI, mungkin meleset"*) dan sangat bergantung pada pencahayaan serta kejelasan porsi.
- **Dukungan Offline & Ekspor:** Aplikasi baru menampilkan banner `"Tidak ada koneksi"` saat offline dan **belum** mendukung mode offline penuh (antrean logger PWA) maupun ekspor data ke CSV.
- **Kontras Tema Terang (WCAG AA):** Berdasarkan audit token warna di [src/index.css](file:///d:/splitsync/src/index.css), dua token tema terang berada sedikit di bawah rasio kontras teks normal `4,5:1`: `--success` (`#1F8A4C`: `3,69:1–4,38:1`) dan `--danger` (`#C9372C` di atas `--surface-2`: `4,36:1`). <!-- TODO: sesuaikan token terang di DESIGN.md & src/index.css -->

---

## Screenshot

Simpan hasil tangkapan layar aplikasi di folder `docs/images/` (mis. `docs/images/preview.png`) lalu perbarui tautan gambar di bagian atas README ini.

<!-- TODO: tambahkan screenshot Beranda, Hub Latihan, Logger Set, Grafik Berat, dan Scan Makanan di docs/images/ -->

---

## Deploy Frontend

Tersedia konfigurasi rewrite SPA pada [vercel.json](file:///d:/splitsync/vercel.json) agar navigasi langsung ke sub-rute (seperti `/workout/start` atau `/nutrition`) tidak menghasilkan 404 dari hosting statis.

<!-- TODO: tambahkan langkah deploy spesifik (Vercel / Netlify) & domain produksi ke ALLOWED_ORIGINS setelah rilis -->

---

## Lisensi

<!-- TODO: tentukan lisensi proyek (mis. MIT License) -->

---

## Kontak

Dibuat oleh Alfinandra Rashyid Pratama — <!-- TODO: tambahkan email / link profil GitHub jika ingin dicantumkan -->
