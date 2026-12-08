import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require('/usr/local/share/bun-global/node_modules/playwright'));
} catch {
  ({ chromium } = require('playwright'));
}

const BASE_URL = process.env.CAPTURE_BASE_URL || 'http://localhost:3000';
const OUT_DIR = path.resolve(process.cwd(), 'public/assets/portfolio-captures');

async function waitStable(page, ms = 450) {
  await page.waitForLoadState('domcontentloaded');
  await page.evaluate(() => document.fonts?.ready?.catch(() => {}));
  await page.waitForTimeout(ms);
}

async function run() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    // 1. Login Page (fresh context, light theme, portrait mobile)
    {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 2,
      });
      const page = await context.newPage();
      await page.goto(`${BASE_URL}/`, { waitUntil: 'load' });
      await page.waitForSelector('[data-testid="demo-login-btn"]', { timeout: 20000 });
      await waitStable(page, 700);
      await page.screenshot({ path: path.join(OUT_DIR, '01-login-page.png') });
      await context.close();
      console.log('Captured 01-login-page.png');
    }

    // 2..15 Authenticated Demo Pro Session
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
    });
    await context.addInitScript(() => {
      document.documentElement.setAttribute('data-kasbon-capture', 'true');
    });
    const page = await context.newPage();

    // First enter Demo Mode to seed fresh localStorage, then populate realistic Pro demo figures for captures
    await page.goto(`${BASE_URL}/?autostart=1`, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="overview-menu-anggaran"]', { timeout: 20000 });
    await page.evaluate(() => {
      try {
        const raw = localStorage.getItem('kasbon_demo_state_v4');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.profile) return;

        const uid = parsed.profile.uid || 'demo-user';
        const now = new Date();
        const yyyy = now.getFullYear();
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = (d) => `${yyyy}-${mm}-${String(Math.min(28, Math.max(1, d))).padStart(2, '0')}`;
        const prevMonthDate = new Date(yyyy, now.getMonth() - 1, 15);
        const prevYm = `${prevMonthDate.getFullYear()}-${String(prevMonthDate.getMonth() + 1).padStart(2, '0')}`;

        parsed.profile.plan = 'free';
        parsed.profile.planStatus = 'active';
        parsed.profile.planCycle = 'none';
        parsed.profile.expiresAt = '';

        // Lock light + emerald_forest theme so all captures share the signature KasBon green palette
        localStorage.setItem(
          'kasbon_display_prefs_v1',
          JSON.stringify({
            themeMode: 'light',
            paperTone: 'linen',
            fontScale: 16,
            layoutMode: 'mobile',
            headerCardTheme: 'emerald_forest',
            headerFontFamily: 'standard',
          })
        );

        parsed.wallets = [
          {
            id: 'wallet-tunai',
            ownerId: uid,
            name: 'Dana Tunai',
            bankType: 'Dana Tunai',
            balance: 1850000,
            isPrimary: true,
            colorTheme: 'gold',
            note: 'Kas operasional harian',
            sortOrder: 0,
          },
          {
            id: 'wallet-bca',
            ownerId: uid,
            name: 'BCA',
            bankType: 'BCA',
            balance: 24750000,
            isPrimary: false,
            colorTheme: 'teal',
            note: 'Rekening gaji & tabungan utama',
            sortOrder: 1,
          },
          {
            id: 'wallet-ewallet',
            ownerId: uid,
            name: 'GoPay',
            bankType: 'GoPay',
            balance: 3790000,
            isPrimary: false,
            colorTheme: 'tan',
            note: 'QRIS & transaksi harian',
            sortOrder: 2,
          },
        ];

        parsed.categories = [
          { id: 'cat-topup-ewallet', ownerId: uid, name: 'Top Up E-Wallet', type: 'expense', icon: 'wallet', colorTheme: 'teal', monthlyBudget: 1500000, sortOrder: 0 },
          { id: 'cat-belanja-kebutuhan', ownerId: uid, name: 'Belanja Kebutuhan', type: 'expense', icon: 'shopping-bag', colorTheme: 'forest', monthlyBudget: 3500000, sortOrder: 1 },
          { id: 'cat-konsumtif-makan', ownerId: uid, name: 'Konsumtif Makan & Minum', type: 'expense', icon: 'utensils', colorTheme: 'terracotta', monthlyBudget: 2500000, sortOrder: 2 },
          { id: 'cat-etoll-bbm', ownerId: uid, name: 'Transportasi & BBM', type: 'expense', icon: 'car', colorTheme: 'slate', monthlyBudget: 1200000, sortOrder: 3 },
          { id: 'cat-gaji', ownerId: uid, name: 'Gaji Bulanan', type: 'income', icon: 'briefcase', colorTheme: 'forest', monthlyBudget: 0, sortOrder: 0 },
          { id: 'cat-bonus', ownerId: uid, name: 'Bonus & Usaha', type: 'income', icon: 'trending-up', colorTheme: 'gold', monthlyBudget: 0, sortOrder: 1 },
        ];

        parsed.savingsGoals = [
          {
            id: 'goal-1',
            ownerId: uid,
            title: 'Dana Darurat Keluarga',
            description: 'Target 6x pengeluaran rutin bulanan',
            targetAmount: 25000000,
            currentAmount: 18500000,
            targetDate: `${yyyy + 1}-06-30`,
            colorTheme: 'forest',
            status: 'active',
          },
          {
            id: 'goal-2',
            ownerId: uid,
            title: 'Upgrade MacBook Kerja',
            description: 'Tabungan perangkat produktivitas',
            targetAmount: 18000000,
            currentAmount: 11250000,
            targetDate: `${yyyy + 1}-03-15`,
            colorTheme: 'gold',
            status: 'active',
          },
          {
            id: 'goal-3',
            ownerId: uid,
            title: 'Liburan Akhir Tahun',
            description: 'Tiket & akomodasi keluarga',
            targetAmount: 8000000,
            currentAmount: 8000000,
            targetDate: `${yyyy}-12-20`,
            colorTheme: 'teal',
            status: 'completed',
          },
        ];

        parsed.bills = [
          {
            id: 'bill-1',
            ownerId: uid,
            title: 'Internet Fiber & WiFi Rumah',
            category: 'Utilitas & Rumah',
            paymentMethod: 'Virtual Account BCA',
            dueDay: 10,
            amount: 425000,
            adminFee: 2500,
            walletId: 'wallet-bca',
            reminderDaysBefore: 3,
            lastPaidPeriod: `${yyyy}-${mm}`,
            paidPeriods: [prevYm, `${yyyy}-${mm}`],
            isActive: true,
            note: 'Tagihan bulanan IndiHome / Biznet',
          },
          {
            id: 'bill-2',
            ownerId: uid,
            title: 'Token Listrik & Air PDAM',
            category: 'Tagihan Rutin',
            paymentMethod: 'QRIS GoPay',
            dueDay: Math.min(28, now.getDate() + 2),
            amount: 650000,
            adminFee: 0,
            walletId: 'wallet-ewallet',
            reminderDaysBefore: 3,
            lastPaidPeriod: prevYm,
            paidPeriods: [prevYm],
            isActive: true,
            note: 'Bayar sebelum tanggal jatuh tempo',
          },
          {
            id: 'bill-3',
            ownerId: uid,
            title: 'Asuransi Kesehatan Keluarga',
            category: 'Cicilan',
            paymentMethod: 'Autodebet BCA',
            dueDay: Math.max(1, now.getDate() - 2),
            amount: 850000,
            adminFee: 0,
            walletId: 'wallet-bca',
            reminderDaysBefore: 3,
            lastPaidPeriod: prevYm,
            paidPeriods: [prevYm],
            isActive: true,
            note: 'Polis keluarga aktif',
          },
        ];

        parsed.transactions = [
          {
            id: 'tx-demo-1',
            ownerId: uid,
            type: 'income',
            amount: 14500000,
            adminFee: 0,
            walletId: 'wallet-bca',
            toWalletId: '',
            categoryId: 'cat-gaji',
            categoryName: 'Gaji Bulanan',
            title: 'Gaji Pokok & Tunjangan Bulanan',
            date: dd(1),
            time: '09:05',
            personName: 'Andri',
            place: 'Payroll BCA',
            needOrWant: 'none',
            linkedLoanId: '',
            note: 'Transfer payroll bulanan',
          },
          {
            id: 'tx-demo-2',
            ownerId: uid,
            type: 'income',
            amount: 3250000,
            adminFee: 0,
            walletId: 'wallet-bca',
            toWalletId: '',
            categoryId: 'cat-bonus',
            categoryName: 'Bonus & Usaha',
            title: 'Project Desain Website Klien',
            date: dd(8),
            time: '14:20',
            personName: 'Andri',
            place: 'Transfer Klien',
            needOrWant: 'none',
            linkedLoanId: '',
            note: 'Pelunasan termin 2',
          },
          {
            id: 'tx-demo-3',
            ownerId: uid,
            type: 'expense',
            amount: 1485000,
            adminFee: 0,
            walletId: 'wallet-bca',
            toWalletId: '',
            categoryId: 'cat-belanja-kebutuhan',
            categoryName: 'Belanja Kebutuhan',
            title: 'Belanja Bulanan Rumah Tangga',
            date: dd(5),
            time: '18:30',
            personName: 'Andri',
            place: 'Superindo',
            needOrWant: 'need',
            linkedLoanId: '',
            note: 'Bahan pokok & perlengkapan rumah',
          },
          {
            id: 'tx-demo-4',
            ownerId: uid,
            type: 'expense',
            amount: 425000,
            adminFee: 2500,
            walletId: 'wallet-bca',
            toWalletId: '',
            categoryId: 'cat-belanja-kebutuhan',
            categoryName: 'Belanja Kebutuhan',
            title: 'Bayar Internet Fiber Rumah',
            date: dd(10),
            time: '10:15',
            personName: 'Andri',
            place: 'm-BCA Virtual Account',
            needOrWant: 'need',
            linkedLoanId: '',
            note: 'Internet rumah bulanan',
          },
          {
            id: 'tx-demo-5',
            ownerId: uid,
            type: 'expense',
            amount: 685000,
            adminFee: 0,
            walletId: 'wallet-ewallet',
            toWalletId: '',
            categoryId: 'cat-konsumtif-makan',
            categoryName: 'Konsumtif Makan & Minum',
            title: 'Makan Malam Keluarga & Kopi',
            date: dd(12),
            time: '19:45',
            personName: 'Andri',
            place: 'QRIS GoPay',
            needOrWant: 'want',
            linkedLoanId: '',
            note: 'Akhir pekan bersama keluarga',
          },
          {
            id: 'tx-demo-6',
            ownerId: uid,
            type: 'transfer',
            amount: 1000000,
            adminFee: 0,
            walletId: 'wallet-bca',
            toWalletId: 'wallet-ewallet',
            categoryId: 'cat-topup-ewallet',
            categoryName: 'Top Up E-Wallet',
            title: 'Top Up Saldo GoPay',
            date: dd(14),
            time: '08:10',
            personName: 'Andri',
            place: 'BCA → GoPay',
            needOrWant: 'qris',
            linkedLoanId: '',
            note: 'Saldo operasional QRIS',
          },
          {
            id: 'tx-demo-7',
            ownerId: uid,
            type: 'expense',
            amount: 1500000,
            adminFee: 0,
            walletId: 'wallet-bca',
            toWalletId: '',
            categoryId: 'goal-1',
            categoryName: 'NabungYuk: Dana Darurat Keluarga',
            title: 'Setoran Rutin Dana Darurat',
            date: dd(15),
            time: '11:00',
            personName: 'Andri',
            place: 'Autodebet Tabungan',
            needOrWant: 'need',
            linkedLoanId: '',
            note: 'Alokasi tabungan bulanan',
          },
          {
            id: 'tx-demo-8',
            ownerId: uid,
            type: 'expense',
            amount: 350000,
            adminFee: 0,
            walletId: 'wallet-tunai',
            toWalletId: '',
            categoryId: 'cat-etoll-bbm',
            categoryName: 'Transportasi & BBM',
            title: 'Isi BBM Pertamax & E-Toll',
            date: dd(Math.min(28, now.getDate())),
            time: '07:45',
            personName: 'Andri',
            place: 'SPBU Pertamina',
            needOrWant: 'need',
            linkedLoanId: '',
            note: 'Perjalanan kerja minggu ini',
          },
        ];

        localStorage.setItem('kasbon_demo_state_v4', JSON.stringify(parsed));
      } catch {
        // ignore
      }
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="overview-menu-anggaran"]', { timeout: 20000 });
    await waitStable(page, 650);

    const goHome = async () => {
      await page.locator('nav[aria-label="Navigasi bawah"] button:has-text("Beranda")').click();
      await page.waitForSelector('[data-testid="overview-menu-anggaran"]', { timeout: 10000 });
      await waitStable(page, 350);
    };

    const openQuickMenu = async (menuId) => {
      const btn = page.locator(`[data-testid="overview-menu-${menuId}"]`);
      await btn.waitFor({ state: 'visible', timeout: 10000 });
      await btn.scrollIntoViewIfNeeded();
      await btn.click();
    };

    // 02 - Dashboard Beranda
    await page.evaluate(() => window.scrollTo(0, 0));
    await waitStable(page, 300);
    await page.screenshot({ path: path.join(OUT_DIR, '02-dashboard-beranda.png') });
    console.log('Captured 02-dashboard-beranda.png');

    // 03 - Wallet & Saldo
    await page.click('[data-testid="bottom-nav-wallet-btn"]');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '03-wallet.png') });
    console.log('Captured 03-wallet.png');

    // 04 - Catat Transaksi Modal
    await page.click('[data-testid="bottom-nav-add-tx-btn"]');
    await waitStable(page, 500);
    await page.screenshot({ path: path.join(OUT_DIR, '04-catat-transaksi.png') });
    console.log('Captured 04-catat-transaksi.png');
    await page.keyboard.press('Escape');
    await waitStable(page, 300);
    // Ensure modal is dismissed cleanly if Escape didn't close it
    const closeBtn = page.locator('button[aria-label="Tutup modal transaksi"]');
    if (await closeBtn.count()) {
      await closeBtn.first().click();
      await waitStable(page, 250);
    }

    // 05 - Riwayat Transaksi (via Menu Utama -> Transaksi)
    await goHome();
    await openQuickMenu('transaksi');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '05-transaksi.png') });
    console.log('Captured 05-transaksi.png');

    // 06 - Budget & Kategori
    await goHome();
    await openQuickMenu('anggaran');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '06-budget-kategori.png') });
    console.log('Captured 06-budget-kategori.png');

    // 07 - NabungYuk!! Goals
    await goHome();
    await openQuickMenu('nabung');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '07-nabungyuk.png') });
    console.log('Captured 07-nabungyuk.png');

    // 08 - Laporan Keuangan
    await goHome();
    await openQuickMenu('laporan');
    await waitStable(page, 600);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '08-laporan-keuangan.png') });
    console.log('Captured 08-laporan-keuangan.png');

    // 09 - Pengingat Tagihan
    await goHome();
    await openQuickMenu('bills');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '09-pengingat-tagihan.png') });
    console.log('Captured 09-pengingat-tagihan.png');

    // 10 - Investasi
    await goHome();
    await openQuickMenu('investments');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '10-investasi.png') });
    console.log('Captured 10-investasi.png');

    // 11 - Pinjaman
    await goHome();
    await openQuickMenu('debts');
    await waitStable(page, 500);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '11-pinjaman.png') });
    console.log('Captured 11-pinjaman.png');

    // 13 - Pilihan Avatar 2D (Free mode, green KasBon theme)
    await page.click('[data-testid="bottom-nav-akun-btn"]');
    await page.waitForSelector('[data-testid="profile-avatar-btn"]', { timeout: 10000 });
    await page.click('[data-testid="profile-avatar-btn"]');
    await page.waitForSelector('[data-testid="avatar-picker-modal"]', { timeout: 10000 });
    await waitStable(page, 600);
    await page.screenshot({ path: path.join(OUT_DIR, '13-pilihan-avatar-2d.png') });
    console.log('Captured 13-pilihan-avatar-2d.png');

    // Close Avatar picker modal
    const closeAvatarBtn = page.locator('[data-testid="avatar-picker-modal"] button[aria-label="Tutup pilihan foto profil"]');
    if (await closeAvatarBtn.count()) {
      await closeAvatarBtn.first().click();
    } else {
      await page.keyboard.press('Escape');
    }
    await waitStable(page, 350);

    // 14 - Panel KasBon Subscription (Free mode, green KasBon theme)
    await page.waitForSelector('[data-testid="more-subscription-btn"]', { timeout: 10000 });
    await page.click('[data-testid="more-subscription-btn"]');
    await waitStable(page, 550);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '14-kasbon-subscription.png') });
    console.log('Captured 14-kasbon-subscription.png');

    // 15 - Panel Akun (Mobile Mode, Free mode, green KasBon theme)
    await page.click('[data-testid="bottom-nav-akun-btn"]');
    await page.waitForSelector('[data-testid="profile-avatar-btn"]', { timeout: 10000 });
    await page.waitForSelector('[data-testid="more-subscription-btn"]', { timeout: 10000 });
    await waitStable(page, 550);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(OUT_DIR, '15-panel-akun.png') });
    console.log('Captured 15-panel-akun.png');

    // 12 - Soraya AI Advisor (unlock Soraya chat while keeping the exact same emerald_forest green theme)
    await page.evaluate(() => {
      try {
        const raw = localStorage.getItem('kasbon_demo_state_v4');
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.profile) return;
        parsed.profile.plan = 'pro';
        parsed.profile.planStatus = 'active';
        parsed.profile.planCycle = 'monthly';
        parsed.profile.expiresAt = new Date(Date.now() + 25 * 86400_000).toISOString();
        localStorage.setItem('kasbon_demo_state_v4', JSON.stringify(parsed));
      } catch {
        // ignore
      }
    });
    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector('[data-testid="bottom-nav-soraya-btn"]', { timeout: 15000 });
    await waitStable(page, 400);
    await page.click('[data-testid="bottom-nav-soraya-btn"]');
    await waitStable(page, 650);
    await page.screenshot({ path: path.join(OUT_DIR, '12-soraya-ai.png') });
    console.log('Captured 12-soraya-ai.png');

    await context.close();

    // Sync matching promo video scene screenshots so Promo Video Studio & ZIP always use latest captures
    const PROMO_DIR = path.resolve(process.cwd(), 'public/assets/promo');
    fs.mkdirSync(PROMO_DIR, { recursive: true });
    const promoSyncMap = [
      ['01-login-page.png', 'scene-login.png'],
      ['02-dashboard-beranda.png', 'scene-beranda.png'],
      ['03-wallet.png', 'scene-wallets.png'],
      ['06-budget-kategori.png', 'scene-budget.png'],
      ['07-nabungyuk.png', 'scene-nabung-tagihan.png'],
      ['08-laporan-keuangan.png', 'scene-laporan.png'],
      ['12-soraya-ai.png', 'scene-soraya.png'],
      ['14-kasbon-subscription.png', 'scene-upgrade-pro.png'],
    ];
    for (const [srcName, destName] of promoSyncMap) {
      const srcPath = path.join(OUT_DIR, srcName);
      const destPath = path.join(PROMO_DIR, destName);
      if (fs.existsSync(srcPath)) {
        fs.copyFileSync(srcPath, destPath);
      }
    }

    const capturedAt = new Date().toISOString();
    const revision = Date.now().toString(36);
    const manifestJson = JSON.stringify({ capturedAt, revision, count: 15 }, null, 2) + '\n';
    fs.writeFileSync(path.join(OUT_DIR, 'captures-manifest.json'), manifestJson, 'utf8');

    // Mirror fresh captures directly into dist/assets/ if dist/ already exists (real-time prod sync)
    const distRoot = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distRoot)) {
      const distCapturesDir = path.join(distRoot, 'assets', 'portfolio-captures');
      const distPromoDir = path.join(distRoot, 'assets', 'promo');
      fs.mkdirSync(distCapturesDir, { recursive: true });
      fs.mkdirSync(distPromoDir, { recursive: true });
      for (const file of fs.readdirSync(OUT_DIR)) {
        const src = path.join(OUT_DIR, file);
        if (fs.statSync(src).isFile()) {
          fs.copyFileSync(src, path.join(distCapturesDir, file));
        }
      }
      for (const [, destName] of promoSyncMap) {
        const src = path.join(PROMO_DIR, destName);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(distPromoDir, destName));
        }
      }
    }

    console.log(`Synced promo scenes & wrote captures-manifest.json (${revision})`);
  } finally {
    await browser.close();
  }
}

run().catch((err) => {
  console.error('Capture failed:', err);
  process.exit(1);
});
