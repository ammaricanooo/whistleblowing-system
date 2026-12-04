# Whistleblowing System (WBS) — DP3AP2KB Kota Bogor

Aplikasi web pengaduan **Whistleblowing System (WBS)** resmi untuk **Dinas Pemberdayaan Perempuan dan Perlindungan Anak serta Pengendalian Penduduk dan Keluarga Berencana (DP3AP2KB) Kota Bogor**, dibangun menggunakan **Next.js (App Router)**, **Firebase Auth**, **Cloud Firestore**, dan **Cloudinary**.

## Fitur Utama

- **Pelaporan Anonim & Terdaftar (`/lapor`)**:
  - Mendukung mode **Anonim** (memakai Firebase Anonymous Auth sehingga identitas pelapor tidak disimpan) maupun mode **Terdaftar** (Email/Password atau Google Sign-In).
  - Formulir terstruktur berbasis prinsip **4W + 1H** (What, Who, Where, When, How).
  - Unggah multi-file bukti pendukung (gambar, PDF, dokumen, audio, video) langsung ke **Cloudinary**.
  - Penerbitan **Nomor Tiket** (`WBS-BGR-YYYY-XXXXXX`) dan **PIN Rahasia** dengan hash **SHA-256**.
- **Pelacakan Tiket Aman (`/lacak`)**:
  - Pelapor dapat memeriksa progres laporan dan tanggapan resmi tim verifikator menggunakan Nomor Tiket + PIN Rahasia melalui koleksi `tracking_public/{trackingHash}` (tidak dapat di-*list*, hanya bisa diakses jika mengetahui tiket + PIN).
- **Portal Laporan Saya (`/laporan-saya`)**:
  - Pengguna yang login dengan Firebase Auth dapat memantau seluruh riwayat laporan mereka dan mengirim klarifikasi lanjutan.
- **Panel Verifikator Internal (`/admin`)**:
  - Dilindungi peran `admin` / `verifikator` pada `users/{uid}` di Firestore Security Rules.
  - Ringkasan statistik, filter status & kategori, inspeksi bukti Cloudinary, pembaruan status & prioritas, tanggapan resmi ke pelapor, catatan internal rahasia, ekspor CSV, dan cetak laporan.

## Konfigurasi Awal

1. **Instal dependensi**:
   ```bash
   npm install
   ```

2. **Siapkan variabel lingkungan**:
   Salin `.env.example` menjadi `.env.local` lalu isi kredensial Firebase dan Cloudinary Anda:
   - **Firebase Console** (`Project Settings > Your apps`): isi `NEXT_PUBLIC_FIREBASE_*`.
   - Aktifkan metode login di **Firebase Auth > Sign-in method**:
     - `Email/Password`
     - `Google`
     - `Anonymous` (wajib untuk mode Lapor Anonim)
   - **Cloudinary Dashboard**: isi `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, serta `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET` (untuk *Signed Upload* melalui `/api/cloudinary/sign`), atau `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` jika memakai *Unsigned Upload*.

3. **Terapkan Firestore Rules & Indexes**:
   Deploy isi file [firestore.rules](./firestore.rules) dan [firestore.indexes.json](./firestore.indexes.json) melalui Firebase Console atau Firebase CLI (`firebase deploy --only firestore`).

4. **Menetapkan Akun Verifikator / Admin (Firebase Admin SDK)**:
   - Login terlebih dahulu di `/masuk` menggunakan akun petugas.
   - Jalankan perintah berikut untuk menjadikan akun tersebut sebagai `admin` (atau `verifikator`):
     ```bash
     npm run set-admin -- emailpetugas@bogor.go.id admin
     ```
   - Setelah berstatus `admin`, Anda dapat mengelola peran staf lain langsung melalui tab **Kelola Tim Verifikator** di halaman `/admin`.

5. **Jalankan Server Pengembangan**:
   ```bash
   npm run dev
   ```
