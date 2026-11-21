# Arsitektur SplitSync

## Gambaran

```
Browser (React + Vite SPA)
   │  supabase-js (publishable key + JWT user)
   ▼
Supabase
 ├─ Auth            → login, JWT, auto sign-out saat token kedaluwarsa
 ├─ Postgres + RLS  → semua data, dilindungi policy per user & kolom
 ├─ Storage         → bucket privat meal-photos (signed URL batch 1 jam)
 └─ Edge Function   → analyze-meal (--no-verify-jwt, auth.getUser()) ──► Gemini API
```

Prinsip:
1. **Keamanan ada di database (RLS)**, bukan di frontend. Cek role di UI hanya untuk tampilan; perubahan `profiles.role` dikunci lewat column privilege di Postgres.
2. **API key AI tidak pernah ke browser.** Frontend memanggil Edge Function `analyze-meal`, lalu Edge Function memanggil Gemini API menggunakan secret di server Supabase.
3. **Logika bisnis = fungsi murni** di `src/lib/` (plus validator Zod di `src/schemas/`) supaya mudah dites dengan Vitest tanpa bergantung pada React maupun DOM.
4. **Ketahanan & performa:** rute sekunder dan halaman grafik (Recharts) dimuat malas lewat `React.lazy` + `Suspense`, konten dibungkus `ErrorBoundary`, status offline ditampilkan lewat `OfflineBanner`, dan error sesi kedaluwarsa ditangani terpusat di `QueryClient` + `AuthProvider`.

## Struktur folder

```
splitsync/
├── AGENTS.md  DESIGN.md  TODO.md  README.md
├── .env.test.example  .gitignore  eslint.config.js  index.html  package.json  vercel.json
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── images/
├── scripts/
│   └── rls-check.mjs                  # skrip audit RLS + Storage 2 akun (+ opsional admin)
├── supabase/
│   ├── migrations/                    # 0001_profiles.sql .. 0008_meals.sql
│   ├── functions/
│   │   └── analyze-meal/index.ts      # Edge Function Deno (Gemini REST + consume_scan)
│   └── seed.sql                       # 30 gerakan katalog awal
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.jsx
    ├── App.jsx                        # QueryClientProvider + AuthProvider + AppRouter
    ├── routes.jsx                     # createBrowserRouter, React.lazy + Suspense, RootTitleLayout
    ├── index.css                      # Tailwind CSS v4 + CSS variables token + :focus-visible
    ├── components/
    │   ├── ui/                        # Fab, Pagination, Spinner
    │   └── layout/                    # AppShell, BottomNav, ErrorBoundary, OfflineBanner, NotFoundPage, ProtectedRoute, PublicRoute, AdminRoute
    ├── features/
    │   ├── home/                      # HomePage (3 kartu ringkasan: Latihan, Berat, Makanan)
    │   ├── auth/                      # LoginPage, RegisterPage, AuthProvider, useAuth, authApi, authError
    │   ├── profile/                   # ProfilePage, profileApi
    │   ├── exercises/                 # ExerciseCatalog, ExerciseDetailPage, AdminExercisesPage, muscleGroups
    │   ├── routines/                  # RoutinesPage, RoutineFormPage, ExercisePickerSheet
    │   ├── workout/                   # WorkoutStartPage (hub 3 tab), HistoryList (paginasi), HistoryDetailPage, SessionPage, ExerciseSetCard, EditSetSheet, RestTimerBar, stats, restTime
    │   ├── progress/                  # LastPerformance, ExerciseProgressChart, exerciseProgressStats, formatLastPerformance
    │   ├── weight/                    # WeightPage (paginasi), WeightTrendChart, weightChartData
    │   └── nutrition/                 # NutritionPage, MealScanPage, MealNewPage, MealReviewForm, useMeals, nutritionApi
    ├── lib/
    │   ├── date.js                    # + date.test.js (Asia/Jakarta YYYY-MM-DD)
    │   ├── image.js                   # + image.test.js (fitWithin, compressImage)
    │   ├── nutrition.js               # + nutrition.test.js (sumMeals, remaining)
    │   ├── pagination.js              # + pagination.test.js (10 entri per halaman)
    │   ├── pr.js                      # + pr.test.js (estimasi 1RM & deteksi PR)
    │   ├── progression.js             # + progression.test.js (double progression)
    │   ├── queryClient.js             # QueryClient + global QueryCache/MutationCache expiry handler
    │   ├── relativeDay.js             # + relativeDay.test.js (relativeDayLabel, lastDoneByRoutine, sesi aktif)
    │   ├── sessionError.js            # + sessionError.test.js (isSessionExpiredError)
    │   ├── supabase.js                # client Supabase browser (publishable key)
    │   └── weight-trend.js            # + weight-trend.test.js (movingAverage, weeklyRate, expectedWeightOn, trackStatus)
    └── schemas/                       # auth.js, exercise.js, meal.js (+ test), profile.js, routine.js, weight.js (+ test), workoutSet.js
```

Setiap `features/<nama>/` memisahkan `api/` (seluruh query/RPC/Storage Supabase), `hooks/` (TanStack Query), `components/` (tampilan React), serta `index.js` sebagai barrel ekspor.

## Routing

Seluruh rute dikelola di `src/routes.jsx` dengan `RootTitleLayout` (memperbarui `document.title` per rute) dan `AppShell` (membungkus konten dengan `OfflineBanner` + `ErrorBoundary` serta menjaga `BottomNav` tetap tampil). Halaman sekunder dan yang memuat `Recharts` dimuat lewat `React.lazy` + `Suspense`.

| Path | Halaman / Perilaku | Akses |
|---|---|---|
| `/login`, `/register` | Halaman masuk & daftar akun | Publik (`PublicRoute`) |
| `/` | `HomePage`: 3 kartu ringkasan hari ini (Latihan, Berat, Makanan) | User (`ProtectedRoute`) |
| `/workout/start` | Hub **Latihan** bertab `?tab=mulai\|gerakan\|riwayat`: kartu lanjut sesi (< 24 jam) & daftar rutinitas (`Mulai`), katalog gerakan + FAB `+` (`Gerakan`), riwayat berhalaman 10 entri `&page=N` (`Riwayat`) | User (`ProtectedRoute`) |
| `/workout/:sessionId` | `SessionPage`: logger set (kg, reps, istirahat), saran double progression, hapus set atomik, timer istirahat | User (`ProtectedRoute`) |
| `/history` | Redirect (`Navigate replace`) ke `/workout/start?tab=riwayat` | User (`ProtectedRoute`) |
| `/history/:sessionId` | `HistoryDetailPage`: rincian durasi, volume, dan set per gerakan | User (`ProtectedRoute`) |
| `/exercises` | Redirect (`Navigate replace`) ke `/workout/start?tab=gerakan` | User (`ProtectedRoute`) |
| `/exercises/:id` | `ExerciseDetailPage`: statistik & grafik progres beban / e1RM (`Recharts`) | User (`ProtectedRoute`) |
| `/routines` | `RoutinesPage`: daftar & hapus rutinitas | User (`ProtectedRoute`) |
| `/routines/new`, `/routines/:id/edit` | `RoutineFormPage`: buat / ubah rutinitas + pemilih gerakan (`ExercisePickerSheet`) | User (`ProtectedRoute`) |
| `/nutrition` | `NutritionPage`: pemilih tanggal WIB, progres kalori & protein harian, daftar makanan (signed URL batch), hapus + cleanup Storage | User (`ProtectedRoute`) |
| `/nutrition/scan` | `MealScanPage`: pilih/ambil foto, kompresi klien, kirim base64 ke `analyze-meal`, lalu review & simpan (`MealReviewForm`) | User (`ProtectedRoute`) |
| `/nutrition/new` | `MealNewPage`: form catat makanan manual (`MealReviewForm` kosong) | User (`ProtectedRoute`) |
| `/weight` | `WeightPage`: form catat berat harian, grafik tren 7 hari vs garis target (`Recharts`), riwayat berhalaman 10 entri | User (`ProtectedRoute`) |
| `/profile` | `ProfilePage`: username, tinggi, berat awal/target, tanggal target, target kalori & protein harian | User (`ProtectedRoute`) |
| `/admin/exercises` | `AdminExercisesPage`: CRUD katalog `master_exercises` | Admin (`AdminRoute`) |
| `*` | `NotFoundPage` (404) dengan tautan kembali ke `/` | Semua |

## Alur data utama

### Logger + Progressive Overload
1. User memilih rutinitas pada tab **Mulai** (`/workout/start`), aplikasi membuat baris `workout_sessions` (dengan guard klik ganda agar tidak membuat sesi ganda).
2. Di `/workout/:sessionId`, aplikasi memanggil RPC `get_last_performance(exercise_id, session_id)` dan `get_exercise_progress(exercise_id)`.
3. UI menampilkan riwayat performa sesi terakhir beserta saran target hari ini hasil `src/lib/progression.js` dan deteksi Personal Record (`src/lib/pr.js`).
4. Set baru disimpan ke `workout_logs`; penghapusan set memanggil RPC `delete_workout_set(p_log_id)` yang mengurutkan ulang `set_number` secara atomik dengan optimistic update di TanStack Query.

### Analisis makanan (AI)
1. Di `/nutrition/scan`, pengguna memilih atau mengambil foto makanan (validasi tipe gambar & ukuran file asli maksimal 15 MB).
2. Saat menekan **Analisis**, klien mengompres foto lewat `compressImage` (`src/lib/image.js`: `createImageBitmap` dengan `imageOrientation: 'from-image'`, maks sisi `1024px`, JPEG kualitas `0.8`) menjadi `{ blob, base64 }`. Foto **belum** diunggah ke Storage pada tahap ini.
3. Klien memanggil Edge Function `analyze-meal` lewat `supabase.functions.invoke` dengan `{ image_base64, mime_type, hint? }`.
4. Edge Function (`--no-verify-jwt`): memeriksa origin (`ALLOWED_ORIGINS`), memverifikasi sesi user via `supabase.auth.getUser()`, memvalidasi payload & ukuran gambar (`<= 1,5 MB`) dengan Zod, mencatat kuota harian via `rpc('consume_scan')` (maks 10 scan/hari WIB), memanggil Gemini REST `generateContent` (`x-goog-api-key`, `responseSchema`, timeout 25 detik), memvalidasi output model dengan Zod, lalu menghitung `totals` di server dan mengembalikan hasil beserta `remaining_scans` (disimpan ke cache TanStack Query tanpa query tambahan).
5. UI menampilkan `MealReviewForm` berisi label **"Estimasi AI, mungkin meleset"**, badge `confidence`, daftar item yang bisa diedit (total dihitung langsung via `useWatch`), tanggal WIB, dan switch **"Simpan foto"** (aktif secara default).
6. Saat pengguna menekan **Simpan makanan**:
   - Jika **"Simpan foto"** aktif, klien mengunggah `blob` terkompresi ke bucket privat `meal-photos/{user_id}/{uuid}.jpg`.
   - Klien lalu melakukan `insert` ke `meal_logs` dengan `est_*` hasil penjumlahan item dan `edited_by_user` (`true` hanya bila ada perubahan angka atau jumlah item dibanding hasil AI).
   - Jika `insert` ke `meal_logs` gagal, foto yang sudah terunggah langsung dihapus kembali (*rollback*) agar tidak meninggalkan file yatim di Storage.
7. Catat manual lewat `/nutrition/new` memakai komponen `MealReviewForm` yang sama (`photo_path: null`, `ai_confidence: null`, `edited_by_user: false`).
8. Di `/nutrition`, aplikasi mengambil `meal_logs` per tanggal WIB, menandatangani seluruh `photo_path` yang ada dalam satu request batch `createSignedUrls(..., 3600)` (berlaku 1 jam), dan saat pengguna menghapus catatan akan menghapus baris DB terlebih dahulu sebelum menghapus objek di Storage.

## Aturan bisnis

### Double progression (`src/lib/progression.js`)
Tiap gerakan punya rentang target reps (mis. `6–10`).
- Jika **semua set** mencapai batas atas rentang pada sesi terakhir, sarankan naik beban (+2,5 kg upper body, +5 kg lower body) dan reps kembali ke batas bawah.
- Jika belum, sarankan beban sama dan tambah reps.
- Jika sesi terakhir turun dari sebelumnya, sarankan beban sama dan tidak menaikkan.
- Tanpa histori: tidak ada saran progres, tampilkan indikator sesi pertama.

### Tren berat (`src/lib/weight-trend.js`)
- Berat harian berfluktuasi (air, makanan), jadi grafik utama memakai **rata-rata bergerak 7 hari**, titik harian tampil samar.
- Laju perubahan per minggu dihitung dari selisih rata-rata bergerak (`weeklyRate`).
- Garis target dihitung linear dari titik awal ke berat target pada tanggal target (`expectedWeightOn`), lalu status jalur diklasifikasikan sebagai `ahead`, `on_track`, atau `behind` (`trackStatus`).

### Estimasi 1RM & PR (`src/lib/pr.js`, `0006_progression.sql`)
Rumus Epley (`weight × (1 + reps / 30)` untuk `reps <= 12`) dipakai di `get_exercise_progress` untuk grafik progres dan oleh helper murni di `src/lib/pr.js` untuk menandai Personal Record (PR).

## Keamanan (implementasi saat ini)
- [x] RLS aktif di seluruh tabel pengguna (`0001`–`0008`)
- [x] User tidak dapat mengubah kolom `profiles.role` (`revoke`/`grant` per kolom di `0001_profiles.sql`)
- [x] Bucket `meal-photos` privat dengan batas ukuran 2 MB, tipe MIME `image/jpeg|png|webp`, dan policy folder `auth.uid()`
- [x] Edge Function memverifikasi user (`auth.getUser()`), memvalidasi input/output dengan Zod, dan membatasi pemakaian 10 scan/hari via `consume_scan()`
- [x] Tidak ada secret AI di frontend maupun variabel `VITE_*`; peninjauan otomatis tersedia lewat `npm run test:rls` (`scripts/rls-check.mjs`)
- [x] Constraint `check` di database untuk beban, reps, istirahat, berat badan, kalori, dan makronutrisi
- [x] Penanganan sesi kedaluwarsa global di `QueryClient` + `AuthProvider` dan `ErrorBoundary` tanpa mengekspos stack trace ke pengguna

## Keputusan teknis

| Keputusan | Alasan |
|---|---|
| Supabase | Auth, Postgres, RLS, Storage privat, dan Edge Functions dalam satu platform |
| Edge Function untuk AI (`--no-verify-jwt` + `auth.getUser()`) | Menyembunyikan `GEMINI_API_KEY`, membatasi kuota harian, serta kompatibel dengan Publishable Key baru dan Asymmetric JWT |
| TanStack Query | Cache, loading/error state, optimistic update logger, dan deteksi sesi habis terpusat |
| Logika di `src/lib/` & `src/schemas/` murni | Mudah diuji cepat dengan Vitest (104 unit test) tanpa render DOM |
| Constraint di DB selain Zod | Validasi klien bisa dilewati lewat request langsung; database tetap menjadi pertahanan terakhir |
| Route-level code splitting (`React.lazy`) | Memisahkan chunk `Recharts` dan halaman admin dari bundle awal sehingga ukuran entry turun dari 1.279 kB menjadi ~275 kB |
