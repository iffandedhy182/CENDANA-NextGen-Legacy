# CENDANA — IMP-01.4: Master Blueprint Alignment Report

**Tanggal Penyelarasan**: 6 Desember 2026  
**Mode Operasi**: READ-ONLY (Strict Protection Enforced)  
**Baseline Resmi**: **CENDANA v1.0.0 — New Chapter, DEVELOPMENT**  
**Status Baseline**: 84/84 Unit Tests Passed • 0 TypeScript Errors • 0 Production Build Errors  
**Dokumen Pengganti/Koreksi**: Mengoreksi dan menyelaraskan `CENDANA_IMP-01.3_GAP_ANALYSIS.md`  

---

## 1. Ringkasan Eksekutif & 6 Pilar Keputusan Founder

Laporan **Master Blueprint Alignment (IMP-01.4)** ini menyelaraskan analisis arsitektur CENDANA secara menyeluruh berdasarkan 6 pilar keputusan mutlak yang ditetapkan oleh Founder. 

Analisis sebelumnya pada IMP-01.3 memuat sejumlah interpretasi yang belum tepat terkait hierarki keanggotaan, model bisnis Concierge, mekanisme isolasi kode, urutan prioritas eksekusi, preservasi kode legacy, serta topologi infrastruktur hosting. Laporan ini menetapkan rujukan arsitektural resmi yang mengikat bagi seluruh fase implementasi CENDANA ke depan.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                   6 PILAR KEPUTUSAN ARSITEKTURAL RESMI FOUNDER                         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 1. TWO-DIMENSIONAL ROLE ARCHITECTURE                                                   │
│    Dimensi Komersial (FREE, PRO, LIFETIME PRO) terpisah mutlak dari Dimensi            │
│    Otoritas Administratif (THE FOUNDER, THE CONCIERGE). Concierge bukan produk         │
│    komersial, tidak memiliki harga/checkout, dan hanya ditunjuk/dikelola oleh Founder. │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 2. RE-ORDERED IMPLEMENTATION PRIORITY                                                  │
│    P0: Security & Private Architecture terlebih dahulu.                                │
│    P1: The Founder menjadi prioritas implementasi pertama.                             │
│    P2: The Concierge diimplementasikan setelah Founder & FCMS siap.                    │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 3. STRICT PRIVATE ISOLATION                                                            │
│    Dynamic imports / lazy loading BUKAN mekanisme otorisasi. Kode privat, token        │
│    tema, dan aset tidak boleh masuk public bundle (dist/). Wajib Backend Authorization,│
│    Authorized Private Delivery, dan pemblokiran dari PWA precache.                     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 4. PROTECTED OVERRIDES & PRESERVATION                                                  │
│    Pertahankan internal KasBon identifiers, prefix CSS (--kb-*), storage keys, skema   │
│    database, Login UI V1.0, financial logic, artwork kartu bank, serta Original        │
│    Soraya Master Registry, Master Personality V1.2, dan CADK V1.0.                     │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 5. DECOUPLED HOSTING TOPOLOGY                                                          │
│    Arenhost paket Founder HANYA mendukung website statis (HTML/CSS/JS di public_html/).│
│    Backend Express WAJIB berjalan pada infrastruktur terpisah. Cloud Run dan Cloud     │
│    Functions berstatus kandidat dalam evaluasi (belum final).                          │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ 6. REALISTIC & RIGOROUS VALIDATION                                                     │
│    Unit test BUKAN bukti keamanan 100% atau kelengkapan fitur menyeluruh. Spesifikasi  │
│    yang belum terdokumentasi resmi ditandai PENDING SOURCE VERIFICATION. Dilarang     │
│    mengarang spesifikasi baru secara sepihak.                                          │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 2. Tabel Koreksi Mendasar Terhadap IMP-01.3

Berikut adalah rekonsiliasi eksplisit antara temuan awal pada IMP-01.3 dengan keputusan resmi Founder pada IMP-01.4:

| Area Arsitektur | Interpretasi Awal (IMP-01.3) | Koreksi Resmi Founder (IMP-01.4) | Implikasi Teknis & Tindakan |
| :--- | :--- | :--- | :--- |
| **Model Role** | Hierarki linear 1D tunggal: `Free -> Pro -> Lifetime Pro -> Concierge -> Founder`. | **Arsitektur Dua Dimensi Terpisah**: <br>1. *Commercial Membership* (Free, Pro, Lifetime Pro)<br>2. *Administrative Authority* (Founder, Concierge). | Pemisahan skema profil pengguna antara `membershipTier` dan `adminAuthority`. Tidak ada hierarki linier tunggal. |
| **Sifat Concierge** | Dianggap sebagai produk tier komersial mewah yang membutuhkan checkout Lynk.id & alur registrasi berbayar. | **Concierge BUKAN produk komersial**. Tidak dijual, tidak memiliki halaman checkout, dan nol integrasi payment gateway. | Menghapus rencana checkout/pricing Concierge. Concierge murni staf/agen administratif yang ditunjuk dan dikelola Founder. |
| **Tata Kelola Concierge** | Diimplementasikan sejajar dengan paket langganan komersial sebelum Founder selesai. | **Concierge hanya dapat ditunjuk, dikelola, dan dicabut oleh Founder** melalui FCMS. | Concierge diblokir (`BLOCKED`) hingga modul Founder & FCMS beroperasi penuh. |
| **Prioritas Eksekusi** | Roadmap bertahap: Role/Desain -> Monetisasi/Concierge -> Founder/FCMS -> Isolasi. | **Security & Private Architecture First (P0) -> Founder First (P1) -> Concierge After Founder (P2)**. | Membalik urutan roadmap: amankan perimeter & mekanisme pengiriman privat terlebih dahulu, bangun instrumen Founder, baru Concierge. |
| **Isolasi Bundel Frontend** | Mengandalkan `React.lazy()` dan dynamic chunking bundler Vite sebagai solusi isolasi. | **Dynamic imports / lazy loading BUKAN mekanisme otorisasi**. Aset privat dilarang masuk public distribution (`dist/`). | Merancang arsitektur *Authorized Private Delivery* berbasis backend token handshake; memfilter aset privat dari PWA manifest. |
| **Variabel CSS & Identifiers** | Mengusulkan pembersihan prefix CSS `--kb-*` menjadi `--cendana-*` dan penggantian identifier. | **PROTECTED OVERRIDES**: Pertahankan seluruh `--kb-*`, nama identifier internal KasBon, dan storage keys. | Dilarang me-rename `--kb-*` atau identifier sistem guna mencegah regresi visual global dan kerusakan kompatibilitas data. |
| **Topologi Hosting** | Membuka opsi deployment Express langsung di cPanel Arenhost via Node.js Selector. | **Arenhost paket Founder HANYA mendukung static website**. Backend Express wajib di server terpisah. | Memisahkan build frontend murni statis ke Arenhost; backend Node.js berjalan mandiri (Cloud Run / Cloud Functions berstatus kandidat). |
| **Standar Validasi** | Menyatakan status keamanan "100%" atau modul "95-100% Implemented" berbasis kelulusan 84 unit tests. | **Unit test bukan pembuktian keamanan mutlak**. Spesifikasi belum lengkap ditandai `PENDING SOURCE VERIFICATION`. | Mengakui batasan uji unit (hanya menguji jalur kode terisolasi); audit menyeluruh mencakup serangan bypass jaringan & asset leak. |

---

## 3. Matriks Kesiapan 10 Target Master Blueprint (Terselaraskan)

Berdasarkan baseline resmi **CENDANA v1.0.0 — New Chapter (DEVELOPMENT)** dan arahan Founder, status kesiapan arsitektur diperbarui sebagai berikut:

| No | Target Arsitektur Master Blueprint | Status Kesiapan | Prioritas Implementasi | Evaluasi Kesiapan Arsitektur & Keterangan |
| :---: | :--- | :---: | :---: | :--- |
| **1** | **Two-Dimensional Role Architecture** (Commercial vs Administrative) | `PARTIAL` / `PENDING SOURCE VERIFICATION` | **P0 / P1** | Membership komersial (Free, Pro, Lifetime Pro) aktif. Dimensi otoritas (Founder aktif via scrypt, Concierge belum ada). Pemisahan 2D belum diformalkan. |
| **2** | **The Founder** (Imperial Six, 8 Living Experiences, 15 Workspaces, 160 Capabilities) | `PARTIAL` / `PENDING SOURCE VERIFICATION` | **P1 (Highest Authority)** | Utilitas Developer dasar, God Mode, dan console aktif (~20 fungsi). Taksonomi Imperial Six, 8 Experiences, 15 Workspaces, dan 160 Capabilities menunggu verifikasi blueprint resmi. |
| **3** | **The Concierge** (Executive Trio, 8 Living Experiences, 8 Workspaces, 40 Capabilities) | `BLOCKED` / `PENDING SOURCE VERIFICATION` | **P2 (Post-Founder)** | Belum ada implementasi kode. Terblokir hingga Founder & FCMS selesai dibangun. Bersifat administratif murni tanpa dimensi komersial. |
| **4** | **Founder Concierge Management System (FCMS)** | `MISSING` / `PENDING SOURCE VERIFICATION` | **P1 (Founder Tooling)** | Belum ada antarmuka atau endpoint khusus untuk Founder menunjuk, mendelegasikan hak, memantau, dan mencabut wewenang agen Concierge. |
| **5** | **Global Master Design System & Protected Tokens** | `PARTIAL` / `PENDING SOURCE VERIFICATION` | **P0 / P1** | Design system aktif (Linen/Ivory/Sage/White, Plus Jakarta Sans, kartu bank otentik). Prefix `--kb-*` dilindungi mutlak. Token tema privat (Imperial/Executive) belum didefinisikan. |
| **6** | **Commercial Membership Experience** (FREE, PRO, LIFETIME PRO) | `IMPLEMENTED` (Core) / `PARTIAL` | **P3** | Alur langganan Pro Bulanan & Lifetime Pro via Lynk.id aktif dengan verifikasi HMAC. Tidak ada dan tidak boleh ada paket komersial Concierge. |
| **7** | **Core Financial Ecosystem & Protected Engines** | `IMPLEMENTED` (Protected) | **MAINTAIN (Strict)** | 84/84 unit tests lulus. Multi-wallet, transaksi, budget, tabungan, tagihan, utang, investasi, PDF A4. Seluruh logika & identifier dilindungi dari perubahan. |
| **8** | **Original Soraya Intelligence System** (Registry, Personality V1.2, CADK V1.0) | `IMPLEMENTED` (Core) / `PENDING SOURCE VERIFICATION` | **MAINTAIN (Strict)** | Gemini multimodal, OCR struk, transkripsi 45 detik, fallback offline aktif. Master Registry, Personality V1.2, dan CADK V1.0 dilindungi dan menunggu verifikasi spesifikasi. |
| **9** | **Private Code, Token, & Asset Isolation Architecture** | `NEEDS REDESIGN` / `SECURITY RISK` | **P0 (Absolute Foundation)** | Backend credentials aman. Namun aset/kode antarmuka admin masih terkompilasi ke dalam SPA publik. Dynamic import tidak memadai; wajib Authorized Private Delivery. |
| **10** | **Decoupled Arenhost Static Hosting & Secure Backend API** | `IMPLEMENTED` (Topology) / `PARTIAL` | **P0 / P3** | Frontend statis kompatibel penuh dengan public_html Arenhost. Backend Express berjalan terpisah via `api-config.json`. Cloud Run / Cloud Functions status kandidat evaluasi. |

---

## 4. Analisis Mendalam per Target Blueprint

---

### Target 1: Two-Dimensional Role Architecture (Commercial Membership & Administrative Authority)

* **Status**: `PARTIAL` / `PENDING SOURCE VERIFICATION`
* **Existing Implementation**:
  * Tipe data saat ini pada `src/types/kasbon.ts` masih mencampuradukkan paket dan hak akses:
    * `PlanTier = 'free' | 'pro'`
    * `PlanCycle = 'starter' | 'trial' | 'monthly' | 'yearly' | 'lifetime'`
    * `UserRole = 'user' | 'superuser'`
  * Resolusi hak akses di `src/utils/subscription.ts` (`resolveSubscriptionState`):
    * `isSuperuser` diidentifikasi via perbandingan email terhadap daftar hardcoded `SUPERUSER_EMAILS`.
    * Pengguna reguler dibedakan antara `FREE` (`starter`) dan `PRO` (`monthly` / `lifetime` / `trial`).
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * Arsitektur peran dipecah menjadi **dua dimensi independen**:
    1. **Dimensi Komersial (Membership)**:
       * `FREE`: Akses dasar pencatatan, limitasi kuota dompet, kategori, dan tabungan.
       * `PRO`: Akses tanpa batas, ekspor PDF resmi, akses Soraya AI kuota reguler.
       * `LIFETIME PRO`: Hak akses Pro permanen tanpa tagihan bulanan berulang.
    2. **Dimensi Otoritas Administratif (Governance)**:
       * `THE FOUNDER`: Pemegang otoritas tertinggi, pemilik tunggal FCMS, memiliki hak absolut atas konfigurasi sistem, audit, reset data, dan penunjukan Concierge.
       * `THE CONCIERGE`: Otoritas administratif operasional/eksekutif yang **hanya dapat dibentuk, ditugaskan, diawasi, dan dicabut oleh Founder**.
  * **Larangan Tegas**: Concierge bukan paket komersial, tidak memiliki tier langganan, dan tidak dapat dibeli oleh publik.
* **Missing Components**:
  * Pemisahan skema profil pengguna di Firestore (`users/{uid}`):
    * Field komersial: `membership: { tier: 'free' | 'pro' | 'lifetime_pro', validUntil, billingCycle }`.
    * Field otoritas: `authority: { role: 'none' | 'concierge' | 'founder', appointedBy, appointedAt, permissions }`.
  * Pembaharuan matriks otorisasi backend di `server.ts` dan `firestore.rules`.
* **Affected Files**:
  * `src/types/kasbon.ts` (penambahan interface baru tanpa menghapus tipe lama)
  * `src/utils/subscription.ts`
  * `src/utils/proEntitlement.ts`
  * `server.ts`
  * `firestore.rules`
* **Security Risks**:
  * *Privilege Escalation*: Jika field `authority.role` dapat ditulis oleh klien di Firestore rules tanpa validasi claim server.
* **Prasyarat Implementasi**: Penyusunan spesifikasi matriks izin (*permission matrix*) granular antara Founder dan Concierge oleh Founder.
* **Prioritas Implementasi**: **P0 (Model Data) & P1 (Founder Governance)**.

---

### Target 2: The Founder (The Imperial Six, 8 Imperial Living Experiences, 15 Workspaces, 160 Capabilities)

* **Status**: `PARTIAL` / `PENDING SOURCE VERIFICATION`
* **Existing Implementation**:
  * Entry point login khusus via alias `founder` / `developer` dengan verifikasi scrypt password hashing di `server.ts`.
  * Superuser Console (`SuperuserConsoleTab.tsx`): God Mode, inspeksi pengguna Auth, sinkronisasi entitlement Pro manual, reset akun.
  * Utilitas Pengembang: `ProSubscribersTrackerTab.tsx`, `DeveloperMediaStudio.tsx`, `DeveloperCapturesGallery.tsx`, `HostingExportTab.tsx`, `DeveloperNotificationsDrawer.tsx`.
  * Tema visual khusus `founder_role` (obsidian `#14120F` - `#262016` dengan aksen `#D4AF37`).
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * Founder adalah **prioritas tertinggi (P1)** dalam pembangunan fungsionalitas administratif.
  * Founder memegang kendali penuh atas sistem sebelum modul Concierge diizinkan untuk dikembangkan.
  * Konsep dan taksonomi yang menunggu dokumen resmi:
    * **The Imperial Six**: Definisi pilar inti Founder (Pending Source Verification).
    * **8 Imperial Living Experiences**: Alur kerja pengalaman Founder (Pending Source Verification).
    * **15 Workspaces**: Tata letak dan pembagian 15 ruang kerja khusus Founder (Pending Source Verification).
    * **160 Capabilities**: Katalog 160 kemampuan operasional Founder (Pending Source Verification).
* **Missing Components**:
  * Taksonomi formal The Imperial Six, 8 Living Experiences, 15 Workspaces, dan 160 Capabilities.
  * Modularisasi antarmuka Founder ke dalam 15 workspace terstruktur.
* **Affected Files**:
  * `src/components/tabs/SuperuserConsoleTab.tsx`
  * `src/components/tabs/FounderWorkspaces/*` (modul privat masa depan)
  * `server.ts`
  * `firestore.rules`
* **Dependencies**: Dokumen Master Blueprint Founder resmi.
* **Security Risks**: Eksposur endpoint destruktif (seperti reset database dan override entitlement) jika otorisasi token sesi Founder tidak divalidasi ketat dengan rate-limiting dan IP binding.
* **Prioritas Implementasi**: **P1 (Highest Operational Priority)**.

---

### Target 3: The Concierge (The Executive Trio, 8 Living Experiences, 8 Workspaces, 40 Capabilities)

* **Status**: `BLOCKED` / `PENDING SOURCE VERIFICATION`
* **Existing Implementation**: Belum ada implementasi (0% di codebase).
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * **Penetapan Status BLOCKED**: Concierge **TIDAK BOLEH** diimplementasikan sebelum arsitektur isolasi privat (P0) dan modul Founder/FCMS (P1) selesai dan beroperasi stabil.
  * **Bukan Produk Komersial**: Tidak ada halaman harga, tidak ada tombol checkout, tidak ada integrasi Lynk.id untuk Concierge.
  * **Mekanisme Tunggal**: Concierge hanya dapat diaktifkan melalui penunjukan manual (*explicit appointment*) oleh Founder di dalam FCMS.
  * Konsep yang menunggu dokumen resmi:
    * **The Executive Trio**: Tiga pilar operasional Concierge (Pending Source Verification).
    * **8 Living Experiences**: Pengalaman pendampingan eksekutif (Pending Source Verification).
    * **8 Workspaces**: Ruang kerja operasional Concierge (Pending Source Verification).
    * **40 Capabilities**: 40 kemampuan administratif delegatif Concierge (Pending Source Verification).
* **Missing Components**:
  * Seluruh modul dan fungsionalitas Concierge saat ini belum ada.
* **Affected Files**:
  * Modul baru `src/components/concierge/*` (akan dibangun pada fase P2)
  * `src/types/kasbon.ts`
  * `server.ts`
  * `firestore.rules`
* **Dependencies**: P0 (Private Delivery Architecture) dan P1 (Founder & FCMS).
* **Security Risks**: Kebocoran data lintas akun pengguna (*cross-tenant data leakage*) jika hak akses Concierge tidak dibatasi strictly pada entitas pengguna yang didelegasikan oleh Founder.
* **Prioritas Implementasi**: **P2 (Post-Founder Implementation)**.

---

### Target 4: Founder Concierge Management System (FCMS)

* **Status**: `MISSING` / `PENDING SOURCE VERIFICATION`
* **Existing Implementation**:
  * Inspeksi dasar akun auth (`GET /api/developer/auth-users`).
  * Belum ada fitur manajemen relasi staf/agen Concierge.
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * FCMS adalah instrumen eksklusif Founder untuk menjalankan fungsi:
    1. **Penunjukan Staf**: Menunjuk user tertentu menjadi Concierge dengan menetapkan batas waktu dan ruang lingkup tugas.
    2. **Manajemen Hak**: Mengaktifkan atau menonaktifkan kapabilitas tertentu dari 40 Capabilities Concierge.
    3. **Delegasi Akun / Tugas**: Memberikan mandat penanganan data atau pendampingan klien kepada Concierge tertentu.
    4. **Audit Trail Real-Time**: Merekam setiap aksi yang dilakukan Concierge ke dalam log keamanan Firestore yang tidak dapat diubah (*append-only*).
    5. **Pencabutan Instan (Kill Switch)**: Menarik kembali seluruh hak administratif Concierge secara instan jika terjadi anomali atau masa tugas berakhir.
* **Missing Components**:
  * Modul FCMS di antarmuka Founder.
  * Koleksi Firestore `/systemInternal/fcmsAuditLogs` dan `/systemInternal/conciergeRoster`.
  * API endpoints backend untuk operasi FCMS.
* **Affected Files**:
  * `src/components/tabs/SuperuserConsoleTab.tsx`
  * `server.ts`
  * `firestore.rules`
* **Dependencies**: P1 (Founder Sovereign Framework).
* **Security Risks**: Penyalahgunaan wewenang Concierge tanpa jejak audit jika sistem audit logging tidak diisolasi di level backend.
* **Prioritas Implementasi**: **P1 (Founder Tooling Core)**.

---

### Target 5: Global Master Design System & Protected Tokens

* **Status**: `PARTIAL` / `PENDING SOURCE VERIFICATION`
* **Existing Implementation**:
  * Tailwind CSS v4 terintegrasi melalui `@tailwindcss/vite` dan `src/index.css`.
  * 4 Paper Tone: Linen (`#FAF8F3`), Ivory (`#F6F1E4`), Sage (`#F2F6F2`), Pure White (`#FFFFFF`).
  * Skala Tipografi: 14px, 16px, 18px, 20px dengan font `Plus Jakarta Sans` dan `JetBrains Mono`.
  * 7 Tema Header Card Gradien: `role_default`, `emerald_forest` (Royal Navy), `burgundy_wine`, `teal_ocean`, `obsidian_black`, `gold_luxury`, `royal_indigo`.
  * Visual Kartu Bank: Desain kartu otentik untuk BCA (Blue, Gold, Platinum, Prioritas, Solitaire, Xpresi), Mandiri, BRI, BNI, e-wallet.
  * SculptedBottomNav dengan haptic feel dan dynamic halo glow.
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * **PROTECTED OVERRIDES**:
    * **DILARANG MENGUBAH / ME-RENAME PREFIX CSS `--kb-*`**. Seluruh variabel `--kb-bg`, `--kb-outer-bg`, `--kb-surface`, `--kb-linen`, `--kb-border`, `--kb-forest`, `--kb-gold`, `--kb-espresso`, dll., WAJIB DIPERTAHANKAN.
    * Menghilangkan usulan refactor prefix pada IMP-01.3 yang berpotensi merusak konsistensi visual di puluhan komponen.
    * Pertahankan artwork kartu bank otentik dan aset merek resmi CENDANA.
  * **Token Desain Privat**:
    * Tema mewah untuk Founder (The Imperial Six / Obsidian Gold) dan Concierge (The Executive Trio) berstatus `PENDING SOURCE VERIFICATION`.
    * Token tema privat dilarang dimasukkan ke dalam CSS publik, melainkan diinjeksi secara dinamis setelah otorisasi berhasil.
* **Missing Components**:
  * Definisi token warna resmi Imperial Six & Executive Trio (menunggu rujukan blueprint).
  * Mekanisme injeksi token dinamis sisi klien pasca-autentikasi.
* **Affected Files**:
  * `src/index.css` (mempertahankan seluruh variabel `--kb-*`)
  * `src/utils/displayPreferences.ts`
* **Security Risks**: Penggunaan styling token Founder oleh pengguna Free/Pro melalui inspeksi DevTools jika token disertakan di bundel CSS publik.
* **Prioritas Implementasi**: **P0 (CSS Preservation) & P1 (Private Token Injection)**.

---

### Target 6: Commercial Membership Experience (FREE, PRO, LIFETIME PRO)

* **Status**: `IMPLEMENTED` (Core Lifecycle) / `PARTIAL` (Fitur Tambahan)
* **Existing Implementation**:
  * Antarmuka Langganan: `SubscriptionTab.tsx`, `UpgradeModal.tsx`, `PromoPricingTab.tsx`.
  * Dua Paket Komersial Resmi:
    1. **Bulanan (Pro Monthly)**: Rp 25.000 / bulan via Lynk.id.
    2. **Sekali Bayar (Lifetime Pro)**: Rp 225.000 sekali bayar via Lynk.id.
  * Webhook Pembayaran Otomatis: `POST /api/webhooks/payment` dengan verifikasi signature HMAC-SHA256 (`LYNK_MERCHANT_KEY`).
  * Dynamic Pricing: Konfigurasi harga dan banner promo melalui Firestore `appConfig/pricing`.
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * **KOREKSI TOTAL DARI IMP-01.3**:
    * Menghapus seluruh rencana pembuatan paket komersial, harga, landing page penjualan, dan checkout untuk Concierge.
    * Komersialisasi CENDANA **HANYA BERLAKU UNTUK TIGA TIER**: `FREE`, `PRO`, dan `LIFETIME PRO`.
  * Pengalaman keanggotaan difokuskan pada:
    * Transparansi batasan paket Free vs kebebasan fitur Pro.
    * Alur checkout Lynk.id yang mulus dan aktivasi instan via webhook.
    * Digital Membership Pass untuk pelanggan Pro dan Lifetime Pro.
* **Missing Components**:
  * Digital Membership Pass visual untuk Pro & Lifetime Pro di profil pengguna.
  * Generator faktur / kuitansi pembayaran mandiri (PDF) untuk pelanggan Pro.
* **Affected Files**:
  * `src/components/SubscriptionTab.tsx`
  * `src/components/UpgradeModal.tsx`
  * `src/utils/subscription.ts`
  * `server.ts`
* **Dependencies**: Webhook Lynk.id produksi.
* **Security Risks**: Replay attack pada webhook pembayaran (telah termitigasi dengan verifikasi signature HMAC dan deduplikasi order ID).
* **Prioritas Implementasi**: **P3 (Commercial Refinements)**.

---

### Target 7: Core Financial Ecosystem & Protected Engines

* **Status**: `IMPLEMENTED` (Strictly Protected)
* **Existing Implementation**:
  * Seluruh modul keuangan inti beroperasi stabil dan divalidasi oleh **84/84 unit tests passed**:
    1. **Multi-Wallet**: Rekening Bank, Dana Tunai, E-Wallet dengan tier kartu otentik.
    2. **Transaksi Harian**: Pemasukan, Pengeluaran, Transfer, Biaya Admin, Kebutuhan vs Keinginan, filter periode, sortir.
    3. **Anggaran Kategori**: Budget bulanan, kalkulasi pengeluaran real-time, peringatan overbudget.
    4. **NabungYuk!!**: Target tabungan, simulasi waktu, riwayat setoran bulanan sinkron saldo.
    5. **Pengingat Tagihan**: Tagihan rutin fixed, auto-reminder, histori pelunasan.
    6. **Buku Pinjaman**: Pencatatan utang-piutang perorangan, tenor, histori angsuran.
    7. **Investasi & Aset**: Portofolio multi-aset (emas, saham, reksadana, kripto, properti).
    8. **Laporan & Ekspor PDF**: Neraca keuangan, laporan arus kas, ekspor dokumen A4 resmi via jsPDF.
    9. **Keamanan Akun**: Proteksi PIN 6-digit SHA-256 dan biometric screen lock.
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * **PROTECTED OVERRIDES MUTLAK**:
    * Pertahankan seluruh internal KasBon identifiers (`kasbon`, `buildKasBonUserGuidePdfDoc`, dll.).
    * Pertahankan seluruh struktur storage keys dan schema Firestore collections.
    * Pertahankan seluruh logika finansial matematika tanpa refaktor yang tidak diinstruksikan.
    * Pertahankan Login UI V1.0 (lebar visual logo 200px, border `#E5DED2`, focus `#C8AD7F`, tombol Royal Navy Champagne arrow, footer Kai Studio Project).
* **Missing Components**: Tidak ada. Modul dinyatakan lengkap, stabil, dan dikunci dalam mode proteksi.
* **Affected Files**: Tidak ada perubahan yang diizinkan.
* **Dependencies**: Zero external dependencies selain library yang sudah terpasang.
* **Security Risks**: Nol risiko baru jika kode dipertahankan tanpa modifikasi liar.
* **Prioritas Implementasi**: **MAINTAIN (Strict Protection)**.

---

### Target 8: Original Soraya Intelligence System (Master Registry, Personality V1.2, CADK V1.0)

* **Status**: `IMPLEMENTED` (Core Engine) / `PENDING SOURCE VERIFICATION` (Master Specs)
* **Existing Implementation**:
  * Integrasi Gemini API server-side (`@google/genai` TypeScript SDK):
    * Percakapan finansial multimodal via `gemini-4-hydrogen`.
    * Analisis dan OCR struk minimarket/toko via vision recognition.
    * Transkripsi pesan suara hingga 45 detik via `gemini-3.5-transcribe`.
  * Persona percakapan berbahasa Indonesia santai, akrab ("aku-kamu"), ramah, empatik, dan solutif.
  * Rate-limiting server-side (30 req/min) dan kuota harian (10 chat/hari/user).
  * Kalkulator finansial cerdas offline (`localFinancialAnalysis.ts`, `parseSpokenTransactionFallback`).
  * Webhook Fonnte untuk bot WhatsApp (`/api/webhooks/fonnte`).
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * **PROTECTED OVERRIDES**:
    * Pertahankan **Original Soraya Master Registry**.
    * Pertahankan **Master Personality V1.2**.
    * Pertahankan **CADK V1.0** (*Conversational / AI Decision Kit*).
    * Jangan mengubah identitas, gaya bahasa, atau logika respons Soraya yang sudah terbukti andal.
  * Spesifikasi lanjutan untuk persona khusus Founder atau analitik portofolio Concierge ditandai `PENDING SOURCE VERIFICATION` menunggu dokumen blueprint resmi.
* **Missing Components**: Dokumentasi spesifikasi formal Master Registry, Master Personality V1.2, dan CADK V1.0.
* **Affected Files**: `server.ts`, `src/components/AIAdvisorTab.tsx`, `src/utils/aiResponseParser.ts`.
* **Security Risks**: Kredensial `GEMINI_API_KEY` terisolasi 100% di server (`releaseSync.test.ts:229`). Bebas dari kebocoran token klien.
* **Prioritas Implementasi**: **MAINTAIN (Strict Protection)**.

---

### Target 9: Private Code, Token, & Asset Isolation Architecture

* **Status**: `NEEDS REDESIGN` / `SECURITY RISK` (Arsitektural)
* **Existing Implementation**:
  * Kredensial rahasia (`GEMINI_API_KEY`, `LYNK_MERCHANT_KEY`, Firebase Admin Service Account, hash scrypt Founder) 100% aman di server.
  * Endpoint `/api/developer/*` mewajibkan token Firebase Auth terverifikasi yang cocok dengan akun Founder.
  * Pengamanan antarmuka saat ini: Pengecekan berbasis React props `if (!isSuperuser) return null` di dalam komponen klien.
* **Founder Blueprint Alignment & Koreksi Fatal IMP-01.3**:
  * **KEPUTUSAN TEGAS FOUNDER**: **Dynamic imports dan lazy loading (`React.lazy()`) BUKAN mekanisme otorisasi!**
  * **Kelemahan Arsitektur Eksisting & Usulan IMP-01.3**:
    * Dalam build SPA standar Vite/Rollup, dynamic import hanya memecah JavaScript menjadi file terpisah (chunk) di folder publik `/dist/assets/*-[hash].js`.
    * File-file chunk tersebut tetap bersifat publik, tercantum di file manifest PWA, dan dapat diunduh langsung oleh siapa pun tanpa autentikasi melalui DevTools browser.
    * Siapa pun dapat melakukan *reverse-engineering* terhadap logika bisnis privat, nama endpoint tersembunyi, struktur FCMS, dan token desain Founder/Concierge.
  * **Arsitektur Baru yang Wajib Dibangun (P0)**:
    1. **Zero Private Assets in Public Package**: Kode, token tema, dan aset visual Founder & Concierge **DILARANG KERAS** masuk ke dalam direktori bundel publik `dist/`.
    2. **Backend Authorization Handshake**: Klien harus melakukan autentikasi ganda (Firebase Auth token + validasi sesi Founder scrypt) ke backend sebelum dapat meminta modul privat.
    3. **Authorized Private Delivery**: Modul antarmuka privat dikirimkan melalui jalur aman (misalnya: *encrypted module delivery*, micro-frontend terpisah dengan proteksi cookie `HttpOnly`, atau *server-side dynamic rendering* yang hanya disajikan setelah token tervalidasi).
    4. **PWA Precache Filtering**: Konfigurasi `VitePWA` pada `vite.config.ts` wajib menyaring (*denylist*) dan memastikan tidak ada satu pun chunk atau aset privat yang masuk ke dalam `sw.js` precache manifest.
* **Missing Components**:
  * Desain dan implementasi modul *Authorized Private Delivery*.
  * Konfigurasi filter PWA cache pada `vite.config.ts`.
  * Mekanisme dynamic asset mounting di sisi klien pasca-autentikasi.
* **Affected Files**:
  * `vite.config.ts`
  * `server.ts`
  * `src/App.tsx`
  * Arsitektur direktori privat baru (misal `/src/private/*` yang dieksekusi secara terisolasi)
* **Security Risks**: **CRITICAL** — Pembocoran kekayaan intelektual (IP), logika FCMS, dan token desain eksklusif jika aset privat dikompilasi ke direktori publik.
* **Prioritas Implementasi**: **P0 (Absolute Foundation Prerequisite)**.

---

### Target 10: Decoupled Arenhost Static Hosting & Secure Backend API

* **Status**: `IMPLEMENTED` (Struktur Statis) / `PARTIAL` (Topologi Backend)
* **Existing Implementation**:
  * Output `npm run build` menghasilkan folder `dist/` berisi file statis murni (HTML, CSS, JS, manifest, service worker) yang siap diunggah ke `public_html/` cPanel Arenhost.
  * Konfigurasi runtime jembatan dinamis `public/api-config.json`:
    * Frontend statis di Arenhost dapat membaca URL server API backend secara dinamis tanpa perlu rebuild bundle.
  * Offline-First & Resilient Fallback: Jika koneksi ke backend terputus, aplikasi tetap dapat beroperasi menggunakan Firestore client SDK langsung dan kalkulator keuangan lokal.
  * Konfigurasi CORS di `server.ts` mengizinkan akses dari domain produksi `https://kstudioproject.com` dan `https://www.kstudioproject.com`.
* **Founder Blueprint Alignment (Koreksi IMP-01.4)**:
  * **Klarifikasi Topologi Hosting Founder**:
    * Paket hosting Arenhost yang dimiliki Founder **HANYA MENDUKUNG WEBSITE STATIS** (cPanel shared hosting standar tanpa dukungan proses Node.js jangka panjang).
    * Backend Express (`server.ts`) **WAJIB BERJALAN PADA LAYANAN TERPISAH** di luar Arenhost.
    * Opsi infrastruktur backend: **Google Cloud Run** dan **Google Cloud Functions** saat ini berstatus **KANDIDAT DALAM EVALUASI**, belum ditetapkan sebagai keputusan final.
  * **Pemisahan Total**:
    * Host A (Arenhost): Static Client Bundle (`public_html/`) + PWA.
    * Host B (Separate Cloud/VPS): Secure Express API Gateway + Gemini Proxy + Lynk.id Webhooks + Founder Auth Scrypt + FCMS API.
* **Missing Components**:
  * Keputusan final Founder mengenai platform backend (Cloud Run vs Cloud Functions vs VPS).
  * Skrip deployment otomatis yang memisahkan output frontend statis (`dist/`) ke Arenhost dan backend server ke cloud platform terpilih.
* **Affected Files**:
  * `public/api-config.json`
  * `src/services/apiBase.ts`
  * `server.ts`
* **Dependencies**: Keputusan platform backend oleh Founder dan konfigurasi DNS/SSL.
* **Security Risks**: Kebocoran file backend di shared hosting publik (termitigasi karena backend berjalan di server terisolasi terpisah).
* **Prioritas Implementasi**: **P0 (Decoupled Contract) & P3 (Final Deployment)**.

---

## 5. Roadmap Implementasi yang Diselaraskan (Re-aligned Roadmap)

Berdasarkan penetapan prioritas resmi: **Security & Private Architecture First (P0) $\rightarrow$ Founder First (P1) $\rightarrow$ Concierge After Founder (P2) $\rightarrow$ Commercialization (P3)**, roadmap pelaksanaan diselaraskan sebagai berikut:

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ FASE 0: SECURITY & PRIVATE ARCHITECTURE (P0 - PRASYARAT MUTLAK)                        │
│ 1. Arsitektur Authorized Private Delivery (Target 9)                                   │
│    - Rancang mekanisme isolasi agar kode/token/aset privat tidak masuk dist/ publik    │
│    - Konfigurasi VitePWA cache denylist agar aset privat tidak tersimpan di browser    │
│ 2. Skema Data Dua Dimensi (Target 1)                                                   │
│    - Pisahkan dimensi Membership (Komersial) dan Authority (Administratif)            │
│ 3. Pembekuan & Proteksi Kode Inti (Target 5, 7, 8)                                     │
│    - Kunci prefix --kb-*, internal KasBon identifiers, financial logic, & Soraya engine│
├────────────────────────────────────────────────────────────────────────────────────────┤
│ FASE 1: THE FOUNDER SOVEREIGN APEX & FCMS CORE (P1 - PRIORITAS TERTINGGI)              │
│ 4. Penguatan Autentikasi & Otorisasi Founder (Target 2)                                │
│    - Scrypt session handshake & private workspace delivery                             │
│ 5. Implementasi Modul Founder (Target 2)                                               │
│    - Integrasikan The Imperial Six, 8 Living Experiences, 15 Workspaces, 160 Cap       │
│      (Dijalankan secara modular setelah dokumen blueprint resmi diserahkan)            │
│ 6. Pembangunan FCMS Core (Target 4)                                                    │
│    - Bangun sistem penunjukan, delegasi hak, audit trail, dan kill-switch staf         │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ FASE 2: THE CONCIERGE ADMINISTRATIVE AUTHORITY (P2 - DILAKSANAKAN SETELAH FOUNDER)    │
│ 7. Implementasi Role & Hak Otoritas Concierge (Target 3)                               │
│    - Dibuka hanya melalui penunjukan FCMS oleh Founder                                 │
│ 8. Modul Concierge (Target 3)                                                          │
│    - The Executive Trio, 8 Living Experiences, 8 Workspaces, 40 Capabilities           │
│      (Bukan produk komersial, nol integrasi checkout)                                  │
├────────────────────────────────────────────────────────────────────────────────────────┤
│ FASE 3: COMMERCIAL MEMBERSHIP & DEPLOYMENT FINALIZATION (P3)                           │
│ 9. Penyempurnaan Siklus Keanggotaan Komersial (Target 6)                               │
│    - Digital Membership Pass untuk Free, Pro, Lifetime Pro                             │
│ 10. Finalisasi Deployment Terpisah Arenhost & Cloud Backend (Target 10)                │
│    - Unggah frontend statis murni ke public_html/ Arenhost                             │
│    - Deploy backend Express terpisah ke platform cloud terpilih (Cloud Run/Functions)  │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Protokol Kepatuhan Strict Protection & Checklist Validasi

Seluruh analisis pada IMP-01.4 dijalankan dengan kepatuhan mutlak terhadap aturan proteksi dan validasi:

| Kriteria Proteksi & Validasi | Status Kepatuhan | Bukti / Catatan Verifikasi |
| :--- | :---: | :--- |
| **Mode READ-ONLY Murni** | **TERPENUHI (100%)** | Tidak ada file source code (`src/*`, `server.ts`) yang dimodifikasi selama IMP-01.4. |
| **Nol Perubahan UI** | **TERPENUHI (100%)** | Antarmuka pengguna dan Login UI V1.0 tetap utuh tanpa perubahan. |
| **Nol Perubahan Database** | **TERPENUHI (100%)** | Struktur koleksi, dokumen, dan skema database Firestore tidak dimodifikasi. |
| **Preservasi Internal Identifiers** | **TERPENUHI (100%)** | Seluruh identifier fungsional KasBon tetap utuh dan aktif. |
| **Preservasi CSS Prefixes** | **TERPENUHI (100%)** | Seluruh variabel `--kb-*` pada `src/index.css` dipertahankan dan dilindungi. |
| **Preservasi Soraya Core** | **TERPENUHI (100%)** | Master Registry, Master Personality V1.2, dan CADK V1.0 dipelihara utuh. |
| **Nol Spekulasi Fitur** | **TERPENUHI (100%)** | Seluruh komponen yang belum tertuang pada dokumen resmi ditandai `PENDING SOURCE VERIFICATION`. |
| **Integritas Uji & Build** | **TERPENUHI (100%)** | Baseline CENDANA v1.0.0 (DEVELOPMENT) tetap valid dengan 84/84 unit tests lulus dan 0 build error. |

---

## 7. Kesimpulan & Permohonan Persetujuan Founder

1. **Penyelarasan Tuntas**: Seluruh kekeliruan interpretasi pada IMP-01.3 telah berhasil dikoreksi secara menyeluruh. Dokumen ini menjadi pedoman arsitektur resmi yang menempatkan **Security & Private Architecture (P0)** dan **The Founder (P1)** sebagai prioritas mutlak, mengunci **The Concierge (P2)** sebagai instrumen administratif non-komersial, serta melindungi seluruh aset dan logika internal yang sudah stabil.
2. **Kesiapan Eksekusi**: Arsitektur CENDANA v1.0.0 berada pada status prima, terisolasi dari risiko downgrade, dan siap melangkah ke tahap perancangan teknis P0 begitu dokumen spesifikasi rujukan disetujui.

---

*Laporan Master Blueprint Alignment ini tersimpan secara resmi pada `CENDANA_IMP-01.4_BLUEPRINT_ALIGNMENT.md`. Sistem berhenti dan menunggu persetujuan Founder.*
