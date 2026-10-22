# Arsitektur SplitSync

## Gambaran

```
Browser (React PWA-ready)
   │  supabase-js (publishable key + JWT user)
   ▼
Supabase
 ├─ Auth            → login, JWT
 ├─ Postgres + RLS  → semua data, dilindungi policy per user
 ├─ Storage         → foto makanan (bucket privat)
 └─ Edge Function   → analyze-meal  ──► Gemini API (key tersimpan sebagai secret)
```

Prinsip:
1. **Keamanan ada di database (RLS)**, bukan di frontend. Cek role di UI hanya untuk tampilan.
2. **API key AI tidak pernah ke browser.** Frontend memanggil Edge Function, function yang memanggil AI.
3. **Logika bisnis = fungsi murni** di `src/lib/` supaya mudah dites.

## Struktur folder

```
splitsync/
├── AGENTS.md  DESIGN.md  TODO.md  README.md
├── .env.example  .gitignore
├── docs/
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── images/
├── supabase/
│   ├── migrations/              # 0001_profiles.sql, 0002_exercises.sql, ...
│   ├── functions/
│   │   └── analyze-meal/index.ts
│   └── seed.sql                 # katalog gerakan awal
├── public/
├── src/
│   ├── main.jsx
│   ├── App.jsx                  # provider + router
│   ├── routes.jsx
│   ├── index.css                # Tailwind + CSS variables token
│   ├── components/
│   │   ├── ui/                  # Button, Input, Card, BottomSheet, Spinner, EmptyState
│   │   └── layout/              # AppShell, BottomNav, ProtectedRoute, AdminRoute
│   ├── features/
│   │   ├── auth/                # LoginPage, RegisterPage, AuthProvider, useAuth
│   │   ├── profile/
│   │   ├── exercises/           # list, detail, admin/ExerciseForm
│   │   ├── routines/
│   │   ├── workout/             # SessionPage, SetRow, RestTimer, HistoryPage
│   │   ├── progress/            # LastPerformance, ExerciseChart, PRBadge
│   │   ├── weight/              # WeightForm, WeightChart
│   │   └── nutrition/           # MealCapture, MealResult, DailySummary
│   ├── lib/
│   │   ├── supabase.js
│   │   ├── queryClient.js
│   │   ├── progression.js       # + progression.test.js
│   │   ├── weight-trend.js      # + weight-trend.test.js
│   │   └── image.js             # kompres foto sebelum upload
│   └── schemas/                 # skema Zod (auth, set, weight, meal)
└── package.json
```

Setiap `features/<nama>/` berisi: `components/`, `hooks/`, `api/` (semua query Supabase), dan `index.js`.

## Routing

| Path | Halaman | Akses |
|---|---|---|
| `/login`, `/register` | Auth | publik |
| `/` | Beranda: split hari ini, berat terakhir, kalori hari ini | user |
| `/workout/start` | Pilih rutinitas | user |
| `/workout/:sessionId` | Logger | user |
| `/history`, `/history/:sessionId` | Riwayat sesi | user |
| `/exercises`, `/exercises/:id` | Katalog dan grafik progres | user |
| `/routines` | Kelola rutinitas | user |
| `/nutrition`, `/nutrition/scan` | Ringkasan dan scan makanan | user |
| `/weight` | Catat dan grafik berat | user |
| `/profile` | Target dan pengaturan | user |
| `/admin/exercises` | Kelola master_exercises | admin |

## Alur data utama

### Logger + Progressive Overload
1. User pilih rutinitas, aplikasi membuat `workout_sessions`.
2. Untuk tiap gerakan, panggil RPC `get_last_performance(exercise_id)`.
3. UI menampilkan "Terakhir: 60 kg x 8, 8, 7" dan saran hari ini dari `progression.js`.
4. Tiap set disimpan ke `workout_logs` (optimistic update lewat TanStack Query).

### Analisis makanan (AI)
1. Klien kompres foto (maks sisi ~1024px), upload ke `meal-photos/{user_id}/{uuid}.jpg`.
2. Klien memanggil Edge Function `analyze-meal` dengan path foto.
3. Function: verifikasi JWT, cek batas harian (mis. 10 scan/hari), unduh foto, panggil Gemini dengan instruksi output JSON, validasi dengan Zod, kembalikan estimasi.
4. UI menampilkan hasil yang **bisa diedit**; user menekan Simpan, baru masuk `meal_logs`.
5. Estimasi AI bukan angka pasti. Tampilkan label "estimasi" dan simpan `edited_by_user`.

## Aturan bisnis

### Double progression (`progression.js`)
Tiap gerakan punya rentang target reps (mis. 6-10).
- Jika **semua set** mencapai batas atas rentang pada sesi terakhir, sarankan naik beban (+2,5 kg upper body, +5 kg lower body) dan reps kembali ke batas bawah.
- Jika belum, sarankan beban sama dan tambah reps.
- Jika sesi terakhir turun dari sebelumnya, sarankan beban sama dan tidak menaikkan.
- Tanpa histori: tidak ada saran, tampilkan "Sesi pertama".

### Tren berat (`weight-trend.js`)
- Berat harian berfluktuasi (air, makanan), jadi grafik utama memakai **rata-rata bergerak 7 hari**, titik harian tampil samar.
- Hitung laju perubahan per minggu dari rata-rata bergerak.
- Garis target: linear dari berat awal ke berat target pada tanggal target.

### Estimasi 1RM (opsional)
Rumus Epley: `1RM = weight × (1 + reps / 30)`. Dipakai untuk grafik progres dan deteksi PR.

## Keamanan (checklist)
- [ ] RLS aktif di semua tabel
- [ ] User tidak bisa mengubah kolom `role`
- [ ] Bucket foto privat, akses hanya folder milik sendiri
- [ ] Edge Function memverifikasi JWT dan membatasi pemakaian
- [ ] Tidak ada secret di repo atau variabel `VITE_*` (kecuali URL dan publishable key Supabase)
- [ ] Constraint `check` di database untuk beban, reps, berat, kalori

## Keputusan teknis
| Keputusan | Alasan |
|---|---|
| Supabase | Auth, Postgres, RLS, Storage, Edge Functions dalam satu layanan gratis |
| Edge Function untuk AI | Menyembunyikan API key dan memungkinkan rate limit |
| TanStack Query | Cache, loading/error state, dan optimistic update untuk logger |
| Logika di `lib/` murni | Mudah dites dengan Vitest, tidak bergantung React |
| Constraint di DB selain Zod | Validasi klien bisa dilewati; database adalah pertahanan terakhir |