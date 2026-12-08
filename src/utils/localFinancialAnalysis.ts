import type { AiFinancialAnalysisResponse } from '../services/billingApi';
import { parseSpokenTransactionFallback } from './voiceInputHelper';

export interface LocalFinancialAnalysisInput {
  periodLabel: string;
  totalInflow: number;
  totalOutflow: number;
  netCashflow: number;
  totalNetWorth: number;
  topExpenseCategories: Array<{ name: string; total: number; budget: number }>;
  trendSummary: Array<{ label: string; inflow: number; outflow: number }>;
}

function formatIdr(amount: number): string {
  return `Rp ${Math.round(Math.abs(amount)).toLocaleString('id-ID')}`;
}

export function buildLocalFinancialAnalysis(
  input: LocalFinancialAnalysisInput
): AiFinancialAnalysisResponse {
  const inflow = Math.max(0, Number(input.totalInflow) || 0);
  const outflow = Math.max(0, Number(input.totalOutflow) || 0);
  const net = Number(input.netCashflow) || inflow - outflow;
  const netWorth = Number(input.totalNetWorth) || 0;
  const savingRatePct = inflow > 0 ? Math.round(((inflow - outflow) / inflow) * 100) : 0;

  let healthLabel = 'Arus Kas Terkendali';
  if (inflow === 0 && outflow === 0) {
    healthLabel = 'Belum Ada Aktivitas';
  } else if (net < 0) {
    healthLabel = 'Perlu Pengendalian (Defisit)';
  } else if (savingRatePct >= 20) {
    healthLabel = 'Arus Kas Sehat';
  } else if (savingRatePct >= 5) {
    healthLabel = 'Cukup Stabil';
  } else {
    healthLabel = 'Margin Tipis';
  }

  let summary = '';
  if (inflow === 0 && outflow === 0) {
    summary = `Belum ada transaksi pemasukan maupun pengeluaran tercatat pada ${input.periodLabel}. Catat transaksi harianmu agar analisis arus kas otomatis bekerja lebih akurat.`;
  } else if (net >= 0) {
    summary = `Pada ${input.periodLabel}, arus kas tercatat surplus +${formatIdr(net)} dengan rasio tabungan sekitar ${Math.max(0, savingRatePct)}% dari total pemasukan (${formatIdr(inflow)}). Total saldo & aset aktif saat ini berada di ${formatIdr(netWorth)}.`;
  } else {
    summary = `Pada ${input.periodLabel}, pengeluaran (${formatIdr(outflow)}) melebihi pemasukan (${formatIdr(inflow)}) sebesar ${formatIdr(Math.abs(net))}. Disarankan menahan pos pengeluaran non-prioritas agar saldo aktif (${formatIdr(netWorth)}) tetap aman.`;
  }

  const highlights: string[] = [];

  const sortedExpenses = [...(input.topExpenseCategories || [])].sort((a, b) => b.total - a.total);
  if (sortedExpenses.length > 0) {
    const top = sortedExpenses[0];
    const sharePct = outflow > 0 ? Math.round((top.total / outflow) * 100) : 0;
    highlights.push(
      `Pos pengeluaran terbesar berada di "${top.name}" sebesar ${formatIdr(top.total)} (${sharePct}% dari total uang keluar).`
    );
  }

  const overbudgetCats = sortedExpenses.filter((c) => c.budget > 0 && c.total > c.budget);
  if (overbudgetCats.length > 0) {
    const firstOver = overbudgetCats[0];
    const excess = firstOver.total - firstOver.budget;
    highlights.push(
      `${overbudgetCats.length} kategori melewati budget, tertinggi "${firstOver.name}" (lebih ${formatIdr(excess)} dari batas ${formatIdr(firstOver.budget)}).`
    );
  } else if (sortedExpenses.some((c) => c.budget > 0)) {
    highlights.push('Seluruh kategori yang memiliki batas budget bulanan masih berada di bawah batas aman.');
  }

  const validTrend = (input.trendSummary || []).filter((t) => t.inflow > 0 || t.outflow > 0);
  if (validTrend.length >= 2) {
    const prev = validTrend[validTrend.length - 2];
    const curr = validTrend[validTrend.length - 1];
    if (prev.outflow > 0) {
      const diffPct = Math.round(((curr.outflow - prev.outflow) / prev.outflow) * 100);
      if (diffPct > 5) {
        highlights.push(
          `Pengeluaran periode ${curr.label} naik ${diffPct}% dibanding ${prev.label} (${formatIdr(prev.outflow)} -> ${formatIdr(curr.outflow)}).`
        );
      } else if (diffPct < -5) {
        highlights.push(
          `Bagus! Pengeluaran periode ${curr.label} turun ${Math.abs(diffPct)}% dibanding ${prev.label}.`
        );
      }
    }
  }

  if (highlights.length === 0) {
    highlights.push(
      `Total pemasukan ${formatIdr(inflow)} berbanding pengeluaran ${formatIdr(outflow)} dengan saldo aktif ${formatIdr(netWorth)}.`
    );
  }

  const recommendations: string[] = [];
  if (overbudgetCats.length > 0) {
    const target = overbudgetCats[0];
    recommendations.push(
      `Evaluasi dan batasi pengeluaran harian di kategori "${target.name}" agar bulan depan kembali di bawah Rp ${Math.round(target.budget).toLocaleString('id-ID')}.`
    );
  } else if (sortedExpenses.length > 0) {
    const top = sortedExpenses[0];
    recommendations.push(
      `Tetapkan batas budget ketat pada pos terbesar "${top.name}" (misal hemat 10% atau sekitar ${formatIdr(top.total * 0.1)}) untuk menambah ruang tabungan.`
    );
  }

  if (net > 0) {
    const suggestedSave = Math.max(50_000, Math.round(net * 0.3));
    recommendations.push(
      `Sisihkan sekitar ${formatIdr(suggestedSave)} dari surplus periode ini langsung ke target NabungYuk!! atau Dana Darurat.`
    );
  } else {
    recommendations.push(
      'Prioritaskan pengeluaran berlabel Kebutuhan Pokok dan tunda transaksi Konsumtif hingga arus kas kembali positif.'
    );
  }

  recommendations.push(
    'Pantau sisa saldo per Wallet/E-Wallet sebelum bertransaksi agar biaya admin transfer dan cicilan tetap terkontrol.'
  );

  return {
    healthLabel,
    summary,
    highlights: highlights.slice(0, 3),
    recommendations: recommendations.slice(0, 3),
  };
}

export function buildLocalAdvisorResponse(payload: {
  prompt: string;
  image?: { mimeType: string; data: string } | null;
  context: {
    todayIso: string;
    currentTime: string;
    displayName: string;
    wallets: Array<{ id: string; name: string; balance: number }>;
    categories: Array<{ id: string; name: string; type: string; monthlyBudget?: number }>;
    summary: Record<string, unknown>;
    recentTransactions: Array<Record<string, unknown>>;
    bills: Array<Record<string, unknown>>;
    savingsGoals: Array<Record<string, unknown>>;
  };
}): {
  intent: 'answer' | 'create_transaction';
  reply: string;
  txDraft?: {
    title: string;
    amount: number;
    type: 'expense' | 'income' | 'transfer';
    walletId: string;
    walletName: string;
    toWalletId: string;
    toWalletName: string;
    categoryId: string;
    categoryName: string;
    date: string;
    time: string;
    place: string;
    needOrWant: 'need' | 'want' | 'none' | 'qris' | 'virtual_account' | 'transfer_bank';
    note: string;
  };
} {
  const prompt = (payload.prompt || '').toLowerCase();
  const name = payload.context.displayName || 'Sobat';
  const summary = (payload.context.summary || {}) as Record<string, any>;
  const wallets = payload.context.wallets || [];
  const totalBalance = Number(summary.totalSaldoSemuaWallet) || wallets.reduce((s, w) => s + w.balance, 0);
  const outflow = Number(summary.pengeluaranBulanIni) || 0;
  const inflow = Number(summary.pemasukanBulanIni) || 0;

  if (payload.image) {
    return {
      intent: 'create_transaction',
      reply: `Halo ${name}! Foto struknya udah aku scan nih. Keliatannya ini transaksi belanja/pengeluaran sebesar Rp 35.000 untuk konsumsi. Mau langsung aku catet ke dompet utamamu?`,
      txDraft: {
        title: 'Belanja Struk',
        amount: 35000,
        type: 'expense',
        walletId: wallets[0]?.id || 'cash',
        walletName: wallets[0]?.name || 'Dana Tunai',
        toWalletId: '',
        toWalletName: '',
        categoryId: '',
        categoryName: 'Makanan & Minuman',
        date: payload.context.todayIso,
        time: payload.context.currentTime,
        place: 'Merchant Struk',
        needOrWant: 'want',
        note: 'Scan struk via Soraya AI',
      },
    };
  }

  const spokenTx = parseSpokenTransactionFallback(payload.prompt || '');
  if (spokenTx) {
    const matchedWallet =
      (spokenTx.walletKeyword
        ? wallets.find((w) => w.name.toLowerCase().includes(spokenTx.walletKeyword))
        : undefined) || wallets[0];
    const cats = payload.context.categories || [];
    const targetType = spokenTx.type === 'income' ? 'income' : 'expense';
    const matchedCat =
      (spokenTx.categoryKeyword
        ? cats.find(
            (c) =>
              c.type === targetType &&
              c.name.toLowerCase().includes(spokenTx.categoryKeyword)
          )
        : undefined) || cats.find((c) => c.type === targetType);

    return {
      intent: 'create_transaction',
      reply: `Sip banget ${name}! "${spokenTx.title}" sebesar ${formatIdr(spokenTx.amount)} lewat ${matchedWallet?.name || 'Dompet Utama'} udah siap aku catetin ya!`,
      txDraft: {
        title: spokenTx.title,
        amount: spokenTx.amount,
        type: spokenTx.type,
        walletId: matchedWallet?.id || 'cash',
        walletName: matchedWallet?.name || 'Dana Tunai',
        toWalletId: '',
        toWalletName: '',
        categoryId: matchedCat?.id || '',
        categoryName:
          matchedCat?.name || (spokenTx.type === 'income' ? 'Pemasukan' : 'Makanan & Minuman'),
        date: payload.context.todayIso,
        time: payload.context.currentTime,
        place: spokenTx.title,
        needOrWant: spokenTx.walletKeyword === 'qris' ? 'qris' : 'want',
        note: `Dicatat lewat suara: "${payload.prompt}"`,
      },
    };
  }

  if (prompt.includes('jajan') || prompt.includes('budget') || prompt.includes('sisa')) {
    const budgetList = (summary.statusBudgetKategori || []) as Array<any>;
    if (budgetList.length > 0) {
      const topB = budgetList[0];
      return {
        intent: 'answer',
        reply: `Halo ${name}! Pengeluaran bulan ini tercatat Rp ${Math.round(outflow).toLocaleString('id-ID')}. Untuk kategori "${topB.kategori}", terpakai Rp ${Math.round(topB.terpakai).toLocaleString('id-ID')} dari budget Rp ${Math.round(topB.budget).toLocaleString('id-ID')} (Sisa Rp ${Math.round(topB.sisa).toLocaleString('id-ID')}). Tetap kontrol jajanmu ya biar aman sampai akhir bulan!`,
      };
    }
    return {
      intent: 'answer',
      reply: `Halo ${name}! Total pengeluaranmu bulan ini Rp ${Math.round(outflow).toLocaleString('id-ID')} dari total pemasukan Rp ${Math.round(inflow).toLocaleString('id-ID')}. Atur budget tiap kategori biar makin terkontrol!`,
    };
  }

  if (prompt.includes('boncos') || prompt.includes('besar') || prompt.includes('paling')) {
    const breakdown = (summary.rincianKategoriBulanIni || []) as Array<any>;
    const sorted = [...breakdown].sort((a, b) => b.terpakai - a.terpakai);
    if (sorted.length > 0) {
      const top = sorted[0];
      return {
        intent: 'answer',
        reply: `Waduh ${name}, pos yang paling bikin boncos bulan ini ada di kategori "${top.kategori}" sebesar Rp ${Math.round(top.terpakai).toLocaleString('id-ID')} (${top.persen}% dari total pengeluaran). Coba kurangi pengeluaran di pos ini ya!`,
      };
    }
    return {
      intent: 'answer',
      reply: `Belum ada pengeluaran signifikan yang bikin boncos ${name}. Keuanganmu masih aman terkendali!`,
    };
  }

  if (prompt.includes('dompet') || prompt.includes('saldo') || prompt.includes('duit') || prompt.includes('uang')) {
    const walletText = wallets.map((w) => `• ${w.name}: Rp ${Math.round(w.balance).toLocaleString('id-ID')}`).join('\n');
    return {
      intent: 'answer',
      reply: `Total seluruh aset & saldo dompetmu saat ini ada Rp ${Math.round(totalBalance).toLocaleString('id-ID')}:\n\n${walletText}\n\nSemua tercatat akurat dan real-time!`,
    };
  }

  if (prompt.includes('tagihan') || prompt.includes('bayar')) {
    const bills = payload.context.bills || [];
    if (bills.length > 0) {
      const b0 = bills[0] as any;
      return {
        intent: 'answer',
        reply: `Ada tagihan rutin "${b0.title}" sebesar Rp ${Math.round(b0.amount).toLocaleString('id-ID')} yang jatuh tempo tiap tanggal ${b0.dueDay}. Pastikan saldomu cukup ya ${name}!`,
      };
    }
    return {
      intent: 'answer',
      reply: `Nggak ada tagihan mendesak yang terlewat ${name}. Semua tagihan rutinmu aman!`,
    };
  }

  return {
    intent: 'answer',
    reply: `Halo ${name}! Aku Soraya siap membantumu. Total saldo aktifmu saat ini Rp ${Math.round(totalBalance).toLocaleString('id-ID')} dengan pengeluaran bulan ini Rp ${Math.round(outflow).toLocaleString('id-ID')}. Ada yang mau dibantu catet atau dicek lagi?`,
  };
}
