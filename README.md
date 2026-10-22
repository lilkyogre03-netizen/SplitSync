# SplitSync

> Pelacak latihan gym yang bersih, cepat, dan gratis. Catat set di sela istirahat, kalahkan angka sesi sebelumnya, dan pantau progres berat badan tanpa iklan atau paywall.

<!-- TODO: ganti dengan screenshot/GIF asli (logger, grafik berat badan, scan makanan) -->
![Screenshot SplitSync](docs/images/preview.png)

**Demo:** <!-- TODO: link deploy -->  |  **Repo:** <!-- TODO: link GitHub -->

## Masalah yang diselesaikan

- Aplikasi gratis penuh iklan dan UI rumit, padahal waktu istirahat antar set singkat.
- Aplikasi yang bersih mengunci fitur penting (grafik histori, rutinitas kustom) di balik langganan.
- Catatan manual di aplikasi Notes tidak berelasi, sehingga sulit melihat rekor minggu lalu dan menerapkan progressive overload.

## Fitur utama

- **Split Logger**: pilih rutinitas (Push/Pull/Legs, dll), isi beban, repetisi, dan istirahat per set dengan cepat.
- **Progressive Overload Engine**: saat memilih gerakan, tampil performa sesi sebelumnya dan saran target hari ini.
- **AI Macro & Meal Analyzer**: foto makanan, dapatkan estimasi kalori dan protein (bisa dikoreksi manual).
- **Weight Goal Monitor**: grafik tren berat badan menuju target.
- **Role-Based Access**: admin mengelola katalog gerakan; data user privat lewat Row Level Security.

## Tech stack

| Bagian | Teknologi |
|---|---|
| Frontend | React (Vite), Tailwind CSS, react-router-dom |
| Form & validasi | React Hook Form, Zod |
| Data fetching | TanStack Query |
| Grafik | Recharts |
| Backend | Supabase (PostgreSQL, Auth, Storage, Edge Functions) |
| AI | Gemini API (dipanggil lewat Edge Function) |

## Prasyarat

- Node.js 20+ dan npm
- Akun Supabase (gratis)
- API key Gemini (hanya untuk fitur analisis makanan)

## Instalasi

```bash
git clone <url-repo>
cd splitsync
npm install
cp .env.example .env     # lalu isi nilainya
```

## Konfigurasi

| Variabel | Keterangan |
|---|---|
| `VITE_SUPABASE_URL` ||

| `VITE_SUPABASE_PUBLISHABLE_KEY` ||

API key AI **tidak** disimpan di `.env` frontend. Simpan sebagai secret Edge Function:

```bash
supabase secrets set GEMINI_API_KEY=xxxx
```

## Setup database

1. Jalankan file di `supabase/migrations/` berurutan (lewat Supabase CLI `supabase db push` atau SQL Editor).
2. Jalankan `supabase/seed.sql` untuk mengisi katalog gerakan awal.
3. Jadikan akunmu admin: ubah kolom `role` di tabel `profiles` lewat SQL Editor.

Detail skema: [docs/DATABASE.md](docs/DATABASE.md).

## Menjalankan

```bash
npm run dev       # development
npm run build     # build produksi
npm run preview   # preview hasil build
npm test          # unit test
```

## Struktur folder

Lihat [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Deploy

<!-- TODO: Vercel/Netlify untuk frontend; isi langkah singkatnya setelah deploy pertama -->

## Roadmap

- [ ] PWA dan mode offline untuk logger
- [ ] Ekspor data ke CSV
- [ ] Estimasi 1RM dan deteksi PR

## Lisensi

<!-- TODO: pilih lisensi (MIT dsb) -->

## Kontak

Dibuat oleh Alfinandra Rashyid Pratama