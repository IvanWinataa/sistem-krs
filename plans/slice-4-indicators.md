# Slice 4: Aturan Bisnis & Indikator (Indicators)

## 1. Status KRS (State Machine)
Mendefinisikan flow status untuk KRS:
- **DRAFT**: Mahasiswa masih memilih mata kuliah, belum final.
- **DIAJUKAN**: Mahasiswa telah mengajukan KRS, menunggu persetujuan Dosen PA.
- **DISETUJUI**: Dosen PA menyetujui KRS. Mahasiswa tidak bisa mengubah lagi.
- **DITOLAK**: Dosen PA menolak KRS dengan catatan. Mahasiswa perlu merevisi dan mengajukan kembali.

## 2. Aturan Akademik (Constraint)
- **Batasan SKS**: Validasi pada saat pengajuan KRS, memastikan total SKS mata kuliah yang dipilih tidak melebihi batas maksimal (misal 24 SKS).
- **Semester Validitas**: `SemesterType` dibatasi pada enum `GANJIL` dan `GENAP`.
- **Constraint Unik**:
  - `@@unique([mahasiswaId, tahunAjaran, semester])` pada tabel `Krs` untuk mencegah duplikasi pengajuan KRS pada periode yang sama.
  - `@@unique([krsId, mataKuliahId])` pada tabel `KrsItem` mencegah mahasiswa memilih mata kuliah yang sama dua kali di satu KRS.

## 3. Pemetaan Dosen Pembimbing Akademik (DPA)
- Relasi `dosenPembimbingId` pada tabel Mahasiswa.
- Mahasiswa baru yang belum di-mapping akan memiliki `dosenPembimbingId = null`. Mahasiswa ini tidak bisa mengajukan KRS sebelum admin menetapkan DPA mereka.
