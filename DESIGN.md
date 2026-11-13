# SplitSync — Design Guide

Rasa yang dituju: alat latihan, bukan dashboard SaaS. Padat, jelas, angka besar, sedikit hiasan.
Dipakai satu tangan, di gym, dengan tangan berkeringat dan waktu istirahat 60-90 detik.

> Nilai di bawah adalah titik awal. Ganti dengan pilihanmu sendiri setelah melihat referensi
> (Mobbin, Dribbble, aplikasi gym yang kamu suka), lalu jadikan file ini sumber kebenaran.

## Referensi
- <!-- TODO: 3-5 link/screenshot referensi yang kamu suka -->
![alt text](image.png)
![alt text](image-1.png)
![alt text](image-2.png)

## Warna (dark + light)
| Token | Dark | Light | Fungsi |
|---|---|---|---|
| `--bg` | `#0A0A0A` | `#F5F5F2` | latar halaman |
| `--surface` | `#181818` | `#FFFFFF` | card, sheet |
| `--surface-2` | `#222222` | `#ECECE7` | input, chip, tombol nonaktif di dalam card |
| `--border` | `#2E2E2E` | `#E1E1DB` | garis pemisah |
| `--text` | `#F5F5F5` | `#0A0A0A` | teks utama |
| `--muted` | `#8C8C8C` | `#6B6B6B` | teks sekunder |
| `--accent` | `#DDEE5E` | `#DDEE5E` | latar tombol utama, kartu sorotan, progres terisi |
| `--on-accent` | `#0A0A0A` | `#0A0A0A` | teks/ikon di atas `--accent` |
| `--accent-ink` | `#DDEE5E` | `#5C6A00` | aksen sebagai teks, ikon, atau garis |
| `--accent-dim` | `#4C5220` | `#E6EDB0` | trek progres kosong |
| `--success` | `#4FC27E` | `#1F8A4C` | target tercapai |
| `--danger` | `#F2564B` | `#C9372C` | error, hapus |
Aturan: aksen dipakai hemat. Kalau semua elemen berwarna, tidak ada yang menonjol.

## Tipografi
- Heading dan angka besar (beban, reps): **Barlow Condensed** (alternatif: Oswald)
- Teks isi: **Barlow** atau **DM Sans**
- Angka di tabel/logger pakai `font-variant-numeric: tabular-nums` agar sejajar
- Skala: 12 / 14 / 16 / 20 / 28 / 40

## Spacing, bentuk
- Spacing kelipatan 4: 4, 8, 12, 16, 24, 32
- Radius hanya dua: `6px` (input, tombol) dan `12px` (card, bottom sheet)
- Tombol bulat (FAB) adalah satu-satunya pengecualian radius penuh.
- Pemisah pakai border 1px, bukan shadow. Shadow hanya untuk bottom sheet/modal.

## Komponen inti
- **Tombol utama**: tinggi 52px, lebar penuh, di zona jempol (bawah layar)
- **Input set**: dua kolom besar (kg | reps), tinggi 56px, `inputMode="decimal"` untuk kg dan `numeric` untuk reps
- **Baris histori**: "Terakhir: 60 kg x 8, 8, 7" tampil di atas input, warna `--muted`
- **Navigasi**: bottom tab (Beranda, Latihan, Makanan, Berat, Profil)
- **Timer istirahat**: bar di atas bottom nav, bisa di-skip

## Ikon
Satu set saja: Lucide. Tanpa emoji sebagai ikon.

## Dilarang
- Gradient (terutama ungu-biru), glassmorphism, glow
- Hero "Welcome to the future of..." atau teks marketing generik
- Grid 3 card simetris dengan ikon bulat di atasnya
- Animasi dekoratif. Animasi hanya untuk umpan balik (set tersimpan, PR baru).

## Copywriting
Singkat, langsung, bahasa sehari-hari. "Simpan set", bukan "Submit your workout data".