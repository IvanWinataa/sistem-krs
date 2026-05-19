## Sistem KRS (Mahasiswa · Dosen · Admin)

Full-stack aplikasi Kartu Rencana Studi: **React + Tailwind** (`frontend`), **Express + Prisma + PostgreSQL** (`backend`), **Redis opsional** untuk cache.

### Prasyarat

- Node.js 20+
- Docker Desktop (disarankan) untuk Postgres & Redis — atau instalasi Postgres/Redis Anda sendiri

### Menjalankan database & Redis

Dari akar repo:

```bash
docker compose up -d
```

Ini mengekspor Postgres ke **`localhost:5433`** (host) dan Redis ke **`localhost:6389`** supaya lebih jarang bentrok dengan layanan Postgres/Redis lain di mesin Anda.

### Backend

```bash
cd backend
copy .env.example .env        # Linux/macOS: cp .env.example .env — sesuaikan JWT_SECRET minimal 16 karakter
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Tanpa Redis, aplikasi tetap berjalan; cache akan selalu MISS.

### Frontend

Terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Secara default, Vite mem-proxy `/api/*` menuju `http://localhost:4000`. Jika Anda mengubah `PORT` di `backend/.env` (misalnya `5000`), buat `frontend/.env` dengan:

```env
VITE_PROXY_TARGET=http://localhost:5000
```

Lalu **restart** `npm run dev` di folder frontend. Tanpa ini, login akan gagal atau mengenai service lain karena permintaan masih diarahkan ke port 4000.

`VITE_API_BASE_URL` boleh dikosongkan saat memakai proxy.

### Login gagal meski akun seed benar

1. **Proxy vs port backend** — pastikan `VITE_PROXY_TARGET` sama dengan `http://localhost:<PORT>` dan backend benar-benar berjalan (`npm run dev` di `backend/`).
2. **Database yang sama dengan seed** — `DATABASE_URL` di `backend/.env` harus menunjuk ke database tempat Anda menjalankan `npm run db:seed` / `npx prisma db seed`. Jika Anda ganti Postgres (port/user berbeda), jalankan ulang seed:

```bash
cd backend
npx prisma db seed
```

### Akun contoh seed

| Email | Sandi |
| ------ | ------- |
| `admin@kampus.test` | `password123` |
| `dosen1@kampus.test` | `password123` |
| `mahasiswa1@kampus.test` | `password123` |

### Uji cepat fitur

1. Masuk sebagai **mahasiswa1** · pilih periode TA/semester · centang beberapa MK · simpan draft · ajukan.
2. Masuk sebagai **dosen1** (`Dr. Kartika Wijaya`) · pada filter default (`DIAJUKAN`) lakukan menyetujui/menolak + catatan.
3. Masuk sebagai **admin** untuk CRUD mahasiswa, dosen, mata kuliah, dan pemetaan DPA; lihat dashboard (cache Redis TTL 60s bila ada).

### Arsitektur singkat

- **JWT** Bearer pada header `Authorization` untuk RBAC (`ADMIN`, `MAHASISWA`, `DOSEN`).
- **Cache**: key `krs:mk:list` (daftar MK aktif), `krs:admin:dashboard` (dashboard admin). Header `X-Cache` untuk MK.
- Relasi **DPA**: mahasiswa memiliki FK `dosenPembimbingId` (nullable sampai pemetaan).
