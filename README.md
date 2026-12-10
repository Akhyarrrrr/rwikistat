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
