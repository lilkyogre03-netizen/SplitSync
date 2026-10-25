# TODO — SplitSync

Aturan: satu tugas = satu branch = satu commit (atau beberapa kecil). Chat AI baru untuk tiap tugas.

## Fase 0 — Setup
- [ ] Init repo, `.gitignore`, `.env.example`, commit awal
- [x] Buat proyek Vite + React, pasang Tailwind
- [ ] Pasang dependency inti: react-router-dom, supabase-js, react-hook-form, zod, @hookform/resolvers, @tanstack/react-query, recharts, vitest
- [ ] Taruh AGENTS.md, DESIGN.md, TODO.md, docs/
- [ ] Buat proyek Supabase, isi `.env`
- [x] Token desain ke `tailwind.config` / CSS variables

## Fase 1 — Auth dan profil
- [ ] Migration: `profiles`, trigger auto-create profile, RLS, column privilege (role tidak bisa diubah user)
- [ ] Supabase client + AuthProvider
- [x] Halaman Register dan Login (RHF + Zod)
- [ ] ProtectedRoute dan AdminRoute
- [ ] Layout dasar + bottom navigation
- [ ] Halaman Profil: tinggi, berat awal, berat target, tanggal target

## Fase 2 — Katalog gerakan (admin)
- [ ] Migration: `master_exercises` + RLS (semua baca, admin tulis)
- [ ] `seed.sql` isi 20-30 gerakan umum
- [ ] Halaman daftar gerakan + pencarian + filter otot
- [ ] Halaman admin: tambah, edit, hapus gerakan (cegah duplikat nama)

## Fase 3 — Rutinitas
- [ ] Migration: `routines`, `routine_exercises` + RLS
- [ ] Buat/edit rutinitas (Push, Pull, Legs, dst.) dengan daftar gerakan
- [ ] Urutan gerakan dan target set/reps

## Fase 4 — Split Logger (inti)
- [ ] Migration: `workout_sessions`, `workout_logs` + constraint + index + RLS
- [ ] Mulai sesi dari rutinitas
- [ ] Form input set (kg, reps, istirahat), tambah/hapus set
- [ ] Timer istirahat
- [ ] Selesaikan sesi dan halaman riwayat + detail sesi

## Fase 5 — Progressive Overload Engine
- [ ] SQL function `get_last_performance(exercise_id)`
- [ ] Tampilkan performa terakhir di logger
- [ ] `src/lib/progression.js` (double progression) + unit test
- [ ] Tampilkan saran target hari ini
- [ ] Grafik progres per gerakan, tanda PR

## Fase 6 — Weight Monitor
- [ ] Migration: `weight_logs` + RLS (satu entri per hari)
- [ ] Form catat berat harian
- [ ] `src/lib/weight-trend.js` (rata-rata bergerak 7 hari, laju per minggu) + test
- [ ] Grafik tren vs garis target

## Fase 7 — AI Meal Analyzer
- [ ] Migration: `meal_logs` + bucket Storage privat `meal-photos` + policy
- [ ] Ambil foto, kompres di klien, upload
- [ ] Edge Function `analyze-meal` (verifikasi JWT, batas harian, panggil Gemini, output JSON tervalidasi)
- [ ] Tampilkan hasil yang bisa diedit sebelum disimpan
- [ ] Ringkasan harian: kalori dan protein vs target

## Fase 8 — Polish dan deploy
- [ ] Audit responsif 360px dan Lighthouse
- [ ] Audit RLS: coba akses data user lain pakai akun kedua
- [ ] Error boundary, halaman 404, state kosong
- [ ] README lengkap + screenshot
- [ ] Deploy (Vercel/Netlify), set env di dashboard

## Nanti (opsional)
- [ ] PWA + antrean offline untuk logger
- [ ] Ekspor CSV
- [ ] Estimasi 1RM