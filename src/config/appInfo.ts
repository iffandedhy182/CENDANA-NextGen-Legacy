export type AppReleaseType = 'Fitur Baru' | 'Pembaruan & Maintenance' | 'Rilis Mayor';

export interface AppReleaseNote {
  version: string;
  date: string;
  type?: AppReleaseType | '';
  summary: string;
  highlights: string[];
}

const ACTIVE_APP_VERSION = 'v1.0.0';
export const ACTIVE_APP_STATUS = 'DEVELOPMENT';

export const APP_INFO = {
  name: 'CENDANA',
  fullName: 'CENDANA · Centralisasi Dana & Aset',
  tagline: 'Centralisasi Dana & Aset',
  version: ACTIVE_APP_VERSION,
  status: ACTIVE_APP_STATUS,
  developer: 'Kai Studio Project',
  copyright: '© 2026 Kai Studio Project. All rights reserved.',
  versionSignature: `${ACTIVE_APP_VERSION} (${ACTIVE_APP_STATUS}) • Powered by Kai Studio Project`,
  logoPath: '/assets/aistudio/CENDANA_Logomark_Transparent_9656e091.png',
  logoTrimmedPath: '/assets/aistudio/CENDANA_Logomark_Trimmed.png',
  primaryLogoPath: '/assets/aistudio/CENDANA_Primary_Logo_Transparent_4a777e05.png',
  description:
    'CENDANA · Centralisasi Dana & Aset adalah aplikasi manajemen keuangan pribadi lintas perangkat (Mobile & Web) yang membantu Anda mencatat transaksi harian, mengatur Budget bulanan per kategori, mengingatkan tagihan rutin bulanan, merencanakan target tabungan melalui NabungYuk!!, memantau saldo riil multi-wallet, mengelola Pinjaman & Investasi tersinkron Cloud, ngobrol & scan struk bersama Soraya AI Advisor, serta melihat laporan arus kas lengkap secara real-time dengan Firebase Cloud.',
  features: [
    'Tampilan Wallet ringkas & user friendly dengan pemisahan Saldo & Tabungan (Dana Tunai, Bank, E-Wallet) serta Kartu Kredit & Paylater, edit Saldo Awal, dan atur urutan kartu.',
    'Pencatatan transaksi simpel (header berbasis kategori + pop-up detail saat diketuk) lengkap dengan Fitur Catat Otomatis dan sinkronisasi saldo anti-minus.',
    'Soraya · AI Advisor (Pro) dengan tombol mikrofon untuk berbicara langsung, chat santai, scan foto struk, status layanan Online / Maintenance real-time, serta mode view-only otomatis.',
    'Fitur NabungYuk!! lengkap dengan menu Riwayat Tabungan Bulan Ini (pilih bulan, rincian setoran, Edit & Hapus Catatan tersinkron saldo).',
    'Sinkronisasi Firebase Cloud penuh untuk Wallet, Transaksi, Budget, Tagihan Bulanan, NabungYuk!!, Kelola Pinjaman, dan Investasi agar data aman saat ganti HP.',
    'Promo Upgrade CENDANA Pro dalam 2 pilihan utama (Berlangganan Bulanan atau Lifetime Pro via Lynk.id), Panel Rating & Reviews, Panduan Aplikasi PDF, serta login Google atau Username & Kata Sandi.',
  ],
  changelog: [
    {
      version: 'v1.0.0',
      date: 'Desember 2026',
      type: 'Rilis Mayor',
      summary:
        'CENDANA v1.0.0 (Status: DEVELOPMENT) — Generasi Baru Produk Independen CENDANA.',
      highlights: [
        'CENDANA resmi ditetapkan sebagai generasi produk independen dari KasBon.',
        'Reset siklus versi aplikasi menjadi v1.0.0 dengan status pengembangan (DEVELOPMENT).',
        'Preservasi seluruh riwayat fitur dan rilis KasBon terdahulu sebagai Legacy History.',
      ],
    },
    {
      version: 'v2.1.3',
      date: 'Desember 2026',
      type: 'Fitur Baru',
      summary:
        'CENDANA Sort & Filter Pill UI, Tombol Aksi Kapsul Gradasi, dan Navigasi Bar Rating Langsung ke Beranda (v2.1.3)',
      highlights: [
        'Semua kontrol pengurutan & filter kini menggunakan CENDANA Sort pill button dengan gradasi warna khas.',
        'Tombol aksi utama (+ Tambah Tagihan, Kategori, Investasi, Pinjaman, Goals, Catat, Cetak PDF) diperbarui menjadi pil kapsul gradasi interaktif.',
        'Navigasi tombol kembali pada ulasan Rating & Reviews langsung mengarahkan ke halaman Beranda.',
      ],
    },
    {
      version: 'v2.1.2',
      date: 'Desember 2026',
      type: 'Pembaruan & Maintenance',
      summary:
        'Penyempurnaan Mode Adaptif Default, Stabilitas Cloud Auth untuk Semua Perangkat, & Sinkronisasi Versi Real-Time',
      highlights: [
        'Mode Tampilan default kini menggunakan Mode Adaptif secara otomatis untuk menyesuaikan layar perangkat apa pun saat pertama kali dibuka.',
        'Penyempurnaan aturan akses keamanan Firestore untuk login akun Google dan Email pada perangkat baru.',
        'Pembaruan status verifikasi dan sinkronisasi versi aplikasi ke v2.1.2 secara menyeluruh.',
      ],
    },
    {
      version: 'v2.0.1',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary:
        'Tampilan Wallet Baru, Fitur baru di AI Soraya, Riwayat NabungYuk!!, Paket Lifetime & Cloud, Fitur Catat Otomatis',
      highlights: [
        'Kartu Wallet lebih ringkas (kini lebih informatif dan user friendly).',
        'Transaksi lebih simpel (header berbasis kategori) lengkap dengan pop-up detail saat diketuk.',
        'Kini bisa pakai tombol mikrofon untuk langsung berbicara dengan AI Soraya',
        'Menu baru Riwayat Tabungan Bulan Ini di NabungYuk!! (Edit & Hapus Catatan tersinkron saldo).',
        'Semua data telah tersinkron penuh ke Firebase Cloud agar data aman saat ganti HP.',
        'Promo Upgrade CENDANA Pro kini hadir dalam 2 pilihan utama: Berlangganan Bulanan atau langsung Lifetime Pro (sekali bayar selamanya).',
      ],
    },
    {
      version: 'v1.2.4',
      date: 'November 2026',
      type: 'Fitur Baru',
      summary: 'Panel Baru Rating & Reviews Pelanggan, Pengurutan Ulasan & Halaman Dev. Support',
      highlights: [
        'Hadirnya panel baru Rating & Reviews agar pengguna dapat memberikan rating bintang (1–5), judul, dan ulasan lengkap tentang aplikasi CENDANA secara real-time.',
        'Pengurutan komentar review fleksibel: Terbaru (default), Paling membantu, Paling menguntungkan / positif, dan Paling kritis beserta tombol suara Membantu.',
        'Penambahan tombol Dev. Support di sebelah Tulis Review yang menampilkan profil resmi pengembang & deskripsi aplikasi CENDANA.',
        'Mode view-only otomatis pada Soraya · AI Advisor saat status Maintenance aktif serta fallback cerdas saat koneksi backend offline.',
      ],
    },
    {
      version: 'v1.2.3',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary: 'Panel Panduan Aplikasi Publik & Penghapusan Email Akun Anomali',
      highlights: [
        'Panel baru Panduan Aplikasi di menu Akun yang dapat diakses semua pengguna dan diunduh dalam format PDF.',
        'Penyempurnaan sinkronisasi status layanan Soraya AI Advisor, riwayat percakapan harian (maks. 10 per hari), dan checkout Lynk.id.',
      ],
    },
    {
      version: 'v1.2.2',
      date: 'November 2026',
      type: 'Fitur Baru',
      summary: 'Status Real-Time Soraya AI, Login Username & Sandi, Pinjaman, Checkout Lynk.id',
      highlights: [
        'Indikator status real-time Online / Sedang Maintenance pada Soraya · AI Advisor (di header obrolan & kartu menu Akun).',
        'Pengaturan kata sandi langsung bagi pengguna yang masuk via Google agar dapat login kembali menggunakan Username/Email & Kata Sandi tanpa perlu Google.',
        'Sinkronisasi real-time Tentang Aplikasi (Riwayat Versi), Panduan Aplikasi PDF, Privasi/Syarat/Refund.',
      ],
    },
    {
      version: 'v1.2.1',
      date: 'November 2026',
      type: 'Fitur Baru',
      summary: 'Pemisahan Saldo & Tabungan serta Kartu Kredit & Cicilan, plus Soraya AI Advisor',
      highlights: [
        'Pemisahan tampilan Wallet menjadi dua kategori: Saldo & Tabungan (Dana Tunai, Bank, E-Wallet) dan Kartu Kredit & Paylater.',
        'Hadirnya Soraya AI Advisor untuk pencatatan transaksi & baca foto struk otomatis lewat obrolan santai.',
        'Penyempurnaan navigasi tombol kembali langsung ke beranda serta styling tombol Keluar yang intuitif.',
      ],
    },
    {
      version: 'v1.1.2',
      date: 'November 2026',
      type: 'Fitur Baru',
      summary: 'Tampilan baru Paywall Upgrade CENDANA Pro Modern & Proteksi data Real-Time',
      highlights: [
        'Pembaruan desain Upgrade CENDANA Pro dengan tabel perbandingan fitur Free vs Pro serta kartu Paket Bulanan & Paket Lifetime (Promo untuk pelanggan baru).',
        'Integrasi langsung tautan pembayaran Lynk.id pada tombol Bayar Bulanan & Bayar Lifetime, lengkap dengan pengingat kecocokan email akun dan tombol Konfirmasi Pembayaran.',
        'Penguatan sinkronisasi profil akun dan perlindungan data akun terdaftar agar pembaruan fitur berkala tidak pernah me-reset data pengguna.',
      ],
    },
    {
      version: 'v1.1.1',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary: 'Optimalisasi Sistem',
      highlights: [
        'Tampilan awal yang fresh untuk Starter Free (transaksi, laporan arus kas, & saldo awal) dengan 3 Budget awal siap pakai: Top Up E-Wallet, Belanja Kebutuhan, & Konsumtif Makan & Minum.',
        'Optimalisasi Fitur Transfer Antar Wallet.',
      ],
    },
    {
      version: 'v1.1.0',
      date: 'November 2026',
      type: 'Fitur Baru',
      summary: 'Peluncuran SaaS CENDANA Pro',
      highlights: [
        'Sistem paket berlangganan CENDANA Starter (Free) & CENDANA Pro lengkap dengan badge status paket, meter kuota, dan menu Langganan & Riwayat Tagihan.',
        'Wallet awal Starter Free mencakup 3 kantong (Dana Tunai, 1 Bank, dan 1 E-Wallet), serta kuota awal 2 kartu kategori Budget.',
        'Integrasi checkout QRIS, E-Wallet, & Transfer Bank untuk pembayaran paket berlangganan, serta Analisis Keuangan Cerdas AI.',
        'Optimalisasi pada halaman Syarat & Ketentuan, Kebijakan Privasi, dan Kebijakan Refund.',
        'Optimalisasi tata letak tombol aksi di tampilan Web & Mobile.',
      ],
    },
    {
      version: 'v1.0.5',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary: 'Pengingat Tagihan Bulanan & Optimalisasi Sistem',
      highlights: [
        'Fitur baru Pengingat Tagihan Bulanan fixed lengkap dengan akses Input/Edit/Delete, peringatan jatuh tempo, dan tombol Bayar yang langsung mencatat transaksi.',
        'Optimalisasi & Penyesuaian presisi halaman login pada mode Mobile.',
      ],
    },
    {
      version: 'v1.0.4',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary: 'Halaman Login baru (Potrait & Landscape), Logo Resmi Bank, & Dukungan PWA iOS/Android',
      highlights: [
        'Tampilan halaman login modern responsif dengan login Email/Sandi & Google.',
        'Pembaruan seluruh Logo Bank & E-Wallet (BCA, Mandiri, BRI, BNI, SeaBank, GoPay, OVO, DANA, ShopeePay) kini memakai logo resmi dari pihak perbankan.',
        'Konfigurasi penuh PWA Manifest, ikon iOS apple-touch-icon, mode layar penuh (standalone).',
      ],
    },
    {
      version: 'v1.0.3',
      date: 'November 2026',
      type: 'Pembaruan & Maintenance',
      summary: 'Pembaruan Identitas Logo Aplikasi, dan Hak Cipta Developer',
      highlights: [
        'Pembaruan logo resmi CENDANA.',
        'Penambahan panel Tentang Aplikasi, Riwayat, dan informasi Hak Cipta dari Developer.',
      ],
    },
    {
      version: 'v1.0.2',
      date: 'November 2026',
      type: 'Fitur Baru',
      summary: 'Fitur NabungYuk!!, Optimalisasi Saldo Wallet, etc',
      highlights: [
        'Hadirnya fitur NabungYuk!! dengan target tabungan yang tersambung ke catatan transaksi.',
        'Optimalisasi tampilan Saldo Wallet di Neraca CENDANA untuk membuka panel rincian saldo keseluruhan.',
        'Optimalisasi keseluruhan fitur.',
      ],
    },
    {
      version: 'v1.0.1',
      date: 'November 2026',
      type: '',
      summary: 'Transformasi & Optimalisasi ke Kas Budgeting Online.',
      highlights: [
        'Optimalisasi tampilan bottom navigation untuk mode web & mobile.',
        'Fitur pemilihan periode Bulanan/Tahunan/Akumulasi, serta laporan ekspor PDF.',
      ],
    },
    {
      version: 'v1.0.0 (Legacy)',
      date: 'November 2026',
      type: '',
      summary: 'Rilis awal fondasi KasBon dengan integrasi Cloud secara Real-Time (Legacy)',
      highlights: [
        'Autentikasi akun Google & sinkronisasi Cloud secara real-time.',
        'Kelola multi-wallet, pencatatan transaksi, Budget, dan laporan arus kas bulanan.',
      ],
    },
  ] as AppReleaseNote[],
} as const;
