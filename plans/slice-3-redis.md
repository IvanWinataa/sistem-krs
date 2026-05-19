# Slice 3: Implementasi Redis Cache

## 1. Konfigurasi Redis Client
- Instalasi pustaka `redis` di backend (`npm i redis`).
- Membuat modul koneksi Redis di `src/cache/redis.ts`.
- Mengatur klien Redis agar bersifat opsional: jika server Redis tidak tersedia (koneksi gagal), aplikasi tidak akan crash melainkan akan log error dan melakukan fallback ke pengambilan data langsung dari database (Cache MISS).

## 2. Caching Strategi
- **Dashboard Admin**: Menggunakan key `krs:admin:dashboard` untuk melakukan cache statistik dashboard admin (jumlah mahasiswa, dosen, mata kuliah, krs diajukan). Menerapkan TTL (Time-To-Live) misalnya 60 detik.
- **Daftar Mata Kuliah**: Menggunakan key `krs:mk:list` untuk men-cache daftar mata kuliah yang aktif. Berguna untuk mengurangi query database yang berulang karena data mata kuliah jarang berubah.
- Menyertakan header `X-Cache: HIT` atau `X-Cache: MISS` di response API untuk observabilitas.

## 3. Invalidation
- Mengimplementasikan penghapusan cache (invalidation) saat ada perubahan data.
- Contoh: Jika Admin mengubah/menambah/menghapus mata kuliah, jalankan fungsi invalidasi pada key `krs:mk:list` dan `krs:admin:dashboard`.
