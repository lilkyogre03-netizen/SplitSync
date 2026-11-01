# SplitSync — Panduan untuk AI Agent

## Ringkasan
SplitSync adalah web app mobile-first untuk mencatat latihan gym (split logger), menampilkan
progressive overload, memantau berat badan, dan menganalisis makanan lewat foto (AI).
Bahasa UI: Indonesia. Nama variabel/fungsi/komentar kode: Inggris.

## Stack
React (Vite, JavaScript) · Tailwind CSS · react-router-dom · React Hook Form + Zod ·
TanStack Query · Recharts · Supabase (Postgres, Auth, Storage, Edge Functions, RLS) · Vitest

## Perintah
- Dev: `npm run dev`
- Build: `npm run build`                    
- Lint: `npm run lint`
- Test: `npm test`

## Struktur
Lihat `docs/ARCHITECTURE.md`. Ringkas:
- `src/features/<nama>/` : kode per fitur (components, hooks, api)
- `src/components/ui/`   : komponen UI generik
- `src/lib/`             : supabase client, helper murni (progression, weight-trend)
- `supabase/migrations/` : skema SQL berurutan
- `supabase/functions/`  : Edge Functions

## Aturan WAJIB
1. JANGAN menjalankan `git commit`, `git push`, atau `git reset`. Pengguna yang commit.
2. JANGAN menginstall package baru tanpa bertanya dulu dan menyebut alasannya.
3. Hanya ubah file yang diminta di tugas. Kalau perlu mengubah file lain, bilang dulu.
4. JANGAN menaruh secret apa pun di kode atau variabel `VITE_*`. Panggilan AI hanya lewat Edge Function.
5. JANGAN mengedit migration yang sudah ada. Perubahan skema = file migration baru.
6. Setiap tabel baru WAJIB `enable row level security` plus policy. Jangan pernah mengandalkan cek role di frontend saja.
7. Validasi input dengan Zod di klien DAN constraint (`check`) di database.
8. Query Supabase hanya di `features/*/api/` atau `lib/`, bukan langsung di komponen.
9. Tampilan mengikuti `DESIGN.md`. Dilarang: gradient, emoji sebagai ikon, radius di luar token, teks marketing generik.
10. Mobile-first: rancang untuk lebar 360px dulu; area tap minimal 48px; input angka pakai `inputMode`.

## Gaya kode
- Function component + hooks, tanpa class.
- Komponen PascalCase, hooks `useXxx`, file util camelCase.
- Logika bisnis (progression, tren berat) ditulis sebagai fungsi murni di `src/lib/` dan wajib ada test.
- Tangani 3 state di setiap data fetch: loading, error, empty.

## Cara bekerja
1. Baca `TODO.md` untuk tahu tugas aktif.
2. Jelaskan rencana (file yang dibuat/diubah) SEBELUM menulis kode, lalu tunggu persetujuan.
3. Kerjakan satu tugas kecil saja.
4. Setelah selesai, sebutkan file yang berubah dan cara mengujinya secara manual.

## Mode belajar
Aku sedang belajar dari kode yang kamu tulis. Setelah laporan akhir, tambahkan bagian
"Penjelasan untuk dipelajari" berisi:
1. Alur eksekusi dari aksi user sampai database dan kembali ke layar, urut per langkah,
   menyebut nama file dan fungsinya.
2. Tiap konsep/API yang baru dipakai (misalnya useFieldArray, supabase.rpc, invalidateQueries):
   apa itu, kenapa dipakai di sini, plus contoh kecil.
3. Kenapa kamu memilih pendekatan ini dibanding alternatif utamanya.
4. Bagian mana yang memakai ulang fitur yang sudah ada (file dan fungsi apa).
5. Tiga pertanyaan untuk menguji pemahamanku, jawabannya di bagian terpisah di bawah.
Bahasa Indonesia sederhana. Istilah teknis tetap Inggris, dijelaskan singkat saat pertama muncul.

## Definisi selesai
- Jalan di layar 360px tanpa scroll horizontal
- Ada state loading, error, dan kosong
- Lint dan test lulus
- Tidak ada `console.log` sisa atau kode mati