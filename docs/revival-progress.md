# Revival ledger — plan: docs/revival-plan.md

- Baseline: current source deliberately restores archive4.0.3; current HEAD is not source of truth. No dependencies installed; backend syntax passes, runtime unverified.
- Task1 in progress: secret-free external backup created; dedicated codex/rwikistat-revival branch.
- Ruling: work in current user-requested folder on dedicated branch, rather than a worktree starting at HEAD — preserve extensive intentional uncommitted restoration.
- Pre-flight: backend/web/mobile share API and auth contract in revival-plan.md; implementation ownership is backend+infrastructure(root), frontend(web agent), mobile(mobile agent), no overlapping files.
- Ruling: no commits until changes and prior working-tree differences can be reviewed safely; no push/deploy/external changes authorized.
- Interruption recovery: prior install processes stopped and Docker daemon unavailable. Resumed existing subsystem agents without restarting completed edits.
- Evidence: compiler state3/3, web transport3/3, mobile transport4/4 pass. Backend Admin14 compatibility was repaired by API task, full emulator integration pending.
- Ruling: Docker startup crashed on stale zero-byte AF_UNIX engine.sock (Windows error1920). Preserved its single-file parent directory under a timestamped name after validating exact path and stopping crashed Desktop processes; no containers/volumes/settings deleted. This reversible runtime repair is necessary for the approved local Docker environment.

## Status 23 October 2026

- Firebase emulator and API health pass. Dummy seed contains admin, two members, ten original lessons/PDFs, forum/media. Latest API integration: 11/11 pass, including concurrent idempotent seeding, authentication, authorization, forum and private history.
- Actual Docker compiler integration: 16/16 pass in `.local/compiler-integration.log`; arithmetic, syntax errors, blocked network/empty credential environment, PNG/history ownership, all ten Shiny pages/assets/WebSockets, reactive input, exited-session cleanup and 30-second timeout. Compiler state unit tests: 4/4 pass.
- All R jobs use network=none. Shiny HTTP/WebSocket reaches container loopback via fixed Docker exec Python tunnel and API gateway; internal bridge publishing was removed because it did not publish ports on the installed engine.
- Web Next15.5.28 production build passed, typecheck/lint passed. Latest session cleanup regression suite 10/10 passes; final build after that patch is pending. Browser proved wrong-password rejection, correct login and text compiler `[1] 2`. Reload then exposed React130, still unresolved; dev inspection currently pending. Suspected Toastify9 defaultProps incompatibility with React19 requires verification/fix.
- Mobile migration reached Expo54.0.38, React19.1.0, RN0.81.5, Firebase12.9.0. Expo Doctor18/18, dependency alignment and typecheck passed. Lint cleanup and iOS export remain incomplete; explicit babel-preset-expo installation was in progress after initial export resolver failure.
- Additional lesson interaction QA reproduced BAB7 blank-sigma confidence interval bug; canonical R fix and new lesson integration work are partial and need inspection before claiming pass. Do not blindly reseed over edited lesson documents.
- Pending: final web reload/browser flows, mobile lint/export and physical iPhone checklist, per-lesson interactive statistics/CSV assertions, normal emulator restart persistence, real Gemini response. Key was missing at last health check; user will fill backend/.env.local directly.
- Parallel workers stopped on account usage limit during the remaining checks. No commit, push, deployment or redesign performed.

## Status lanjutan 23 Oktober 2026 — menggantikan status sementara di atas

- Gemini sudah diuji melalui backend dengan key baru milik Yar: model `gemini-3.5-flash-lite` memberi respons nyata, menyimpan percakapan, dan menolak akses riwayat oleh pengguna lain. Bukti tanpa key: `.local/chatbot-real-result.json`.
- Pengujian restart emulator normal membandingkan akun, seluruh dokumen, dan hash byte media sebelum/sesudah. Login dummy dan koneksi API setelah restart lulus; `.local/persistence.log`.
- Compiler Docker 17/17 dan interaksi sepuluh materi 10/10 lulus. BAB4 parsing data ber-spasi dan BAB7 confidence interval tanpa sigma diperbaiki; seed hanya meningkatkan sumber lama yang belum diedit. Bukti: `.local/compiler-integration-final.log`, `.local/lessons-integration.log`.
- React130 web selesai setelah migrasi Toastify9 ke11 yang mendukung React19. Login/reload, compiler teks dan PNG telah terbukti di browser; Next dev juga berhasil memuat login dan compiler tanpa error JavaScript tersebut. Tes web terbaru 16/16 termasuk respons terlambat dan cleanup sesi 404/410. Build final patch TTL masih menunggu penutupan QA dev.
- API runner memakai start biasa, bukan file watcher yang sempat memutus request ketika berkas emulator berubah. Environment lama dikarantina di `.local/legacy-env` dan tidak dipakai aplikasi.
- Mobile kini Expo58.0.17/React19.3.0/RN0.88.0 agar cocok dengan Expo Go SDK58 milik Yar. Lulus tes6/6, typecheck, lint, dependency alignment, Doctor20/20, dan ekspor iOS 1.982 modul. Bukti: `mobile/.migration-cache/sdk58-verification.json`, `mobile/dist-sdk58/metadata.json`.
- iPhone telah mencapai Metro secara fisik. Kendala SDK54 sudah ditangani; percobaan terbaru meminta login Expo Go dan Expo CLI dengan akun yang sama. Yar sudah diberi langkah login resmi. Hasil fitur di perangkat belum dinyatakan lulus.
- Review akhir menemukan cleanup container melepas slot terlalu awal. Perbaikan mempertahankan reservasi sampai container berhenti, menyimpan kegagalan cleanup untuk retry sweeper, dan menolak akses selama penutupan. Tes state6/6 dan verifikasi Docker ulang17/17 setelah perubahan ini lulus.
- Instalasi backend dari lockfile di folder bersih lulus. Mobile SDK58 dipasang dari graph baru dan `npm ci --dry-run` lulus. Instalasi bersih terisolasi frontend/mobile belum selesai; jangan menyamakan dry-run dengan instalasi penuh.
- Peringatan `PassThrough MaxListenersExceededWarning` dari jalur SDK Storage masih muncul pada tes media massal. Pengujian data/media lulus; warning belum ditutupi atau dinyatakan selesai.

## Pemeriksaan penutup

- Root `npm test`: 22 lulus, 1 integrasi dilewati dan dijalankan terpisah. Tujuh regresi launcher membuktikan penolakan proses duplikat/konflik, lock state eksklusif, preservasi owner lama, dan penghentian hanya owner workspace ini.
- Riwayat Gambar diaktifkan kembali pada sidebar; aksi logout dipindah dari SVG ke tombol agar keyboard dapat mengaktifkannya. Tombol pembuka navigasi diberi nama aksesibel. Build web akhir sedang berjalan.
- Instalasi frontend dari lockfile di folder bersih lulus315detik, termasuk penyiapan aset Monaco. Verifikasi instalasi mobile bersih masih berjalan.
- Warning Storage direproduksi tanpa Express: lima stream berbeda mengunduh byte/hash sama, lalu seluruhnya closed/destroyed/ended. Stack berasal dari nested pipeline Storage8.4.0/teeny-request11.1.1; tidak ditemukan pertumbuhan emitter bersama pada sampel ini. Bukti dan batas kesimpulan ada di `backend/STORAGE-WARNING.md`.
- Wi-Fi laptop berubah dari192.168.1.10 ke172.20.10.2. Metro/config/QR diperbarui dan API/Auth/manifest iOS SDK58 lulus HTTP200 pada LAN baru.
- Yar sudah login Expo Go. CLI laptop gagal ketika Expo membuka browser melalui cmd.exe. Root menjalankan ulang dengan BROWSER=none, membuka tautan OAuth baru, dan menyerahkan tombol Approve kepada Yar pada halaman Expo. Proses callback masih menunggu; jangan memakai tautan dari proses login lama.

## Pemulihan sesi kerja berikutnya

- Build web final selesai: lint/types dan17halaman statis lulus; log `.local/web-build-final.log`. Web produksi dimulai kembali melalui launcher preview.
- Instalasi mobile bersih selesai:931paket dalam11menit; `.local/lockfile-mobile.log`. Instalasi dari lockfile ketiga subsistem kini terbukti.
- Setelah perpindahan sesi, runner API/Metro dan callback OAuth lama tidak hidup. Runner dimulai ulang dengan LAN172.20.10.2; login CLI masih `Not logged in`. Proses OAuth baru disiapkan dengan BROWSER=none agar Yar menyelesaikan persetujuan melalui tautan yang aktif.

## Kesiapan sesi terbaru

- Lingkungan saat ini Node24.22.1/Docker29.9.2 dan LAN192.168.1.11. Emulator dipulihkan dari container persisten, API/web/Metro dimulai kembali melalui runner yang tercatat.
- Pemeriksaan aktual: emulator/API/web HTTP200; Metro `packager-status:running`; manifest iOS SDK58.0.0 dengan launchAsset192.168.1.11:8081. QR terbaru `.local/iphone-expo-192-168-1-11.png`.
- `npm test` ulang:22lulus,0gagal,1integrasi sengaja dilewati. Proses OAuth CLI baru menunggu persetujuan Yar; tidak ada kredensial yang dibaca. Seluruh checklist fitur iPhone tetap menunggu akses aplikasi di perangkat.

## Error perangkat setelah login

- Yar mengonfirmasi pembukaan aplikasi dan login di iPhone berhasil. Root membaca log Metro langsung: crash saat login screen unmount berasal dari `react-native-modal13.0.1` yang memanggil `BackHandler.removeEventListener`; renderer gambar Markdown7.0.2 juga menyebarkan prop key ke JSX.
- Patch kompatibilitas mempertahankan UI: simpan subscription BackHandler dan panggil `.remove()` saat unmount; berikan key gambar secara langsung. Patch tersimpan di `mobile/patches` dan diterapkan oleh postinstall `patch-package`.
- Regresi menguji callback/subscription cleanup aktual dan penempatan key. Mobile8/8, typecheck dan lint lulus. Konfirmasi iPhone setelah reload masih menunggu; warning ImageBackground deprecated belum menjadi crash dan ditunda ke pembaruan UI.
