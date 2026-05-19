# Slice 7: Alur Proses Bisnis KRS (Screening Flow)

## 1. Sisi Mahasiswa (Pengisian Form)
- Menampilkan form pemilihan Tahun Ajaran & Semester.
- Menampilkan checklist Mata Kuliah yang aktif untuk dipilih.
- Terdapat kalkulasi SKS real-time di UI.
- Dua aksi utama: "Simpan Draft" (status `DRAFT`) dan "Ajukan KRS" (berubah ke status `DIAJUKAN`).

## 2. Sisi Dosen (Persetujuan)
- Dosen melihat tabel mahasiswa bimbingannya.
- Disediakan filter untuk memilah KRS berdasarkan status (Default: melihat status `DIAJUKAN`).
- Saat dosen membuka detail KRS mahasiswa, dosen dapat melakukan peninjauan daftar mata kuliah.
- Tersedia tombol "Setujui" (berubah status `DISETUJUI`) dan "Tolak" dengan form wajib mengisi "Catatan Dosen" (berubah status `DITOLAK`).

## 3. Interaksi Balik (Feedback Loop)
- Jika ditolak, pada dashboard mahasiswa akan terlihat badge merah `DITOLAK` beserta catatan dosen.
- Mahasiswa kemudian dapat memperbaiki pilihan mata kuliahnya dan melakukan aksi "Ajukan Kembali".
