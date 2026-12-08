# Needs Validation Leads: `psmb-alfatich`

This document contains all **16 independently verified `needs_validation` records** derived verbatim from [findings.json](file:///C:/Users/Khoirul%20Ansori/.gemini/antigravity/brain/53c3db31-a4be-4e3b-a50e-d52ad7e3fa53/security-audit/psmb-alfatich/run-1/findings.json) (`run_id: psmb-alfatich-run-1`). These are prioritized, source-grounded security boundary hypotheses without severity scores. None contains live-probe instructions against production systems; each specifies the exact missing runtime/backend/deployment fact and the non-destructive local or owner-observed verification plan that resolves it.

---

## 1. Same-Origin Blob URL and Unsandboxed Iframe File Preview Enables Stored XSS in Admin Portal with `localStorage` JWT Access
- **Fingerprint:** `components/admin/DocumentChecklist.tsx:fetchPrivateFileBlobUrl:same-origin-blob-xss`
- **Affected Boundary:** Untrusted applicant file uploads (`POST /api/psmb/public/documents`, `/public/payment`) -> Admin portal browser origin (`psmb_admin_token` in `window.localStorage`)
- **Claimed Root Cause:** `fetchPrivateFileBlobUrl` (`lib/api.ts:530-551`) trusts `response.headers['content-type']` and `blob.type` without checking an explicit safe MIME allowlist (`image/jpeg`, `image/png`, `image/webp`, `application/pdf`) before creating a same-origin `blob:` URL via `URL.createObjectURL(blob)`. Downstream admin preview modals expose that same-origin `blob:` URL in an unconditional top-level new-tab link (`DocumentChecklist.tsx:297-304`) and unsandboxed `<iframe>` elements gated only by substring match `mimeType.includes('pdf')` (`DocumentChecklist.tsx:315-320`, `PaymentVerificationCard.tsx:332-337`), while privileged JWTs sit in `window.localStorage` (`lib/auth.ts`) and `next.config.ts` defines no CSP.
- **Description:** Private documents and payment proofs uploaded by anonymous/applicant users are fetched by admin verification components via `fetchPrivateFileBlobUrl` (`lib/api.ts:530-551`), re-hosting untrusted file bytes under a same-origin `blob:` URL inheriting the admin portal origin and defeating origin separation from `API_ORIGIN`. While `<img>` (`DocumentChecklist.tsx:322`, `PaymentVerificationCard.tsx:339`) does not execute SVG scripts, `DocumentChecklist.tsx:297-304` unconditionally renders `<a href={preview.url} target="_blank" rel="noreferrer">Buka Tab Baru</a>` (which preserves the admin portal origin of the `blob:` URL), and both `DocumentChecklist.tsx:315-320` and `PaymentVerificationCard.tsx:332-337` render unsandboxed `<iframe src={preview.url}>` whenever `preview.mimeType.includes('pdf')`. If the external backend stores and serves an active-content file (`image/svg+xml`, `text/html`, `application/xhtml+xml`, or a MIME-confused Content-Type containing `pdf`), opening the preview or clicking "Buka Tab Baru" executes JS in the admin origin with direct access to `localStorage.getItem("psmb_admin_token")`.
- **Source Trace:**
  1. `[entrypoint]` `lib/api.ts:276` (`uploadPublicDocument`) — Applicant uploads to `POST /api/psmb/public/documents` (or `uploadPublicPayment` at line 294); client-only `validateUploadFile` (`lib/validators.ts:238-251`) is bypassed by direct API submission.
  2. `[propagation]` `components/admin/DocumentChecklist.tsx:100` (`DocumentChecklist.handleOpenPreview`) — Authenticated `admin_psmb`/`superadmin` calls `fetchPrivateFileBlobUrl('doc', doc.id)` (or `PaymentVerificationCard.tsx:116` for `'payment'`).
  3. `[propagation]` `lib/api.ts:545` (`fetchPrivateFileBlobUrl`) — Downloads `GET /psmb/files/${category}/${id}` as `blob`, reads `response.headers['content-type'] || blob.type` without allowlisting or re-typing (lines 546–548), and calls `URL.createObjectURL(blob)` (line 549).
  4. `[sink]` `components/admin/DocumentChecklist.tsx:298` (`DocumentChecklist`) — Passes same-origin `blob:` URL to `<a href={preview.url} target="_blank" rel="noreferrer">Buka Tab Baru</a>` and unsandboxed `<iframe src={preview.url}>` at line 316 (and `PaymentVerificationCard.tsx:333`).
- **Verified Evidence:** `lib/validators.ts:238`, `lib/api.ts:545`, `components/admin/DocumentChecklist.tsx:298,316`, `components/admin/PaymentVerificationCard.tsx:333`, `lib/auth.ts:15`, `next.config.ts:3`.
- **Exact Blockers:**
  - External Express/Bun backend upload magic-byte inspection, MIME allowlisting, and download `Content-Type`/`X-Content-Type-Options` headers on `/public/documents`, `/public/payment`, and `GET /api/psmb/files/:category/:id` are outside this repository.
  - Deployed reverse-proxy CSP headers (blocking scripts in `blob:` URLs) are outside this repository.
  - Local browser confirmation is blocked on this Windows host (unavailable OS-enforced sandbox controls).
- **Validation Plan:**
  - **Local:** In an OS-sandboxed browser against a local loopback mock API serving a benign test SVG (`image/svg+xml`) and a MIME-confused HTML document (`text/html; name=proof.pdf`) from `GET /api/psmb/files/doc/1` and `GET /api/psmb/files/payment/1` with a dummy `psmb_admin_token` in `localStorage`, open `/admin/pendaftar/1`, trigger preview and "Buka Tab Baru", and verify whether script executes and reads the dummy token.
  - **Deployment:** Owner inspects external backend upload and file-serving handlers for magic-byte validation rejecting non-raster/non-PDF formats, forced server-derived safe `Content-Type` with `X-Content-Type-Options: nosniff`, and reverse-proxy CSP blocking script execution in `blob:` contexts.

---

## 2. Unvalidated `adminId` Query Parameter Enables Client-Side Path Traversal on Authenticated Admin GET Requests and Same-Origin Navigation Manipulation
- **Fingerprint:** `cetak-adminid-cspt-fetchAdminRegistrationById`
- **Affected Boundary:** Untrusted URL query parameter (`?adminId=`) on public `/cetak/[no]` -> Authenticated admin API requests on `API_ORIGIN` (`Authorization: Bearer <admin_jwt>`) and same-origin `<Link>` navigation
- **Claimed Root Cause:** Missing strict numeric ID validation (such as `/^\d+$/`) and missing `encodeURIComponent` when interpolating untrusted `adminId` into `apiClient.get(\`/psmb/admin/registrations/${id}\`)` (`lib/api.ts:367`) and `<Link href={\`/admin/pendaftar/${adminId}\`}>` (`app/(public)/cetak/[no]/page.tsx:179`).
- **Description:** `app/(public)/cetak/[no]/page.tsx:25` reads URL-decoded `searchParams.get('adminId')` without numeric validation or encoding. When an authenticated admin opens a crafted `/cetak/[no]?adminId=...` URL, `CetakContent` calls `fetchAdminRegistrationById(adminId)` on mount (lines 52–53), interpolating `id` verbatim into `apiClient.get(\`/psmb/admin/registrations/${id}\`)` with `Authorization: Bearer <admin_jwt>` attached globally (`lib/api.ts:36-42`). In Axios `1.21.1`, `combineURLs` (`node_modules/axios/lib/helpers/combineURLs.js:22`) preserves `..`, `?`, and `#` verbatim; while the fixed prefix prevents switching origins, WHATWG URL normalization resolves dot segments against `API_ORIGIN` (shared with Web Profile), issuing authenticated GET requests to arbitrary backend paths/queries. Additionally, `<Link href={\`/admin/pendaftar/${adminId}\`}>` (line 179) permits arbitrary same-origin route and query manipulation (while the `/admin/pendaftar/` prefix blocks `javascript:` and direct cross-origin open redirects in Next.js `16.4.6`). Secondary caller `app/admin/pendaftar/[id]/page.tsx:39,59` also forwards `params.id` unencoded.
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/cetak/[no]/page.tsx:25` (`CetakContent`) — Reads URL-decoded `searchParams.get('adminId')` without validation or encoding.
  2. `[propagation]` `app/(public)/cetak/[no]/page.tsx:52` (`CetakContent.load`) — When `adminId` and `getAuthToken()` are truthy, calls `fetchAdminRegistrationById(adminId)` (line 53) and interpolates raw `adminId` into `<Link href>` at line 179.
  3. `[sink]` `lib/api.ts:367` (`fetchAdminRegistrationById`) — Interpolates raw `id` into `apiClient.get(\`/psmb/admin/registrations/${id}\`)` with Axios `combineURLs` preserving dot segments/query delimiters and attaching admin Bearer JWT.
- **Verified Evidence:** `app/(public)/cetak/[no]/page.tsx:25,52,179`, `lib/api.ts:36,367`, `app/admin/pendaftar/[id]/page.tsx:59`, `node_modules/axios/lib/helpers/combineURLs.js:22`.
- **Exact Blockers:**
  - Local browser/HTTP execution is prohibited on this Windows host (no OS-enforced sandbox).
  - The external shared backend API (PSMB + Web Profile) GET route table and reverse-proxy/Express dot-segment normalization are outside this repository.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed harness with a loopback stub server and dummy admin JWT in `localStorage`, open `/cetak/TEST?adminId=../stats` (or `../export`) and verify via stub logs that Axios sends an authenticated GET request to the traversed `/api/psmb/admin/*` path with `Authorization: Bearer`; also inspect the Kembali `<Link>` destination with `../` and `?`.
  - **Deployment:** Audit all authenticated GET routes on `API_ORIGIN` (PSMB + Web Profile) and proxy normalization for state-changing, redirecting, or resource-heavy GET endpoints reachable via traversal from `/api/psmb/admin/registrations/:id`, and enforce strict numeric ID validation server-side.

---

## 3. Public Status Lookup Returns Full PII and Write-Capable `kode_akses` Using Correlated NIK/DOB or Low-Entropy Sequential Registration Numbers
- **Fingerprint:** `public-status-low-entropy-lookup-kode-akses-disclosure`
- **Affected Boundary:** Anonymous visitor -> Applicant full PII and write-capable `kode_akses` (`POST /api/psmb/public/status`)
- **Claimed Root Cause:** `POST /api/psmb/public/status` couples unauthenticated read lookup via correlated or low-entropy identifiers (NIK embedding DOB, or sequential `no_pendaftaran` + DOB) with full PII disclosure and recovery of the write-capable `kode_akses` credential, with no client-visible CAPTCHA or independent verification factor and unobserved backend anti-automation controls.
- **Description:** `app/(public)/cek-status/page.tsx` (and DOB fallback in `app/(public)/cetak/[no]/page.tsx:112-125`) sends only `(no_pendaftaran | 16-digit NIK)` + `tanggal_lahir` to `POST /api/psmb/public/status` and expects full `PsmbRegistration` PII plus `kode_akses`. Under the Indonesian Dukcapil NIK specification, digits 7–12 deterministically encode birth date (`DDMMYY`, `+40` to `DD` for females), collapsing NIK+DOB verification into a single non-secret identifier on a single request. For sequential `no_pendaftaran` (`PSMB-2026-0001`), cohort-bounded DOBs (~365–1,095 dates) allow enumeration unless the backend enforces strict rate limiting, lockout, or CAPTCHA. Because `kode_akses` authorizes document uploads, payment uploads, and private file downloads, weak lookup escalates to unauthorized PII disclosure and account writes.
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/cek-status/page.tsx:106` (`CekStatusPage.handleSubmitLookup`) — Accepts unauthenticated `identifier` and `tanggal_lahir` (`lib/validators.ts:215-224`).
  2. `[propagation]` `app/(public)/cek-status/page.tsx:78` (`CekStatusPage.fetchStatus`) — Calls `checkPublicStatus` (`lib/api.ts:255-274`) without CAPTCHA or separate secret (also `cetak/[no]/page.tsx:120`).
  3. `[propagation]` `app/(public)/cek-status/page.tsx:82` (`CekStatusPage.fetchStatus`) — Stores full PII and `kode_akses` (line 83) into state and `sessionStorage` (lines 86–93).
  4. `[sink]` `app/(public)/cek-status/page.tsx:131` (`CekStatusPage.handleUploadDoc`) — Uses recovered `kode_akses` for document upload (`POST /public/documents`), payment upload (lines 156–158), and private file download (`cetak/[no]/page.tsx:93-105`).
- **Verified Evidence:** `app/(public)/cek-status/page.tsx:83,224`, `lib/validators.ts:215`, `lib/api.ts:262`, `app/(public)/cetak/[no]/page.tsx:120`.
- **Exact Blockers:**
  - External backend rate limiting, per-identifier lockout, CAPTCHA, `no_pendaftaran` entropy, and exact `/public/status` response fields are outside this repository.
  - Target execution and live endpoint probing are prohibited during this source-only review.
- **Validation Plan:**
  - **Deployment:** Inspect backend `POST /api/psmb/public/status` and middleware in the shared backend repo to verify: (1) whether full PII and write-capable `kode_akses` are returned on status lookup; (2) whether NIK lookup requires an independent secret not derivable from the NIK itself; (3) whether `no_pendaftaran` is sequential; and (4) whether strict per-identifier/per-IP rate limiting, backoff/lockout, or CAPTCHA prevents DOB enumeration.

---

## 4. Applicant Capability Token (`kode_akses`) Is Transmitted in Browser and API URL Query Strings Without `Referrer-Policy` Protection
- **Fingerprint:** `public-kode-akses-url-query-exposure`
- **Affected Boundary:** Applicant bearer capability (`kode_akses`) -> Browser history, print-to-PDF footers, HTTP access logs, and `Referer` headers
- **Claimed Root Cause:** Passing the secret `kode_akses` capability credential in browser navigation query strings (`/cetak/[no]?kode=...`) and API query parameters (`GET /api/psmb/files/:category/:id?no_pendaftaran=...&kode_akses=...`) rather than using `sessionStorage`/in-memory state and HTTP request headers, combined with the absence of `Referrer-Policy: no-referrer` in `next.config.ts` or `app/layout.tsx`.
- **Description:** Even though `cetak/[no]/page.tsx` already reads `kode_akses` from `sessionStorage` or DOB lookup, `cek-status/page.tsx:299-301` and `daftar/sukses/[no]/page.tsx:178-180` embed `?kode=<kode_akses>` in the browser URL, and `fetchPrivateFileBlobUrl` (`lib/api.ts:535-544`) sends `no_pendaftaran` and `kode_akses` as query parameters to `GET /api/psmb/files/doc/:id`. Neither `next.config.ts` nor `app/layout.tsx` sets `Referrer-Policy: no-referrer`, and `app/globals.css:297-300` keeps a 12mm `@page` margin where default browser print/Save-as-PDF footers print the full `/cetak/[no]?kode=...` URL.
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/cek-status/page.tsx:83` (`CekStatusPage.fetchStatus`) — Receives `kode_akses` from `/public/status` (also `/public/register` at `daftar/page.tsx:322`).
  2. `[propagation]` `app/(public)/cek-status/page.tsx:299` (`CekStatusPage`) — Embeds `kode_akses` in `/cetak/<no>?kode=<kode_akses>` (same at `daftar/sukses/[no]/page.tsx:178-180`).
  3. `[propagation]` `app/(public)/cetak/[no]/page.tsx:24` (`CetakContent`) — Reads `kode` from `searchParams.get('kode')` and passes `{ no_pendaftaran, kode_akses }` to `fetchPrivateFileBlobUrl` (lines 93–100).
  4. `[sink]` `lib/api.ts:541` (`fetchPrivateFileBlobUrl`) — Issues `GET /api/psmb/files/${category}/${id}` with `no_pendaftaran` and `kode_akses` in URL query parameters (lines 535–544).
- **Verified Evidence:** `app/(public)/cek-status/page.tsx:299`, `app/(public)/daftar/sukses/[no]/page.tsx:178`, `app/(public)/cetak/[no]/page.tsx:24`, `lib/api.ts:284,535`, `next.config.ts:3`, `app/globals.css:297`.
- **Exact Blockers:**
  - Backend `kode_akses` entropy, lifetime/rotation, full read/write scope across private file categories, and overwrite protections are outside this repository.
  - Deployed `Referrer-Policy` headers and frontend/backend/proxy access-log query-string redaction policies are outside this repository.
  - Local browser observation is prohibited on this Windows host.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed harness with a logging mock backend, walk `/cek-status` -> `/cetak/[no]` with dummy data and inspect browser URL, same-origin `Referer` headers, default print-to-PDF URL footers, and the `GET /api/psmb/files/doc/<id>` query string.
  - **Deployment:** Inspect backend `/api/psmb/files/:category/:id`, `/public/documents`, and `/public/payment` for full `kode_akses` scope, lifetime, and header-based auth support (`psmb_implementation_plan.md:296`); inspect production `Referrer-Policy` and access-log query retention.

---

## 5. Unconditional `devOtp` Exposure in Production UI and Single-Factor Direct-Token Fallback
- **Fingerprint:** `admin-auth:unconditional-devotp-exposure-and-2fa-downgrade`
- **Affected Boundary:** Admin 2FA authentication assurance (`superadmin`, `admin_psmb`)
- **Claimed Root Cause:** `AdminLoginForm` omits `NODE_ENV` gating on `devOtp` rendering/autofill and implements an unconditional single-factor `!res.requireOtp` fallback branch, coupling admin 2FA security to an unobserved external backend contract that explicitly anticipates emitting `devOtp` when SMTP is unconfigured.
- **Description:** Whenever `/api/auth/login` (`lib/api.ts:126-138`) or `/api/auth/resend-otp` (`lib/api.ts:156-162`) returns `devOtp` (explicitly commented at `app/admin/login/page.tsx:260` as occurring "when SMTP is not configured on backend"), `AdminLoginForm` unconditionally renders `{devOtp}` in plaintext with a one-click "Isi Otomatis" autofill button (lines 261–279) in production builds, and whenever `!res.requireOtp`, lines 98–109 save `res.token` directly without OTP verification.
- **Source Trace:**
  1. `[entrypoint]` `lib/api.ts:126` (`loginAdmin`) — Forwards `requireOtp`, `devOtp`, `token`, and `user` from `/auth/login` (and `devOtp` from `resendAdminOtp` at lines 156–162).
  2. `[propagation]` `app/admin/login/page.tsx:79` (`AdminLoginForm.handleLoginSubmit`) — Calls `setDevOtp(res.devOtp || '')` unconditionally (line 89; line 158 on resend) or calls `saveAuthSession` without OTP when `!res.requireOtp` (lines 99–105).
  3. `[sink]` `app/admin/login/page.tsx:261` (`AdminLoginForm`) — Renders `{devOtp}` in plaintext (line 268) with autofill button (line 273) without `NODE_ENV` gating.
- **Verified Evidence:** `lib/api.ts:129`, `app/admin/login/page.tsx:89,98,158,260`.
- **Exact Blockers:**
  - External shared Express/Bun backend source and production SMTP/`NODE_ENV` configuration are outside this repository.
- **Validation Plan:**
  - **Deployment:** Owner-side review of shared backend `/api/auth/login` and `/api/auth/resend-otp` controllers and production env configuration to verify that `devOtp` is never emitted in production or on SMTP failure (fail closed) and `requireOtp` is mandatory for `superadmin` and `admin_psmb`.

---

## 6. Client-Side-Only Admin RBAC Gating, Period Deletion Role Asymmetry, and Stale `localStorage` Session on HTTP 403
- **Fingerprint:** `admin-auth:client-only-role-gate-and-stale-localstorage-session`
- **Affected Boundary:** Shared-backend role isolation (`admin` vs `admin_psmb` vs `superadmin`) across `/api/psmb/admin/*` and `/api/psmb/files/*`
- **Claimed Root Cause:** Frontend authorization relies solely on client-mutable `localStorage` role state without authoritative `/me` validation or HTTP 403 session cleanup, omits superadmin gating on `DELETE /psmb/admin/periods/:id` contrary to the documented `DELETE requireSuperAdmin` policy, falls back to client-side `.xlsx` export of in-memory items on HTTP 403, and delegates all RBAC enforcement to an unobserved external shared backend.
- **Description:** There is no `middleware.ts` or server-side guard. `AdminLayout` (`app/admin/layout.tsx:83-99`) checks only `localStorage` without calling `/me` or checking JWT expiry; `AdminLoginForm` rejects Web Profile role `admin` client-side (at line 134 after `/verify-otp` already returned a valid shared JWT); permanent registration deletion hides buttons via `localStorage` `isSuperAdmin` (`pendaftar/page.tsx:54,393`; `[id]/page.tsx:73,219`); `app/admin/gelombang/page.tsx:122-131,208-215` omits `isSuperAdmin` and `total_pendaftar` checks on `DELETE /psmb/admin/periods/:id` despite `psmb_implementation_plan.md:304`; `lib/api.ts:47` ignores HTTP 403; and `pendaftar/page.tsx:92-138` falls back to exporting in-memory PII rows even on HTTP 403.
- **Source Trace:**
  1. `[entrypoint]` `app/admin/login/page.tsx:129` (`AdminLoginForm.handleVerifyOtp`) — Shared `/api/auth/*` issues JWTs across roles; lines 80, 99, 134 reject role `admin` client-side.
  2. `[propagation]` `app/admin/layout.tsx:89` (`AdminLayout`) — Trusts `localStorage` role without `/me` or JWT `exp`; `lib/api.ts:47` ignores 403.
  3. `[propagation]` `app/admin/pendaftar/page.tsx:54` (`AdminPendaftarListPage`) — UI-only `isSuperAdmin` check (line 393), 403 export fallback (line 92), and missing `isSuperAdmin` on period deletion (`gelombang/page.tsx:122,208`).
  4. `[sink]` `lib/api.ts:391` (`deleteAdminRegistration`) — Sends `DELETE /psmb/admin/registrations/${id}` (and `DELETE /periods/${id}` at line 466, `GET /export` at line 424) protected solely by Bearer JWT.
- **Verified Evidence:** `app/admin/layout.tsx:83`, `app/admin/login/page.tsx:134`, `app/admin/pendaftar/page.tsx:54,92`, `app/admin/pendaftar/[id]/page.tsx:73`, `app/admin/gelombang/page.tsx:208`, `lib/api.ts:47`, `psmb_implementation_plan.md:304`.
- **Exact Blockers:**
  - External shared backend middleware (`requirePsmbAdmin`, `requireSuperAdmin`, live DB role checks on active JWTs, period-delete protection, export column scoping) is outside this repository.
  - Local execution against a backend instance is blocked on this Windows host.
- **Validation Plan:**
  - **Local:** In a sandboxed local backend+frontend fixture with dummy `admin`, `admin_psmb`, and `superadmin` accounts, test all `/api/psmb/admin/*` and `/api/psmb/files/*` endpoints with an `admin` JWT (expect 403), test `DELETE /registrations/:id` and `DELETE /periods/:id` with an `admin_psmb` JWT, and replay a JWT after downgrading the user's DB role.
  - **Deployment:** Owner-side audit of `backend/src/middleware/auth.ts` and all `/api/psmb/admin/*` and `/api/psmb/files/*` route registrations for middleware coverage, live DB role lookup, and export column scoping.

---

## 7. Client-Only Admin Logout Without Server-Side JWT Revocation
- **Fingerprint:** `admin-auth:client-only-logout-no-server-revocation`
- **Affected Boundary:** Admin session revocation lifecycle (`superadmin`, `admin_psmb`)
- **Claimed Root Cause:** `AdminLayout.handleLogout` clears only client-side `localStorage` via `clearAuthSession()` without invoking a server-side session termination or token blocklist/revocation endpoint.
- **Description:** Clicking "Keluar" (`app/admin/layout.tsx:251`) invokes `handleLogout` (lines 113–116), which only removes `psmb_admin_token` and `psmb_admin_user` from `localStorage` (`lib/auth.ts:35-39`). `lib/api.ts:107-163` defines no logout, token-revocation, or refresh-token rotation endpoint, so any previously captured JWT remains valid until backend expiration.
- **Source Trace:**
  1. `[entrypoint]` `app/admin/layout.tsx:251` (`AdminLayout`) — Admin clicks "Keluar" (`onClick={handleLogout}`).
  2. `[propagation]` `app/admin/layout.tsx:113` (`AdminLayout.handleLogout`) — Calls `clearAuthSession()` and `router.replace('/admin/login')` with no backend HTTP call.
  3. `[sink]` `lib/auth.ts:35` (`clearAuthSession`) — Removes only `localStorage` keys, leaving the Bearer JWT unrevoked on the API.
- **Verified Evidence:** `app/admin/layout.tsx:113,251`, `lib/auth.ts:35`, `lib/api.ts:107`.
- **Exact Blockers:**
  - External backend JWT expiration (`exp`) and server-side revocation/blocklist implementation are outside this repository.
  - Post-logout token-replay verification is blocked on this Windows host.
- **Validation Plan:**
  - **Local:** In a sandboxed local backend+frontend fixture with a dummy `admin_psmb` account, capture `psmb_admin_token`, click "Keluar", replay the token against `GET /api/psmb/admin/stats`, and inspect JWT `exp`.
  - **Deployment:** Owner review of shared backend auth router and JWT configuration for token TTL and server-side revocation or short-lived access + revocable refresh token architecture.

---

## 8. Unsandboxed `<iframe>` and Unrestricted Asset URL Resolution for CMS Brochures and Pamphlets
- **Fingerprint:** `components/landing/LandingSections.tsx:unsandboxed-cms-brochure-iframe-and-url`
- **Affected Boundary:** Lower-privilege `admin_psmb` / CMS content -> Public visitors and higher-privilege `superadmin` browsing the shared portal origin (`/`)
- **Claimed Root Cause:** `resolvePublicAssetUrl` (`lib/api.ts:92-105`) passes arbitrary `http://` and `https://` URLs verbatim without host/origin allowlisting and resolves relative paths against `API_ORIGIN` (which becomes empty/same-origin if `NEXT_PUBLIC_API_URL='/api'`); `isPdfUrl` (`components/landing/LandingSections.tsx:38-40`) gates iframe rendering solely on a `.pdf` suffix before `?` rather than verified MIME type; and `LandingSections.tsx:746-750` embeds the resolved URL in an unsandboxed `<iframe>` with no CSP headers in `next.config.ts`.
- **Description:** Brochure and institution pamphlet modal previews mount an unsandboxed `<iframe src={brochurePreview.url}>` whenever the URL path before `?` ends in `.pdf`, plus `<a href={brochurePreview.url} target="_blank" rel="noreferrer" download>` (where `download` is ignored cross-origin). Both `admin_psmb` and `superadmin` can edit CMS URLs and upload files (5 MB check only, no JS MIME validation). A malicious or compromised `admin_psmb` can point `brochure_url`/`pamflet_url` to an external `.pdf`-suffixed HTML/JS page rendered inside the trusted portal modal, or to an uploaded active HTML/SVG on `API_ORIGIN` (becoming same-origin Stored XSS with `localStorage` access if `NEXT_PUBLIC_API_URL` shares the portal origin or is `/api`).
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/page.tsx:55` (`LandingPage`) — Loads public CMS settings (`brochure_url`, `lembaga_items[].pamflet_url`) writable by `admin_psmb`.
  2. `[propagation]` `lib/api.ts:94` (`resolvePublicAssetUrl`) — Returns any `http(s)://` URL verbatim; prefixes relative paths with `API_ORIGIN` (lines 103–104).
  3. `[propagation]` `components/landing/LandingSections.tsx:84` (`LandingSections.openPreview`) — Resolves brochure/pamphlet URLs into `brochurePreview.url`.
  4. `[propagation]` `components/landing/LandingSections.tsx:38` (`isPdfUrl`) — Classifies iframe targets purely via `.endsWith('.pdf')` before `?`.
  5. `[sink]` `components/landing/LandingSections.tsx:746` (`LandingSections`) — Mounts unsandboxed `<iframe src={brochurePreview.url}>` alongside `<a download>` at line 724.
- **Verified Evidence:** `lib/api.ts:94`, `components/landing/LandingSections.tsx:38,724,746`, `app/admin/cms/page.tsx:119`, `app/admin/layout.tsx:91`, `next.config.ts:3`.
- **Exact Blockers:**
  - External backend CMS URL/upload validation and static `/uploads/*` serving headers are outside this repository.
  - Deployed `NEXT_PUBLIC_API_URL` origin topology and reverse-proxy CSP headers are outside this repository.
  - Local browser testing is blocked on this Windows host.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed loopback browser harness, serve a dummy `/api/psmb/public/config` with a `.pdf`-suffixed `brochure_url` returning `Content-Type: text/html` (both cross-origin and same-origin via `NEXT_PUBLIC_API_URL='/api'`), open E-Brosur, and test iframe script execution and `localStorage` readability.
  - **Deployment:** Owner inspection of backend `PUT /api/psmb/admin/cms`, `POST /api/psmb/admin/cms/upload`, `/uploads/*` headers, deployed API origin vs portal origin, and edge CSP `frame-src`/`script-src`.

---

## 9. Unvalidated CMS Media Upload and Direct Preview Links May Allow Active Content Execution Across Admin Roles
- **Fingerprint:** `app/admin/cms/page.tsx:handleMediaUpload:cms-active-content-preview`
- **Affected Boundary:** Lower-privilege `admin_psmb` -> Higher-privilege `superadmin` (and public visitors) via `/admin/cms` uploads and Preview links
- **Claimed Root Cause:** `handleMediaUpload` (`app/admin/cms/page.tsx:112-140`) omits client-side MIME allowlist checks before calling `uploadCmsMedia` (`lib/api.ts:516-524`), and `app/admin/cms/page.tsx:323-330,486-494` renders direct `target="_blank"` Preview links via `resolvePublicAssetUrl` without restricting file type or origin; preventing active-content execution across `admin_psmb`-to-`superadmin` and admin-to-public boundaries depends entirely on unobserved backend upload filtering, static file serving headers, and origin separation.
- **Description:** Unlike applicant uploads (`validateUploadFile`), `handleMediaUpload` checks only `file.size <= 5 MB` (line 119) and relies on HTML `accept` attributes. Stored URLs render as clickable Preview links (`lines 324, 487`). If the backend accepts SVG/HTML on `POST /api/psmb/admin/cms/upload` and serves them inline on `API_ORIGIN` (or same origin if reverse-proxied together), a lower-privilege `admin_psmb` can plant active content triggered when a `superadmin` clicks Preview.
- **Source Trace:**
  1. `[entrypoint]` `app/admin/cms/page.tsx:112` (`AdminCmsPage.handleMediaUpload`) — `admin_psmb` uploads any file <= 5 MB with no JS MIME allowlist check.
  2. `[propagation]` `lib/api.ts:516` (`uploadCmsMedia`) — Posts raw `File` to `POST /api/psmb/admin/cms/upload` and persists returned URL via `PUT /api/psmb/admin/cms`.
  3. `[sink]` `app/admin/cms/page.tsx:324` (`AdminCmsPage`) — Renders `<a href={resolvePublicAssetUrl(cms.brochure_url)} target="_blank" rel="noreferrer">Preview</a>` (and line 487 for pamphlets).
- **Verified Evidence:** `app/admin/layout.tsx:91`, `lib/auth.ts:6`, `app/admin/cms/page.tsx:119,324,487`, `lib/api.ts:94,516`.
- **Exact Blockers:**
  - External backend validation on `POST /api/psmb/admin/cms/upload` (MIME/magic-byte/extension allowlist) is outside this repository.
  - Static serving headers (`Content-Type`, `Content-Disposition`, `X-Content-Type-Options`, CSP) and origin separation of `NEXT_PUBLIC_API_URL` are outside this repository.
- **Validation Plan:**
  - **Deployment:** Owner inspects external backend `POST /api/psmb/admin/cms/upload` and static upload serving to confirm strict JPEG/PNG/WebP/PDF magic-byte/extension allowlisting (rejecting SVG/HTML), `X-Content-Type-Options: nosniff`, safe `Content-Type`/`Content-Disposition`, and strict separate-origin isolation of `API_ORIGIN`.

---

## 10. Client-Only State-Machine Guards on Verified Document/Payment Overwrites and Bypassed `paymentUploadSchema` on `/cek-status`
- **Fingerprint:** `public-cek-status-client-only-upload-state-and-payment-validation`
- **Affected Boundary:** Registered applicant (`no_pendaftaran` + `kode_akses`) -> Committee-verified documents (`status_digital === 'valid'` / `formulir`) and Bendahara-verified payments (`status_pembayaran === 'lunas'` / `'menunggu_verifikasi'`)
- **Claimed Root Cause:** State-machine write restrictions (preventing overwrite of `valid`/`formulir` documents and `lunas`/`menunggu_verifikasi` payments) and payment field validation (positive `nominal_transfer`, field max lengths) are implemented inconsistently or solely in client JSX on `/cek-status`, leaving integrity of committee-verified records dependent on unobserved backend enforcement.
- **Description:** In `app/(public)/cek-status/page.tsx`, overwrite restrictions exist solely as conditional JSX (`lines 191-192, 419, 505`), not in `handleUploadDoc` or `handleUploadPayment`. Unlike `/daftar` Step 4 (which runs `paymentUploadSchema`), `handleUploadPayment` skips `paymentUploadSchema` and checks only truthiness alongside `min={0}` (`line 566`), permitting `'0'`, negative numbers, and unbounded strings. `psmb_implementation_plan.md:302-303` describes the endpoints as upload/update without documenting immutability locks.
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/cek-status/page.tsx:146` (`CekStatusPage.handleUploadPayment`) — Accepts supplemental payment fields (and `handleUploadDoc` at line 119 for documents).
  2. `[propagation]` `app/(public)/cek-status/page.tsx:149` (`CekStatusPage.handleUploadPayment`) — Skips `paymentUploadSchema`; accepts `'0'`, negative numbers, and unbounded strings; state locks exist only in JSX (`lines 191-192, 419, 505`).
  3. `[sink]` `lib/api.ts:316` (`uploadPublicPayment`) — Posts FormData to `POST /api/psmb/public/payment` (and `uploadPublicDocument` at line 288 to `POST /api/psmb/public/documents`).
- **Verified Evidence:** `app/(public)/cek-status/page.tsx:149,191,419,566`, `lib/validators.ts:198`, `psmb_implementation_plan.md:303`.
- **Exact Blockers:**
  - External backend controllers for `POST /api/psmb/public/documents` and `POST /api/psmb/public/payment` are outside this repository.
- **Validation Plan:**
  - **Deployment:** Owner review (and non-production test with a dummy registration) of backend `/public/documents` and `/public/payment` to confirm 403/409 rejection on overwriting `valid`/`formulir` docs or `lunas`/`menunggu_verifikasi` payments, and 400 rejection on `nominal_transfer <= 0`, non-finite numbers, or oversized sender strings.

---

## 11. Missing Content-Security-Policy and Framing Protection Headers (`X-Frame-Options` / `frame-ancestors`) on State-Changing Public and Admin Routes
- **Fingerprint:** `next.config.ts:nextConfig:missing-csp-and-framing-headers`
- **Affected Boundary:** Untrusted framing origin / sibling `*.alfatich.ponpes.id` origin -> Authenticated admin single-click actions and public state-changing forms
- **Claimed Root Cause:** `next.config.ts` omits a `headers()` configuration emitting `Content-Security-Policy` (including `frame-ancestors`, `script-src`, `object-src`, `frame-src`) and `X-Frame-Options`, and no Next.js middleware adds them.
- **Description:** The standalone Next.js server (`Dockerfile:38`, `next.config.ts:3-8`) emits no CSP or `X-Frame-Options` headers on either state-changing public forms (`/daftar`, `/cek-status`) or single-click admin mutations (payment approval in `PaymentVerificationCard.tsx:49`, document validation in `DocumentChecklist.tsx:45,61`, period toggles in `gelombang/page.tsx:108`, CMS bank-account saves in `cms/page.tsx:96`). Unless enforced by the external reverse proxy, this omits clickjacking isolation and CSP script/frame defense-in-depth.
- **Source Trace:**
  1. `[entrypoint]` `next.config.ts:3` (`nextConfig`) — Defines only `output: 'standalone'` and `images: { unoptimized: true }` with no `headers()`.
  2. `[propagation]` `app/admin/layout.tsx:57` (`AdminLayout`) — Renders state-changing `/admin/*` routes (and `app/(public)/layout.tsx:5` renders `/daftar` and `/cek-status`) without frame isolation while `lib/api.ts:36-42` attaches stored Bearer JWTs.
  3. `[sink]` `components/admin/PaymentVerificationCard.tsx:49` (`PaymentVerificationCard.handleApproveTransfer`) — Single-click button (`line 236`) triggers `PATCH /api/psmb/admin/payments/:registrationId` without confirmation.
- **Verified Evidence:** `next.config.ts:3`, `Dockerfile:38`, `components/admin/PaymentVerificationCard.tsx:49`, `app/admin/cms/page.tsx:96`, `app/(public)/daftar/page.tsx:148`.
- **Exact Blockers:**
  - Production reverse-proxy/CDN headers for `psmb.alfatich.ponpes.id` are outside this repository.
  - Browser third-party storage partitioning in cross-site vs same-site (`*.alfatich.ponpes.id`) iframes cannot be tested locally on this Windows host.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed browser, inspect headers on `/admin/login` and `/daftar` and frame `/admin/pendaftar/1` from both a sibling same-site origin and a cross-site origin to test whether click mutations execute with stored credentials.
  - **Deployment:** Owner inspection of HTTP response headers on `/admin`, `/admin/login`, `/daftar`, and `/cek-status` through the production reverse proxy for `Content-Security-Policy` (`frame-ancestors 'none'`, restrictive `script-src`, `object-src 'none'`) and `X-Frame-Options: DENY`.

---

## 12. Unneutralized Applicant Strings in Client-Side XLSX Fallback and Unverified Backend Excel Export (`GET /api/psmb/admin/export`)
- **Fingerprint:** `psmb/admin-export-formula-injection`
- **Affected Boundary:** Anonymous applicant text fields -> Admin spreadsheet software via exported `.xlsx`/`.csv` workbooks
- **Claimed Root Cause:** Neither applicant registration validators (`lib/validators.ts`) nor the client-side SheetJS fallback (`app/admin/pendaftar/page.tsx:95-134`) neutralize formula-leading characters (`=`, `+`, `-`, `@`, `\t`, `\r`) or enforce explicit Text (`'@'`), and the primary server-side export implementation at `GET /api/psmb/admin/export` (`lib/api.ts:424`) is external to this repository.
- **Description:** Applicant text fields (`nama_lengkap`, `tempat_lahir`, `alamat_rumah`, `asal_sekolah`, `ayah_nama`, `ayah_pekerjaan`, `ibu_nama`, `ibu_pekerjaan`, `no_kartu_bantuan`) accept leading `=`, `+`, `-`, `@` (and `\t`/`\r` on direct API submit). While independent inspection of `node_modules/xlsx/xlsx.mjs` confirms `xlsx@0.18.5` writes strings as OOXML `t="str"` without `<f>` (preventing immediate auto-execution on `.xlsx` open), cells default to `General` formatting (line 14527) and can evaluate formulas upon in-place edit or CSV re-export; moreover, the primary external backend `GET /api/psmb/admin/export` (referenced as `export .xlsx/CSV` in `psmb_implementation_plan.md:407`) is outside this repository.
- **Source Trace:**
  1. `[entrypoint]` `lib/validators.ts:15` (`step1SiswaSchema / step2OrtuSchema`) — Accepts formula-prefixed applicant strings.
  2. `[propagation]` `app/admin/pendaftar/page.tsx:63` (`AdminPendaftarListPage.loadList`) — Stores raw applicant strings in `items`.
  3. `[propagation]` `app/admin/pendaftar/page.tsx:84` (`AdminPendaftarListPage.handleExportExcel`) — Calls `downloadBackendExport` (`lib/api.ts:420-429`) and falls back on error (line 92) to mapping raw `items`.
  4. `[sink]` `app/admin/pendaftar/page.tsx:131` (`AdminPendaftarListPage.handleExportExcel`) — Writes raw strings via `XLSX.utils.json_to_sheet` and `XLSX.writeFile` (line 134) without prefix neutralization or explicit Text formatting.
- **Verified Evidence:** `lib/validators.ts:15`, `lib/api.ts:424`, `app/admin/pendaftar/page.tsx:95`, `node_modules/xlsx/xlsx.mjs:14889`, `psmb_implementation_plan.md:407`.
- **Exact Blockers:**
  - External backend `GET /api/psmb/admin/export` format and sanitization logic are outside this repository.
  - Local execution and spreadsheet re-edit/Save-As-CSV testing are prohibited on this Windows host.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed fixture, export a dummy row with `nama_lengkap: '=1+1'` via the fallback exporter, inspect worksheet XML (`t="str"` vs `<f>` and `General` format), and check LibreOffice Calc/Excel behavior on in-place edit and Save-As CSV.
  - **Deployment:** Owner reviews external backend `GET /api/psmb/admin/export` for actual output format (`.xlsx` vs `.csv`), formula-prefix sanitization, and downstream admin spreadsheet workflows.

---

## 13. Unencrypted Applicant and Parent PII Persisted Indefinitely in `localStorage` (`psmb_alfatich_draft_v2`) and Auto-Restored on Shared Browsers
- **Fingerprint:** `public-daftar-localstorage-pii-draft-persistence`
- **Affected Boundary:** Prior applicant on a shared browser profile (school/sekretariat PC, lab, warnet) -> Next applicant opening `/daftar`
- **Claimed Root Cause:** Unconditional auto-saving of full unencrypted applicant/parent PII (including `/cek-status` lookup credentials `nik` and `tanggal_lahir`) into persistent origin-wide `localStorage` without opt-in consent, expiration TTL, or cleanup on browser close or submission failure enables cross-user PII disclosure across shared browser profiles.
- **Description:** `DaftarWizardContent` persists `{ siswa, ortu, payment }` (16-digit NIK, DOB, NISN, address, parent PII, WhatsApp, KIP/PKH/KKS/KPS card numbers, wali, bank details) to `localStorage['psmb_alfatich_draft_v2']` 600ms after any state change (debounced, `lines 176-192`), removing it only on confirmed Reset (`line 290`) or full submission success (`line 400`). Abandoned or failed registrations survive browser restarts indefinitely and auto-populate `/daftar` for the next user (`lines 148-154`).
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/daftar/page.tsx:501` (`DaftarWizardContent`) — Captures student PII (`Step1Siswa`), parent/aid PII (`Step2Ortu`, line 511), and payment metadata (`Step4Pembayaran`, line 539).
  2. `[propagation]` `app/(public)/daftar/page.tsx:179` (`DaftarWizardContent.useEffect`) — Writes unencrypted JSON to `localStorage['psmb_alfatich_draft_v2']` 600ms after any state change (debounced) without opt-in, TTL, or error cleanup.
  3. `[sink]` `app/(public)/daftar/page.tsx:148` (`DaftarWizardContent.useEffect`) — Unconditionally restores saved PII into visible `/daftar` fields on mount for any subsequent user of that browser profile.
- **Verified Evidence:** `app/(public)/daftar/page.tsx:44,151,179,400`, `psmb_implementation_plan.md:324`.
- **Exact Blockers:**
  - Deployment operational context (whether shared school/sekretariat/warnet browsers are in scope rather than single-user devices) is outside this repository.
  - Local browser verification of cross-restart persistence is blocked on this Windows host.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed browser with dummy data, enter dummy PII on `/daftar`, close the window without submitting (and test failed submit), reopen `/daftar`, and verify auto-population from `localStorage`.
  - **Deployment:** Owner confirms whether shared registration kiosks/school PCs/warnet browsers are in scope; if so, switch to session-scoped or opt-in expiring drafts excluding NIK/DOB/aid/bank fields, or prompt before restore.

---

## 14. Unrevoked `sessionStorage` Receipts (`psmb_receipt_*`) Retain `kode_akses` and Full PII Across Navigations and Bypass DOB Verification on `/cetak/[no]`
- **Fingerprint:** `public-sessionstorage-receipt-kode-akses-stale-auth`
- **Affected Boundary:** Prior applicant in a shared browser tab -> Subsequent user in the same tab accessing `/daftar/sukses/[no]` or `/cetak/[no]`
- **Claimed Root Cause:** Persisting applicant capability tokens (`kode_akses`) and full PII in `sessionStorage` under accumulated per-registration keys without single-read consumption, eviction on applicant switch, or any user-initiated session clear action leaves stale authorization active and bypasses `/cetak/[no]`'s DOB verification gate across shared browser tab lifecycles.
- **Description:** Both `/daftar` (`lines 374-398`) and `/cek-status` (`lines 86-93`) write `kode_akses` and full `PsmbRegistration` PII to `sessionStorage['psmb_receipt_<no>']`. Zero `sessionStorage.removeItem` or `clear` calls exist anywhere in the repo, and multiple applicant lookups accumulate keys for the tab's lifetime. On `/cetak/[no]:62-71`, any matching entry bypasses `handleVerifyDob` (`lines 142-172`), renders full A4 PII, and fetches private `pas_foto` using stored `kode_akses`.
- **Source Trace:**
  1. `[entrypoint]` `app/(public)/cek-status/page.tsx:86` (`CekStatusPage.fetchStatus`) — Writes `kode_akses` and full registration PII to `sessionStorage['psmb_receipt_<no>']` without evicting prior keys (also `daftar/page.tsx:374-398`).
  2. `[propagation]` `app/(public)/daftar/sukses/[no]/page.tsx:41` (`DaftarSuksesPage.useEffect`) — Reads `sessionStorage` and displays `kode_akses` (`line 110`) with no removal or clear-session control.
  3. `[sink]` `app/(public)/cetak/[no]/page.tsx:62` (`CetakContent.load`) — Loads `sessionStorage` receipt, returns early (`line 69`) bypassing DOB verification (`lines 142-172`), renders full A4 PII (`line 198`), and fetches private `pas_foto` (`lines 87-105`).
- **Verified Evidence:** `app/(public)/daftar/page.tsx:374`, `app/(public)/cek-status/page.tsx:86`, `app/(public)/daftar/sukses/[no]/page.tsx:110`, `app/(public)/cetak/[no]/page.tsx:62,100`.
- **Exact Blockers:**
  - Deployment operational context (shared kiosk/sekretariat/warnet tabs remaining open across applicants) is outside this repository.
  - Local browser verification is blocked on this Windows host.
- **Validation Plan:**
  - **Local:** In an OS-sandboxed browser with dummy fixtures, look up dummy Applicants A and B on `/cek-status`, navigate to `/`, revisit `/daftar/sukses/<noA>` and `/cetak/<noA>` via history/URL bar, and verify `kode_akses` displays, DOB prompt is bypassed, and both keys persist.
  - **Deployment:** Owner confirms whether shared kiosks/sekretariat computers reuse open tabs across applicants; if so, clear prior `psmb_receipt_*` keys on new lookup/navigation, stop storing `kode_akses` beyond initial display, and add a "Selesai / Hapus Sesi" clear button.

---

## 15. Missing `.dockerignore` Copies Local `.env.local`, Secrets, and Host Artifacts into Docker Builder Stage
- **Fingerprint:** `Dockerfile:builder:missing-dockerignore-build-context-inclusion`
- **Affected Boundary:** Host workspace secrets/config/artifacts -> Docker builder image layers and build-time `@next/env` context
- **Claimed Root Cause:** Absence of a `.dockerignore` file combined with unconstrained `COPY . .` in `Dockerfile:13` after `COPY --from=deps /app/node_modules ./node_modules`.
- **Description:** No `.dockerignore` exists in the repository root while `.gitignore` excludes `/node_modules` (`line 2`), `/.next/` (`line 7`), `*.pem` (`line 15`), and `.env`, `.env.local`, `.env.*.local` (`lines 24-26`). `Dockerfile:13` runs `COPY . .` immediately after copying `node_modules` from `deps` (`line 12`), baking host files into builder layers, overwriting `/app/node_modules` and `/app/.next` before `pnpm run build` (`line 19`), and exposing any `.env*` keys not already pre-set by Docker `ENV` (`lines 16-17`) to `@next/env@16.4.6`. While `runner` (`lines 31-33`) copies only `public`, `.next/standalone`, and `.next/static`, copied secrets persist in builder layers and any exported BuildKit cache (`--cache-to`).
- **Source Trace:**
  1. `[entrypoint]` `.gitignore:25` (`env-and-artifact-exclusions`) — Excludes `.env`, `.env.local`, `.env.*.local`, `*.pem`, `/node_modules`, and `/.next/` from VCS, with no `.dockerignore` present.
  2. `[propagation]` `Dockerfile:13` (`builder-stage`) — `COPY . .` copies the entire host workspace over `/app` (including clobbering `/app/node_modules` from line 12).
  3. `[sink]` `Dockerfile:19` (`builder-stage`) — `RUN pnpm run build` runs `@next/env@16.4.6` against the contaminated `/app` tree and emits standalone output while retaining copied host files in builder layers.
- **Verified Evidence:** `Dockerfile:12,13,16,19,32`, `.gitignore:25`.
- **Exact Blockers:**
  - Production Docker build-context hygiene (clean CI checkout vs dirty host) and BuildKit remote cache/builder-layer publishing are outside this repository.
  - Docker build execution is prohibited on this Windows host.
- **Validation Plan:**
  - **Local:** On a sandboxed Linux Docker host, add dummy `.env.local` (`DUMMY_CANARY=1`) and `secret.pem` to a repo copy, run `docker build --target builder -t psmb-builder-test .`, and confirm `/app/.env.local` and `/app/secret.pem` exist in the builder image.
  - **Deployment:** Audit CI/CD Docker build invocations and `--cache-to` flags, then add `.dockerignore` excluding `.env*`, `*.pem`, `*.key`, `.git`, `node_modules`, `.next`, `.agents`, and docs.

---

## 16. Docker Build Silently Bypasses `pnpm-lock.yaml` Integrity via Fallback Install and Floating `pnpm@latest`
- **Fingerprint:** `Dockerfile:deps:lockfile-integrity-bypass-and-floating-pnpm`
- **Affected Boundary:** External npm registry / floating package manager -> Production container dependencies (`runner` stage)
- **Claimed Root Cause:** Unpinned `corepack prepare pnpm@latest --activate` (`Dockerfile:4,10`), optional lockfile glob `pnpm-lock.yaml*` (`Dockerfile:6`), and silent fallback `|| pnpm install` (`Dockerfile:7`) disable lockfile integrity enforcement at build time.
- **Description:** `Dockerfile:4,10` install unpinned `pnpm@latest` (with no `packageManager` pin in `package.json`), `Dockerfile:6` makes `pnpm-lock.yaml*` optional, and `Dockerfile:7` runs `pnpm install --frozen-lockfile || pnpm install`. Any frozen-lockfile failure—including manifest/lockfile drift, omitted lockfile, or a breaking lockfile-version change in floating `pnpm@latest` against `lockfileVersion: '9.0'`—silently discards lockfile verification and resolves caret-ranged dependencies (`package.json:12-29`) directly into the production image.
- **Source Trace:**
  1. `[entrypoint]` `Dockerfile:4` (`deps-stage`) — Downloads mutable `pnpm@latest` without a `packageManager` pin (repeated at line 10).
  2. `[propagation]` `Dockerfile:7` (`deps-stage`) — After optional `pnpm-lock.yaml*` (`line 6`), `pnpm install --frozen-lockfile || pnpm install` silently falls back to mutable caret resolution.
  3. `[sink]` `Dockerfile:32` (`runner-stage`) — Resolved dependencies are built (`line 19`) and shipped into production via `.next/standalone` and `.next/static` (`lines 32-33`).
- **Verified Evidence:** `Dockerfile:4,6,7,10`, `package.json:12`, `pnpm-lock.yaml:1`.
- **Exact Blockers:**
  - Production CI/CD pipeline usage of this `Dockerfile`, independent lockfile checks, and registry/mirror policy are outside this repository.
  - Target-controlled Docker/pnpm execution is disabled on this Windows host.
- **Validation Plan:**
  - **Local:** In a sandboxed Linux Docker build against a local mock registry with a deliberately mismatched `package.json` range, verify `pnpm install --frozen-lockfile` fails and `|| pnpm install` silently succeeds.
  - **Deployment:** Audit production build pipeline configs/logs; replace `pnpm-lock.yaml*` with `pnpm-lock.yaml`, remove `|| pnpm install`, and pin exact `packageManager` version+sha512 in `package.json`.
