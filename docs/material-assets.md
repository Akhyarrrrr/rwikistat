# Gambar materi lama untuk layanan lokal

Semua 91 referensi gambar Markdown lama berhasil disalin dari URL publik GitHub pada 24 Oktober 2026. Ada 91 URL unik, semuanya PNG yang lolos pembacaan PNG lengkap dan pemeriksaan CRC, dengan ukuran total 2.207.373 byte. Tidak ada unduhan yang gagal. Pelajaran baru dalam `backend/data/learning` tidak menggunakan gambar eksternal dan tidak diubah oleh proses ini.

`backend/data/assets/manifest.json` mencatat URL sumber, nama file lokal berbasis SHA-256 URL, path objek Storage, MIME, ukuran, SHA-256 isi, dan file materi asal. File asli dalam `backend/data/module/Modul-*.md` tetap menjadi rujukan sumber. Jumlah gambar per materi:

| Materi | Gambar |
| --- | ---: |
| BAB 1 | 3 |
| BAB 2 | 0 |
| BAB 3 | 5 |
| BAB 4 | 7 |
| BAB 5 | 3 |
| BAB 6 | 8 |
| BAB 7 | 31 |
| BAB 8 | 17 |
| BAB 9 | 12 |
| BAB 10 | 5 |

Jalankan `rtk node backend/seed/download-material-assets.js` dari akar proyek untuk memeriksa salinan yang ada atau mencoba ulang unduhan yang belum tersedia. Skrip membatasi empat unduhan bersamaan, 20 detik per URL, dan 5 MB per gambar. HTML, SVG, MIME yang salah, PNG rusak, dan respons HTTP gagal ditolak. Kegagalan dicatat sebagai `status: unavailable` beserta penyebab dalam manifest; skrip keluar dengan status gagal bila ada gambar belum tersedia. Skrip ini hanya mengambil URL gambar GitHub yang memang tercantum dalam materi, tanpa kredensial.

Seed lokal biasa (`rtk npm --prefix backend run seed:local`) memanggil `seedMaterialAssets` setelah seed pelajaran. Path `modules/legacy-assets/<hash>.png` memakai `saveBuffer` dan guard emulator lokal yang sudah ada. Hanya objek yang belum ada yang diunggah; isi objek lama serta dokumen materi dan perubahan admin tidak ditimpa. Gambar lokal diperiksa SHA-256 sebelum diunggah. Setelah pertama kali tersedia, proses seed tidak menghubungi GitHub lagi.

Respons daftar/detail `/api/modul` mengganti URL GitHub lama, URL objek lokal pada host sebelumnya, dan path relatif `/files/modules/legacy-assets/...` yang dikenal dalam `textData` dan `textMarkdown` dengan URL pada protokol dan host permintaan saat itu. Membaca materi tidak mengubah data tersimpan, bentuk respons, field lain, atau sumber Markdown. Saat admin membuat atau menyimpan materi, URL gambar yang dikenal disimpan sebagai path relatif `/files/...` agar penyuntingan dari localhost tidak mengunci gambar pada host tersebut ketika alamat LAN berubah. URL lain dan `codeSampel` tetap dipertahankan. Penggantian hanya aktif untuk gambar berstatus tersedia yang file lokalnya ada. Restart backend setelah memperbarui manifest agar peta gambar baru dimuat. Materi lama dapat memuat gambar tanpa internet setelah seed aset selesai; layanan backend dan emulator lokal tetap harus berjalan.

Pemeriksaan terfokus: `rtk node --test backend/tests/material-assets.test.js backend/tests/renewal-foundation.test.js`. Tes mencakup 91 salinan dan hash sumber, penolakan berkas non-gambar, URL sesuai host LAN, baca-edit-simpan lalu ganti host, URL admin lain tetap utuh, bentuk daftar/detail lama, pembacaan tanpa mutasi data, dan seed berulang yang tidak menimpa objek.
