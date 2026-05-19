# Arsitektur Sistem KRS (Kartu Rencana Studi)

Dokumen ini menjelaskan arsitektur perangkat lunak dan teknologi yang digunakan dalam proyek aplikasi KRS ini. Sistem ini dibangun dengan arsitektur **Client-Server** (Frontend terpisah dari Backend) dan menggunakan arsitektur berbasis *REST API*.

---

## 1. Teknologi Utama (Tech Stack)

### 💻 Frontend (Client-side)
Aplikasi frontend menangani antarmuka pengguna (UI) dan interaksi langsung dengan *user* (Mahasiswa, Dosen, atau Admin).
*   **Framework/Library:** React 18 (dengan TypeScript)
*   **Build Tool:** Vite (menawarkan proses build dan hot-reload yang sangat cepat)
*   **Styling:** Tailwind CSS (untuk desain yang responsif dan modern)
*   **Routing:** React Router DOM v7 (untuk navigasi antar halaman / Single Page Application)
*   **State Management & Data Fetching:** React Query (@tanstack/react-query) untuk optimasi *fetching*, *caching*, dan *synchronization* data dari server.
*   **HTTP Client:** Axios (untuk melakukan pemanggilan REST API ke backend)

### ⚙️ Backend (Server-side)
Backend menangani logika bisnis, autentikasi, serta berinteraksi dengan database.
*   **Runtime Environment:** Node.js
*   **Framework:** Express.js (dengan TypeScript)
*   **ORM (Object Relational Mapping):** Prisma (untuk memudahkan interaksi dan pemodelan data ke PostgreSQL)
*   **Validasi Data:** Zod (menjamin keamanan dan integritas tipe data dari *request* klien)
*   **Autentikasi & Keamanan:** 
    *   JSON Web Token (JWT) untuk manajemen sesi.
    *   Bcrypt.js untuk hashing password.
    *   Express Rate Limit (menghindari serangan Brute-Force/DDoS ringan).
    *   CORS (mengizinkan akses dari domain frontend).

### 🗄️ Database & Infrastruktur (Services)
Sistem penyimpanan data yang dijalankan di dalam kontainer Docker (diatur via `docker-compose.yml`).
*   **Relational Database:** PostgreSQL 16
    *   Sebagai *persistent storage* utama yang menyimpan data User, Mahasiswa, Dosen, Mata Kuliah, dan form KRS.
    *   Berjalan pada port `5433` (di-*map* ke dalam port `5432` container).
*   **In-Memory Data Store (Cache):** Redis 7
    *   Digunakan untuk keperluan seperti *caching* ringan atau *rate-limiting*.
    *   Dihubungkan ke backend menggunakan package `ioredis`.
    *   Berjalan pada port `6389` (di-*map* ke port `6379` container).

---

## 2. Diagram Alir Komunikasi (Arsitektur High-Level)

```mermaid
graph LR
    subgraph Client [Frontend Layer]
        UI[React + Vite UI]
        ReactQuery[React Query / Axios]
        UI <--> ReactQuery
    end

    subgraph Server [Backend Layer]
        API[Express.js API]
        Auth[JWT & Bcrypt]
        Zod[Zod Validator]
        Prisma[Prisma ORM]
        
        API --> Zod
        API <--> Auth
        API <--> Prisma
    end

    subgraph Infrastructure [Data Layer - Docker]
        Postgres[(PostgreSQL)]
        Redis[(Redis)]
    end

    %% Koneksi
    ReactQuery -- HTTP/REST Requests --> API
    Prisma -- SQL Queries --> Postgres
    API -- Caching / Rate Limit --> Redis
```

## 3. Struktur Modul & Cara Kerja

1.  **Akses Pengguna (Client):** 
    Pengguna (Mahasiswa/Dosen/Admin) membuka aplikasi melalui browser (Frontend React). Ketika pengguna berinteraksi (misalnya: mengajukan KRS), frontend menggunakan **Axios/React Query** untuk mengirimkan *HTTP Request* (berupa format JSON) ke Backend.
2.  **Pemrosesan oleh API (Backend):** 
    *   **Express.js** menerima *request* tersebut.
    *   Sistem mengecek token **JWT** pengguna untuk memastikan apakah dia sudah *login* dan berhak (*authorized*).
    *   Data *request body* divalidasi ketat menggunakan **Zod** (memastikan tipe data benar).
3.  **Interaksi Database:** 
    Setelah data dinyatakan valid dan aman, layanan memanggil fungsi **Prisma Client** untuk menyimpan atau mengambil data dari database **PostgreSQL**.
4.  **Respon (Response):** 
    Backend mengirimkan respon kembali dalam format JSON ke Frontend. Frontend kemudian me-render atau memperbarui UI (*State*) sesuai dengan respons dari server.

---

## 4. Keamanan Sistem
*   **Password Hashing:** Semua kata sandi (password) dienkripsi dengan *bcrypt* sebelum disimpan ke database.
*   **Stateless Auth:** Menggunakan JWT yang dikirim lewat HTTP Header (`Authorization: Bearer <token>`).
*   **Input Validation:** Mencegah injeksi dan data tidak valid menggunakan `Zod` di setiap API Endpoint.
*   **Rate Limiting:** Menggunakan Express-rate-limit dan Redis untuk menahan *request spam* dari IP yang sama.

---

## 5. Struktur Proyek (Monorepo)

Berikut adalah struktur folder dan file utama yang digunakan pada proyek KRS ini:

```text
krs/
├── docs/                          # Dokumentasi proyek (termasuk file ini)
├── plans/                         # Dokumen tahapan pengembangan (Slice 1-8)
├── frontend/                      # Aplikasi web React + Vite (SPA)
│   ├── public/
│   ├── src/
│   │   ├── assets/                # Gambar, icon, font
│   │   ├── components/            # Komponen antarmuka (Reusable UI/Tailwind)
│   │   ├── pages/                 # Halaman utama aplikasi (Login, Dashboard Mahasiswa, dsb.)
│   │   ├── hooks/                 # Custom hooks React Query (fetching/mutations)
│   │   ├── context/               # Global state (misal: AuthContext)
│   │   ├── services/              # Axios API client (konfigurasi interceptor)
│   │   ├── App.tsx                # Definisi routing aplikasi (React Router)
│   │   └── main.tsx               # Entry point aplikasi React
│   ├── index.html
│   ├── vite.config.ts             # Konfigurasi Vite & proxy
│   ├── tailwind.config.js
│   └── package.json
├── backend/                       # REST API Server Node.js (Express)
│   ├── src/
│   │   ├── controllers/           # Handler request & response API
│   │   ├── routes/                # Definisi endpoint API
│   │   ├── middlewares/           # Autentikasi JWT, validasi Zod, dan Rate Limiting
│   │   ├── services/              # Logika bisnis aplikasi
│   │   ├── app.ts                 # Setup Express middleware & routing global
│   │   └── index.ts               # Entry point backend
│   ├── prisma/
│   │   ├── schema.prisma          # Skema pemodelan database (PostgreSQL)
│   │   └── seed.ts                # Script inisialisasi awal data (Seeding)
│   ├── .env.example
│   ├── tsconfig.json
│   └── package.json
├── docker-compose.yml             # Konfigurasi kontainer PostgreSQL & Redis
└── README.md
```
