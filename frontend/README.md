# RWikiStat Web

Jalankan dari akar monorepo dengan `npm run dev`. Web menggunakan API lokal di port 8080 dan Firebase Auth Emulator. Setelah masuk, modul dan PDF tersedia melalui `/modul`. R Compiler di `/compiler` memiliki mode teks dan grafik. Hasil grafik dapat disimpan dan dibuka di `/riwayat`.

Gunakan `npm --prefix frontend test` untuk tes dan `npm --prefix frontend run build` untuk build produksi. Setelah build, `npm run start:web` menjalankan pratinjau di port 3000.
