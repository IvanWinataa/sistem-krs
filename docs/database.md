# Dokumentasi Skema Database (Prisma)

Berdasarkan file `backend/prisma/schema.prisma` yang ada di proyek, berikut adalah dokumentasi struktur database (tabel, kolom, relasi, dan tipe data) yang digunakan pada sistem KRS ini. Sistem ini menggunakan PostgreSQL dengan Prisma ORM.

## 1. Enum (Tipe Data Khusus)
Terdapat beberapa tipe data ENUM yang digunakan untuk membatasi nilai pada kolom tertentu:
*   `Role`: `ADMIN`, `MAHASISWA`, `DOSEN`
*   `SemesterType`: `GANJIL`, `GENAP`
*   `KrsStatus`: `DRAFT`, `DIAJUKAN`, `DISETUJUI`, `DITOLAK`

---

## 2. Tabel `User`
Tabel ini menyimpan data autentikasi untuk semua pengguna sistem.

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `String` (cuid) | **Primary Key** |
| `email` | `String` | **Unique**, digunakan untuk login |
| `passwordHash` | `String` | Password yang sudah di-hash |
| `role` | `Enum (Role)` | Peran pengguna (`ADMIN`, `MAHASISWA`, `DOSEN`) |
| `createdAt` | `DateTime` | Waktu pembuatan akun (Default: waktu saat ini) |

**Relasi:** 
*   Bisa memiliki relasi *1-to-1* dengan tabel `Mahasiswa` (jika role = MAHASISWA)
*   Bisa memiliki relasi *1-to-1* dengan tabel `Dosen` (jika role = DOSEN)

---

## 3. Tabel `Dosen`
Tabel ini menyimpan profil detail untuk pengguna dengan role DOSEN.

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `String` (cuid) | **Primary Key** |
| `userId` | `String` | **Unique, Foreign Key** ke tabel `User` |
| `nidn` | `String` | **Unique**, Nomor Induk Dosen Nasional |
| `nama` | `String` | Nama lengkap dosen |
| `programStudi` | `String` | Program studi tempat dosen mengajar |

**Relasi:**
*   *1-to-Many* ke `Mahasiswa` (sebagai Dosen Pembimbing Akademik)
*   *1-to-Many* ke `Krs` (KRS yang diproses/disetujui oleh dosen tersebut)

---

## 4. Tabel `Mahasiswa`
Tabel ini menyimpan profil detail untuk pengguna dengan role MAHASISWA.

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `String` (cuid) | **Primary Key** |
| `userId` | `String` | **Unique, Foreign Key** ke tabel `User` |
| `nim` | `String` | **Unique**, Nomor Induk Mahasiswa |
| `nama` | `String` | Nama lengkap mahasiswa |
| `programStudi` | `String` | Program studi mahasiswa |
| `semester` | `Int` (Integer) | Semester berjalan mahasiswa (misal: 1, 2, 3...) |
| `dosenPembimbingId`| `String` (Nullable)| **Foreign Key** ke tabel `Dosen` (Dosen Pembimbing Akademik) |

**Relasi:**
*   *1-to-Many* ke `Krs` (KRS yang dimiliki oleh mahasiswa)

---

## 5. Tabel `MataKuliah`
Tabel ini menyimpan daftar mata kuliah yang tersedia untuk diambil.

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `String` (cuid) | **Primary Key** |
| `kode` | `String` | **Unique**, Kode mata kuliah (misal: IF123) |
| `nama` | `String` | Nama mata kuliah |
| `sks` | `Int` (Integer) | Jumlah Sistem Kredit Semester |
| `aktif` | `Boolean` | Status mata kuliah (Default: `true` / aktif) |

**Relasi:**
*   *1-to-Many* ke `KrsItem` (Detail pengambilan mata kuliah di dalam KRS)

---

## 6. Tabel `Krs`
Tabel ini merupakan form/kartu rencana studi utama milik mahasiswa dalam suatu periode tertentu.

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `String` (cuid) | **Primary Key** |
| `mahasiswaId` | `String` | **Foreign Key** ke tabel `Mahasiswa` |
| `tahunAjaran` | `String` | Tahun ajaran (contoh: "2023/2024") |
| `semester` | `Enum (SemesterType)` | `GANJIL` atau `GENAP` |
| `status` | `Enum (KrsStatus)` | Status pengajuan KRS (Default: `DRAFT`) |
| `catatanDosen` | `String` (Nullable)| Catatan revisi atau pesan dari Dosen (jika ada) |
| `diajukanAt` | `DateTime` (Nullable)| Timestamp saat mahasiswa menekan ajukan |
| `diprosesAt` | `DateTime` (Nullable)| Timestamp saat dosen memproses (setuju/tolak) |
| `diprosesOlehId` | `String` (Nullable)| **Foreign Key** ke tabel `Dosen` yang menyetujui/menolak |
| `createdAt` | `DateTime` | Waktu data dibuat |
| `updatedAt` | `DateTime` | Waktu data terakhir diupdate |

**Catatan Khusus:** Kombinasi `[mahasiswaId, tahunAjaran, semester]` bersifat **Unique**, yang artinya mahasiswa hanya bisa memiliki satu form KRS per semester di tahun ajaran tertentu.

---

## 7. Tabel `KrsItem`
Tabel ini merupakan tabel pivot (detail) yang menyimpan mata kuliah apa saja yang dipilih dalam satu lembar KRS.

| Nama Kolom | Tipe Data | Keterangan |
| :--- | :--- | :--- |
| `id` | `String` (cuid) | **Primary Key** |
| `krsId` | `String` | **Foreign Key** ke tabel `Krs` |
| `mataKuliahId` | `String` | **Foreign Key** ke tabel `MataKuliah` |

**Catatan Khusus:** Kombinasi `[krsId, mataKuliahId]` bersifat **Unique**, yang artinya dalam satu form KRS, mahasiswa tidak bisa memasukkan mata kuliah yang sama lebih dari satu kali.
