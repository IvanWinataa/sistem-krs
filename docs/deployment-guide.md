# Panduan Deployment (Vercel & Azure)

Dokumen ini menjelaskan langkah-langkah untuk melakukan *deployment* (perilisan) sistem KRS ke lingkungan produksi.
Frontend akan di-deploy ke **Vercel** dan Backend akan di-deploy ke **Microsoft Azure (App Service)**.

---

## 1. Persiapan Infrastruktur (Database & Redis)

Sebelum men-deploy Backend, Anda memerlukan layanan database dan Redis yang *live* di internet (bukan lagi Docker lokal).
Jika Anda menggunakan Azure, Anda dapat memakai layanannya:
1. **Database PostgreSQL**: Azure Database for PostgreSQL (atau alternatif gratis/murah seperti Supabase / Neon.tech).
2. **Redis**: Azure Cache for Redis (atau alternatif seperti Upstash).

> **Penting:** Dapatkan *Connection String* (URL) dari kedua layanan di atas, contohnya:
> `DATABASE_URL="postgres://user:password@host:5432/dbname"`
> `REDIS_URL="redis://default:password@host:port"`

---

## 2. Deployment Frontend ke Vercel

Vercel sangat optimal untuk framework berbasis Vite (React). Karena proyek ini adalah *monorepo*, Anda harus mengonfigurasi *Root Directory*.

### Langkah-langkah:
1. Login ke [Vercel](https://vercel.com/) menggunakan akun GitHub Anda.
2. Klik **Add New... > Project**.
3. Import repositori GitHub KRS Anda.
4. Pada bagian **Configure Project**:
   * **Project Name**: Bebas (misal: `krs-frontend`).
   * **Framework Preset**: Pilih **Vite**.
   * **Root Directory**: Ubah (Edit) menjadi `frontend`. (Sangat penting karena kode Vite berada di dalam folder ini).
5. Pada bagian **Build and Output Settings**:
   * Build Command: `npm run build`
   * Output Directory: `dist`
   * Install Command: `npm install`
6. Pada bagian **Environment Variables**, tambahkan:
   * Name: `VITE_API_URL`
   * Value: URL backend Azure Anda nantinya (misal: `https://krs-backend.azurewebsites.net/api`)
7. Klik **Deploy**.

> **Tips SPA Routing**: 
> Untuk React Router DOM di Vercel, terkadang Anda memerlukan file `vercel.json` di dalam folder `frontend/` agar *refresh* halaman tidak menghasilkan *404 Not Found*.
> ```json
> {
>   "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
> }
> ```

---

## 3. Deployment Backend ke Azure App Service

Cara termudah dan paling standar untuk mendeploy Node.js backend dari monorepo ke Azure adalah menggunakan **GitHub Actions** yang terintegrasi dengan **Azure App Service (Web App)**.

### Langkah 3.1: Membuat Azure Web App
1. Login ke [Azure Portal](https://portal.azure.com/).
2. Buat resource baru: **App Service (Web App)**.
3. Konfigurasi:
   * **Publish**: Code
   * **Runtime stack**: Node 18 LTS (atau 20 LTS)
   * **Operating System**: Linux
   * **Region**: Pilih yang terdekat (misal: *Southeast Asia*).
   * **Pricing Plan**: Sesuaikan (Tersedia tier *Free (F1)* untuk percobaan).
4. Klik **Review + create** dan tunggu hingga resource dibuat.

### Langkah 3.2: Konfigurasi Environment Variables di Azure
1. Buka halaman App Service Anda di Azure Portal.
2. Masuk ke menu **Settings > Environment variables** (atau *Configuration*).
3. Tambahkan *App settings* berikut (sesuaikan dengan `.env` lokal Anda):
   * `PORT` = `8080` (Azure menggunakan port 8080 secara default)
   * `DATABASE_URL` = *(URL PostgreSQL production Anda)*
   * `REDIS_URL` = *(URL Redis production Anda)*
   * `JWT_SECRET` = *(String rahasia yang panjang)*
4. Simpan (*Save*).

### Langkah 3.3: Deployment via GitHub Actions
Karena struktur Anda *monorepo*, GitHub Actions sangat disarankan untuk mengatur perpindahan direktori ke `backend/`, mem-build TypeScript, dan melakukan sinkronisasi Prisma.

1. Di Azure Portal (halaman Web App), masuk ke **Deployment Center**.
2. Pilih **Source**: GitHub.
3. Lakukan otorisasi akun GitHub dan pilih Repositori serta Branch (`main`).
4. Azure secara otomatis akan membuatkan file `yaml` di dalam folder `.github/workflows/` pada repositori Anda.
5. **Penting:** Anda harus mengedit file `.yml` tersebut dari GitHub agar proses build berjalan di dalam folder `backend/`. 

Contoh modifikasi file GitHub Actions Azure (fokus pada `working-directory`):

```yaml
name: Build and deploy Node.js app to Azure Web App

on:
  push:
    branches:
      - main
    paths:
      - 'backend/**' # Hanya deploy jika ada perubahan di backend

jobs:
  build:
    runs-on: ubuntu-latest
    defaults:
      run:
        working-directory: ./backend # Set direktori ke backend

    steps:
      - uses: actions/checkout@v4

      - name: Set up Node.js version
        uses: actions/setup-node@v3
        with:
          node-version: '18.x'

      - name: npm install, build, and test
        run: |
          npm install
          npx prisma generate
          npm run build
      
      - name: Zip artifact for deployment
        run: zip release.zip ./* -r
        
      - name: Upload artifact for deployment job
        uses: actions/upload-artifact@v3
        with:
          name: node-app
          path: backend/release.zip

  deploy:
    runs-on: ubuntu-latest
    needs: build
    environment:
      name: 'Production'
      url: ${{ steps.deploy-to-webapp.outputs.webapp-url }}

    steps:
      - name: Download artifact from build job
        uses: actions/download-artifact@v3
        with:
          name: node-app

      - name: Unzip artifact
        run: unzip release.zip
      
      - name: 'Deploy to Azure Web App'
        id: deploy-to-webapp
        uses: azure/webapps-deploy@v2
        with:
          app-name: 'nama-app-azure-anda'
          slot-name: 'Production'
          publish-profile: ${{ secrets.AZUREAPPSERVICE_PUBLISHPROFILE_XXX }}
          package: .
```

### Langkah 3.4: Skrip Startup Azure
Di package.json `backend/`, pastikan Anda memiliki script untuk dijalankan Azure:
```json
"scripts": {
  "build": "tsc",
  "start": "node dist/index.js",
  "postinstall": "prisma generate"
}
```
Azure App Service akan otomatis mencari perintah `npm start` untuk menjalankan server.

---

## 4. Prisma Migration (Production)

Saat mendeploy ke production, **JANGAN** menggunakan `npx prisma db push`.
Gunakan Migration:
1. Secara lokal, jalankan `npx prisma migrate dev --name init`. Ini akan membuat folder `prisma/migrations/`.
2. Commit folder migrations tersebut ke GitHub.
3. Di Azure Web App (lewat fitur **SSH** di menu Azure Portal), atau melalui script GitHub actions, jalankan:
   `npx prisma migrate deploy`
Ini memastikan struktur tabel PostgreSQL production Anda diperbarui dengan aman.
