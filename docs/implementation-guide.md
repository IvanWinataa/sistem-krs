# 07 — IMPLEMENTATION GUIDE

## Sistem KRS (Kartu Rencana Studi) — Panduan Eksekusi & Anti-Hallucination

**Versi:** 1.0  
**Stack:** React (Vite) + Tailwind + React Query | Node.js (Express) + PostgreSQL + Redis + Prisma ORM + Zod

---

## 1. Sebelum Mulai Coding

### 1.1 Wajib Dibaca (Urutan)

1. **architecture.md** — Arsitektur Sistem dan Tech Stack utama
2. **database.md** — Skema Database dan Entitas Data
3. **plans/slice-*.md** — Dokumen rincian per fase (*Setup, Database, Redis, Indicators, Endpoints, Frontend, Screening, Auth*)
4. **Dokumen ini** — Urutan implementasi dan checklist.

### 1.2 Keputusan Terkunci (JANGAN UBAH)

| ID | Keputusan |
|----|-----------|
| K01 | Menggunakan arsitektur monorepo terpisah (`backend/` dan `frontend/`). |
| K02 | Role akses dibagi 3: **ADMIN, DOSEN, MAHASISWA**. |
| K03 | Stack: React Vite + Tailwind + Express TypeScript + **Prisma ORM** + JWT. |
| K04 | Database berjalan di port `5433` (PostgreSQL 16) via Docker Compose. |
| K05 | Redis berjalan di port `6389` (Redis 7) via Docker Compose. |
| K06 | **Zod** digunakan untuk validasi input dari request client. |

---

## 2. Fase Implementasi

### Fase 0 — Persiapan Lingkungan

- [ ] Clone repositori / buka workspace `krs`.
- [ ] Install Node.js (v18+ disarankan).
- [ ] Install Docker Desktop (untuk PostgreSQL dan Redis).
- [ ] Jalankan `docker-compose up -d` dari file `docker-compose.yml`.

**Deliverable:** Kontainer PostgreSQL dan Redis berjalan di port 5433 dan 6389.

---

### Fase 1 — Setup Proyek (Slice 1)

**Tujuan:** Inisialisasi struktur backend dan frontend dasar.

#### Backend
```bash
mkdir backend && cd backend
npm init -y
npm i express cors dotenv zod jsonwebtoken bcryptjs ioredis express-rate-limit
npm i -D typescript ts-node nodemon @types/node @types/express @types/cors prisma @prisma/client
npx tsc --init
```
1. Buat `src/index.ts` dan `src/app.ts`.

#### Frontend
```bash
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install react-router-dom axios @tanstack/react-query lucide-react
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```
1. Setup konfigurasi proxy di `vite.config.ts`.
2. Hapus boilerplate, siapkan routing dasar di `App.tsx`.

---

### Fase 2 — Database & ORM (Slice 2)

**Tujuan:** Pembuatan skema database dan *seeding* awal.

1. Jalankan `npx prisma init` di dalam folder backend.
2. Edit `prisma/schema.prisma` dan definisikan entitas:
   - `User`, `Dosen`, `Mahasiswa`, `MataKuliah`, `Krs`, `KrsItem`.
3. Atur `.env` untuk `DATABASE_URL` (mengarah ke port 5433 Docker).
4. Buat script `prisma/seed.ts` (Admin, Dosen Dummy, Mahasiswa Dummy, Mata Kuliah awal).
5. Eksekusi `npx prisma db push` dan seed datanya.

---

### Fase 3 — Autentikasi & Keamanan (Slice 8)

**Tujuan:** Mengamankan API dan otentikasi role.

1. Implementasi `bcryptjs` untuk hash password pada login/register.
2. Buat endpoint `POST /api/auth/login`.
3. Buat file middleware `src/middlewares/auth.ts`:
   - `verifyToken`: Memverifikasi JWT.
   - `requireRole(['ADMIN', 'DOSEN', 'MAHASISWA'])`: Cek izin.
4. Buat file middleware validasi dengan Zod `src/middlewares/validate.ts`.

---

### Fase 4 — Endpoints API (Slice 5)

**Tujuan:** Fitur bisnis backend KRS.

1. **Mahasiswa API**: 
   - `GET /api/mahasiswa/krs` (Lihat riwayat KRS).
   - `POST /api/mahasiswa/krs` (Pengajuan KRS).
2. **Dosen API**:
   - `GET /api/dosen/krs-bimbingan` (Melihat KRS mahasiswa bimbingan).
   - `PUT /api/dosen/krs/:id/approve` (Approve/Reject KRS).
3. **Admin API**:
   - `POST /api/admin/mata-kuliah` (Kelola data Master).
   - `GET /api/admin/users` (Kelola pengguna).

---

### Fase 5 — Frontend Foundation & Fitur (Slice 6)

**Tujuan:** Tampilan UI dan Integrasi API.

1. Buat *Context* atau *Zustand* store untuk menyimpan status Auth JWT.
2. Setup `axios` instance dengan *interceptor* untuk menambahkan *Bearer Token*.
3. **Pages**:
   - `Login.tsx` (Semua Role).
   - `MahasiswaDashboard.tsx` (Pengisian form KRS, pilih Mata Kuliah, view SKS).
   - `DosenDashboard.tsx` (Daftar mahasiswa untuk approval).
   - `AdminDashboard.tsx` (Master Data).
4. Gunakan `useQuery` dan `useMutation` (React Query) di setiap pengambilan/penyimpanan data.

---

### Fase 6 — Redis & Optimasi (Slice 3 & 4)

**Tujuan:** Caching dan Rate Limiting.

1. Koneksikan backend dengan Redis via `ioredis` ke port `6389`.
2. Tambahkan `express-rate-limit` ke API Login dan pengajuan KRS untuk mencegah SPAM.
3. (Opsional) Lakukan caching untuk `GET /api/mata-kuliah` karena datanya jarang berubah.

---

## 3. Checklist Anti-Hallucination

Centang sebelum penyelesaian akhir proyek:

### Arsitektur
- [ ] Database dipanggil via Prisma, tidak ada query raw SQL.
- [ ] Koneksi port Docker (5433 untuk DB, 6389 untuk Redis) tidak di-hardcode di kode, menggunakan `.env`.
- [ ] Tidak menggunakan cookie auth, melainkan token di header `Authorization: Bearer`.

### Kebutuhan Bisnis
- [ ] Mahasiswa tidak bisa mengajukan KRS jika belum login.
- [ ] Dosen pembimbing hanya bisa menyetujui KRS milik mahasiswa bimbingannya.
- [ ] Jumlah SKS dibatasi sesuai validasi sistem (misal: maksimum 24 SKS per semester).
- [ ] Zod schema diletakkan sebelum Controller di file routes.

---

## 4. Perintah Run Development

### Infrastruktur
```bash
docker-compose up -d
```

### Backend
```bash
cd backend
cp .env.example .env
npm run dev
# Backend berjalan di http://localhost:4000 (atau port yang ditentukan)
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm run dev
# Frontend berjalan di http://localhost:5173
```

---

## 5. Testing Manual per Role

| No | Fitur | Role | Cara Test |
|----|-------|------|-----------|
| 1  | Login | Semua | Input NIM/NIDN/Email, test token muncul di DevTools. |
| 2  | Pilih MK | Mahasiswa | Centang matkul, jumlah SKS harus ter-kalkulasi di UI. |
| 3  | Submit KRS | Mahasiswa | KRS masuk tabel dengan status `PENDING`. |
| 4  | Approval KRS | Dosen | Dosen melihat KRS `PENDING`, tekan Approve menjadi `APPROVED`. |
| 5  | Akses Ilegal | Mahasiswa | Coba tembak `POST /api/admin/mata-kuliah`, harus return `403 Forbidden`. |

---

## 6. Definisi "Selesai" (Definition of Done)

Proyek KRS ini dianggap selesai jika:
1. Docker compose berjalan tanpa *crash*.
2. Semua *endpoint* API (Admin, Dosen, Mahasiswa) memiliki proteksi *Role Based Access Control* (RBAC) dan input divalidasi dengan Zod.
3. Aplikasi web Frontend terintegrasi sepenuhnya dengan Backend menggunakan React Query.
4. Kode memenuhi Checklist Anti-Hallucination di atas.
