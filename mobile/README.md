# RWikiStat mobile

Target Expo Go SDK 58 dengan Expo 58.1.2, React 19.3.0, dan React Native 0.88.2. Gunakan Node 24.18 atau lebih baru.

## Menjalankan di iPhone

1. Jalankan emulator Firebase, API, dan runtime R dari root repository.
2. Hubungkan komputer dan iPhone ke Wi-Fi/hotspot yang sama.
3. Isi `.env.local` seperti `.env.example`: `EXPO_PUBLIC_API_URL=http://<IP-LAN>:8080` dan `EXPO_PUBLIC_AUTH_EMULATOR_HOST=<IP-LAN>:9099`.
4. Jalankan `npm ci`, lalu `npm start -- --lan`. Buka QR dengan Expo Go SDK 58.

Firebase JS SDK web/mobile disamakan ke 13.1.0. Layar 4.0.3 memakai NativeWind dan Tailwind seperti source asli. Gunakan akun NIM demo untuk autentikasi di Expo Go lokal.

Tanpa env, host berasal dari Expo `hostUri`. Endpoint cloud ditolak; `localhost` pada iPhone menunjuk ke iPhone sendiri. API 8080, Auth Emulator 9099, dan port Metro harus terjangkau melalui LAN.

## Build APK lokal di Windows

Siapkan Android Studio dengan Android SDK Platform 37.0, Build-Tools 37.0.0, dan NDK 27.1.12297006. Atur `JAVA_HOME` ke JBR Android Studio dan `ANDROID_HOME` ke Android SDK. Isi `.env.local` dengan alamat LAN seperti di atas sebelum membuat APK, karena alamat API dan Auth Emulator disertakan saat bundling.

Untuk build Android di Windows, gunakan salinan folder `mobile` di path pendek seperti `D:\r403`. Opsi Gradle di bawah membatasi panjang path berkas objek CMake agar dapat dibuat oleh Ninja bawaan Android SDK. Dari folder tersebut, jalankan:

```powershell
npm ci
npx expo prebuild --platform android --no-install
Set-Location android
.\gradlew.bat :app:assembleRelease "-PreactNativeArchitectures=arm64-v8a,x86_64" "-Pexpo.android.cmakeObjectPathMax=240"
```

APK ada di `android/app/build/outputs/apk/release/app-release.apk`. Template Expo menandatangani APK ini dengan kunci debug untuk pengujian lokal. APK dapat dibuka tanpa Metro dan tetap memerlukan API, Firebase Emulator, serta runtime R di jaringan lokal.

## Alur aplikasi

- **Belajar:** katalog dan seluruh pelajaran publik tanpa login. Pelajaran berisi tujuan, materi, praktik, latihan, serta navigasi berikutnya. Revisi dikirim saat memeriksa jawaban dan menyelesaikan pelajaran; perubahan admin meminta pengguna memuat materi terbaru.
- **Akun:** daftar nama/email/kata sandi melalui API, lalu login Firebase JS. Akun seed lama masih dapat memakai email `<NIM/NPM>@example.com`. Firebase menyimpan sesi melalui AsyncStorage. Gangguan sinkronisasi profil menampilkan retry dan mempertahankan sesi.
- **Praktik:** 14 preset diperoleh dari API. Form generik mengirim angka/pilihan ke R, tanpa menggandakan rumus di klien. Satu tombol menjalankan kode dan menampilkan konsol, tabel, semua grafik, atau Shiny. Kode opsional tersedia pada praktik terpandu; jalur compiler materi lama memakai komponen yang sama.
- **Hasil:** pilih grafik, beri nama, simpan ke riwayat akun, buka kembali, unduh/bagikan PNG, atau hapus dengan konfirmasi. Unduhan memakai bearer dan file cache lokal; iPhone menampilkan lembar berbagi untuk Simpan ke File. Android belum termasuk verifikasi tahap ini. Entri penyimpanan yang belum selesai hanya menawarkan pembersihan.
- **Sesi R:** ditutup sebelum hasil diganti, saat ditutup, halaman ditinggalkan, aplikasi masuk latar, atau setelah 15 menit. Hasil yang datang terlambat dibersihkan. Cleanup yang sedang berlangsung ditunggu sebelum run berikutnya; kegagalan mempertahankan ID untuk dicoba lagi.
- **Latihan/progres:** pilihan dan kode diperiksa server, bukan AI. Progres mengikuti UID dan revisi yang sama di web/mobile. Draft kode, jawaban, komentar, dan diskusi tersimpan lokal per UID/pelajaran/revisi.
- **Forum:** feed, simpanan, dan diskusi sendiri memakai kartu serta penghitung yang sama. Navigasi detail memakai ID API. Lampiran maksimal tiga foto, mempertahankan seluruh gambar, diperkecil pada sisi terpanjang 1280 piksel, lalu diubah ke JPEG termasuk HEIC. Pemilihan/pemrosesan/pengiriman dikunci selama berlangsung. Draft tetap tersedia setelah API gagal.
- **Bantuan AI:** chat umum atau konteks pelajaran/kode/error. Konteks ditampilkan dan dapat diubah sebelum tombol Kirim eksplisit; request membawa `contextReviewed:true`. Riwayat terikat UID, pesan gagal tetap menjadi draft, dan penghapusan memerlukan konfirmasi. Kunci Gemini hanya di backend.
- **Profil:** progres dan pencapaian pelajaran menggantikan skor/reputasi posting. Admin mengelola data melalui web; mobile hanya menyediakan tautannya.

Tampilan mengikuti pola BAB4 yang disetujui: terang, hijau `#00726b`, logo/Poppins yang ada, teks panjang yang dapat diperbesar, kontrol minimal 48 piksel, safe area, dan form yang dapat digulir saat keyboard terbuka. Tabel/kode memiliki area gulir sendiri.

## Verifikasi

```powershell
npm test
npm run typecheck
npm run lint -- --no-cache
npx expo install --check
npx expo-doctor
npx expo export --platform ios --output-dir dist-renewal-ios
```

Tes mencakup validasi form numerik/pilihan, identitas/restorasi draft, public/protected API, media LAN, pagination forum, serta lifecycle sesi termasuk cleanup tertunda dan kegagalan retry. Patch kompatibilitas gambar Markdown tetap digunakan dan diuji. Modal lama beserta patch BackHandler sudah diarsipkan karena tidak lagi dipakai. Parser klien juga diperiksa terhadap seluruh 14 preset dan 21 praktik pelajaran dari API lokal.

Ekspor iOS dan tes otomatis belum membuktikan penggunaan di perangkat fisik. Periksa di iPhone Yar:

- Buka QR sebagai tamu, cari dan baca pelajaran; masuk/daftar dari tindakan akun lalu kembali ke layar asal.
- Force-close/buka ulang untuk memeriksa sesi; putuskan API sementara dan pastikan retry tidak mengeluarkan akun.
- Jalankan praktik terpandu, ubah data, lihat tabel/PNG/Shiny, simpan beberapa plot, unduh ke File, serta hapus riwayat.
- Jalankan R lalu pindah tab dan kembali sebelum/sesudah respons; tombol Run harus pulih, tanpa kehabisan kuota sesi.
- Periksa pilihan dan R, simpan penyelesaian, lalu cek progres dari web/akun yang sama. Ubah revisi materi pada admin dan coba jawaban dari layar lama.
- Cari/urutkan forum, like/simpan/komentar, buka detail dari ketiga daftar, buat posting dengan foto HEIC dan screenshot panjang; uji gagal upload dan izin galeri ditolak.
- Tinjau konteks AI, kirim, uji retry, pindah pelajaran saat request berjalan, muat riwayat, dan konfirmasi penghapusan.
- Periksa keyboard, safe area, VoiceOver, ukuran teks besar, koneksi LAN, PDF/tautan referensi, dan WebView Shiny. Login akun lain harus menampilkan data akun tersebut saja.
