# CareConnect

Platform donasi dan relawan: pengguna mengajukan galang dana, admin meninjaunya, donatur mengirim donasi beserta bukti transfer, dan admin memverifikasi satu per satu sebelum dana dihitung.

[![CI](https://github.com/Shapiere/Care-Connect/actions/workflows/ci.yml/badge.svg)](https://github.com/Shapiere/Care-Connect/actions/workflows/ci.yml)

**Demo:** _(belum di-deploy — lihat [Deployment](#deployment))_


## Daftar isi

- [Akun demo](#akun-demo)
- [Fitur](#fitur)
- [Tech stack](#tech-stack)
- [Arsitektur](#arsitektur)
- [Keamanan](#keamanan)
- [Testing](#testing)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Referensi API](#referensi-api)
- [Deployment](#deployment)
- [Rencana selanjutnya](#rencana-selanjutnya)

## Akun demo

Tersedia setelah menjalankan `npm run seed` di folder `backend`.

| Peran | Email                 | Password   |
| ----- | --------------------- | ---------- |
| Admin | `admin@careconnect.id` | `admin123` |
| User  | `budi@example.com`     | `user1234` |
| User  | `siti@example.com`     | `user1234` |

Akun admin **hanya** dibuat lewat seed. Form registrasi publik tidak bisa membuat admin.

## Fitur

**Pengunjung (tanpa akun)**

- Menjelajah, mencari, dan memfilter galang dana berdasarkan kategori
- Melihat progres dana dan daftar donatur (nama tampilan saja, tanpa data kontak)
- Berdonasi sebagai tamu — cukup isi nama, email, dan WhatsApp untuk konfirmasi

**Pengguna terdaftar**

- Berdonasi dengan unggah bukti transfer, lalu memantau status verifikasinya
- Mengajukan galang dana sendiri dan mengelolanya di halaman **Galang Dana Saya**
- Memperbaiki pengajuan yang ditolak — otomatis kembali ke antrean review
- Mendaftar sebagai relawan pada kegiatan tertentu
- Notifikasi in-app untuk setiap perubahan status

**Admin**

- Meninjau pengajuan galang dana; penolakan wajib disertai alasan yang dikirim ke pengaju
- Memverifikasi donasi sambil melihat bukti transfer, dengan jejak audit siapa dan kapan
- Menyetujui atau menolak pendaftar relawan
- Dasbor statistik yang membedakan dana terverifikasi dan yang masih menunggu

## Tech stack

| Lapisan       | Teknologi                                                         |
| ------------- | ----------------------------------------------------------------- |
| Frontend      | React 18, Vite, React Router 6, CSS Modules                       |
| Backend       | Node.js 20, Express 4                                             |
| Database      | PostgreSQL + Prisma ORM (migrasi berversi)                        |
| Autentikasi   | JWT (HS256) + bcrypt (cost 12)                                    |
| Validasi      | Zod, dipasang sebagai middleware                                  |
| Keamanan      | Helmet, CORS allowlist, express-rate-limit, sharp (re-encode upload) |
| Testing       | Vitest + Supertest (102 test, tanpa perlu database)                |
| Kualitas kode | ESLint 9 (flat config) + Prettier, dijalankan di CI               |

Tidak ada UI library. Seluruh komponen dan style ditulis sendiri.

## Arsitektur

```
backend/
  index.js                 entry point: validasi env, listen, graceful shutdown
  prisma/
    schema.prisma          enum, index, relasi
    migrations/            riwayat migrasi berversi
    seed.js                data demo yang konsisten dengan aturan bisnis
  src/
    app.js                 perakitan Express (dipakai server & test)
    config/                env tervalidasi, Prisma client, konfigurasi upload
    middleware/            auth, role, validate, rate limit, error handler
    validators/            skema Zod per domain
    models/                akses data — satu-satunya lapisan yang menyentuh Prisma
    controllers/           HTTP: otorisasi, aturan bisnis, bentuk response
    routes/                pemasangan endpoint + middleware
    services/              penyimpanan file (verifikasi magic bytes)
  tests/                   102 test dengan Prisma client tiruan

frontend/
  src/
    lib/api.js             satu-satunya client HTTP; menangani 401 dan token
    lib/categories.js      enum kategori, sinkron dengan Prisma
    lib/format.js          format rupiah, tanggal, progres
    context/               AuthProvider
    hooks/                 useAuth, useModalBehavior (focus trap, Escape)
    components/            komponen yang dipakai lintas halaman
    pages/                 satu file per route
```

**Alur sebuah request**

```
route  →  rateLimit  →  auth  →  role  →  multer  →  validate(zod)  →  controller  →  model  →  Prisma
                                                                            ↓
                                                              errorHandler terpusat
```

Controller tidak memakai `try/catch`. Handler async dibungkus `asyncHandler`, dan seluruh error bermuara di satu error handler yang memetakan `AppError`, `ZodError`, error multer, dan kode error Prisma ke status HTTP yang tepat.

### Keputusan desain

**Nominal uang memakai `Decimal(15,2)`, bukan `Float`.** Rupiah tidak bisa direpresentasikan tepat sebagai biner floating point.

**`current_donation` tidak pernah di-increment.** Nilainya selalu dihitung ulang dari `SUM(amount) WHERE status = 'success'` di dalam transaksi yang sama saat status donasi berubah — jadi total tetap benar walau status diubah bolak-balik.

**Semua status memakai enum PostgreSQL.** Sebelumnya kolom bertipe `String` bebas dan nilainya divalidasi manual di beberapa tempat, yang sempat menghasilkan dua ejaan untuk arti yang sama.

**Kampanye yang sudah disetujui dikunci dari perubahan oleh pemiliknya.** Donatur menyumbang berdasarkan judul, target, dan cerita yang mereka baca; mengubahnya setelah dana masuk adalah bait-and-switch. Hanya admin yang bisa mengoreksi.

## Keamanan

Ringkasan kontrol yang berjalan di aplikasi ini.

### Autentikasi & otorisasi

- Password di-hash dengan bcrypt cost 12; kolom `password` tidak pernah masuk ke `SELECT` apa pun yang dikirim ke client.
- `role` **tidak pernah** dibaca dari request. Skema Zod pada endpoint registrasi membuang field tersebut, sehingga `POST /api/auth/register {"role":"admin"}` tetap menghasilkan user biasa.
- Setiap endpoint admin dilindungi `authMiddleware` + `roleMiddleware('admin')` di level router.
- Hanya ada **satu** jalur untuk mengubah status donasi (`PATCH /api/admin/donations/:id/status`) dan status relawan. Endpoint duplikat yang hanya meminta login biasa sudah dihapus.
- Kepemilikan project diperiksa di controller — pemilik boleh mengelola miliknya sendiri, orang lain 403.
- Login memakai hash pembanding untuk email yang tidak terdaftar, agar selisih waktu respons tidak bisa dipakai menebak email mana yang punya akun.
- Endpoint login dan register dibatasi 10 percobaan gagal per 15 menit per IP.

### Data pribadi

- Endpoint publik daftar donatur hanya mengembalikan nama tampilan, nominal, pesan, dan tanggal. Email, nomor WhatsApp, dan nama file bukti transfer tidak pernah ikut — pembatasan dilakukan lewat `select` eksplisit di lapisan model, bukan penyaringan setelah query.
- Daftar relawan publik hanya berisi nama, status, dan tanggal. Nomor telepon dan alasan pendaftaran hanya terlihat oleh admin.
- Bukti transfer memuat data perbankan, jadi berada di balik endpoint ber-autentikasi yang hanya melayani admin dan pemilik donasi.

### Upload file

- Ekstensi file ditentukan dari **magic bytes** isi file, bukan dari `originalname` atau `Content-Type` kiriman client. Mengunggah `evil.html` dengan header `image/png` akan ditolak, bukan tersimpan sebagai `.html`.
- **Isi file tidak pernah ditulis apa adanya.** Setelah magic bytes lolos, gambar di-decode lalu di-encode ulang lewat sharp. Magic bytes hanya membuktikan belasan byte pertama — sisa file masih bisa berisi apa saja. Dengan encode ulang, yang tersimpan tinggal piksel hasil decode:
  - Metadata EXIF lenyap, **termasuk koordinat GPS** yang menempel di foto dari ponsel. Tanpa ini, bukti transfer bisa membocorkan lokasi rumah donatur ke siapa pun yang berhak membukanya.
  - File polyglot — satu berkas yang sah sebagai gambar sekaligus sebagai HTML atau skrip — kehilangan muatan tumpangannya.
  - Orientasi EXIF diterapkan lebih dulu, jadi foto tidak berubah miring setelah metadatanya dibuang.
- Nama file digenerate sendiri sebagai UUID v4 dan divalidasi ulang dengan pola ketat sebelum dipakai menyusun path — menutup path traversal.
- File dilayani lewat route aplikasi, bukan `express.static`, dengan `X-Content-Type-Options: nosniff` dan `Content-Security-Policy: sandbox`.
- Batas ukuran 2MB, satu file per request.

### Konfigurasi & respons

- Aplikasi **menolak boot** bila `JWT_SECRET` tidak ada atau kurang dari 32 karakter. Tidak ada nilai default yang bisa ditebak dari source code.
- CORS memakai allowlist origin, bukan wildcard.
- Respons 500 tidak pernah memuat pesan error asli, nama tabel Prisma, atau stack trace. Detail hanya masuk log server.
- Semua input divalidasi dan di-coerce lewat Zod sebelum menyentuh controller.

## Testing

```bash
cd backend && npm test
```

102 test, berjalan dalam ~2 detik, **tanpa memerlukan database**. Prisma client di-mock, karena yang diuji adalah aturan otorisasi, validasi, dan bentuk response — bukan Prisma. Efeknya suite bisa jalan di mesin mana pun dan di CI tanpa service Postgres.

Cakupan yang disengaja:

| Berkas                 | Yang dikunci                                                                  |
| ---------------------- | ----------------------------------------------------------------------------- |
| `auth.test.js`         | Field `role` diabaikan; password tidak bocor; pesan login seragam              |
| `authorization.test.js` | Non-admin ditolak 403; verifikasi mencatat admin; total dana hanya dari success |
| `privacy.test.js`      | Endpoint publik tidak membocorkan kontak; error internal tidak bocor           |
| `fileStorage.test.js`  | Payload HTML ditolak; ekstensi dari magic bytes; path traversal ditolak        |
| `files.test.js`        | Bukti transfer hanya untuk admin & pemilik                                     |
| `donations.test.js`    | Project pending/lewat deadline ditolak; syarat donatur tamu                    |
| `projects.test.js`     | Project pending disembunyikan; kepemilikan; kampanye approved terkunci         |
| `volunteers.test.js`   | Duplikat jadi 409; validasi; kepemilikan notifikasi                            |

Migrasi Prisma diuji terpisah di CI pada PostgreSQL sungguhan, termasuk pemeriksaan drift antara riwayat migrasi dan `schema.prisma`.

### Pemeriksaan ujung-ke-ujung

```bash
npm run seed        # data harus dalam keadaan bersih
npm run test:e2e
```

`scripts/e2e-check.js` menembak API sungguhan di atas database sungguhan — 34 pemeriksaan yang menelusuri alur nyata: registrasi menolak `role: admin`, project pending disembunyikan dari publik, `current_donation` bertambah persis sebesar donasi yang diverifikasi, payload HTML ditolak saat upload, bukti transfer menolak akses orang lain, dan pemilik menerima notifikasi saat pengajuannya ditolak.

Test unit membuktikan logikanya benar; skrip ini membuktikan sistemnya benar-benar terpasang.

## Menjalankan secara lokal

**Prasyarat:** Node.js 20+, PostgreSQL 14+

```bash
git clone https://github.com/Shapiere/Care-Connect.git
cd careconnect
```

**Backend**

```bash
cd backend
npm install
cp .env.example .env
```

Isi `.env`:

```dotenv
DATABASE_URL="postgresql://postgres:password@localhost:5432/careconnect"
JWT_SECRET="<hasil dari: openssl rand -hex 32>"
CORS_ORIGINS=http://localhost:5173
```

```bash
npx prisma migrate deploy   # buat skema
npm run seed                # isi data demo
npm run dev                 # http://localhost:5000
```

**Frontend** (terminal terpisah)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

Di dev, `VITE_API_URL` dibiarkan **kosong**: request memakai path relatif dan diteruskan ke backend lewat proxy Vite (`vite.config.js`). Seluruh lalu lintas dev jadi satu origin, sehingga CORS tidak ikut campur saat mengembangkan — kebijakan CORS tetap diuji di tempat yang benar-benar penting, yaitu produksi.

Di produksi, `VITE_API_URL` diisi **origin API saja**, tanpa `/api` dan tanpa slash di akhir. Seluruh path disusun di `src/lib/api.js`.

**Perintah yang tersedia**

| Perintah              | Backend                        | Frontend                |
| --------------------- | ------------------------------ | ----------------------- |
| `npm run dev`         | nodemon                        | Vite dev server         |
| `npm run lint`        | ESLint                         | ESLint                  |
| `npm run format`      | Prettier                       | Prettier                |
| `npm test`            | Vitest (102 test, tanpa DB)    | —                       |
| `npm run test:e2e`    | 34 cek ke database sungguhan   | —                       |
| `npm run build`       | —                              | build produksi          |
| `npm run seed`        | isi ulang data demo            | —                       |
| `npm run db:migrate`  | `prisma migrate dev`           | —                       |
| `npm run db:studio`   | Prisma Studio                  | —                       |

## Referensi API

Base URL: `http://localhost:5000/api`. Semua response berbentuk `{ status, message, data }`.

Endpoint daftar menerima `?page=` dan `?limit=` (default 20, maksimum 100) dan menambahkan `meta: { total, page, limit, totalPages }`. Batas ini bukan hiasan: tanpa itu satu request bisa dipakai menarik seluruh tabel sekaligus.

**Publik**

| Method | Endpoint                             | Keterangan                                     |
| ------ | ------------------------------------ | ---------------------------------------------- |
| GET    | `/health`                            | Health check                                   |
| GET    | `/stats`                             | Statistik agregat untuk landing page           |
| POST   | `/auth/register`                     | Registrasi (field `role` diabaikan)            |
| POST   | `/auth/login`                        | Login, mengembalikan JWT                       |
| GET    | `/projects`                          | Daftar approved — `?search=&category=&page=`   |
| GET    | `/projects/:id`                      | Detail (pending hanya untuk pemilik/admin)     |
| GET    | `/donations/project?project_id=`     | Daftar donatur, tanpa data kontak              |
| GET    | `/volunteers?project_id=`            | Daftar relawan, tanpa nomor HP/alasan          |
| GET    | `/files/projects/:filename`          | Gambar project yang sudah approved             |

**Butuh login**

| Method | Endpoint                       | Keterangan                                    |
| ------ | ------------------------------ | --------------------------------------------- |
| GET    | `/auth/profile`                | Profil sendiri                                |
| GET    | `/projects/mine`               | Galang dana milik sendiri                     |
| POST   | `/projects`                    | Ajukan galang dana (multipart)                |
| PUT    | `/projects/:id`                | Ubah — pemilik atau admin                     |
| DELETE | `/projects/:id`                | Hapus — ditolak bila sudah ada donasi valid   |
| POST   | `/donations`                   | Kirim donasi (multipart, login opsional)      |
| GET    | `/donations`                   | Riwayat donasi sendiri                        |
| POST   | `/volunteers`                  | Daftar relawan                                |
| GET    | `/volunteers/me`               | Pendaftaran relawan sendiri                   |
| GET    | `/notifications`               | Daftar notifikasi + jumlah belum dibaca       |
| GET    | `/notifications/unread-count`  | Hanya jumlah — dipakai badge navbar           |
| PATCH  | `/notifications/:id/read`      | Tandai satu dibaca                            |
| PATCH  | `/notifications/read-all`      | Tandai semua dibaca                           |
| GET    | `/files/proofs/:filename`      | Bukti transfer — admin atau pemilik donasi    |

**Admin**

| Method | Endpoint                        | Keterangan                                  |
| ------ | ------------------------------- | ------------------------------------------- |
| GET    | `/admin/stats`                  | Statistik dasbor                            |
| GET    | `/admin/projects`               | Semua project — dipaginasi                  |
| PUT    | `/admin/projects/:id/status`    | Tinjau — `rejected` wajib beralasan         |
| DELETE | `/admin/projects/:id`           | Hapus project                               |
| GET    | `/admin/donations`              | Dipaginasi + filter `?status=`              |
| PATCH  | `/admin/donations/:id/status`   | Verifikasi + sinkronkan total dana          |
| GET    | `/admin/volunteers`             | Semua pendaftar relawan — dipaginasi        |
| PATCH  | `/admin/volunteers/:id/status`  | Terima / tolak relawan                      |

## Deployment

Belum di-deploy. Rencana: Neon (PostgreSQL) + Railway atau Render (API) + Vercel (frontend).

Satu hal yang harus diselesaikan lebih dulu: **penyimpanan file**. Railway dan Render memakai disk ephemeral, jadi folder `uploads/` akan hilang setiap redeploy. `src/services/fileStorage.js` sengaja dibuat sebagai satu titik ubah untuk pindah ke object storage (Cloudinary atau Supabase Storage).

Variabel environment yang wajib di produksi: `DATABASE_URL`, `JWT_SECRET` (≥32 karakter), `CORS_ORIGINS` (domain frontend), `NODE_ENV=production`.

## Rencana selanjutnya

- [ ] Deploy dan sambungkan tautan demo
- [ ] Pindahkan upload ke object storage
- [ ] Integrasi payment gateway (Midtrans Snap sandbox) dengan verifikasi signature dan penanganan webhook yang idempoten, menggantikan verifikasi bukti transfer manual
- [ ] Verifikasi email dan reset password
- [ ] Ganti fetch-di-useEffect dengan TanStack Query (caching, retry, dedup request)
- [ ] Paginasi pada tabel admin
- [ ] Notifikasi real-time lewat SSE

## Catatan

Proyek pembelajaran. Seluruh galang dana, donasi, dan data yang ditampilkan bersifat demo — bukan penggalangan dana sungguhan.
