# SplitSync — Design Guide

Rasa yang dituju: alat latihan, bukan dashboard SaaS. Padat, jelas, angka besar, sedikit hiasan.
Dipakai satu tangan, di gym, dengan tangan berkeringat dan waktu istirahat 60-90 detik.

> Nilai di bawah adalah titik awal. Ganti dengan pilihanmu sendiri setelah melihat referensi
> (Mobbin, Dribbble, aplikasi gym yang kamu suka), lalu jadikan file ini sumber kebenaran.

## Referensi
- <!-- TODO: 3-5 link/screenshot referensi yang kamu suka -->

## Warna (dark-first)
| Token | Hex | Fungsi |
|---|---|---|
| `--bg` | `#0F0F0E` | latar halaman |
| `--surface` | `#1A1A18` | card, sheet |
| `--border` | `#2C2C29` | garis pemisah |
| `--text` | `#EDEDE8` | teks utama |
| `--muted` | `#8A8A82` | teks sekunder |
| `--accent` | `#E8572A` | SATU-SATUNYA warna aksen: tombol utama, PR, progres |
| `--success` | `#5BB381` | target tercapai |
| `--danger` | `#D9534F` | error, hapus |

Aturan: aksen dipakai hemat. Kalau semua elemen berwarna, tidak ada yang menonjol.

## Tipografi
- Heading dan angka besar (beban, reps): **Barlow Condensed** (alternatif: Oswald)
- Teks isi: **Barlow** atau **DM Sans**
- Angka di tabel/logger pakai `font-variant-numeric: tabular-nums` agar sejajar
- Skala: 12 / 14 / 16 / 20 / 28 / 40

## Spacing, bentuk
- Spacing kelipatan 4: 4, 8, 12, 16, 24, 32
- Radius hanya dua: `6px` (input, tombol) dan `12px` (card, bottom sheet)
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