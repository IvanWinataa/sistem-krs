# Slice 2: Database & ORM (Prisma)

## 1. Setup Prisma
- Instalasi Prisma CLI dan Client di backend (`npm i -D prisma`, `npm i @prisma/client`).
- Inisialisasi Prisma (`npx prisma init`), mengatur koneksi ke database PostgreSQL via variabel lingkungan `DATABASE_URL`.

## 2. Pemodelan Data (Schema)
Mendefinisikan entitas utama di `prisma/schema.prisma`:
- **User**: Sistem autentikasi dasar dengan kolom `email`, `passwordHash`, dan `role` (Enum: ADMIN, MAHASISWA, DOSEN).
- **Dosen**: Menyimpan data spesifik dosen (`nidn`, `nama`, `programStudi`) dan memiliki relasi ke User (1-to-1).
- **Mahasiswa**: Menyimpan data spesifik mahasiswa (`nim`, `nama`, `programStudi`, `semester`) dan relasi ke User (1-to-1). Juga memiliki relasi ke Dosen pembimbing (DPA).
- **MataKuliah**: Menyimpan data mata kuliah (`kode`, `nama`, `sks`, `aktif`).
- **Krs**: Tabel utama yang merepresentasikan form rencana studi mahasiswa tiap semester (`tahunAjaran`, `semester`, `status`).
- **KrsItem**: Tabel pivot untuk many-to-many relasi antara `Krs` dan `MataKuliah`.

## 3. Migrasi & Seeding
- Menggunakan `npx prisma db push` (atau migrate) untuk menyelaraskan skema ke PostgreSQL.
- Membuat script `prisma/seed.ts` untuk melakukan seeding data awal:
  - Membuat akun User dengan role Admin, Dosen, dan Mahasiswa beserta relasinya.
  - Mengisi data Dummy Mata Kuliah.
- Menambahkan script `db:seed` di `package.json` untuk kemudahan inisialisasi data.
