import { jsPDF } from 'jspdf';
import { APP_INFO, type AppReleaseNote } from '../config/appInfo';
import type {
  GuideChapter,
  GuideChapterBadge,
  OfficialGuideConfig,
} from '../types/kasbon';

export type { GuideChapter, GuideChapterBadge, OfficialGuideConfig };

export interface SocialPromoCaption {
  id: string;
  platform: string;
  ratioLabel: string;
  title: string;
  caption: string;
}

export const DEFAULT_OFFICIAL_GUIDE_INTRO =
  'Panduan ini merangkum alur penggunaan seluruh fitur CENDANA · Centralisasi Dana & Aset (v1.0.0 – v2.0.1): login Google maupun Username/Email & Kata Sandi, tampilan Wallet ringkas (Saldo & Tabungan vs Kartu Kredit & Paylater), transaksi simpel berbasis kategori + pop-up detail, Budget bulanan, Tagihan Bulanan, NabungYuk!! dengan Riwayat Tabungan Bulan Ini, Kelola Pinjaman & Investasi Cloud penuh, Rating & Reviews, paket Pro (Bulanan / Lifetime Pro via Lynk.id), laporan PDF, serta Soraya AI Advisor lengkap dengan tombol mikrofon suara, scan struk, dan Fitur Catat Otomatis.';

export const DEVELOPER_GUIDE_CHAPTERS: GuideChapter[] = [
  {
    id: 'login-onboarding',
    number: '01',
    title: 'Masuk Akun, Kata Sandi Mandiri, PWA & Mode Demo',
    badge: 'Akses Akun',
    summary:
      'CENDANA mendukung login cepat lewat Akun Google maupun Email/Username & Kata Sandi (Portrait & Landscape), dukungan PWA iOS/Android layar penuh, serta Mode Demo interaktif.',
    steps: [
      'Buka halaman awal CENDANA dan pilih Masuk dengan Google atau Daftar/Masuk menggunakan Email atau Username & Kata Sandi.',
      'Pengguna yang masuk lewat Google dapat mengatur Kata Sandi mandiri melalui menu Akun -> Ubah Username & Kata Sandi agar ke depannya dapat login dengan Username/Email & Kata Sandi tanpa perlu Google.',
      'Pendaftar Email baru otomatis memperoleh masa uji coba 7-Day PRO (TRIAL) setelah memverifikasi tautan di kotak masuk atau folder Spam.',
      'Anda juga dapat memasang CENDANA ke layar utama Android atau iOS (PWA standalone layar penuh) atau klik "Coba Mode Demo Interaktif" untuk uji coba instan.',
    ],
    proTip:
      'Pastikan email pembayaran Lynk.id sama persis dengan email akun CENDANA Anda agar status Pro langsung aktif otomatis.',
    captureFileNames: ['01-login-page.png'],
  },
  {
    id: 'dashboard-neraca',
    number: '02',
    title: 'Beranda, Neraca CENDANA, Menu Utama & Rating Reviews',
    badge: 'Gratis & Pro',
    summary:
      'Pusat kendali keuangan real-time dengan kartu Neraca CENDANA, rincian saldo seluruh kantong, pemilihan periode Bulanan/Tahunan/Akumulasi, serta menu Akun berisi Rating & Reviews dan notifikasi pembaruan.',
    steps: [
      'Pantau total dana aktif di kartu Neraca CENDANA bagian atas; ketuk nominal saldo wallet untuk membuka rincian saldo keseluruhan atau ikon mata untuk menyembunyikan angka.',
      'Ubah tampilan periode antara Bulanan, Tahunan, atau Akumulasi kapan saja untuk mengevaluasi arus kas.',
      'Gunakan tombol "Ubah" di kartu Menu Utama untuk menyusun ulang urutan atau menyembunyikan menu, serta ikuti panel Pemantauan Budget di bawahnya.',
      'Buka menu Akun untuk mengakses Rating & Reviews (beri bintang 1–5, urutkan ulasan Terbaru / Paling membantu / positif / kritis, suara Membantu, serta tombol Dev. Support) dan ikon lonceng notifikasi pembaruan.',
    ],
    proTip:
      'Seluruh data akun terdaftar terlindungi Cloud sehingga pembaruan versi berkala tidak pernah me-reset catatan Anda.',
    captureFileNames: ['02-dashboard-beranda.png'],
  },
  {
    id: 'wallets-transfer',
    number: '03',
    title: 'Tampilan Wallet Baru yang Ringkas, Kartu Kredit & Transfer',
    badge: 'Gratis & Pro',
    summary:
      'Kartu Wallet lebih ringkas, informatif, dan user friendly dengan pemisahan Saldo & Tabungan (Dana Tunai, Rekening Bank, E-Wallet berlogo resmi perbankan) serta Kartu Kredit & Paylater.',
    steps: [
      'Buka tab Wallet di navigasi bawah untuk melihat bagian Saldo & Tabungan terpisah secara rapi dari bagian Kartu Kredit & Paylater.',
      'Paket Starter Free mendapat 3 kantong awal (Dana Tunai, 1 Bank, dan 1 E-Wallet); CENDANA Pro membuka penambahan Rekening Bank, E-Wallet, & Kartu Kredit tanpa batas.',
      'Anda dapat mengedit Saldo Awal langsung, mengatur urutan kartu, dan menggunakan tombol Transfer Antar Wallet (misal Bank ke GoPay/OVO/DANA/ShopeePay) lengkap dengan biaya admin bila ada.',
      'Ketuk salah satu kartu Wallet untuk langsung melihat riwayat mutasi khusus kantong tersebut.',
    ],
    proTip:
      'Transfer Antar Wallet menjaga total kekayaan bersih tetap akurat tanpa menggandakan angka pengeluaran bulanan.',
    captureFileNames: ['03-wallet.png'],
  },
  {
    id: 'transactions',
    number: '04',
    title: 'Transaksi Lebih Simpel, Pop-up Detail & Catat Otomatis',
    badge: 'Gratis & Pro',
    summary:
      'Pencatatan transaksi kini lebih simpel dengan header daftar berbasis kategori (tanpa kolom judul yang rumit), pop-up detail lengkap saat diketuk, serta dukungan Fitur Catat Otomatis.',
    steps: [
      'Tekan tombol Catat (+) di tengah navigasi bawah untuk mencatat Pengeluaran, Pemasukan, atau Transfer Antar Wallet.',
      'Pilih nominal, dompet sumber, kategori budget, tanggal, serta isi Catatan keterangan bila diperlukan.',
      'Pada tab Transaksi, header setiap item langsung menampilkan nama kategori secara ringkas; ketuk item transaksi untuk membuka pop-up detail lengkap beserta opsi Edit dan Hapus.',
      'Gunakan filter bulan, pilihan dompet, atau gunakan Soraya AI Advisor dengan Fitur Catat Otomatis untuk pencatatan instan dari suara maupun foto struk.',
    ],
    proTip:
      'Tandai pengeluaran sebagai Kebutuhan (Need) atau Keinginan (Want) untuk membantu Analisis Keuangan Cerdas AI membaca kebiasaan belanja Anda.',
    captureFileNames: ['04-catat-transaksi.png', '05-transaksi.png'],
  },
  {
    id: 'budgeting',
    number: '05',
    title: 'Anggaran Bulanan, 3 Budget Awal & Overbudget',
    badge: 'Gratis & Pro',
    summary:
      'Atur batas pengeluaran bulanan per kategori dari 3 Budget awal Starter Free hingga kategori kustom tanpa batas di Pro lengkap dengan indikator Terkendali, Waspada, dan Overbudget.',
    steps: [
      'Pengguna Starter Free langsung dibekali 3 Budget awal siap pakai: Top Up E-Wallet, Belanja Kebutuhan, dan Konsumtif Makan & Minum, ditambah kuota 2 kategori kustom.',
      'Upgrade ke CENDANA Pro membuka penambahan kartu kategori Budget kustom tanpa batas sesuai kebutuhan rumah tangga atau usaha.',
      'Tetapkan nominal Target Budget Bulanan di menu Budget dan pantau progress bar persentase pemakaiannya secara real-time.',
      'Atur urutan kartu kategori agar pos pengeluaran prioritas muncul paling depan di panel Pemantauan Budget Beranda.',
    ],
    proTip:
      'Gunakan filter periode Bulanan saat meninjau Budget agar peringatan Overbudget terbaca akurat setiap awal hingga akhir bulan.',
    captureFileNames: ['06-budget-kategori.png'],
  },
  {
    id: 'bills-savings-debts',
    number: '06',
    title: 'Tagihan, NabungYuk!! (Riwayat Tabungan), Pinjaman & Investasi Cloud',
    badge: 'Gratis & Pro',
    summary:
      'Semua modul — Tagihan Bulanan, NabungYuk!! lengkap dengan Riwayat Tabungan Bulan Ini, Kelola Pinjaman, dan Investasi — kini tersinkron penuh ke Firebase Cloud agar data aman saat ganti HP.',
    steps: [
      'Tagihan Bulanan: Daftarkan tagihan rutin fixed (Input/Edit/Delete) beserta tanggal jatuh tempo; saat muncul pengingat di Beranda, klik "Bayar" untuk otomatis mencatat transaksi.',
      'NabungYuk!! & Riwayat Tabungan Bulan Ini: Buat target tabungan, setor dari dompet mana pun, lalu pantau menu baru Riwayat Tabungan Bulan Ini lengkap dengan filter bulan serta tombol Edit & Hapus Catatan yang otomatis menyinkronkan saldo.',
      'Kelola Pinjaman: Catat utang pribadi maupun piutang ke orang lain, cicilan pelunasan, dan tanggal jatuh tempo yang tersinkron penuh ke Cloud.',
      'Investasi: Pantau portofolio Emas, Reksadana, Saham, Deposito, atau aset lainnya secara real-time tanpa khawatir data hilang saat ganti perangkat.',
    ],
    proTip:
      'Pengguna CENDANA Pro dapat mengirim pengingat tagihan jatuh tempo langsung melalui WhatsApp atau Email hanya dalam satu klik.',
    captureFileNames: ['07-nabungyuk.png', '09-pengingat-tagihan.png', '10-investasi.png', '11-pinjaman.png'],
  },
  {
    id: 'soraya-ai-advisor',
    number: '07',
    title: 'Soraya · AI Advisor: Tombol Mikrofon, Scan Struk & Catat Otomatis',
    badge: 'Khusus Pro',
    summary:
      'Asisten keuangan AI Soraya kini dilengkapi tombol mikrofon untuk berbicara langsung dengan suara, obrolan teks santai, pembacaan foto struk, Fitur Catat Otomatis, serta indikator status Online / Maintenance real-time.',
    steps: [
      'Khusus CENDANA Pro: Buka menu Soraya · AI Advisor (indikator status Online atau Sedang Maintenance tampil real-time di kartu menu Akun & header obrolan).',
      'Tekan tombol mikrofon untuk langsung berbicara dengan AI Soraya (contoh: "Catat beli kopi dua lima ribu pakai GoPay") atau ketik pesan pertanyaan keuangan (kuota maks. 10 percakapan harian).',
      'Kirim foto struk belanja atau bukti QRIS melalui ikon kamera/galeri agar Soraya mengekstrak nama toko, rincian item, diskon/PPN, Grand Total, dan metode bayar ke wallet yang sesuai.',
      'Aktifkan Fitur Catat Otomatis untuk menyimpan hasil suara atau struk langsung ke daftar transaksi, atau pilih mode Konfirmasi untuk meninjau draf terlebih dahulu. Saat status Maintenance aktif atau koneksi offline, obrolan otomatis masuk ke mode view-only agar histori tetap aman.',
    ],
    proTip:
      'Ucapkan nominal dan dompet dengan jelas saat memakai tombol mikrofon, atau foto struk secara tegak lurus dengan pencahayaan cukup.',
    captureFileNames: ['12-soraya-ai.png'],
  },
  {
    id: 'reports-pdf-pro',
    number: '08',
    title: 'Laporan PDF, Avatar 2D, Upgrade Pro (Bulanan / Lifetime) & Info Versi',
    badge: 'Khusus Pro',
    summary:
      'Analisis Keuangan Cerdas AI, tren arus kas 6 bulan, ekspor Laporan PDF, pilihan Avatar 2D dengan pratinjau zoom, Promo Upgrade CENDANA Pro dalam 2 paket utama via Lynk.id, serta Panduan & Kebijakan tersinkron real-time.',
    steps: [
      'Buka menu Laporan untuk memantau surplus/defisit, distribusi kategori, Analisis Keuangan Cerdas AI, grafik tren 6 bulan (Pro), serta unduh Laporan PDF.',
      'Di menu Akun, pilih foto profil Avatar 2D favorit Anda (pengguna Pro membuka avatar eksklusif tambahan) lengkap dengan pop-up pratinjau zoom konfirmasi sebelum mengganti foto.',
      'Buka menu Upgrade CENDANA Pro untuk memilih 2 paket utama: Berlangganan Bulanan atau langsung Lifetime Pro (sekali bayar aktif selamanya) melalui checkout resmi Lynk.id (QRIS, GoPay, OVO, DANA, & Virtual Account).',
      'Cek menu Akun -> Tentang Aplikasi, Panduan Aplikasi (tersedia tombol Download PDF), serta Privasi, Syarat & Kebijakan Refund yang selalu tersinkron real-time dengan pembaruan versi terbaru.',
    ],
    proTip:
      'Pilih paket Lifetime Pro bila ingin bebas biaya langganan bulanan selamanya dan nikmati seluruh pembaruan fitur masa depan.',
    captureFileNames: ['08-laporan-keuangan.png', '13-pilihan-avatar-2d.png', '14-kasbon-subscription.png'],
  },
];

export interface GuideFeatureCapture {
  fileName: string;
  title: string;
  subtitle: string;
  src: string;
}

export const GUIDE_CAPTURE_REV = `${APP_INFO.version}-20261129`;

export const GUIDE_FEATURE_CAPTURES: GuideFeatureCapture[] = [
  {
    fileName: '01-login-page.png',
    title: 'Halaman Login & Mode Demo',
    subtitle: 'Login Google, Username/Email & Kata Sandi (Portrait/Landscape), & PWA iOS/Android',
    src: `/assets/portfolio-captures/01-login-page.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '02-dashboard-beranda.png',
    title: 'Dashboard Beranda & Neraca',
    subtitle: 'Neraca CENDANA, rincian saldo wallet, periode Bulanan/Tahunan, & pemantauan budget',
    src: `/assets/portfolio-captures/02-dashboard-beranda.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '03-wallet.png',
    title: 'Wallet Ringkas & Transfer',
    subtitle: 'Kartu Wallet informatif: Saldo & Tabungan (Tunai/Bank/E-Wallet) & Kartu Kredit/Paylater',
    src: `/assets/portfolio-captures/03-wallet.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '04-catat-transaksi.png',
    title: 'Catat Transaksi Simpel',
    subtitle: 'Form cepat tanpa kolom judul yang rumit + dukungan Catat Otomatis',
    src: `/assets/portfolio-captures/04-catat-transaksi.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '05-transaksi.png',
    title: 'Mutasi Berbasis Kategori & Pop-up',
    subtitle: 'Header transaksi berbasis kategori lengkap dengan pop-up detail saat diketuk',
    src: `/assets/portfolio-captures/05-transaksi.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '06-budget-kategori.png',
    title: 'Budget & Kategori',
    subtitle: '3 Budget awal Starter Free hingga kategori kustom tanpa batas di Pro',
    src: `/assets/portfolio-captures/06-budget-kategori.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '07-nabungyuk.png',
    title: 'NabungYuk!! & Riwayat Bulanan',
    subtitle: 'Target tabungan + Riwayat Tabungan Bulan Ini (Edit & Hapus Catatan tersinkron saldo)',
    src: `/assets/portfolio-captures/07-nabungyuk.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '08-laporan-keuangan.png',
    title: 'Laporan Keuangan & Ekspor PDF',
    subtitle: 'Analisis Keuangan Cerdas AI, tren 6 bulan & unduh laporan PDF',
    src: `/assets/portfolio-captures/08-laporan-keuangan.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '09-pengingat-tagihan.png',
    title: 'Pengingat Tagihan Bulanan',
    subtitle: 'Tagihan fixed jatuh tempo, Bayar catat otomatis & pengingat WA/Email',
    src: `/assets/portfolio-captures/09-pengingat-tagihan.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '10-investasi.png',
    title: 'Portofolio Investasi Cloud',
    subtitle: 'Valuasi aset emas, reksadana & saham tersinkron penuh ke Firebase Cloud',
    src: `/assets/portfolio-captures/10-investasi.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '11-pinjaman.png',
    title: 'Kelola Pinjaman Cloud',
    subtitle: 'Pencatatan utang & piutang tersinkron Cloud agar aman saat ganti HP',
    src: `/assets/portfolio-captures/11-pinjaman.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '12-soraya-ai.png',
    title: 'Soraya · AI Advisor (Suara & Struk)',
    subtitle: 'Tombol mikrofon bicara langsung, scan foto struk, Catat Otomatis & status real-time',
    src: `/assets/portfolio-captures/12-soraya-ai.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '13-pilihan-avatar-2d.png',
    title: 'Pilihan Foto Profil 2D',
    subtitle: 'Koleksi avatar 2D, avatar eksklusif Pro, & pop-up pratinjau zoom konfirmasi',
    src: `/assets/portfolio-captures/13-pilihan-avatar-2d.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '14-kasbon-subscription.png',
    title: 'Upgrade CENDANA Pro (2 Paket)',
    subtitle: 'Pilih Berlangganan Bulanan atau Lifetime Pro lewat checkout resmi Lynk.id',
    src: `/assets/portfolio-captures/14-kasbon-subscription.png?v=${GUIDE_CAPTURE_REV}`,
  },
  {
    fileName: '15-panel-akun.png',
    title: 'Panel Akun & Pengaturan Mobile',
    subtitle: 'Kartu profil akun, status sinkronisasi Cloud, CENDANA Subscription & pengaturan aplikasi',
    src: `/assets/portfolio-captures/15-panel-akun.png?v=${GUIDE_CAPTURE_REV}`,
  },
];

const CAPTURE_META_BY_FILENAME = new Map<string, GuideFeatureCapture>(
  GUIDE_FEATURE_CAPTURES.map((item) => [item.fileName, item])
);

const DEFAULT_CAPTURES_BY_CHAPTER_ID: Record<string, string[]> = {
  ...Object.fromEntries(
    DEVELOPER_GUIDE_CHAPTERS.map((ch) => [ch.id, ch.captureFileNames ? [...ch.captureFileNames] : []])
  ),
  'pembaruan-terbaru': ['02-dashboard-beranda.png', '03-wallet.png', '12-soraya-ai.png'],
};

export function getGuideCaptureMeta(fileName: string): GuideFeatureCapture {
  const existing = CAPTURE_META_BY_FILENAME.get(fileName);
  if (existing) return existing;
  const cleanName = fileName.replace(/\.png$/i, '').replace(/^\d+-/, '').replace(/-/g, ' ');
  return {
    fileName,
    title: cleanName ? cleanName.replace(/\b\w/g, (c) => c.toUpperCase()) : 'Capture Fitur',
    subtitle: 'Pratinjau tampilan fitur CENDANA',
    src: `/assets/portfolio-captures/${fileName}?v=${GUIDE_CAPTURE_REV}`,
  };
}

export const DEFAULT_OFFICIAL_GUIDE: OfficialGuideConfig = {
  introNote: DEFAULT_OFFICIAL_GUIDE_INTRO,
  chapters: DEVELOPER_GUIDE_CHAPTERS,
  updatedBy: 'kstudioproject182@gmail.com',
  updatedAt: '',
};

const VALID_GUIDE_BADGES = new Set<GuideChapterBadge>([
  'Gratis & Pro',
  'Khusus Pro',
  'Akses Akun',
]);

function clampGuideStr(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

export function normalizeOfficialGuideConfig(
  raw?: Partial<OfficialGuideConfig> | null
): OfficialGuideConfig {
  const introNote =
    clampGuideStr(raw?.introNote, 700) || DEFAULT_OFFICIAL_GUIDE_INTRO;

  const rawChapters = Array.isArray(raw?.chapters) ? raw.chapters : [];
  const normalizedChapters: GuideChapter[] = [];

  for (let i = 0; i < rawChapters.length && normalizedChapters.length < 20; i += 1) {
    const ch = rawChapters[i];
    if (!ch || typeof ch !== 'object') continue;
    const title = clampGuideStr(ch.title, 140);
    const summary = clampGuideStr(ch.summary, 600);
    if (!title || !summary) continue;

    const rawSteps = Array.isArray(ch.steps)
      ? ch.steps
          .map((s) => clampGuideStr(s, 400))
          .filter((s) => s.length > 0)
          .slice(0, 15)
      : [];
    if (rawSteps.length === 0) continue;

    const rawBadge = clampGuideStr(ch.badge, 30) as GuideChapterBadge;
    const badge: GuideChapterBadge = VALID_GUIDE_BADGES.has(rawBadge)
      ? rawBadge
      : 'Gratis & Pro';
    const indexStr = String(normalizedChapters.length + 1).padStart(2, '0');
    const safeId =
      clampGuideStr(ch.id, 80).replace(/[^a-zA-Z0-9_-]/g, '-') ||
      `bab-${indexStr}`;

    const rawCaptures = Array.isArray(ch.captureFileNames)
      ? ch.captureFileNames
          .map((f) => clampGuideStr(f, 80))
          .filter((f) => /^[a-zA-Z0-9_.-]+\.png$/i.test(f))
          .slice(0, 10)
      : [];
    const resolvedCaptures =
      rawCaptures.length > 0
        ? rawCaptures
        : DEFAULT_CAPTURES_BY_CHAPTER_ID[safeId]
          ? [...DEFAULT_CAPTURES_BY_CHAPTER_ID[safeId]]
          : undefined;

    normalizedChapters.push({
      id: safeId,
      number: indexStr,
      title,
      badge,
      summary,
      steps: rawSteps,
      proTip: clampGuideStr(ch.proTip, 450),
      ...(resolvedCaptures && resolvedCaptures.length > 0
        ? { captureFileNames: resolvedCaptures }
        : {}),
    });
  }

  return {
    introNote,
    chapters:
      normalizedChapters.length > 0
        ? normalizedChapters
        : DEVELOPER_GUIDE_CHAPTERS.map((ch) => ({
            ...ch,
            steps: [...ch.steps],
            ...(ch.captureFileNames ? { captureFileNames: [...ch.captureFileNames] } : {}),
          })),
    updatedBy:
      clampGuideStr(raw?.updatedBy, 200) || DEFAULT_OFFICIAL_GUIDE.updatedBy,
    updatedAt: clampGuideStr(raw?.updatedAt, 60),
  };
}

export function buildSocialPromoCaptions(
  activeVersion: string = APP_INFO.version,
  latestSummary?: string
): SocialPromoCaption[] {
  const versionLabel = activeVersion.trim() || APP_INFO.version;
  const updateLine = latestSummary?.trim()
    ? `\n🆕 Update ${versionLabel}: ${latestSummary.trim()}`
    : '';

  return [
    {
      id: 'reels-tiktok',
      platform: 'Instagram Reels / TikTok / Shorts',
      ratioLabel: '9:16 Vertikal',
      title: `Hook Soraya AI Suara + Scan Struk + Keuangan Rapi (${versionLabel})`,
      caption: `Masih sering lupa duit gajian lari ke mana tiap akhir bulan? 🤯

Kenalan sama CENDANA ${versionLabel} · Centralisasi Dana & Aset + Soraya AI Advisor!${updateLine}
🎙️ Tinggal pencet tombol mikrofon buat ngobrol langsung sama Soraya AI atau foto struk belanja -> Fitur Catat Otomatis langsung simpan ke wallet!
💳 Tampilan Wallet baru makin ringkas: pisahin Saldo & Tabungan (Dana Tunai, Bank, E-Wallet) dan Kartu Kredit & Paylater.
📊 Pantau transaksi simpel berbasis kategori, Budget bulanan, Tagihan jatuh tempo, Kelola Pinjaman, Investasi, & Riwayat Tabungan Bulan Ini di NabungYuk!! — semua tersinkron penuh ke Firebase Cloud (aman saat ganti HP)!
🔐 Login fleksibel via Google atau Username & Kata Sandi; upgrade CENDANA Pro kini cuma 2 pilihan: Berlangganan Bulanan atau Lifetime Pro lewat Lynk.id!
📄 Tersedia laporan arus kas, Rating & Reviews, & ekspor PDF rapi!

Mulai gratis sekarang dengan Starter Free + 7-Day PRO Trial, atau upgrade ke CENDANA Pro sekarang! 🚀
#CENDANA #AplikasiKeuangan #BudgetingIndonesia #AturKeuangan #AIAdvisor #NabungYuk`,
    },
    {
      id: 'youtube-linkedin',
      platform: 'YouTube / LinkedIn / Presentasi',
      ratioLabel: '16:9 Lanskap',
      title: `Showcase Fitur Lengkap CENDANA ${versionLabel} & Soraya AI`,
      caption: `Kelola arus kas pribadi dan budget bulanan kini jauh lebih praktis dengan CENDANA (${versionLabel}).${updateLine}

Apa saja yang bisa kamu lakukan di CENDANA ${versionLabel}?
1. Wallet Ringkas & Cloud Penuh: Kelola Saldo & Tabungan (Dana Tunai, Rekening Bank, E-Wallet) terpisah dari Kartu Kredit & Paylater, serta Kelola Pinjaman dan Investasi tersinkron penuh ke Firebase Cloud (aman saat ganti HP).
2. Transaksi Simpel & NabungYuk!!: Daftar transaksi berbasis kategori lengkap pop-up detail, Budget bulanan, pengingat tagihan rutin, dan menu baru Riwayat Tabungan Bulan Ini (Edit & Hapus Catatan tersinkron saldo).
3. Soraya · AI Advisor (CENDANA Pro): Kini mendukung tombol mikrofon untuk berbicara langsung dengan Soraya, scan foto struk, Fitur Catat Otomatis, serta status layanan Online / Maintenance real-time.
4. Laporan PDF, Rating & Reviews & 2 Pilihan Paket Pro: Ekspor laporan PDF, Panduan Aplikasi PDF, serta pilihan Upgrade CENDANA Pro Berlangganan Bulanan atau Lifetime Pro via Lynk.id.

Tersedia di Mobile, Web, & PWA iOS/Android dengan sinkronisasi Cloud real-time (Google atau Username & Kata Sandi).
Coba sekarang bersama CENDANA by ${APP_INFO.developer}!`,
    },
  ];
}

export const SOCIAL_PROMO_CAPTIONS: SocialPromoCaption[] = buildSocialPromoCaptions();

export function sanitizePdfText(text: string): string {
  // jsPDF built-in Helvetica renders ASCII / Latin-1 reliably without width drift
  return String(text ?? '')
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/[\u200B-\u200D\uFEFF]/g, '')
    .replace(/[•·]/g, '|')
    .replace(/[—–]/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/…/g, '...')
    .replace(/→/g, '->')
    .replace(/←/g, '<-')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapMeasuredText(
  doc: jsPDF,
  text: string,
  maxWidthMm: number,
  fontSize: number,
  fontStyle: 'normal' | 'bold' | 'italic' | 'bolditalic' = 'normal'
): string[] {
  doc.setFont('helvetica', fontStyle);
  doc.setFontSize(fontSize);
  const safeWidth = Math.max(10, maxWidthMm);
  const cleaned = sanitizePdfText(text);
  if (!cleaned) return [];
  return doc.splitTextToSize(cleaned, safeWidth) as string[];
}

const CAPTURE_ASPECT_RATIO = 844 / 390; // Exact 390x844 mobile screenshot ratio

async function fetchImageAsDataUrl(url: string): Promise<string | null> {
  if (typeof fetch !== 'function' || typeof FileReader === 'undefined') {
    return null;
  }
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () =>
        resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function buildKasBonUserGuidePdfDoc(
  guideConfig?: OfficialGuideConfig,
  activeVersion: string = APP_INFO.version,
  captureImageDataUrls: Record<string, string> = {},
  latestRelease?: AppReleaseNote | null
): { doc: jsPDF; fileName: string } {
  const resolvedRelease = latestRelease ?? APP_INFO.changelog[0] ?? null;
  const versionLabel =
    sanitizePdfText(activeVersion || resolvedRelease?.version || '') || APP_INFO.version;
  const normalizedGuide = normalizeOfficialGuideConfig(guideConfig);
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 16;
  const contentW = pageW - marginX * 2; // 178mm
  const footerSafeBottomY = pageH - 18;
  let cursorY = 18;

  const issuedDate = sanitizePdfText(
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date())
  );

  const drawFirstPageHeader = () => {
    doc.setFillColor(12, 63, 44); // #081B2C Forest Green
    doc.rect(0, 0, pageW, 38, 'F');
    doc.setFillColor(196, 154, 43); // #C8AD7F Gold accent bar
    doc.rect(0, 38, pageW, 2.2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17.5);
    doc.text('PANDUAN PENGGUNAAN CENDANA', marginX, 15.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(238, 219, 162);
    const subtitleLines = wrapMeasuredText(
      doc,
      `Centralisasi Dana & Aset (${versionLabel}) - Panduan Resmi Fitur & Soraya AI Advisor`,
      contentW,
      10,
      'normal'
    );
    doc.text(subtitleLines[0] || '', marginX, 23.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(214, 230, 220);
    const metaLines = wrapMeasuredText(
      doc,
      `Diterbitkan oleh ${APP_INFO.developer}  |  Diperbarui: ${issuedDate}`,
      contentW,
      8.5,
      'normal'
    );
    doc.text(metaLines[0] || '', marginX, 31.5);

    cursorY = 48;
  };

  const drawContinuationHeader = () => {
    doc.setFillColor(248, 246, 240);
    doc.rect(0, 0, pageW, 12, 'F');
    doc.setDrawColor(230, 224, 210);
    doc.setLineWidth(0.3);
    doc.line(0, 12, pageW, 12);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(12, 63, 44);
    doc.text('PANDUAN PENGGUNAAN CENDANA', marginX, 7.8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(115, 110, 98);
    doc.text(`${versionLabel}  |  ${issuedDate}`, pageW - marginX, 7.8, { align: 'right' });

    cursorY = 20;
  };

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > footerSafeBottomY) {
      doc.addPage();
      drawContinuationHeader();
    }
  };

  const drawCaptureCard = (
    fileName: string,
    dataUrl: string,
    x: number,
    y: number,
    imgW: number,
    imgH: number
  ): number => {
    const meta = getGuideCaptureMeta(fileName);
    doc.setFillColor(250, 248, 243);
    doc.setDrawColor(216, 210, 195);
    doc.setLineWidth(0.3);
    doc.roundedRect(x - 1, y - 1, imgW + 2, imgH + 2, 1.8, 1.8, 'FD');

    try {
      doc.addImage(dataUrl, 'PNG', x, y, imgW, imgH);
    } catch {
      // Fallback placeholder if image bytes cannot be decoded
      doc.setFillColor(238, 234, 224);
      doc.rect(x, y, imgW, imgH, 'F');
    }

    doc.setDrawColor(200, 195, 182);
    doc.setLineWidth(0.25);
    doc.roundedRect(x - 1, y - 1, imgW + 2, imgH + 2, 1.8, 1.8, 'S');

    const captionLines = wrapMeasuredText(doc, meta.title, imgW + 2, 7.6, 'bold').slice(0, 2);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(42, 77, 50);
    captionLines.forEach((line, idx) => {
      doc.text(line, x + imgW / 2, y + imgH + 4.4 + idx * 3.4, { align: 'center' });
    });
    return imgH + 3 + Math.max(1, captionLines.length) * 3.4 + 2;
  };

  drawFirstPageHeader();

  // Intro summary callout box — measure BEFORE drawing with exact matching font & padding
  const introPadX = 6;
  const introPadY = 5.5;
  const introLineH = 4.8;
  const introLines = wrapMeasuredText(
    doc,
    normalizedGuide.introNote,
    contentW - introPadX * 2 - 2.5,
    9.4,
    'normal'
  );
  const introBoxH = Math.max(16, introLines.length * introLineH + introPadY * 2 - 1);

  doc.setFillColor(249, 246, 238);
  doc.setDrawColor(228, 218, 192);
  doc.setLineWidth(0.35);
  doc.roundedRect(marginX, cursorY, contentW, introBoxH, 2.5, 2.5, 'FD');

  doc.setFillColor(196, 154, 43);
  doc.roundedRect(marginX, cursorY, 2.2, introBoxH, 1.1, 1.1, 'F');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.4);
  doc.setTextColor(45, 42, 34);
  introLines.forEach((line, idx) => {
    doc.text(line, marginX + introPadX + 1.5, cursorY + introPadY + 3.2 + idx * introLineH);
  });
  cursorY += introBoxH + 6;

  // Active Release Notes box synced live with GOD MODE Riwayat Pembaruan Versi
  if (resolvedRelease && resolvedRelease.highlights.length > 0) {
    const relTitle = sanitizePdfText(
      `PEMBARUAN VERSI AKTIF ${resolvedRelease.version} (${resolvedRelease.date})${
        resolvedRelease.type ? ` - ${resolvedRelease.type}` : ''
      }`
    );
    const relSummaryLines = wrapMeasuredText(
      doc,
      resolvedRelease.summary,
      contentW - 14,
      9,
      'bold'
    );
    const relBulletBlocks = resolvedRelease.highlights.slice(0, 8).map((hl) => ({
      lines: wrapMeasuredText(doc, `- ${hl}`, contentW - 14, 8.4, 'normal'),
    }));
    const relBulletsH = relBulletBlocks.reduce(
      (sum, b) => sum + b.lines.length * 4.1 + 1.1,
      0
    );
    const relBoxH =
      8 + relSummaryLines.length * 4.4 + 2 + relBulletsH + 4;

    ensureSpace(relBoxH + 6);

    doc.setFillColor(238, 244, 239);
    doc.setDrawColor(194, 214, 198);
    doc.setLineWidth(0.3);
    doc.roundedRect(marginX, cursorY, contentW, relBoxH, 2.5, 2.5, 'FD');

    doc.setFillColor(42, 77, 50);
    doc.roundedRect(marginX, cursorY, 2.2, relBoxH, 1.1, 1.1, 'F');

    let relY = cursorY + 5.5;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(42, 77, 50);
    doc.text(relTitle, marginX + 6, relY);
    relY += 4.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(28, 25, 21);
    relSummaryLines.forEach((line) => {
      doc.text(line, marginX + 6, relY);
      relY += 4.4;
    });
    relY += 1;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.4);
    doc.setTextColor(54, 51, 44);
    relBulletBlocks.forEach((b) => {
      b.lines.forEach((line) => {
        doc.text(line, marginX + 6, relY);
        relY += 4.1;
      });
      relY += 1.1;
    });

    cursorY += relBoxH + 7;
  } else {
    cursorY += 2;
  }

  for (let cIdx = 0; cIdx < normalizedGuide.chapters.length; cIdx += 1) {
    const chapter = normalizedGuide.chapters[cIdx];
    const badgeLabel = sanitizePdfText(chapter.badge).toUpperCase();

    const loadedCaptures = (chapter.captureFileNames || [])
      .map((fname) => ({
        fileName: fname,
        dataUrl: captureImageDataUrls[fname],
      }))
      .filter((item): item is { fileName: string; dataUrl: string } => Boolean(item.dataUrl));

    // Measure badge pill width accurately first so chapter title NEVER collides with badge
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    const badgeTextW = doc.getTextWidth(badgeLabel);
    const badgePillW = Math.max(24, badgeTextW + 6);
    const titleMaxW = contentW - 12 - badgePillW - 5;
    const titleLines = wrapMeasuredText(doc, chapter.title, titleMaxW, 11.5, 'bold');
    const titleBlockH = Math.max(7.5, titleLines.length * 5.2 + 2);

    const isSideBySideSingleCapture = loadedCaptures.length === 1;
    const sideImgW = 52;
    const sideImgH = Number((sideImgW * CAPTURE_ASPECT_RATIO).toFixed(2)); // ~112.5mm
    const sideGap = 8;
    const textColW = isSideBySideSingleCapture ? contentW - sideImgW - sideGap : contentW;

    const summaryLines = wrapMeasuredText(doc, chapter.summary, textColW, 9.2, 'normal');

    const stepGutterW = 7.5;
    const stepTextW = textColW - stepGutterW - 2;
    const stepBlocks = chapter.steps.map((step, idx) => ({
      num: `${idx + 1}.`,
      lines: wrapMeasuredText(doc, step, stepTextW, 9, 'normal'),
    }));

    const tipText = sanitizePdfText(chapter.proTip);
    const tipPadX = 5.5;
    const tipPadY = 4.2;
    const tipLineH = 4.4;
    const tipLines = tipText
      ? wrapMeasuredText(doc, `Tips: ${tipText}`, textColW - tipPadX * 2 - 2, 8.6, 'italic')
      : [];

    const totalStepsH = stepBlocks.reduce((acc, b) => acc + b.lines.length * 4.5 + 1.8, 0);
    const totalTipH =
      tipLines.length > 0
        ? Math.max(10.5, tipLines.length * tipLineH + tipPadY * 2 - 1) + 5
        : 3;
    const leftBodyH =
      (summaryLines.length > 0 ? summaryLines.length * 4.6 + 3.2 : 0) +
      totalStepsH +
      totalTipH;

    if (isSideBySideSingleCapture) {
      // Keep chapter text + single side screenshot cleanly paired so 2 chapters fit per page
      const totalChapterH = titleBlockH + 3 + Math.max(leftBodyH, sideImgH + 10);
      ensureSpace(Math.min(totalChapterH, 165));
    } else {
      const firstStepsPreviewH =
        stepBlocks.length > 0 ? stepBlocks[0].lines.length * 4.5 + 2 : 0;
      const minChapterStartH =
        titleBlockH + 3.5 + summaryLines.length * 4.6 + 3 + firstStepsPreviewH;
      ensureSpace(Math.min(minChapterStartH, 72));
    }

    // Chapter Header Row: Number Badge + Wrapped Title + Right Badge Pill
    doc.setFillColor(42, 77, 50);
    doc.roundedRect(marginX, cursorY, 9.2, 6.8, 1.6, 1.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(255, 255, 255);
    doc.text(sanitizePdfText(chapter.number), marginX + 4.6, cursorY + 4.7, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(28, 25, 21);
    titleLines.forEach((line, idx) => {
      doc.text(line, marginX + 12, cursorY + 4.8 + idx * 5.2);
    });

    const badgeX = pageW - marginX - badgePillW;
    doc.setFillColor(247, 241, 224);
    doc.setDrawColor(230, 216, 178);
    doc.setLineWidth(0.25);
    doc.roundedRect(badgeX, cursorY + 0.4, badgePillW, 5.8, 1.5, 1.5, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(135, 102, 24);
    doc.text(badgeLabel, badgeX + badgePillW / 2, cursorY + 4.3, { align: 'center' });

    cursorY += titleBlockH + 3;

    if (isSideBySideSingleCapture) {
      const bodyStartY = cursorY;
      const rightImgX = marginX + textColW + sideGap;
      const rightCardTotalH = drawCaptureCard(
        loadedCaptures[0].fileName,
        loadedCaptures[0].dataUrl,
        rightImgX,
        bodyStartY,
        sideImgW,
        sideImgH
      );

      let leftY = bodyStartY;
      if (summaryLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(78, 73, 64);
        summaryLines.forEach((line, idx) => {
          doc.text(line, marginX, leftY + idx * 4.6);
        });
        leftY += summaryLines.length * 4.6 + 3.2;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      for (const block of stepBlocks) {
        const stepH = block.lines.length * 4.5 + 1.8;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(42, 77, 50);
        doc.text(block.num, marginX + 2.5, leftY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(31, 29, 24);
        block.lines.forEach((line, idx) => {
          doc.text(line, marginX + stepGutterW + 1.5, leftY + idx * 4.5);
        });
        leftY += stepH;
      }

      if (tipLines.length > 0) {
        const tipH = Math.max(10.5, tipLines.length * tipLineH + tipPadY * 2 - 1);
        leftY += 1.5;

        doc.setFillColor(246, 244, 237);
        doc.setDrawColor(225, 220, 206);
        doc.setLineWidth(0.25);
        doc.roundedRect(marginX, leftY, textColW, tipH, 2, 2, 'FD');

        doc.setFillColor(42, 77, 50);
        doc.roundedRect(marginX, leftY, 1.8, tipH, 0.9, 0.9, 'F');

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.6);
        doc.setTextColor(38, 69, 45);
        tipLines.forEach((line, idx) => {
          doc.text(line, marginX + tipPadX + 1, leftY + tipPadY + 2.6 + idx * tipLineH);
        });
        leftY += tipH + 4;
      }

      cursorY = Math.max(leftY, bodyStartY + rightCardTotalH) + 3.5;
    } else {
      // Full-width text layout + multi-photo grid below
      if (summaryLines.length > 0) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.2);
        doc.setTextColor(78, 73, 64);
        summaryLines.forEach((line, idx) => {
          doc.text(line, marginX, cursorY + idx * 4.6);
        });
        cursorY += summaryLines.length * 4.6 + 3.2;
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9);
      for (const block of stepBlocks) {
        const stepH = block.lines.length * 4.5 + 1.8;
        ensureSpace(stepH + 2);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(9);
        doc.setTextColor(42, 77, 50);
        doc.text(block.num, marginX + 2.5, cursorY);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(31, 29, 24);
        block.lines.forEach((line, idx) => {
          doc.text(line, marginX + stepGutterW + 1.5, cursorY + idx * 4.5);
        });
        cursorY += stepH;
      }

      if (tipLines.length > 0) {
        const tipH = Math.max(10.5, tipLines.length * tipLineH + tipPadY * 2 - 1);
        ensureSpace(tipH + 6);
        cursorY += 1.5;

        doc.setFillColor(246, 244, 237);
        doc.setDrawColor(225, 220, 206);
        doc.setLineWidth(0.25);
        doc.roundedRect(marginX, cursorY, contentW, tipH, 2, 2, 'FD');

        doc.setFillColor(42, 77, 50);
        doc.roundedRect(marginX, cursorY, 1.8, tipH, 0.9, 0.9, 'F');

        doc.setFont('helvetica', 'italic');
        doc.setFontSize(8.6);
        doc.setTextColor(38, 69, 45);
        tipLines.forEach((line, idx) => {
          doc.text(line, marginX + tipPadX + 1, cursorY + tipPadY + 2.6 + idx * tipLineH);
        });
        cursorY += tipH + 5;
      } else {
        cursorY += 4;
      }

      // Multi-photo gallery grid: 3 cols when 3 photos, 2 cols when 2 or 4+ photos (so >=2 photos fit cleanly per page)
      if (loadedCaptures.length >= 2) {
        const cols = loadedCaptures.length === 3 ? 3 : 2;
        const imgW = cols === 3 ? 52.5 : 51.5;
        const imgH = Number((imgW * CAPTURE_ASPECT_RATIO).toFixed(2)); // ~113.6mm / ~111.4mm
        const gapX = cols === 3 ? 10.25 : 14;
        const rowContentW = cols * imgW + (cols - 1) * gapX;
        const rowStartX = marginX + Math.max(0, (contentW - rowContentW) / 2);

        // Ensure label + first row fit together cleanly
        ensureSpace(7 + imgH + 12);

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8.5);
        doc.setTextColor(42, 77, 50);
        doc.text(
          sanitizePdfText(`Lampiran Capture Fitur (${loadedCaptures.length} Tampilan):`),
          marginX,
          cursorY
        );
        cursorY += 4.5;

        for (let i = 0; i < loadedCaptures.length; i += cols) {
          const rowItems = loadedCaptures.slice(i, i + cols);
          ensureSpace(imgH + 12);
          let maxRowCardH = imgH + 10;
          rowItems.forEach((item, colIdx) => {
            const xPos = rowStartX + colIdx * (imgW + gapX);
            const drawnH = drawCaptureCard(
              item.fileName,
              item.dataUrl,
              xPos,
              cursorY,
              imgW,
              imgH
            );
            if (drawnH > maxRowCardH) maxRowCardH = drawnH;
          });
          cursorY += maxRowCardH + 3.5;
        }
      }
    }

    // Divider line between chapters (except after the last chapter)
    if (cIdx < normalizedGuide.chapters.length - 1) {
      doc.setDrawColor(232, 227, 215);
      doc.setLineWidth(0.3);
      doc.line(marginX, cursorY - 1.5, pageW - marginX, cursorY - 1.5);
      cursorY += 3.5;
    }
  }

  // Page footer numbering on every page
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i += 1) {
    doc.setPage(i);
    doc.setDrawColor(232, 227, 215);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageH - 13.5, pageW - marginX, pageH - 13.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(128, 122, 110);
    doc.text(
      sanitizePdfText(`CENDANA ${versionLabel} | ${APP_INFO.developer} - Panduan Resmi Aplikasi`),
      marginX,
      pageH - 8.5
    );
    doc.text(`Halaman ${i} dari ${totalPages}`, pageW - marginX, pageH - 8.5, { align: 'right' });
  }

  const fileName = `Panduan-Penggunaan-CENDANA-${versionLabel}.pdf`;
  return { doc, fileName };
}

export async function exportKasBonUserGuidePdf(
  guideConfig?: OfficialGuideConfig,
  activeVersion: string = APP_INFO.version,
  latestRelease?: AppReleaseNote | null
): Promise<string> {
  const normalizedGuide = normalizeOfficialGuideConfig(guideConfig);
  const uniqueFiles = Array.from(
    new Set(
      normalizedGuide.chapters.flatMap((ch) => ch.captureFileNames || [])
    )
  );
  const loadedEntries = await Promise.all(
    uniqueFiles.map(async (fileName) => {
      const dataUrl = await fetchImageAsDataUrl(
        `/assets/portfolio-captures/${fileName}?v=${GUIDE_CAPTURE_REV}`
      );
      return [fileName, dataUrl] as const;
    })
  );
  const captureImageDataUrls: Record<string, string> = {};
  for (const [fileName, dataUrl] of loadedEntries) {
    if (dataUrl) {
      captureImageDataUrls[fileName] = dataUrl;
    }
  }

  const { doc, fileName } = buildKasBonUserGuidePdfDoc(
    normalizedGuide,
    activeVersion,
    captureImageDataUrls,
    latestRelease
  );
  doc.save(fileName);
  return fileName;
}
