# Laporan Security Audit & Rencana Mitigasi — Ekosistem Web Al-Fatich

> **Ruang Lingkup:**
> 1. **Full Source Security Audit** pada repositori `Web Profile Al-Fatich` (`backend/` shared API + `frontend/` Web Profile Next.js).
> 2. **Cross-Validation** terhadap 16 temuan `needs_validation` dari audit frontend `psmb-alfatich` (`REPORT.md` & `NEEDS-VALIDATION.md`) menggunakan kode sumber *shared backend* yang sebenarnya.
> 3. **Roadmap & Checklist Mitigasi** terprioritas (P0 → P1 → P2) untuk seluruh komponen (`backend/`, `frontend/`, `psmb-alfatich`, dan Docker/Infrastruktur).

---

## Ringkasan Eksekutif

Repositori `Web Profile Al-Fatich` memuat **shared backend Express/MySQL** yang melayani baik **Web Profile Al-Fatich** maupun **Portal PSMB (`psmb-alfatich`)**. Audit kode sumber menemukan:

- **3 temuan Critical** dan **7 temuan High** pada codebase `Web Profile Al-Fatich` (`backend/` & `frontend/`), termasuk kredensial default Superadmin/Admin yang ter-hardcode di bundle klien, pembuatan OTP tanpa verifikasi password pada `/api/auth/resend-otp`, upload SVG/ekstensi bebas di `/api/upload`, JWT stateless 7 hari tanpa cek DB/revokasi, CSV formula injection pada ekspor PSMB, eksposur draft/data non-aktif tanpa autentikasi, serta celah lookup PII & overwrite berkas terverifikasi pada PSMB.
- Dari **16 lead `needs_validation`** pada laporan audit frontend `psmb-alfatich`, sebagian besar hambatan visibilitas backend kini **terjawab langsung dari kode sumber backend**: beberapa temuan **terkonfirmasi nyata di backend** (Lead #2, #3, #4, #6, #7, #8, #9 via bypass `/api/upload`, #10, #11, #12), sementara sebagian lain **termitigasi parsial oleh backend namun tetap memerlukan pengerasan pertahanan berlapis** (Lead #1, #5).

---

## Bagian 1: Hasil Security Audit Codebase `Web Profile Al-Fatich`

### 🔴 Critical

#### [AUDIT-01] Kredensial Super Admin & Admin Ter-hardcode di Bundle Frontend + Tombol Login 1-Klik
- **Komponen:** Web Profile Frontend & DB Seed
- **Lokasi:**
  - `frontend/app/admin/login/page.tsx:61-70` (`handleQuickFill`)
  - `frontend/app/admin/login/page.tsx:107-120` (mode *"Simulasi Offline"*)
  - `frontend/app/admin/login/page.tsx:289-311` (tombol *"Opsi Akun Default (1-Klik)"*)
  - `backend/src/db/migrations/003_admin_auth.sql:25-44` & `015_psmb_v2_cms.sql:13-22`
- **Akar Masalah:** Email dan password default (`@Alfatich1989.`) untuk akun `pondokputraaf@gmail.com` (`superadmin`) dan `admin@alfatich.ponpes.id` (`admin`) tertanam plaintext di kode klien tanpa guard `NODE_ENV`, dan cocok dengan hash seed database (termasuk `psmb@alfatich.ponpes.id`).
- **Dampak:** Siapa pun yang mengakses `/admin/login` atau memeriksa JavaScript bundle produksi langsung mendapatkan kredensial default akun berhak istimewa.
- **Mitigasi:** Hapus total `handleQuickFill`, tombol *"Opsi Akun Default (1-Klik)"*, dan blok *"Simulasi Offline"* dari `frontend/app/admin/login/page.tsx`. Segera rotasi password seluruh akun admin/superadmin/admin_psmb di database produksi.

#### [AUDIT-02] `POST /api/auth/resend-otp` Memicu Pembuatan OTP Tanpa Password & Tanpa Batas Gagal per Akun
- **Komponen:** Shared Backend Auth
- **Lokasi:** `backend/src/controllers/auth.ts:152-226`, `backend/src/middleware/rateLimit.ts:30-42`
- **Akar Masalah:**
  - `resendOtp` hanya membutuhkan `{ email }` dan langsung memanggil `issueOtp(user)` tanpa memeriksa apakah user sebelumnya telah lulus verifikasi password atau memiliki challenge OTP aktif.
  - Jika `NODE_ENV` tidak diset persis `'production'` (`.env.example:16` default `development`) dan SMTP belum dikonfigurasi, `resendOtp` langsung mengembalikan `devOtp` dalam JSON.
  - `verifyOtp` tidak memiliki penghitung kegagalan/invalidasi OTP per akun setelah N kali gagal (hanya mengandalkan rate limiter berbasis IP dengan `skipSuccessfulRequests: true`).
- **Dampak:**
  - Pada environment non-production / salah konfigurasi `NODE_ENV` tanpa SMTP: **pengambilalihan akun Superadmin tanpa password**.
  - Pada produksi dengan SMTP aktif: penyerang anonim dapat memicu pembuatan OTP pada akun mana pun, melakukan DoS terhadap proses login admin sah (menimpa OTP aktif), serta memperbesar permukaan brute-force OTP.
- **Mitigasi:**
  - Terbitkan `otpChallengeToken` bertanda tangan (masa berlaku 10 menit, terikat ke `user.id`) hanya setelah verifikasi password di `login` berhasil; wajibkan `resendOtp` dan `verifyOtp` memverifikasi token tersebut.
  - Tambahkan counter kegagalan OTP per user/challenge (batalkan OTP setelah 5 kali salah).
  - Ganti kondisi `EXPOSE_DEV_OTP` agar hanya aktif jika `NODE_ENV === 'development' && process.env.ALLOW_DEV_OTP === 'true'` (fail-closed).

#### [AUDIT-03] Upload File Publik `/api/upload` Mengizinkan SVG & Ekstensi Asli Klien Tanpa Cek Magic Bytes
- **Komponen:** Shared Backend File Upload
- **Lokasi:**
  - `backend/src/routes/upload.ts:22-53, 64`
  - `backend/src/index.ts:77` (`express.static('/uploads')`)
  - `backend/src/lib/psmbStorage.ts:17-49` & `backend/src/controllers/psmbCms.ts:60-93`
- **Akar Masalah:**
  - `POST /api/upload` secara eksplisit mengizinkan `image/svg+xml`, hanya mengecek header `file.mimetype` yang dikontrol klien, serta menyimpan file memakai `path.extname(file.originalname)` apa adanya (file `.html` dengan `Content-Type: image/jpeg` tersimpan sebagai `.html` di `/uploads`).
  - Route `/api/upload` menggunakan `requireAnyAdmin`, sehingga `admin_psmb` juga dapat mengunggah konten aktif ke folder publik `/uploads/`.
  - `psmbPrivateUpload` (`psmbStorage.ts`) dan `cmsUpload` (`psmbCms.ts`) sudah memetakan ekstensi dari allowlist MIME (menolak SVG/HTML berdasarkan MIME), namun **tetap tidak memeriksa magic bytes** file sehingga polyglot/PDF berisi skrip tetap lolos.
- **Dampak:** Stored XSS / penyajian konten aktif (`text/html`, `image/svg+xml`) melalui `/uploads/`, potensi eskalasi hak akses antar-admin (`admin_psmb`/`admin` → `superadmin`), serta risiko polyglot pada berkas privat PSMB.
- **Mitigasi:**
  - Batasi `POST /api/upload` hanya ke `requireAdmin` (keluarkan `admin_psmb`).
  - Hapus `image/svg+xml` dari `allowedMimes` dan **jangan pernah** menggunakan `file.originalname` untuk menentukan ekstensi file tersimpan.
  - Terapkan **validasi magic bytes** (mis. via `file-type` atau pengecekan header biner JPEG/PNG/WebP/PDF) pada seluruh handler upload (`upload.ts`, `psmbStorage.ts`, `psmbCms.ts`).
  - Pada `servePrivatePsmbFile` (`controllers/psmb.ts:748-751`), tambahkan header `Content-Security-Policy: sandbox` dan sanitasi ketat `originalName` pada `Content-Disposition`.

---

### 🟠 High

#### [AUDIT-04] JWT Stateless Berlaku 7 Hari Tanpa Verifikasi Status/Role DB & Tanpa Revokasi Server-Side
- **Komponen:** Shared Backend Auth Middleware
- **Lokasi:** `backend/src/middleware/auth.ts:18-30`, `backend/src/lib/authUtils.ts:18, 98-132`, `backend/src/controllers/psmb.ts:694-695`
- **Akar Masalah:** `requireAuth` hanya memverifikasi signature HMAC dan `exp` (7 hari) tanpa memeriksa tabel `users` (`aktif`, `role`, maupun versi token). Tidak ada endpoint `/api/auth/logout` atau mekanisme revokasi.
- **Dampak:** Akun yang dinonaktifkan, dihapus, diturunkan rolenya, atau sudah logout tetap dapat menggunakan token lama hingga 7 hari penuh.
- **Mitigasi:** Tambahkan kolom `token_version` di tabel `users`, sertakan dalam JWT, dan verifikasi `aktif = TRUE`, `role`, serta `token_version` pada `requireAuth` (serta `servePrivatePsmbFile`). Tambahkan endpoint `POST /api/auth/logout` yang menaikkan `token_version`, naikkan juga saat `updateUser` mengubah password/role/status aktif, dan perpendek masa berlaku access token (atau gunakan HttpOnly Secure cookie + refresh token terrotasi).

#### [AUDIT-05] Eksposur Data Draft & Item Non-Aktif Tanpa Autentikasi (`?published=all`, `?admin=true`)
- **Komponen:** Shared Backend Public Routes
- **Lokasi:**
  - `backend/src/routes/artikel.ts:25-33, 54-79`
  - `backend/src/routes/lembaga.ts:10-21`
  - `backend/src/routes/pendiri.ts:10-26`
- **Akar Masalah:** Parameter query `?published=all`, `?published=false`, dan `?admin=true` dipercaya langsung tanpa memeriksa apakah pemanggil adalah admin terautentikasi. `GET /api/artikel/:slug` juga mengembalikan artikel yang belum dipublikasikan (`published = FALSE`).
- **Dampak:** Pengunjung anonim dapat membaca seluruh draft artikel internal serta data lembaga/pendiri yang disembunyikan/non-aktif.
- **Mitigasi:** Paksa filter `published = TRUE` / `aktif = TRUE` untuk semua permintaan publik; hanya hormati flag admin jika request menyertakan token `requireAdmin` yang valid (atau pisahkan ke endpoint `/admin/*` khusus).

#### [AUDIT-06] CSV Formula Injection pada Backend Export (`GET /api/psmb/admin/export`) & Kebocoran `kode_akses`
- **Komponen:** Shared Backend PSMB Export
- **Lokasi:** `backend/src/controllers/psmb.ts:908, 1381-1450`
- **Akar Masalah:**
  - `exportPsmbRegistrations` menghasilkan file **CSV (`text/csv; charset=utf-8` dengan UTF-8 BOM `\uFEFF`)** di mana `csvCell` hanya menggandakan tanda kutip (`"`) tanpa menetralkan awalan formula (`=`, `+`, `-`, `@`, `\t`, `\r`).
  - `SELECT r.*` pada `listPSMB` dan `exportPsmbRegistrations?format=json` ikut mengembalikan kolom sensitif `kode_akses`.
- **Dampak:** Input pendaftar publik yang diawali karakter formula akan dieksekusi oleh Microsoft Excel / LibreOffice Calc saat admin membuka hasil ekspor. Selain itu, daftar/ekspor JSON membocorkan token kemampuan pendaftar (`kode_akses`).
- **Mitigasi:** Di `csvCell()`, tambahkan prefix tanda kutip tunggal (`'`) pada nilai string yang diawali `[=+\-@\t\r]` (termasuk setelah spasi awal), atau migrasi ekspor backend ke `.xlsx` menggunakan `exceljs` dengan format sel teks `'@'`. Ganti `SELECT r.*` menjadi proyeksi kolom eksplisit tanpa `kode_akses`.

#### [AUDIT-07] PSMB Status Lookup: Korelasi NIK-DOB, Nomor Pendaftaran Berurutan, Kebocoran PII + `kode_akses`, dan NIK Oracle
- **Komponen:** Shared Backend PSMB Public Endpoints
- **Lokasi:**
  - `backend/src/controllers/psmb.ts:347-361` (`createPSMB` 409 NIK oracle)
  - `backend/src/controllers/psmb.ts:444-485` (`checkPsmbStatus`)
  - `backend/src/lib/psmbStorage.ts:93-100` (`formatRegistrationNumber`)
- **Akar Masalah:**
  - `no_pendaftaran` dibuat berurutan (`PSMB-2627-0001`, dst.).
  - Digit ke-7 s.d. ke-12 NIK Indonesia secara deterministik menyimpan tanggal lahir (`DDMMYY`, +40 untuk perempuan), sehingga verifikasi `NIK + tanggal_lahir` pada `POST /api/psmb/public/status` runtuh menjadi 1 faktor dan langsung mengembalikan **seluruh PII pendaftar/orang tua + `kode_akses`** (yang memiliki izin tulis dokumen & pembayaran).
  - Rate limit hanya `40 req / 15 menit` berbasis IP tanpa lockout per-identifier atau CAPTCHA.
  - `POST /api/psmb/public/register` mengembalikan nomor pendaftaran milik pendaftar lain pada pesan error HTTP 409 jika NIK sudah terdaftar.
- **Dampak:** Pengungkapan PII penuh pendaftar (NIK, NISN, alamat, kontak, data bantuan sosial) serta pembajakan kapabilitas unggah berkas/pembayaran (`kode_akses`) hanya bermodalkan NIK atau enumerasi `no_pendaftaran`.
- **Mitigasi:**
  - Pisahkan `POST /api/psmb/public/status`: lookup berbasis `no_pendaftaran + tanggal_lahir` hanya mengembalikan **ringkasan status tersamar** (tanpa NIK, alamat, data ortu, maupun `kode_akses`).
  - Wajibkan `no_pendaftaran + kode_akses` (tingkatkan entropi `kode_akses` ke minimal 10–12 karakter) untuk melihat detail penuh, mencetak formulir, mengunduh file privat, atau mengunggah berkas/pembayaran.
  - Hapus lookup `NIK + tanggal_lahir` dan hapus `no_pendaftaran` dari pesan error 409 duplikasi NIK.
  - Tambahkan CAPTCHA (Cloudflare Turnstile / hCaptcha) + lockout progresif per-identifier pada `/public/status`.

#### [AUDIT-08] Overwrite Berkas Terverifikasi (`valid`/`formulir`) & Kurangnya Lock Status Pembayaran `menunggu_verifikasi`
- **Komponen:** Shared Backend PSMB Public Upload
- **Lokasi:** `backend/src/controllers/psmb.ts:488-563, 592-606`
- **Akar Masalah:**
  - `uploadPublicDocument` tidak mengecek apakah dokumen sudah berstatus `valid` atau bertipe `formulir`; permintaan publik langsung menimpa baris DB (mereset ke `terunggah`) dan menghapus file terverifikasi di disk (`line 524`).
  - `submitPublicPayment` sudah menolak perubahan saat `status_pembayaran === 'lunas'`, namun belum menolak saat `menunggu_verifikasi` dan meloloskan `nominal_transfer = 0` atau input tidak valid (diubah diam-diam menjadi `null`).
- **Dampak:** Integritas dokumen yang telah diverifikasi panitia dapat dirusak/diganti ulang oleh pendaftar; data pembayaran yang sedang diverifikasi dapat diubah di tengah proses.
- **Mitigasi:** Tolak dengan HTTP `409` jika `docType === 'formulir'` atau `existing.status_digital === 'valid'` pada `uploadPublicDocument`, serta jika `status_pembayaran` adalah `'lunas'` atau `'menunggu_verifikasi'` pada `submitPublicPayment`. Wajibkan `nominal_transfer > 0` untuk metode `'transfer'` (tolak dengan `400`).

#### [AUDIT-09] Injeksi Skema URL (`javascript:`/`data:`) & Iframe Tidak Tervalidasi pada Web Profile
- **Komponen:** Shared Backend + Web Profile Frontend
- **Lokasi:**
  - `frontend/lib/api.ts:33-43` (`getMediaUrl`)
  - `frontend/app/(public)/kontak/page.tsx:460-466` & `frontend/app/admin/profil/page.tsx:1438-1439` (`<iframe src={google_maps_embed}>`)
  - `frontend/components/ui/MaklumatModal.tsx:230-315`, `frontend/app/(public)/profil/sejarah/page.tsx:113`, `frontend/app/admin/bahtsu-masail/page.tsx:256`
  - `backend/src/routes/profil.ts:23-40`, `backend/src/controllers/psmbCms.ts:364-395`, `backend/src/controllers/galeri.ts:55-61`, `backend/src/controllers/maklumat.ts:52-121`
- **Akar Masalah:**
  - `getMediaUrl()` di frontend mengizinkan `data:` dan mengembalikan skema lain apa adanya (termasuk `javascript:`).
  - Backend menyimpan URL bebas di `profil`, `psmbCms`, `maklumat`, `agenda`, `bahtsu`, `artikel`, dan `pendiri` tanpa validasi skema/host (`galeri.ts` juga meloloskan `//evil.com` lewat `val.startsWith('/')`).
  - `google_maps_embed` dirender langsung ke `<iframe src>` tanpa `sandbox` atau allowlist host Google Maps (termasuk di halaman `/admin/profil`).
- **Dampak:** Kompromi akun `admin` konten dapat menyuntikkan link `javascript:` atau iframe berbahaya ke halaman publik maupun halaman admin (`superadmin`), berisiko pencurian JWT `localStorage`.
- **Mitigasi:** Terapkan validator URL ketat di backend dan frontend (`https://`, `http://`, atau path relatif `/uploads/` & `/images/` tanpa `//`; tolak `javascript:` dan `data:`). Untuk `google_maps_embed`, wajibkan host `www.google.com` / `maps.google.com` dengan path `/maps`.

#### [AUDIT-10] Celah Isolasi Role Antar-Endpoint Backend
- **Komponen:** Shared Backend Routing & RBAC
- **Lokasi:**
  - `backend/src/routes/adminStats.ts:7` (`requireAuth` — terbuka untuk `admin_psmb`)
  - `backend/src/routes/psmb.ts:72` (`DELETE /admin/periods/:id` memakai `requirePsmbAdmin`, bukan `requireSuperAdmin`)
  - `backend/src/routes/upload.ts:64` (`requireAnyAdmin` — mengizinkan `admin_psmb` mengunggah ke `/uploads/`)
- **Mitigasi:** Ubah `adminStats.ts` menjadi `...requireAdmin`, `DELETE /admin/periods/:id` menjadi `...requireSuperAdmin`, dan `POST /api/upload` menjadi `...requireAdmin`.

---

### 🟡 Medium & Low

#### [AUDIT-11] Header Keamanan Next.js Kosong & `images.remotePatterns` Terbuka Luas
- **Lokasi:** `frontend/next.config.mjs:1-11`
- **Masalah:** Tidak ada `headers()` (CSP, `X-Frame-Options`, `Referrer-Policy`, `X-Content-Type-Options`, `Permissions-Policy`), `poweredByHeader` masih aktif, dan `images.remotePatterns` mengizinkan `hostname: '**'` pada HTTPS (permukaan penyalahgunaan `/_next/image`).
- **Mitigasi:** Tambahkan `poweredByHeader: false`, konfigurasi `headers()` keamanan, dan batasi `remotePatterns` hanya ke domain backend/CDN resmi Al-Fatich.

#### [AUDIT-12] Client-Side Session Hygiene pada Web Profile Admin
- **Lokasi:** `frontend/lib/auth.ts:15-61`, `frontend/app/admin/layout.tsx:102-125`, `frontend/lib/api.ts:20-26`, `frontend/app/admin/users/page.tsx:35-56`
- **Masalah:** JWT disimpan di `localStorage`; `AdminLayout` tidak memanggil `GET /api/auth/me` saat mount; tidak ada Axios response interceptor untuk clear session pada `401`/`403`; `isSuperAdmin()` meng-hardcode email `pondokputraaf@gmail.com`; `admin/users/page.tsx` memuat `FALLBACK_USERS` dan menelan error API (`catch {}`).
- **Mitigasi:** Panggil `getMe()` pada mount `AdminLayout`, tambahkan response interceptor `401`/`403`, hapus hardcode email di `isSuperAdmin()`, dan hapus `FALLBACK_USERS` + error swallowing di `users/page.tsx`.

#### [AUDIT-13] Validasi Input & Business Logic Backend yang Longgar
- **Lokasi:**
  - `backend/src/controllers/psmb.ts:343-344` (`createPSMB` tidak mengecek apakah gelombang aktif sedang dibuka/kuota & menerima `period_id` dari klien)
  - `backend/src/controllers/psmb.ts:698-699, 749` (`servePrivatePsmbFile` masih menerima `?no=&code=` di query string; `Content-Disposition` belum menyaring karakter kontrol)
  - `backend/src/controllers/maklumat.ts:35-124` & `backend/src/routes/artikel.ts:11-130` (`LIMIT` tanpa batas atas, missing `parseId()`, dan `WHERE a.slug = ? OR a.id = ?` rawan type coercion MySQL)
- **Mitigasi:** Validasi status buka gelombang & tolak `period_id` arbitrer pada pendaftaran publik; hapus fallback query param di `servePrivatePsmbFile` setelah frontend beralih penuh ke header `X-Psmb-No`/`X-Psmb-Code`; clamp seluruh `limit`, pakai `parseId()`, dan pisahkan query slug vs ID.

#### [AUDIT-14] Konfigurasi Infra, Docker, Logging & Dependensi Backend
- **Lokasi:**
  - `backend/Dockerfile:1-31` (berjalan sebagai `root`, tag `oven/bun:1` mengambang, `bun install` tanpa `--frozen-lockfile`)
  - `backend/docker-compose.yml:25-39, 71-72` (`adminer` aktif default tanpa profile `dev`; volume `private_uploads` tidak terpasang)
  - `backend/src/index.ts:43, 56-62` (`morgan('dev')` mencetak query string di produksi; `localhost` tetap ada di CORS `allowedOrigins` di produksi)
  - `backend/src/middleware/errorHandler.ts:15-23` (mengembalikan `err.message` mentah pada HTTP 500 di produksi)
  - `backend/src/db/connection.ts:6` (fallback password DB `'alfatich123'`)
  - `backend/src/lib/mailer.ts:81` (interpolasi `${nama}` ke HTML email tanpa escaping)
  - `backend/package.json:24` (`multer@^1.4.5-lts.1`)
- **Mitigasi:** Tambahkan non-root `USER bun`, pin digest image, gunakan lockfile beku (`--frozen-lockfile` / `npm ci`), mount volume `private_uploads`, pindahkan `adminer` ke `profiles: ["dev"]`, hapus `localhost` dari CORS saat `production`, gunakan format log tanpa query string di produksi, samarkan pesan error 500 di produksi, hapus fallback password DB di produksi, escape HTML di `mailer.ts`, dan upgrade `multer` ke v2.x.

---

## Bagian 2: Cross-Validation 16 Lead dari `REPORT.md` & `NEEDS-VALIDATION.md` (`psmb-alfatich`)

Tabel berikut merangkum hasil validasi silang seluruh 16 lead frontend `psmb-alfatich` terhadap implementasi nyata di `backend/`:

| # | Lead (`psmb-alfatich`) | Status Validasi | Fakta Aktual di Backend (`backend/`) | Prioritas |
|---|---|---|---|---|
| **1** | Same-Origin `blob:` URL & Unsandboxed Iframe XSS (`DocumentChecklist`, `PaymentVerificationCard`) | **Termitigasi Parsial (Tetap Berisiko)** | `psmbStorage.ts:17-44` membatasi `file.mimetype` ke JPG/PNG/WEBP/PDF + `helmet()` mengirim `nosniff`, sehingga MIME SVG/HTML ditolak. **Namun** tidak ada cek magic-byte dan file disajikan `inline` tanpa `CSP: sandbox` (risiko PDF/polyglot tetap ada). | **P0** |
| **2** | Unvalidated `adminId` -> CSPT pada GET Admin (`/cetak/[no]`) | **Confirmed (Medium)** | `GET /admin/registrations/:id` memakai `parseId()`, tetapi traversal `../export` atau `../stats` tetap bisa memicu endpoint GET berat. Tidak ditemukan state-changing GET di seluruh backend. | **P1** |
| **3** | Public Status Lookup Bocor Full PII & `kode_akses` via NIK+DOB / Sequential Reg No | **Confirmed (Critical/High)** | `no_pendaftaran` berurutan (`psmbStorage.ts:99`), `/public/status` mengembalikan `SELECT r.*` termasuk `kode_akses` (`psmb.ts:465-484`), tanpa CAPTCHA/lockout, plus 409 NIK oracle di `createPSMB`. | **P0** |
| **4** | `kode_akses` di URL Query Tanpa `Referrer-Policy` | **Confirmed (Medium-High)** | Backend **sudah mendukung header `X-Psmb-No` & `X-Psmb-Code`** (`index.ts:69`, `psmb.ts:698-699`), tetapi masih mengizinkan fallback query `?no=&code=` yang tercatat oleh `morgan('dev')`. | **P1** |
| **5** | `devOtp` & Single-Factor `!res.requireOtp` di UI Produksi | **Termitigasi di `login` Prod; Critical di `resend-otp` / Salah Env** | `login` di backend selalu mengirim `requireOtp: true` dan fail-closed (502) bila `NODE_ENV==='production'` & SMTP kosong. Namun jika `NODE_ENV` salah/kosong, `login` & `resend-otp` (tanpa password) membocorkan `devOtp`. | **P0** |
| **6** | Client-Only Admin RBAC, Asimetri Hapus Gelombang, Sesi 403 Stale | **Confirmed Sebagian (High)** | Isolasi `admin` vs `admin_psmb` berjalan di backend (`requirePsmbAdmin`), tetapi: (a) `DELETE /admin/periods/:id` memakai `requirePsmbAdmin` bukan `requireSuperAdmin`, (b) `requireAuth` tidak mengecek DB, (c) `listPSMB` & `export?format=json` membocorkan `kode_akses`. | **P1** |
| **7** | Client-Only Admin Logout Tanpa Revokasi Server | **Confirmed (High)** | JWT berlaku **7 hari** (`authUtils.ts:18`) tanpa `/logout`, blocklist, atau `token_version`. | **P1** |
| **8** | Unsandboxed `<iframe>` & Unrestricted URL untuk Brosur/Pamflet CMS | **Confirmed (Medium-High)** | `PUT /api/psmb/admin/cms` (`psmbCms.ts:364-395`) tidak memvalidasi origin/skema URL dan `admin_psmb` bisa menyematkan URL eksternal atau file dari `/api/upload`. | **P1** |
| **9** | Upload Media CMS Tanpa Validasi & Link Preview Antar-Admin | **Confirmed (High via Bypass `/api/upload`)** | `/admin/cms/upload` sudah membatasi MIME JPG/PNG/WEBP/PDF (tanpa cek magic-byte), **tetapi** `admin_psmb` juga dapat mengakses `POST /api/upload` (`routes/upload.ts:40-64`) yang mengizinkan **SVG & ekstensi `.html`**. | **P0** |
| **10** | Overwrite Berkas/Pembayaran Terverifikasi & Bypass `paymentUploadSchema` | **Confirmed (High pada Dokumen; Medium pada Pembayaran)** | `uploadPublicDocument` tidak mengunci dokumen `valid`/`formulir`. `submitPublicPayment` sudah mengunci `lunas`, namun belum mengunci `menunggu_verifikasi` dan meloloskan `nominal_transfer = 0`. | **P1** |
| **11** | Tidak Ada CSP & Header Anti-Clickjacking (`X-Frame-Options` / `frame-ancestors`) | **Confirmed (Medium)** | `helmet()` backend hanya melindungi respons API; halaman HTML Next.js pada kedua frontend belum mengatur `headers()`. | **P2** |
| **12** | Formula Injection pada Export Spreadsheet | **Confirmed (High)** | Backend `GET /api/psmb/admin/export` (`psmb.ts:1419-1450`) mengekspor **CSV (`text/csv` + BOM)** tanpa sanitasi karakter awalan formula (`=`, `+`, `-`, `@`, `\t`, `\r`). | **P0** |
| **13** | PII Pendaftar & Ortu Tersimpan Permanen di `localStorage` (`psmb_alfatich_draft_v2`) | **Frontend / Operasional (Medium)** | Berisiko kebocoran lintas-pengguna pada komputer bersama (sekretariat, lab sekolah, warnet). | **P1** |
| **14** | `sessionStorage` Receipt (`psmb_receipt_*`) Tidak Dihapus & Bypass Gate DOB | **Frontend / Operasional (Medium)** | Diperparah oleh Lead #3 (backend mengembalikan `kode_akses` ke client). | **P1** |
| **15** | Tidak Ada `.dockerignore` di Repo `psmb-alfatich` | **Repo `psmb-alfatich` (Medium)** | `backend/.dockerignore` sudah ada; repo `psmb-alfatich` perlu ditambahkan `.dockerignore`. | **P2** |
| **16** | `Dockerfile` Bypass Lockfile (`\|\| pnpm install`) & Floating `pnpm@latest` | **Kedua Repo (Medium)** | Perlu perbaikan baik di `psmb-alfatich/Dockerfile` maupun `backend/Dockerfile`. | **P2** |

---

## Bagian 3: Checklist Mitigasi Terprioritas

### 🚨 P0 — Mendesak (Eksekusi Segera)

#### Shared Backend (`backend/`)
- [x] **Auth OTP (`src/controllers/auth.ts`):** Ikat `resendOtp` & `verifyOtp` ke `otpChallengeToken` bertanda tangan yang hanya diterbitkan setelah `login` sukses (serta validasi sesi OTP aktif); tambahkan batas 5x gagal per OTP (`016_security_hardening.sql`); ubah `EXPOSE_DEV_OTP` menjadi opt-in eksplisit (`NODE_ENV === 'development' && ALLOW_DEV_OTP === 'true'`).
- [ ] **Rotasi Kredensial Produksi *(Operasional)*:** Ubah seluruh password akun seed (`pondokputraaf@gmail.com`, `admin@alfatich.ponpes.id`, `psmb@alfatich.ponpes.id`) di database produksi & jalankan migrasi `016_security_hardening.sql`.
- [x] **Upload & File Serving (`src/routes/upload.ts`, `src/lib/psmbStorage.ts`, `src/lib/fileMagic.ts`, `src/controllers/psmbCms.ts`, `src/controllers/psmb.ts`):**
  - [x] Ubah `POST /api/upload` dari `requireAnyAdmin` menjadi `requireAdmin`.
  - [x] Hapus `image/svg+xml` dari `routes/upload.ts` dan hentikan pemakaian `path.extname(file.originalname)`.
  - [x] Tambahkan validasi **magic bytes** (`src/lib/fileMagic.ts`) pada semua handler upload (`upload.ts`, `psmbStorage.ts`, `psmbCms.ts`).
  - [x] Tambahkan `Content-Security-Policy: sandbox`, `X-Content-Type-Options: nosniff`, dan sanitasi `originalName` pada `servePrivatePsmbFile`.
- [x] **PSMB Status Lookup (`src/controllers/psmb.ts`):**
  - [x] Hapus `kode_akses` dan PII sensitif dari hasil lookup `no_pendaftaran + tanggal_lahir` (kembalikan ringkasan status tersamar saja).
  - [x] Hapus opsi lookup `NIK + tanggal_lahir` dan hapus `no_pendaftaran` dari pesan error 409 duplikasi NIK.
  - [x] Naikkan panjang `kode_akses` ke 10 karakter (`~50-bit`), tambahkan lockout gagal per-identifier (5x/15m), dan wajibkan `kode_akses` untuk detail penuh. *(Opsional tambahan: integrasi Cloudflare Turnstile / hCaptcha di edge/API)*.
- [x] **CSV Export (`src/controllers/psmb.ts`):** Netralkan awalan formula (`=`, `+`, `-`, `@`, `\t`, `\r`) di `csvCell()`, dan hapus `kode_akses` dari `listPSMB` & `export?format=json`.

#### Web Profile Frontend (`frontend/`)
- [x] **Hapus Kredensial Hardcoded:** Hapus `handleQuickFill`, tombol *"Opsi Akun Default (1-Klik)"*, dan blok *"Simulasi Offline"* di `frontend/app/admin/login/page.tsx`, serta `FALLBACK_USERS` di `frontend/app/admin/users/page.tsx`.

---

### 🔧 P1 — Penguatan Autentikasi, RBAC & Integritas Data

#### Shared Backend (`backend/`)
- [x] **Live DB Auth & Logout (`src/middleware/auth.ts`, `src/lib/authUtils.ts`, `src/routes/auth.ts`, `src/controllers/users.ts`):**
  - [x] Tambahkan kolom `token_version` di `users` (`016_security_hardening.sql`) + validasi live `aktif`, `role`, `token_version` di `requireAuth` dan `servePrivatePsmbFile`.
  - [x] Tambahkan endpoint `POST /api/auth/logout` dan naikkan `token_version` saat logout atau perubahan role/password/status akun.
  - [x] Perpendek TTL access token default dari 7 hari ke 24 jam (`JWT_TTL_SECONDS`). *(Opsional jangka panjang: migrasi penuh ke HttpOnly Secure cookie + refresh token).*
- [x] **State-Machine Lock PSMB (`src/controllers/psmb.ts`):**
  - [x] Tolak HTTP `409` saat overwrite dokumen `valid` / `formulir` dan saat mengubah pembayaran `lunas` / `menunggu_verifikasi`.
  - [x] Wajibkan `nominal_transfer > 0` untuk metode transfer dan validasi periode pendaftaran sedang buka (`is_active` + rentang tanggal) di `createPSMB`.
- [x] **Tutup Endpoint Bocor & Rapikan RBAC:**
  - [x] Lindungi `published=all`/`false` & draft di `routes/artikel.ts`, serta `?admin=true` di `routes/lembaga.ts` dan `routes/pendiri.ts` agar hanya berlaku bagi admin terautentikasi.
  - [x] Ubah `DELETE /api/psmb/admin/periods/:id` menjadi `...requireSuperAdmin` dan `GET /api/admin/stats` menjadi `...requireAdmin`.
- [x] **Validasi URL & Hapus Kredensial Query:**
  - [x] Validasi skema URL (`http:`/`https:`/path `/uploads/` tanpa `//`) pada `profil`, `psmbCms`, `maklumat`, `agenda`, `bahtsu`, `artikel`, `pendiri`, `penulis`, `galeri`, dan wajibkan domain Google Maps pada `google_maps_embed`.
  - [x] Hapus fallback `req.query.no` & `req.query.code` di `servePrivatePsmbFile` (kini hanya menerima header `X-Psmb-No` & `X-Psmb-Code`).

#### Web Profile Frontend (`frontend/`)
- [x] Perketat `getMediaUrl()` (`frontend/lib/api.ts`) agar menolak `data:`, `javascript:`, dan `//`; validasi host Google Maps (`getSafeGoogleMapsEmbedUrl`) + `sandbox` sebelum merender `<iframe>` peta di `kontak` & `admin/profil`.
- [x] Panggil `getMe()` saat mount `AdminLayout` (+ sinkronisasi `storage` lintas-tab), tambahkan Axios response interceptor untuk clear sesi pada `401`, panggil `/api/auth/logout` saat keluar, dan hapus hardcode email di `isSuperAdmin()`.

#### PSMB Frontend (`psmb-alfatich` — Repo Terpisah)
- [ ] **File Preview & CSPT:** Terapkan MIME allowlist ketat + `new Blob([data], { type: safeMime })` di `fetchPrivateFileBlobUrl`, kirim `X-Psmb-No` & `X-Psmb-Code` via header, hapus `buildPrivateFileUrl`, hapus tautan new-tab `blob:` tanpa batasan, beri `sandbox` pada iframe brosur CMS + allowlist origin pada `resolvePublicAssetUrl`, dan validasi `/^\d+$/` + `encodeURIComponent` pada `adminId` & `params.id`.
- [ ] **Sesi, Storage & Export:** Hapus `?kode=` dari URL `/cetak/[no]`; sesuaikan `/cek-status` agar mendukung mode `limited_view` (DOB) vs full (`kode_akses`); pindahkan draf pendaftaran dari `localStorage` permanen ke `sessionStorage`/opt-in ber-TTL tanpa NIK/DOB/kartu bantuan; tambahkan tombol *"Selesai / Hapus Sesi"* untuk membersihkan `psmb_receipt_*`; panggil `/api/auth/me` & `POST /api/auth/logout`; kirim `otpChallengeToken` saat verify/resend OTP; gate `devOtp` hanya untuk `NODE_ENV === 'development'` & hapus fallback `!res.requireOtp`; gate tombol hapus gelombang ke `isSuperAdmin`; terapkan `paymentUploadSchema` di `/cek-status`; ganti `xlsx@0.18.5` dengan `exceljs` dan hentikan fallback export pada `401`/`403`.

---

### 🛡️ P2 — Hardening Header, Infrastruktur & Supply Chain

- [x] **Security Headers (`frontend/next.config.mjs`):**
  - [x] Set `poweredByHeader: false` dan tambahkan `headers()`: `Content-Security-Policy` (`frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Permissions-Policy`.
  - [x] Persempit `images.remotePatterns` di `frontend/next.config.mjs` hanya ke domain backend/CDN resmi (hapus `hostname: '**'`).
- [ ] **Security Headers (`psmb-alfatich/next.config.ts` — Repo Terpisah):** Terapkan `headers()` dan `poweredByHeader: false` serupa di repo `psmb-alfatich` + reverse proxy produksi.
- [x] **Hardening Backend (`backend/`):**
  - [x] Hapus `localhost` dari CORS `allowedOrigins` saat `NODE_ENV === 'production'`.
  - [x] Hentikan `morgan('dev')` di produksi (gunakan format tanpa query string), tambahkan `setHeaders` `nosniff` + `sandbox` di `/uploads`, dan samarkan `err.message` pada HTTP `500` di `errorHandler.ts`.
  - [x] Hapus fallback password DB `'alfatich123'` di produksi (`connection.ts`), escape HTML pada `nama` di `mailer.ts`, dan clamp `limit` + pakai `parseId()` pada `maklumat.ts`, `artikel.ts`, `penulis.ts`.
  - [x] Upgrade paket `multer` dari `1.4.5-lts.1` ke `^2.5.0` dan verifikasi `npm run build` (`tsc`) lulus.
- [x] **Hardening Docker & Build (`backend/`):**
  - [x] Di `backend/Dockerfile` & `backend/docker-compose.yml`: jalankan sebagai non-root (`USER bun`), hormati `bun.lock` (`--frozen-lockfile`), pasang volume persisten `private_uploads`, dan pindahkan `adminer` ke `profiles: ["dev"]`.
- [ ] **Hardening Docker & Build (`psmb-alfatich` — Repo Terpisah):** Tambahkan `.dockerignore`, hapus fallback `|| pnpm install`, ganti `pnpm-lock.yaml*` → `pnpm-lock.yaml`, pin `packageManager` + digest base image `node:22-alpine@sha256:...`.
