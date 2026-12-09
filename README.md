# RWikiStat

Monorepo untuk RWikiStat dengan web Next.js, API Express/Firebase, dan aplikasi Expo. Tampilan web dan mobile berasal dari source asli 4.0.3. Dependensi dan koneksi lokal disesuaikan untuk menjalankan landing, menu aplikasi dengan 10 modul asli, R Compiler, Forum, Chat Bot, Profil, dan Riwayat Gambar.

## Menjalankan secara lokal

Dibutuhkan Node.js 24 dan Docker Desktop dengan mesin Linux. Dari akar repo, jalankan:

```powershell
npm run setup
npm run dev
```

`setup` memasang dependensi dari lockfile, menyiapkan emulator serta image R, dan mengisi data demo jika belum ada. `dev` menjalankan API dan web.

| Layanan | Alamat lokal |
| --- | --- |
| Web | http://localhost:3000 |
| API | http://localhost:8080/health |
| Firebase Emulator UI | http://localhost:4000 |
| Expo Metro | http://localhost:8081 |

Untuk menjalankan Metro di terminal terpisah, gunakan `npm run dev:mobile`. Ponsel harus bisa mengakses laptop melalui jaringan lokal. `npm run qr:iphone` menampilkan lokasi gambar QR untuk Expo Go.

Akun demo menggunakan NIM `0000000000001` (admin), `0000000000002`, atau `0000000000003` dan kata sandi `LocalDemo123!`. Format emailnya adalah NIM diikuti `@example.com`. Admin mengelola pengguna di `/verified` dan modul di `/modul`.

`npm run doctor` memeriksa kesiapan layanan. Gunakan `npm run stop` agar Firebase Emulator mengekspor data ke `.local/firebase` saat berhenti normal.

## Pengujian

```powershell
npm test
npm --prefix frontend test
npm --prefix frontend run build
npm --prefix mobile test
npm --prefix mobile run typecheck
npm run test:integration
node --test backend/tests/compiler.integration.js
node --test backend/tests/lessons.integration.js
```

Integrasi memerlukan layanan lokal. Chat Bot memakai konfigurasi Gemini pada `backend/.env.local`. Simpan nilai key hanya di file lokal itu. Hasil pengujian pemulihan awal Oktober tersedia di [catatan verifikasi](docs/verification-report.md).
