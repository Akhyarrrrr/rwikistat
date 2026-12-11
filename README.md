# RWikiStat

Aplikasi belajar statistika dan R berbasis 10 bab buku Prof. Hizir.

- `backend/` — API Express + PostgreSQL
- `frontend/` — web Next.js
- `mobile/` — aplikasi Expo

## Menjalankan backend

Butuh Node 24 dan Docker.

```powershell
cd backend
copy .env.example .env   # isi BETTER_AUTH_SECRET dan GEMINI_API_KEY
docker compose up -d     # PostgreSQL + Mailpit (kotak email: http://localhost:8025)
npm install
npm run dev              # API di http://localhost:8080
```

- `npm test`: jalankan test (perlu `docker compose up -d`).
- `npm run make-admin -- email@contoh.com`: jadikan akun admin.
- `npm run db:generate`: buat migrasi setelah mengubah `src/schema.ts`.

Materi buku ada di `backend/content/bab-NN/`: `index.md` (teks), `lab.R` (lab Shiny), `book.pdf`, dan `img/`. Setelah mengubah file, restart API.

## Menjalankan web

```powershell
cd frontend
copy .env.example .env.local   # API_URL, default http://localhost:8080
npm install
npm run dev                    # http://localhost:3000
```

## Menjalankan aplikasi HP

Pasang Expo Go di HP, lalu sambungkan HP ke Wi-Fi yang sama dengan laptop.

```powershell
cd mobile
copy .env.example .env.local   # EXPO_PUBLIC_API_URL = IP laptop di jaringan, mis. http://192.168.1.10:8080
npm install
npm start                      # pindai QR code dengan Expo Go
```

R berjalan di HP lewat webR; pertama kali butuh unduhan sekitar 20 MB.

## Deploy ke server

Butuh server Linux dengan Docker dan domain yang mengarah ke server itu. Caddy mengurus HTTPS otomatis.

```sh
git clone https://github.com/Akhyarrrrr/rwikistat.git && cd rwikistat
cp deploy/.env.example deploy/.env   # isi semua nilai
docker compose -f deploy/compose.prod.yaml --env-file deploy/.env up -d --build
docker compose -f deploy/compose.prod.yaml --env-file deploy/.env exec api node src/make-admin.ts email@contoh.com
```

- Update: `git pull`, lalu jalankan lagi perintah `up -d --build`. Migrasi database jalan otomatis saat API start.
- Backup harian: pasang `deploy/backup.sh` di cron (contoh ada di dalam file). Isinya dump database dan foto upload, disalin ke `RCLONE_REMOTE`.
- Pulihkan database: `gunzip -c db-TANGGAL.sql.gz | docker compose -f deploy/compose.prod.yaml --env-file deploy/.env exec -T db psql -U rwikistat rwikistat`.
- Aplikasi HP versi rilis: build dengan EAS dan isi `EXPO_PUBLIC_API_URL=https://domain-kamu` di environment variable EAS.
