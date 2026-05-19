# Slice 8: Autentikasi & Otorisasi (Auth)

## 1. Backend: JWT Middleware
- Rute `/api/auth/login` memverifikasi email/password, dan menerbitkan JSON Web Token (JWT) yang memuat `userId` dan `role`.
- Membuat middleware `auth.ts` yang mengekstrak token dari header `Authorization: Bearer <token>`, memverifikasinya, dan menyisipkan data user ke obyek `req.user`.

## 2. Backend: Role-Based Access Control (RBAC)
- Membuat middleware `require-role.ts` yang memverifikasi apakah `req.user.role` sesuai dengan role yang diizinkan untuk rute tersebut (misal, rute admin hanya bisa diakses oleh role ADMIN).

## 3. Frontend: AuthContext
- Membuat React Context `AuthContext.tsx` untuk menyimpan state autentikasi (user, token) secara global di aplikasi frontend.
- Mengelola penyimpanan token ke dalam `localStorage` saat login sukses, dan menghapusnya saat logout.
- Menyediakan hook `useAuth()` yang bisa digunakan seluruh komponen untuk mengetahui siapa user yang sedang aktif dan memastikan rute terlindungi di sisi klien.
