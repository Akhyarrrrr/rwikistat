# Hasil verifikasi pemulihan RWikiStat

Tanggal: 23 Oktober 2026. Lingkungan: Windows, Node24.18, Docker29.8, project emulator `demo-rwikistat`.

| Bagian | Hasil | Bukti dan cakupan |
| --- | --- | --- |
| Unit backend dan launcher | 22 lulus, 1 dilewati | `npm test`; satu tes integrasi memang dijalankan terpisah |
| API dengan emulator nyata | 11/11 lulus | Auth/password, UID/profil, admin, pemilik, seed idempoten, forum/media, komentar, like/bookmark/skor, pencarian/pagination, PDF, riwayat privat |
| Compiler Docker | 17/17 lulus setelah perbaikan cleanup | R teks/error, isolasi jaringan/kredensial, PNG, sepuluh halaman/aset/WebSocket Shiny, input reaktif, dua sesi terpisah, batas proses, timeout30detik dan cleanup |
| Isi sepuluh materi | 10/10 lulus | `.local/lessons-integration.log`; angka statistik, distribusi, confidence interval, pengujian hipotesis, regresi dan upload CSV ANOVA diuji melalui sesi Shiny nyata |
| Web unit | 16/16 lulus | Token setiap request, multipart, status API, respons terlambat, sesi kedaluwarsa404/410 dan retry error cleanup |
| Web type/lint/build | Lulus | Build final Next15.5.28 menghasilkan17halaman statis dan3route dinamis; `.local/web-build-final.log` |
| Mobile unit/type/lint | 6/6 dan pemeriksaan lulus | Expo58.0.17, React19.3.0, RN0.88.0, Firebase12.9.0 |
| Expo dependency/Doctor | Lulus, 20/20 | `expo install --check`, `expo-doctor` |
| Ekspor iOS | Lulus | 1.982 modul, Hermes5.154.735byte; `mobile/dist-sdk58/metadata.json` |
| Persistensi emulator | Lulus | Akun/dokumen dan hash byte media sama sebelum/sesudah penghentian normal; login dan API tersambung kembali |
| Gemini sungguhan | Lulus | Pertanyaan dikirim melalui backend ke model `gemini-3.5-flash-lite`, jawaban diterima dan tersimpan, akses pengguna lain ditolak; `.local/chatbot-real-result.json` tidak menyimpan key |
| iPhone fisik | Belum lulus seluruh checklist | Perangkat mencapai Metro. SDK mismatch sudah ditangani; Yar perlu login Expo Go dan CLI dengan akun sama sebelum menguji alur aplikasi |

Browser telah membuktikan login, pemulihan sesi saat navigasi penuh, teks R `[1] 2`, halaman PNG, pembuatan postingan dummy, like, dan penyimpanan grafik ke riwayat. Pengujian API tidak menggantikan galeri foto, keyboard, PDF, WebView dan sesi di iPhone.

Instalasi backend, frontend, dan mobile dari lockfile pada folder bersih lulus. Frontend selesai315detik dan mobile memasang931paket dalam11menit; log `.local/lockfile-frontend.log` dan `.local/lockfile-mobile.log`.

Masih diperiksa: warning listener pada jalur SDK Storage saat tes media massal. Tidak ada kegagalan data/media pada pengujian tersebut. Login Google/Apple native, Android, Firebase cloud, deployment, dan redesign tetap di luar tahap ini.

Cara menjalankan dan akun dummy ada di [README](../README.md). Checklist hasil perangkat ada di [iphone-checklist.md](iphone-checklist.md). Perubahan serta keputusan dicatat di [revival-progress.md](revival-progress.md).
