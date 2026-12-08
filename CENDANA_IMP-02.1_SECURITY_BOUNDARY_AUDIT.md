# CENDANA — IMP-02.1: Security Boundary Audit Report

**Tanggal Audit**: 6 Desember 2026  
**Mode Audit**: READ-ONLY (Strict Protection Enforced)  
**Baseline Sistem**: CENDANA v1.0.0 — New Chapter, DEVELOPMENT  
**Rujukan Standar**: TASP V1.0 & CENDANA Master Blueprint Alignment (IMP-01.4)  
**Terminologi Resmi**: 
- *The Imperial Six*: Enam kasta tema visual eksklusif Founder.
- *The Executive Trio*: Tiga tema visual eksklusif Concierge.
- *CADK V1.0*: Soraya Master Character Collection Edition.

---

## 1. Ringkasan Eksekutif

Audit keamanan batas sistem (*Security Boundary Audit*) ini mengevaluasi 10 area kontrol keamanan utama pada CENDANA v1.0.0. Evaluasi dilakukan secara obyektif berdasarkan kode sumber aktual (*server.ts*, *firestore.rules*, *subscription.ts*, dan modul klien) tanpa mengasumsikan bahwa kelulusan unit test merupakan jaminan keamanan 100%.

Meskipun sistem memiliki fondasi keamanan backend yang kuat (seperti isolasi API key Soraya, verifikasi webhook HMAC-SHA256, dan aturan validasi ketat di `firestore.rules`), audit ini mengidentifikasi beberapa risiko arsitektural penting—terutama terkait **eksposur komponen privat dalam bundel SPA publik** dan **kebutuhan arsitektur Authorized Private Delivery** untuk modul administratif Founder dan Concierge.

---

## 2. Hasil Audit 10 Area Kontrol Keamanan

### Area 1: Founder Authentication & Server-Side Authorization
* **File & Lokasi**: `server.ts` (Endpoint `/api/auth/founder-login`, fungsi `verifyFounderPasswordScrypt`, `readClaimedFounderPasswordHash`).
* **Existing Protection**: 
  * Autentikasi Founder menggunakan skema *scrypt password hashing* dengan salt unik di server.
  * Proteksi *rate limiting* berbasis IP untuk mencegah *brute-force attack* pada endpoint login Founder.
  * Verifikasi permanen email superuser di `firestore.rules` (`isSuperuser()`) yang memeriksa `request.auth.token.email_verified == true` terhadap daftar email resmi yang diizinkan (`kstudioproject182@gmail.com`, `iffandedhy182@gmail.com`, `founder@kstudioproject.com`).
* **Security Gap**: 
  * Kredensial teks mentah atau hash scrypt tidak pernah bocor ke klien, namun keamanan sesi sangat bergantung pada kerahasiaan `FOUNDER_LOGIN_PASSWORD` di environment variable server.
* **Risk Level**: **LOW** (Aman dengan mitigasi server-side scrypt & rate limit).
* **Evidence**: Implementasi fungsi `verifyFounderPasswordScrypt` di `server.ts` menggunakan `crypto.scryptSync` dan `crypto.timingSafeEqual` untuk mencegah *timing attack*.
* **Recommended Mitigation**: Pertahankan rotasi berkala untuk `FOUNDER_LOGIN_PASSWORD` dan pastikan environment variable tidak terekspos di log server publik.
* **Verification Status**: **PASS**

---

### Area 2: Firestore Rules & Cross-User Data Isolation
* **File & Lokasi**: `firestore.rules` (Baris 588 hingga 920).
* **Existing Protection**:
  * Default-deny pada root (`allow read, write: if false;`).
  * Validasi kepemilikan ketat (`isOwner(userId)` dan `isVerifiedOwner(userId)`).
  * Enteitment data divalidasi dengan skema ketat per koleksi sub-user (`isValidWallet`, `isValidLoan`, `isValidTransaction`, `isValidCategory`, `isValidSavingsGoal`, `isValidBill`, `isValidDebt`, `isValidInvestment`, dll.).
  * Validasi panjang string, tipe data (`number`, `string`, `bool`, `timestamp`), dan rentang nilai numerik (*bounds checking*).
* **Security Gap**: 
  * Pengguna superuser (`isSuperuser()`) memiliki hak akses baca/tulis universal lintas dokumen pengguna untuk keperluan dukungan teknis dan audit. Jika kredensial superuser disusupi, seluruh data tenant berisiko.
* **Risk Level**: **MEDIUM** (Risiko inheren akun administrator superuser; diringankan oleh verifikasi email ketat).
* **Evidence**: Blok `match /users/{userId}` pada `firestore.rules` mengizinkan `isSuperuser()` melakukan get/list/update/delete.
* **Recommended Mitigation**: Terapkan otentikasi dua faktor (2FA) pada akun Firebase Auth superuser dan aktifkan log audit append-only di Firestore untuk setiap akses administratif lintas user.
* **Verification Status**: **PASS** (dengan catatan mitigasi administratif).

---

### Area 3: Client-Side Role Manipulation & Privilege Escalation
* **File & Lokasi**: `src/utils/subscription.ts` (`resolveSubscriptionState`), `src/App.tsx`, `firestore.rules`.
* **Existing Protection**:
  * `resolveSubscriptionState` mengevaluasi status Pro berdasarkan metadata profil Firestore yang divalidasi server serta klaim token otentikasi.
  * Di level database, klien **tidak dapat** menulis atau meningkatkan status `plan` menjadi `pro` atau `role` menjadi `superuser` pada dokumen `users/{userId}` karena dibatasi oleh aturan `allow create` dan `allow update` di `firestore.rules` (hanya superuser terverifikasi yang dapat mengubah field privilege).
* **Security Gap**: 
  * Klien dapat memodifikasi state lokal di localStorage (misal: flag demo mode), namun hal tersebut tidak memengaruhi data persistence di Firestore karena aturan server-side menolak write tanpa token yang sah.
* **Risk Level**: **LOW**.
* **Evidence**: Aturan update pada `firestore.rules` baris 606-658 secara eksplisit membatasi affected keys yang diizinkan untuk owner reguler (hanya preferensi non-privilege seperti `displayName`, `workspaceName`, `avatarId`, `reminderLeadDays`, `autoReminderEnabled`).
* **Recommended Mitigation**: Pertahankan validasi ketat di `firestore.rules` dan pastikan tidak ada bypass field privileges.
* **Verification Status**: **PASS**

---

### Area 4: Developer API Endpoint Protection
* **File & Lokasi**: `server.ts` (Endpoint `/api/developer/*`).
* **Existing Protection**:
  * Seluruh endpoint developer/superuser di backend (`/api/developer/...`) diwajibkan melewati middleware verifikasi Firebase ID Token (`verifyFirebaseAdminIdToken`) dan pemeriksaan apakah email token tersebut termasuk dalam daftar `SUPERUSER_EMAILS`.
* **Security Gap**: 
  * Jika token Firebase Auth dicuri dari sesi superuser yang aktif, penyerang dapat memanggil API developer selama token belum kadaluwarsa (1 jam).
* **Risk Level**: **MEDIUM**.
* **Evidence**: Implementasi middleware otorisasi superuser di `server.ts` memeriksa header `Authorization: Bearer <token>` dan mencocokkan email dengan daftar superuser terverifikasi.
* **Recommended Mitigation**: Terapkan pendeknya masa berlaku token akses (JWT token expiration) dan pantau anomali alamat IP pada panggilan API developer.
* **Verification Status**: **PASS**

---

### Area 5: Destructive Action Protection
* **File & Lokasi**: `src/components/tabs/SuperuserConsoleTab.tsx`, `server.ts`.
* **Existing Protection**:
  * Operasi destruktif seperti reset data pengguna atau penghapusan akun memerlukan konfirmasi interaktif ganda dari pengguna (ketik konfirmasi teks atau PIN).
  * Endpoint backend untuk tindakan administratif divalidasi dengan otorisasi superuser ketat.
* **Security Gap**: 
  * Tindakan penghapusan massal bersifat ireversibel di level database tanpa snapshot backup sebelumnya.
* **Risk Level**: **LOW** (Aman secara akses; memerlukan kehati-hatian operasional).
* **Evidence**: Dialog konfirmasi destruktif di `SuperuserConsoleTab.tsx` dan pembatasan endpoint hapus di backend.
* **Recommended Mitigation**: Pastikan fitur automated backup harian Firestore aktif di Google Cloud Console.
* **Verification Status**: **PASS**

---

### Area 6: Public JavaScript Bundle & Private Component Exposure
* **File & Lokasi**: `vite.config.ts`, `src/App.tsx`, seluruh direktori `src/components/`.
* **Existing Protection**:
  * Tidak ada API key klien yang terekspos di bundel frontend (terverifikasi oleh unit test `releaseSync.test.ts`).
* **Security Gap (CRITICAL)**:
  * Sesuai koreksi tegas Founder pada IMP-01.4, **Dynamic imports dan lazy loading (`React.lazy()`) BUKAN mekanisme otorisasi**. Saat ini, seluruh komponen antarmuka admin (seperti `SuperuserConsoleTab`, `DeveloperMediaStudio`, dll.) dikompilasi oleh Vite ke dalam bundel JavaScript SPA publik di folder `dist/assets/*`. Meskipun dirender bersyarat dengan `if (!isSuperuser) return null`, kode sumber komponen, nama endpoint privat, dan logika internal tetap dapat dibaca oleh siapa saja yang melakukan inspeksi pada file JS publik di browser DevTools (*reverse engineering*).
* **Risk Level**: **CRITICAL**.
* **Evidence**: Struktur direktori build `dist/assets/` menggabungkan seluruh komponen dalam chunk SPA monolitik.
* **Recommended Mitigation**: Sesuai arsitektur *Authorized Private Delivery* (Fase P0), modul privat Founder dan Concierge wajib dipisahkan dari bundel publik `dist/`, disimpan di server terisolasi, dan hanya dikirimkan ke klien setelah handshake otorisasi server tervalidasi.
* **Verification Status**: **FAIL** (Memerlukan implementasi Authorized Private Delivery).

---

### Area 7: PWA Precache & Runtime Cache
* **File & Lokasi**: `vite.config.ts` (Konfigurasi `VitePWA`, `generateSW`).
* **Existing Protection**:
  * PWA dikonfigurasi dengan Workbox *generateSW* untuk caching aset statis dan offline resilience.
* **Security Gap**: 
  * Karena komponen admin masih tergabung dalam bundel frontend utama, Service Worker PWA (`sw.js`) berpotensi ikut menyimpan (*precache*) aset-aset tersebut ke dalam cache penyimpanan lokal browser (*IndexedDB/CacheStorage*).
* **Risk Level**: **HIGH**.
* **Evidence**: Manifest precache workbox mencakup seluruh entry di direktori `dist/`.
* **Recommended Mitigation**: Konfigurasikan *denylist* atau pola pengecualian pada plugin `VitePWA` di `vite.config.ts` agar aset atau chunk privat tidak pernah dimasukkan ke dalam precache Service Worker publik.
* **Verification Status**: **FAIL** (Perlu penyesuaian konfigurasi cache PWA).

---

### Area 8: Session Expiration, Logout & Access Revocation
* **File & Lokasi**: `src/App.tsx`, Firebase Auth Client SDK.
* **Existing Protection**:
  * Sesi autentikasi ditangani langsung oleh Firebase Auth SDK dengan pengelolaan token ID otomatis dan mekanisme *persistence*.
  * Tombol keluar (*Logout*) membersihkan state lokal aplikasi dan memanggil `signOut(auth)`.
* **Security Gap**: 
  * Jika hak akses superuser atau Pro seorang pengguna dicabut di backend/Firestore, perubahan tidak langsung membatalkan JWT token aktif yang sudah diterbitkan Firebase Auth hingga token tersebut kedaluwarsa atau divalidasi ulang secara berkala.
* **Risk Level**: **MEDIUM**.
* **Evidence**: Penggunaan standar Firebase Auth client session management.
* **Recommended Mitigation**: Terapkan *token refresh validation* berkala atau *custom claims check* di endpoint backend untuk mendeteksi pencabutan hak akses secara *near real-time*.
* **Verification Status**: **PASS** (dengan catatan optimalisasi token validation).

---

### Area 9: Payment Webhook & Soraya API Security
* **File & Lokasi**: `server.ts` (Endpoint `/api/webhooks/payment`, `/api/ai/advisor`).
* **Existing Protection**:
  * Webhook pembayaran Lynk.id diverifikasi menggunakan tanda tangan digital HMAC-SHA256 (`LYNK_MERCHANT_KEY`) untuk mencegah pemalsuan (*spoofing*).
  * Kunci API Soraya (`GEMINI_API_KEY`) disimpan 100% di server (`process.env.GEMINI_API_KEY`) dan **tidak pernah** terekspos ke kode klien.
  * Rate-limiting diterapkan pada endpoint AI untuk mencegah kehabisan kuota (*quota exhaustion*).
* **Security Gap**: 
  * Tidak ada celah eksposur kunci AI di sisi klien; seluruh komunikasi AI melalui server proxy internal.
* **Risk Level**: **LOW** (Sangat aman).
* **Evidence**: Pemeriksaan pada `server.ts` dan pengujian unit test keamanan (*Security check: frontend source and vite.config.ts never expose GEMINI_API_KEY*).
* **Recommended Mitigation**: Pertahankan isolasi kunci di server dan lakukan audit log webhook secara berkala.
* **Verification Status**: **PASS**

---

### Area 10: Backup, Recovery & Rollback Readiness
* **File & Lokasi**: Konfigurasi Google Cloud / Firestore Automated Backups.
* **Existing Protection**:
  * Mengandalkan infrastruktur managed database Firebase Firestore yang memiliki redundansi tinggi dan opsi pencadangan otomatis Google Cloud.
* **Security Gap**: 
  * Belum ada skrip *disaster recovery* otomatis atau dokumentasi prosedur *rollback* instan di tingkat aplikasi jika terjadi korupsi data massal.
* **Risk Level**: **MEDIUM**.
* **Evidence**: Konfigurasi proyek Firebase belum menyertakan skrip backup lokal terjadwal.
* **Recommended Mitigation**: Buat prosedur operasional standar (SOP) *Disaster Recovery* dan aktifkan ekspor otomatis harian Firestore ke Cloud Storage bucket.
* **Verification Status**: **NOT VERIFIED** (Bergantung pada konfigurasi konsol Google Cloud eksternal).

---

## 3. Rekomendasi Tindakan Perbaikan Berdasarkan Prioritas

Mengacu pada arahan Founder (*Security & Private Architecture First / P0*), tindakan perbaikan mendesak yang harus dilakukan sebelum rilis produksi penuh adalah:

1. **Implementasi Authorized Private Delivery (P0)**:
   * Memisahkan kode dan aset antarmuka administratif (Founder & Concierge) dari bundel publik SPA `dist/`.
   * Mengembangkan jalur pengiriman modul privat yang dienkripsi dan diotorisasi melalui backend handshake.
2. **Hardening PWA Precache Denylist (P0)**:
   * Menambahkan aturan pengecualian pada `vite.config.ts` (`vite-plugin-pwa`) untuk memastikan tidak ada artefak administratif yang tersimpan di cache lokal browser pengguna umum.
3. **Peningkatan Audit Logging (P1)**:
   * Membangun sistem *append-only audit log* di koleksi Firestore terisolasi untuk merekam setiap aksi administratif yang dilakukan oleh Founder atau agen Concierge yang ditunjuk.

---

## 4. Pernyataan Kepatuhan Strict Protection

Audit ini dilaksanakan dengan **kepatuhan mutlak** terhadap protokol *Strict Protection*:
* 0 file source code diubah.
* 0 perubahan UI, aset, atau database.
* 0 eksekusi perintah destruktif.
* 0 eksposur kredensial atau rahasia (*secrets*).

---

*Laporan audit batas keamanan ini disimpan secara resmi pada `CENDANA_IMP-02.1_SECURITY_BOUNDARY_AUDIT.md`. Sistem berhenti dan menunggu persetujuan Founder.*
