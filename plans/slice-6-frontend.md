# Slice 6: Pengembangan Frontend (React SPA)

## 1. Manajemen State & Fetching
- Setup `@tanstack/react-query` untuk data fetching, caching sinkronisasi dengan backend, dan manajemen loading/error state.
- Membuat abstraksi `api-client.ts` menggunakan Axios yang secara otomatis menyisipkan token JWT dari `localStorage`.

## 2. Struktur Komponen
- `components/ui.tsx`: Kumpulan komponen reusable dasar seperti Button, Input, Table, Card, Badge.
- `components/Shell.tsx`: Komponen layout utama aplikasi (Sidebar, Navbar, konten utama) yang berubah menyesuaikan role user.
- `features/`: Pemisahan halaman berdasarkan domain (contoh: `features/admin`, `features/dosen`, `features/mahasiswa`).

## 3. Routing Sistem
- Menggunakan `react-router-dom`.
- `App.tsx` mendefinisikan navigasi berdasarkan role:
  - Jika belum login: Arahkan ke `/login`.
  - Jika login sebagai ADMIN: Arahkan ke rute dashboard admin.
  - Jika login sebagai DOSEN: Arahkan ke dashboard/halaman persetujuan dosen.
  - Jika login sebagai MAHASISWA: Arahkan ke dashboard/pengisian KRS mahasiswa.
