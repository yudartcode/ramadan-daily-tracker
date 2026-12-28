# Ramadan Daily

Pencatat habit harian selama bulan Ramadan. Tanpa akun dan tanpa server: semua data tersimpan di browser, dan aplikasi tetap bisa dipakai saat offline.

## Fitur

- **Hari Ini**: centang habit, isi target angka, tandai hari uzur, lihat streak, jadwal sholat, dan satu ayat pilihan.
- **Al-Qur'an**: target khatam, pembaca 114 surah (Arab, latin, terjemahan), murottal 6 qari, tafsir, bookmark, dan lanjutkan membaca.
- **Doa Harian**: 227 doa dengan pencarian; doa berbuka dan Lailatul Qadar juga ada di Hari Ini.
- **Jadwal Imsakiyah**: jadwal sebulan, dihitung di perangkat atau (opsional) data Kemenag per kabupaten/kota.
- **Dashboard**: progres per hari, per sepuluh hari, dan per habit.
- **Pengaturan**: tema, periode Ramadan, daftar habit, arsip, serta ekspor dan impor JSON.
- Habit harian, opsional, atau dengan target angka (misalnya 20 halaman Tilawah).
- Pengingat sahur, buka puasa, dan catat habit lewat file kalender (`.ics`).
- Arsip untuk setiap Ramadan yang sudah selesai.

## Pengembangan

Butuh Node.js 22.

```bash
npm install
npm run dev        # http://localhost:3000/ramadan-daily-tracker (service worker hanya aktif di production)
npm run lint
npm test           # unit test (Vitest)
npm run build      # hasil statis di out/
npm start          # sajikan out/ seperti GitHub Pages
npm run test:e2e   # tes browser (Playwright + Chrome), butuh hasil build
```

## Deploy

Setiap push ke `main` yang lolos tes otomatis di-deploy ke GitHub Pages: <https://yudartcode.github.io/ramadan-daily-tracker/>.

Sekali di awal: buka **Settings > Pages** di repo GitHub, lalu pilih **Source: GitHub Actions**.

Untuk domain sendiri di root, build dengan `NEXT_PUBLIC_BASE_PATH=""`.

## Struktur

- `src/app`: halaman, metadata, dan halaman error
- `src/components`: tampilan (`views/` berisi isi tiap halaman)
- `src/store`: data aplikasi, penyimpanan browser, dan undo
- `src/lib`: tanggal, statistik, dan validasi
- `public/sw.js`: service worker untuk mode offline

Tanggal 1 Ramadan bawaan (`src/lib/defaults.ts`) adalah perkiraan sampai 2040 dan bisa diubah pengguna.

Jadwal sholat dihitung di perangkat dengan [adhan](https://github.com/batoulapps/adhan-js) (Subuh 20°, Isya 18°), jadi lokasi tidak dikirim ke mana pun. Hasilnya perkiraan. Jika pengguna memilih provinsi dan kabupaten/kota, jadwal Kemenag diambil dari EQuran.id dan nama daerah itu dikirim ke sana; hitungan perangkat menjadi cadangan.

Teks Al-Qur'an diambil dari [EQuran.id](https://equran.id/apidev/v2) (data Kemenag RI) saat surah pertama kali dibuka, lalu disimpan di perangkat untuk dibaca offline; tafsir juga, saat pertama dibuka. Murottal diputar langsung dari server EQuran.id dan tidak disimpan. Hanya nomor surah, ayat, dan pilihan qari yang dikirim. Ayat pilihan harian ada di `src/lib/dailyAyahs.ts`. Halaman khatam mengikuti mushaf Madinah 604 halaman; batas halaman dan juz ada di `src/lib/quranMeta.ts`.

Halaman khatam per hari disimpan sebagai jumlah harian habit tilawah, jadi keduanya selalu sama.

Hasil QA dan rencana pengembangan ada di [QA.md](QA.md).
