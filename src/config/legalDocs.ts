import type { LegalDocsContent } from '../types/kasbon';
import { APP_BRAND_CREDIT } from '../utils/subscription';

export const DEFAULT_LEGAL_DOCS: LegalDocsContent = {
  privacy: [
    {
      id: 'priv-1',
      title: '1. Informasi Akun, Profil 2D & Data yang Kami Kumpulkan',
      body: [
        'Informasi Akun & Kredensial Mandiri: Saat Anda masuk menggunakan Akun Google maupun Email/Username & Kata Sandi via Firebase Authentication, CENDANA menyimpan nama tampilan (username), alamat email, dan pengenal unik akun (UID) untuk mengisolasi data Anda secara privat. Pengguna Google juga dapat mengatur kata sandi mandiri melalui menu Ubah Username & Kata Sandi.',
        'Foto Profil & Avatar 2D: Anda dapat memilih koleksi avatar 2D bawaan atau mengunggah foto profil pribadi. Foto profil yang diunggah diproses pada akun Anda sendiri, sementara avatar eksklusif tertentu dibatasi berdasarkan status paket CENDANA Pro atau hak akses akun khusus.',
        'Catatan Finansial Pribadi: Seluruh data Saldo & Tabungan (Dana Tunai, Rekening Bank, E-Wallet), Kartu Kredit & Paylater, catatan transaksi simpel berbasis kategori (beserta pop-up detail & catatan), Transfer Antar Wallet, alokasi Budget bulanan, Pengingat Tagihan Bulanan fixed, target tabungan NabungYuk!! beserta Riwayat Tabungan Bulan Ini, Kelola Pinjaman, dan Portofolio Investasi yang Anda masukkan secara mandiri. CENDANA tidak pernah meminta PIN ATM, kata sandi mobile banking, atau hak debet otomatis rekening.',
        'Interaksi Suara, Teks & Foto Struk Soraya AI Advisor: Perintah suara melalui tombol mikrofon, obrolan teks, serta foto struk belanja atau bukti QRIS yang Anda kirim ke Soraya · AI Advisor diproses secara privat untuk menjawab analisis kas (maks. 10 percakapan harian) dan menghasilkan pencatatan via Fitur Catat Otomatis maupun konfirmasi draf.',
        'Ulasan Pelanggan (Rating & Reviews) & Langganan Pro: Ulasan bintang (1–5), judul, komentar, serta suara Membantu yang Anda kirim pada panel Rating & Reviews ditampilkan secara publik bagi pengguna masuk. Untuk pembayaran CENDANA Pro, CENDANA hanya menyimpan nomor invoice, metode, siklus paket (Bulanan atau Lifetime Pro), dan status verifikasi Lynk.id tanpa menyimpan nomor kartu atau PIN dompet digital Anda.',
      ],
    },
    {
      id: 'priv-2',
      title: '2. Penggunaan & Sinkronisasi Firebase Cloud Penuh',
      body: [
        'Sinkronisasi Lintas Perangkat (Aman Ganti HP): Seluruh data Wallet ringkas, Transaksi, Budget, Tagihan Bulanan, NabungYuk!! termasuk Riwayat Tabungan Bulan Ini (Edit & Hapus Catatan tersinkron saldo), Kelola Pinjaman, dan Investasi tersinkron penuh ke Google Firebase Cloud Firestore sehingga seluruh catatan aman dan otomatis muncul kembali saat Anda berganti perangkat.',
        'Aktivasi Trial & Status Layanan: Mengaktifkan masa uji coba 7-Day PRO (TRIAL) untuk akun baru, mengaktifkan paket CENDANA Pro (Berlangganan Bulanan atau Lifetime Pro) setelah pembayaran Lynk.id terverifikasi, serta menampilkan status layanan Soraya AI Advisor secara real-time (Online / Sedang Maintenance dengan mode view-only otomatis) dan pembaruan fitur melalui ikon lonceng.',
        'Laporan Arus Kas & Ekspor Dokumen: Menyediakan ringkasan laporan Bulanan, Tahunan, dan Akumulasi, Analisis Keuangan Cerdas AI, grafik tren 6 bulan, serta ekspor Laporan PDF dan Panduan Penggunaan PDF.',
      ],
    },
    {
      id: 'priv-3',
      title: '3. Penyimpanan, Validasi Saldo & Keamanan Data',
      body: [
        'Seluruh data disimpan pada infrastruktur Google Firebase dengan protokol transit terenkripsi HTTPS/TLS serta aturan keamanan ketat (Firestore Security Rules) berbasis kepemilikan akun (ownerId).',
        'Pencatatan mutasi, transfer antar wallet, pembayaran tagihan, dan edit/hapus Riwayat Tabungan Bulan Ini menerapkan proteksi validasi saldo anti-minus untuk menjaga akurasi pembukuan riil Anda.',
        'Pembaruan sistem berkala dirancang aman untuk melindungi data akun terdaftar agar riwayat transaksi, wallet, pinjaman, dan investasi tidak pernah ter-reset.',
      ],
    },
    {
      id: 'priv-4',
      title: '4. Kebijakan Non-Pihak Ketiga & Pemrosesan Pembayaran',
      body: [
        'CENDANA tidak pernah menjual, menyewakan, atau memperdagangkan data pribadi maupun rincian keuangan Anda kepada pengiklan atau pialang data mana pun.',
        'Pembayaran Upgrade CENDANA Pro diproses melalui gateway resmi Lynk.id (QRIS, GoPay, OVO, DANA, & Virtual Account) sesuai standar keamanan transaksi yang berlaku.',
      ],
    },
    {
      id: 'priv-5',
      title: '5. Hak Pengguna: Edit, Kelola & Hapus Data',
      body: [
        'Anda berhak mengubah username, mengatur atau memperbarui kata sandi mandiri, mengedit saldo awal & urutan kartu Wallet, mengubah atau menghapus catatan transaksi maupun Riwayat Tabungan Bulan Ini, serta memperbarui atau menghapus ulasan Anda di panel Rating & Reviews kapan saja.',
        'Anda dapat menghapus akun secara permanen beserta seluruh data keuangannya langsung dari tombol Hapus Akun di menu Akun atau dengan menghubungi email dukungan resmi.',
      ],
    },
    {
      id: 'priv-6',
      title: '6. Pengelola, Pengembang & Kontak Resmi',
      body: [
        `CENDANA · Centralisasi Dana & Aset — ${APP_BRAND_CREDIT}.`,
        'Saluran resmi pertanyaan privasi, dukungan pelanggan, dan pengembang (Dev. Support): kstudioproject182@gmail.com · Halaman resmi: kstudioproject.com.',
      ],
    },
  ],
  terms: [
    {
      id: 'terms-1',
      title: '1. Ruang Lingkup Layanan CENDANA',
      body: [
        'CENDANA menyediakan platform Centralisasi Dana & Aset lintas perangkat (Web, Mobile, & PWA iOS/Android mode layar penuh) untuk pencatatan transaksi simpel berbasis kategori & pop-up detail, pengelolaan multi-wallet ringkas (Saldo & Tabungan: Dana Tunai, Bank, E-Wallet serta Kartu Kredit & Paylater), Budget bulanan, Pengingat Tagihan Bulanan fixed, NabungYuk!! beserta Riwayat Tabungan Bulan Ini, Kelola Pinjaman, Portofolio Investasi, Soraya · AI Advisor (mikrofon suara, obrolan teks, scan foto struk, & Fitur Catat Otomatis), Rating & Reviews, Panduan Aplikasi PDF, dan laporan arus kas PDF.',
        'CENDANA bukan lembaga perbankan, bukan penyedia pinjaman online (fintech lending), dan bukan penasihat investasi berlisensi. Seluruh catatan keuangan, pinjaman, maupun investasi bersumber dari input dan verifikasi mandiri pengguna.',
      ],
    },
    {
      id: 'terms-2',
      title: '2. Skema Akun: Starter Free, 7-Day PRO (TRIAL), & CENDANA Pro',
      body: [
        'Uji Coba Gratis 7 Hari (PRO Trial): Setiap akun email baru memperoleh akses uji coba fitur CENDANA Pro selama 7 hari sejak pendaftaran tanpa kewajiban pembayaran di muka.',
        'Paket Starter (Free): Menyediakan akses pencatatan transaksi tanpa batas waktu dengan kuota awal 3 kantong dana (Dana Tunai, 1 Bank, dan 1 E-Wallet), 3 Budget awal siap pakai (Top Up E-Wallet, Belanja Kebutuhan, Konsumtif Makan & Minum), kuota 2 kategori Budget kustom, 2 target NabungYuk!! aktif, dan 5 catatan tagihan rutin.',
        'Paket CENDANA Pro (2 Pilihan Utama): Kini tersedia dalam 2 pilihan paket yaitu Berlangganan Bulanan atau Lifetime Pro (sekali bayar aktif selamanya) untuk membuka multi-wallet & Kartu Kredit/Paylater tanpa batas, kategori Budget kustom tanpa batas, Soraya · AI Advisor penuh (tombol mikrofon suara langsung, chat maks. 10 percakapan/hari, scan struk, & Fitur Catat Otomatis), avatar 2D eksklusif Pro, pengingat tagihan WA/Email, Analisis Keuangan AI, tren 6 bulan, & ekspor PDF.',
      ],
    },
    {
      id: 'terms-3',
      title: '3. Ketentuan Harga, Checkout Lynk.id & Aktivasi Paket',
      body: [
        'Nominal promo Berlangganan Bulanan dan Lifetime Pro dapat diperbarui pengembang secara real-time dan otomatis tersinkron ke tampilan Paywall Upgrade CENDANA Pro maupun invoice.',
        'Pembayaran diproses melalui tautan resmi Lynk.id (QRIS, GoPay, OVO, DANA, & Virtual Account). Pengguna wajib memasukkan alamat email yang sama persis dengan email akun CENDANA agar aktivasi status Pro tersinkron otomatis melalui webhook Lynk.id atau verifikasi tim pengembang.',
      ],
    },
    {
      id: 'terms-4',
      title: '4. Ketersediaan Layanan, Soraya AI & Etika Penggunaan',
      body: [
        'Pengguna bertanggung jawab penuh atas keamanan akun Google maupun Username/Email & Kata Sandi serta kebenaran catatan yang dimasukkan.',
        'Soraya · AI Advisor dilengkapi indikator status real-time (Online atau Sedang Maintenance). Saat mode Maintenance aktif atau koneksi backend offline, obrolan beralih otomatis ke mode view-only agar riwayat percakapan tetap aman dibaca tanpa memotong kuota.',
        'Pengguna dilarang menulis ulasan mengandung SARA/spam di Rating & Reviews, melakukan rekayasa balik sistem, atau menyalahgunakan fitur aplikasi untuk tindakan melanggar hukum di Indonesia.',
      ],
    },
    {
      id: 'terms-5',
      title: '5. Hak Kekayaan Intelektual & Sinkronisasi Pembaruan Versi',
      body: [
        'Merek, logo resmi CENDANA, aset maskot (Soraya & karakter 2D resmi), antarmuka, dan kode sumber aplikasi merupakan hak kekayaan intelektual milik Kai Studio Project.',
        'Seluruh pembaruan fitur, Riwayat Pembaruan Versi di menu Tentang Aplikasi, Panduan Aplikasi (serta ekspor PDF-nya), Kebijakan Privasi, Syarat & Ketentuan, dan Kebijakan Refund tersinkronisasi secara real-time dan berlaku efektif sejak dipublikasikan oleh akun pengembang (FOUNDER).',
      ],
    },
  ],
  refund: [
    {
      id: 'ref-1',
      title: '1. Garansi Pengembalian Dana Penuh (100% Refund)',
      body: [
        'Garansi 7 Hari Kalender: Pembelian pertama paket CENDANA Pro — baik Berlangganan Bulanan maupun Lifetime Pro — melalui gateway resmi Lynk.id berhak mengajukan pengembalian dana penuh (100%) maksimal 7 (tujuh) hari kalender sejak tanggal pembayaran apabila ditemukan kendala teknis aplikasi yang tidak dapat diselesaikan.',
        'Pembayaran Ganda / Kegagalan Aktivasi: Jika terjadi pemotongan dana ganda (double charge) atau status CENDANA Pro belum aktif setelah pembayaran sukses terpotong, pengembalian dana penuh atau aktivasi segera diproses setelah verifikasi nomor Invoice / Referensi Lynk.id.',
      ],
    },
    {
      id: 'ref-2',
      title: '2. Masa Uji Coba Gratis 7 Hari (PRO Trial)',
      body: [
        'Sebelum membeli paket Berlangganan Bulanan atau Lifetime Pro, pengguna baru memperoleh fasilitas 7-Day PRO (TRIAL) gratis untuk mencoba Wallet tanpa batas, Soraya · AI Advisor (suara mikrofon, chat, scan struk, & Catat Otomatis), serta laporan PDF secara penuh tanpa risiko.',
      ],
    },
    {
      id: 'ref-3',
      title: '3. Batasan & Pengecualian Pengembalian Dana',
      body: [
        'Pengajuan refund yang dikirim melebihi 7 hari kalender sejak tanggal invoice tidak dapat diproses untuk periode aktif berjalan; untuk paket Berlangganan Bulanan, pengguna tetap dapat menghentikan perpanjangan siklus berikutnya.',
        'Pengembalian dana tidak berlaku apabila ditemukan pelanggaran Syarat & Ketentuan, penyalahgunaan akun, manipulasi transaksi, atau perbedaan email akun tanpa konfirmasi bukti bayar yang sah.',
      ],
    },
    {
      id: 'ref-4',
      title: '4. Prosedur Pengajuan & Kontak Resmi Refund',
      body: [
        'Kirim permohonan ke email resmi: kstudioproject182@gmail.com dengan subjek [KLAIM REFUND CENDANA PRO].',
        'Lampirkan alamat email akun CENDANA Anda, jenis paket (Berlangganan Bulanan atau Lifetime Pro), nomor Invoice / Referensi resmi Lynk.id (contoh: KBPRO-... atau Ref ID Lynk.id), deskripsi kendala, dan nomor rekening bank atau E-Wallet tujuan pengembalian.',
        'Tim Kai Studio Project memverifikasi klaim maksimal 1x24 jam kerja. Dana yang disetujui diproses transfer dalam 3–7 hari kerja sesuai kliring bank/penyelenggara pembayaran.',
      ],
    },
  ],
};
