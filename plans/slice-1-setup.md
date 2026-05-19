# Slice 1: Setup Proyek (Monorepo)

## 1. Arsitektur Repositori
Proyek ini menggunakan struktur monorepo sederhana dengan dua bagian utama:
- `backend/`: API Express.js dengan TypeScript.
- `frontend/`: Aplikasi SPA React dengan Vite.
- `docker-compose.yml`: Mendefinisikan servis lokal PostgreSQL dan Redis untuk kemudahan pengembangan.

## 2. Inisialisasi Backend
- Inisialisasi proyek Node.js (`npm init -y`).
- Instalasi dependensi inti: `express`, `cors`, `dotenv`.
- Instalasi dependensi pengembangan: `typescript`, `ts-node`, `nodemon`, `@types/express`.
- Konfigurasi `tsconfig.json` untuk kompilasi TypeScript.
- Membuat entry point `src/index.ts` dan `src/app.ts` yang menginisialisasi Express server.

## 3. Inisialisasi Frontend
- Menggunakan Vite untuk inisialisasi proyek React + TypeScript (`npm create vite@latest frontend -- --template react-ts`).
- Mengatur konfigurasi proxy di `vite.config.ts` untuk mengarahkan rute `/api` ke backend lokal (port 4000).
- Instalasi dependensi UI: `tailwindcss`, `postcss`, `autoprefixer`.
- Inisialisasi Tailwind (`npx tailwindcss init -p`) dan mengatur `tailwind.config.js`.

## 4. Docker Compose
- Menyiapkan `docker-compose.yml` di root proyek.
- Mendefinisikan servis `postgres` menggunakan image `postgres:15-alpine`.
- Mendefinisikan servis `redis` menggunakan image `redis:7-alpine`.
- Mengatur port binding untuk database (5433:5432) dan redis (6389:6379) untuk menghindari konflik port dengan servis lokal yang sudah ada.
