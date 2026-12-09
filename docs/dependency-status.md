# Status dependensi lokal

Catatan audit 25 Oktober 2026. Versi aktif dapat diperiksa di lockfile masing-masing aplikasi.

| Aplikasi | Versi utama | Audit terakhir |
| --- | --- | --- |
| Backend | Express 4.22.x, Firebase Admin 14.5.x, Node24 | npm audit --omit=dev: 0 temuan |
| Web | Next15.5.28, React19.1.10, Firebase JS13.1.0 | npm audit: 0 temuan |
| iPhone | Expo58.0.19, Router58.0.26, RN0.88.0, React19.3.0, Firebase JS13.1.0 | npm audit: 5 temuan high pada rantai alat CLI Expo |

Expo Doctor 20/20, expo install --check, typecheck, lint dan ekspor iOS lulus. Ekspor tidak membuktikan input/galeri/sharing/WebView pada iPhone fisik.

## Patch yang diterapkan

Web memakai PostCSS8.5.31, postcss-selector-parser7.1.7 dan grpc-js1.14.6 melalui override yang tertulis di package.json/lockfile. Mobile memakai grpc-js1.14.6, markdown-it14.3.3, linkify-it5.0.2 serta patch Zod4.6.7 hanya untuk konsumen Zod4 yang terdampak. Linkify5 dipilih karena pasangan API Markdown14; major6 sempat gagal di tes parser lalu diganti. Tes parser nyata mencakup tabel, kode R, gambar dan tautan.

Backend body-parser/multer mendapatkan patch dalam rentang yang sudah digunakan. Firebase13.1.0 diselaraskan pada web/mobile; [catatan resmi Firebase](https://firebase.google.com/support/release-notes/js) dan [panduan Expo Firebase](https://docs.expo.dev/guides/using-firebase/) menjadi rujukan. Dependensi native yang menghalangi Expo Go dan library UI lama yang tidak terpakai dilepas.

## Temuan vendor yang tersisa

Audit mobile melaporkan dua advisory yang menjalar menjadi lima entri paket pada rantai Expo/CLI/code-signing:

- [node-forge: verifikasi signature RSA](https://github.com/advisories/GHSA-86w9-cpqp-85rv). Versi registry terakhir saat pemeriksaan masih ditandai terdampak.
- [Zod: kehabisan memori pada validasi koleksi besar](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). CLI Expo menggunakan Zod3; menggantinya dengan Zod4 tidak kompatibel.

Saran otomatis npm audit fix --force menurunkan Expo ke54.0.38, sedangkan Expo Go Yar membutuhkan SDK58. Penurunan tersebut tidak diterapkan. Ini adalah batas keamanan tooling lokal yang masih terbuka, bukan klaim bahwa semua dependensi aman. Jangan menganggap hasil tahap lokal siap deployment; periksa rilis vendor dan ulangi audit sebelum memperluas penggunaan.

Patch Markdown React key tetap diterapkan melalui patch-package pada npm ci. Patch react-native-modal lama dilepas bersama paketnya. NativeWind/Tailwind mobile dilepas karena semua layar aktif memakai StyleSheet. Tidak ada kredensial cloud lama di konfigurasi runtime aktif.
