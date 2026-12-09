# Checklist iPhone fisik — pembaruan lokal

25 Oktober 2026. Implementasi dan ekspor SDK58 selesai; seluruh checklist pembaruan di bawah BELUM dinyatakan lulus sampai ada hasil nyata dari Yar. Isi model iPhone, iOS, versi Expo Go, tanggal dan hasil tiap langkah. Jangan mencatat token/key/password pribadi.

## Mulai

Laptop dan iPhone memakai Wi-Fi yang saling menjangkau. Jalankan npm run dev dan npm run dev:mobile dari root. Expo CLI dan Go sudah pernah masuk sebagai yarrrrr15; login ulang hanya jika diminta. npm run qr:iphone menghasilkan .local/iphone-expo.png. Alamat saat pemeriksaan terakhir: exp://192.168.1.11:8081, API http://192.168.1.11:8080/health. QR selalu harus mengikuti alamat LAN terbaru.

Akun uji anggota: 0000000000002@example.com / LocalDemo123!. Anggota kedua memakai 0000000000003@example.com. Login utama sekarang email; NPM dummy lama adalah alias kompatibilitas backend.

| Langkah | Harapan | Hasil perangkat |
| --- | --- | --- |
| Buka QR dan izin jaringan lokal | Proyek SDK58 terbuka tanpa native-module error | Belum diuji ulang |
| Tamu | 10 bab/21 pelajaran terbaca; praktik/latihan tersimpan meminta akun | Belum diuji ulang |
| Login salah/benar | Error jelas; login benar kembali ke tujuan; keyboard tidak menutup tindakan | Belum diuji ulang |
| Sesi / keluar | Tutup-buka aplikasi dan pindah tab memulihkan sesi; logout melindungi data akun sebelumnya | Belum diuji ulang |
| BAB4 | Ubah data 2,4,6,8,10; Jalankan: mean6, varians10, dua grafik | Belum diuji ulang |
| Praktik lanjut | Coba binomial/normal/regresi; buka/edit kode; input salah dapat diperbaiki | Belum diuji ulang |
| Latihan/progres | Pilihan salah/benar dan kode diperiksa; selesai terlihat di web dengan akun sama | Belum diuji ulang |
| Draft | Ketik kode/jawaban, pindah layar lalu kembali; draft pulih untuk UID/pelajaran/revisi yang sesuai | Belum diuji ulang |
| Siklus R | Jalankan, kembali sebelum selesai, buka lagi, jalankan beberapa kali; tidak kehabisan dua slot | Belum diuji ulang |
| PDF | Buka PDF lama dan simpan ke Files dari iPhone | Belum diuji ulang |
| Shiny | Contoh lama tampil di WebView; ubah input dan pastikan hasil interaktif berubah | Belum diuji ulang |
| Forum antarperangkat | Temukan “QA perluasan: membaca grafik”; komentar web tampil; posting iPhone terlihat di web | Belum diuji ulang |
| Galeri | Lampirkan foto termasuk HEIC, preview, kirim; gambar utuh tampil tanpa crop wajib | Belum diuji ulang |
| Interaksi forum | Cari/filter/urut, like/bookmark, buka detail dari bookmark/postingan sendiri; hitungan konsisten | Belum diuji ulang |
| Hapus / retry | Hapus postingan sendiri; kegagalan menampilkan retry; postingan orang lain tidak dapat dihapus | Belum diuji ulang |
| Riwayat | Simpan grafik kedua, buka preview, unduh/berbagi PNG melalui iOS, lalu hapus fixture sendiri | Belum diuji ulang |
| AI | Tinjau/ubah/lepas konteks pelajaran, kirim; jawaban nyata dan riwayat pulih ketika kembali | Belum diuji ulang |
| Layar/keyboard | Scroll, textarea multiline, tombol, safe area dan navigasi kembali bekerja pada perangkat | Belum diuji ulang |

Restart emulator normal sudah diuji otomatis: data/progres/media tetap tersedia. Sesi sebelum restart Auth dapat meminta login ulang; draft/progres tetap ada. Hal ini berbeda dari sekadar reload aplikasi ketika layanan tetap berjalan dan masih perlu dicatat terpisah.

## Riwayat baseline, bukan hasil pembaruan terbaru

Pada pemulihan sebelumnya Yar mengonfirmasi aplikasi terbuka dan login berhasil setelah migrasi SDK54→58 dan login Expo CLI/Go. Error BackHandler dari react-native-modal serta key spread Markdown ditemukan dari terminal; versi pembaruan kini menghapus modal tersebut dan mempertahankan patch Markdown key. Hasil lama itu tidak menggantikan checklist alur baru di atas.

Android, cloud, App Store, login Google/Apple native, email sungguhan dan sertifikat tidak diuji pada tahap lokal ini.
