# Slice 5: Routing & API Endpoints

## 1. Struktur Modul Rute
Membuat routing Express yang terorganisir di dalam direktori `src/modules/`:
- `auth.routes.ts`: Rute `/api/auth` untuk proses autentikasi (login, me).
- `admin.routes.ts`: Rute `/api/admin` untuk operasi CRUD master data (user, dosen, mahasiswa) dan pemetaan DPA.
- `matakuliah.routes.ts`: Rute `/api/matakuliah` untuk CRUD mata kuliah (diakses admin) dan view (diakses mahasiswa).
- `krs-mahasiswa.routes.ts`: Rute `/api/krs/mahasiswa` untuk alur pengajuan KRS oleh mahasiswa (simpan draft, ajukan).
- `krs-dosen.routes.ts`: Rute `/api/krs/dosen` untuk alur persetujuan KRS (lihat daftar pengajuan mahasiswa bimbingannya, setujui/tolak).

## 2. Standar Respons API
- Menggunakan middleware `async-handler` untuk menangkap error pada asynchronus route secara otomatis.
- Membangun utilitas respon standar (seperti format JSON `{ status, data, message }`).

## 3. Middleware Penanganan Error
- Membuat middleware `error-handler.ts` yang menangkap exception, validasi Zod error, dan Prisma error, lalu mengonversinya ke HTTP status code yang sesuai (400, 401, 403, 404, 500).
