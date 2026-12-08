import React, { useEffect, useState } from 'react';
import { ArrowLeftRight, CreditCard, Search, X } from 'lucide-react';
import {
  ALL_BANK_CATALOG,
  BANK_CATALOG,
  POPULAR_BANK_RECOMMENDATIONS,
} from '../../data/seedData';
import type { SavingsGoal, Transaction, Wallet, WalletColorTheme } from '../../types/kasbon';
import {
  computeNewBalanceFromOpeningBalance,
  computeWalletLedgerStats,
  formatRupiah,
  formatWalletLabel,
  getTodayIsoDate,
} from '../../utils/finance';
import {
  getCardTiersForBank,
  resolveWalletCardDesign,
} from '../../utils/walletCardDesigns';
import { MiniBankCardPreview } from '../AuthenticBankCardArtwork';
import { BankLogoBadge, resolveBankCatalogItem } from '../BankLogoBadge';

interface AddWalletModalProps {
  open: boolean;
  onClose: () => void;
  onAddWallet: (payload: {
    name: string;
    bankType: string;
    balance: number;
    colorTheme: WalletColorTheme;
    cardTier?: string;
    note: string;
  }) => Promise<unknown>;
}

export const AddWalletModal: React.FC<AddWalletModalProps> = ({ open, onClose, onAddWallet }) => {
  const [search, setSearch] = useState('');
  const [selectedBank, setSelectedBank] = useState<string | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'bank' | 'ewallet' | 'credit_paylater'>('all');
  const [walletName, setWalletName] = useState('');
  const [selectedCardTier, setSelectedCardTier] = useState<string>('');
  const [initialBalance, setInitialBalance] = useState('0');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSearch('');
    setSelectedBank(null);
    setCustomMode(false);
    setCategoryFilter('all');
    setWalletName('');
    setSelectedCardTier('');
    setInitialBalance('0');
    setNote('');
  }, [open]);

  if (!open) return null;

  const hasSearch = search.trim().length > 0;
  const searchPool = hasSearch ? ALL_BANK_CATALOG : BANK_CATALOG;

  const filteredBanks = searchPool.filter((b) => {
    const matchesSearch =
      b.name.toLowerCase().includes(search.toLowerCase()) ||
      b.shortLabel.toLowerCase().includes(search.toLowerCase());
    if (!matchesSearch) return false;
    if (categoryFilter === 'all') return true;
    if (categoryFilter === 'bank') return b.category === 'bank' || b.category === 'cash';
    if (categoryFilter === 'ewallet') return b.category === 'ewallet';
    if (categoryFilter === 'credit_paylater') return b.category === 'credit_paylater';
    return true;
  });

  const selectedCatalog = ALL_BANK_CATALOG.find((b) => b.id === selectedBank);
  const inferredCatalog = selectedCatalog ?? resolveBankCatalogItem(undefined, walletName);
  const availableCardTiers = getCardTiersForBank(inferredCatalog?.name, walletName);
  const activeTierDesign =
    availableCardTiers.find((t) => t.id === selectedCardTier) ??
    resolveWalletCardDesign({
      bankType: inferredCatalog?.name || '',
      name: walletName || selectedCatalog?.name || '',
      colorTheme: inferredCatalog?.colorTheme || 'gold',
    });

  const isCreditOrPaylater =
    inferredCatalog?.category === 'credit_paylater' ||
    walletName.toLowerCase().includes('paylater') ||
    walletName.toLowerCase().includes('kredit') ||
    /\bcc\b/i.test(walletName) ||
    walletName.toLowerCase().includes('cicilan') ||
    walletName.toLowerCase().includes('kredivo') ||
    walletName.toLowerCase().includes('akulaku') ||
    walletName.toLowerCase().includes('indodana');

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = (walletName.trim() || selectedCatalog?.name || '').trim();
    if (!finalName) return;
    const resolvedForSave = selectedCatalog ?? resolveBankCatalogItem(undefined, finalName);
    setSaving(true);
    try {
      await onAddWallet({
        name: finalName,
        bankType: resolvedForSave?.name || (isCreditOrPaylater ? 'Paylater' : 'Lainnya'),
        balance: Number(initialBalance.replace(/[^\d]/g, '')) || 0,
        colorTheme: resolvedForSave?.colorTheme || (isCreditOrPaylater ? 'terracotta' : 'gold'),
        cardTier: activeTierDesign.id,
        note: note.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-wallet-title"
    >
      <div className="bg-white dark:bg-[#171917] border border-transparent dark:border-[#2C2F2B] w-full sm:max-w-[490px] max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-2 px-5 sm:px-6 py-4 border-b border-[#F0ECE3] dark:border-[#282B27]">
          <div className="min-w-0 flex-1">
            <h2
              id="add-wallet-title"
              className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug"
            >
              Tambah Wallet / CC &amp; Paylater
            </h2>
            <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] mt-0.5">
              Pilih Dana Tunai, Bank, E-Wallet, atau CC &amp; Paylater (BCA, Mandiri, BRI, BNI, SPaylater, dll.)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal tambah wallet"
            className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="flex-1 overflow-y-auto px-4 sm:px-5 py-4 space-y-4">
          <div className="bg-[#F4F1EA] dark:bg-[#1F221E] rounded-2xl p-3.5 sm:p-4 space-y-3.5">
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Pilih sumber Wallet / CC &amp; Paylater:
            </p>

            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                { id: 'all', label: 'Semua' },
                { id: 'bank', label: 'Dana Tunai & Bank' },
                { id: 'ewallet', label: 'E-Wallet' },
                { id: 'credit_paylater', label: 'CC & Paylater' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategoryFilter(tab.id as 'all' | 'bank' | 'ewallet' | 'credit_paylater')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-all ${
                    categoryFilter === tab.id
                      ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white shadow-xs'
                      : 'bg-white dark:bg-[#272A25] text-[#7A7468] dark:text-[#A39E93] hover:text-[#1F1D18] dark:hover:text-white'
                  }`}
                >
                  {tab.id === 'credit_paylater' && <CreditCard className="w-3.5 h-3.5 shrink-0" />}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-[#8C867A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari BCA, blu, CIMB, GoPay, SPaylater, CC..."
                className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#A8A296] dark:placeholder:text-[#7A756B]"
              />
            </div>

            {categoryFilter === 'all' && !hasSearch ? (
              <div className="space-y-4">
                {/* Always order Dana Tunai & Bank first, followed by E-Wallet and CC & Paylater */}
                {(
                  [
                    {
                      title: 'Dana Tunai & Bank',
                      items: BANK_CATALOG.filter((b) => b.category === 'cash' || b.category === 'bank'),
                    },
                    {
                      title: 'E-Wallet',
                      items: BANK_CATALOG.filter((b) => b.category === 'ewallet'),
                    },
                    {
                      title: 'CC & Paylater (Kartu Kredit Bank, SPaylater, GoPayLater, Kredivo)',
                      items: BANK_CATALOG.filter((b) => b.category === 'credit_paylater'),
                    },
                  ] as const
                ).map((group) => (
                  <div key={group.title} className="space-y-2">
                    <p className="text-[11px] font-bold text-[#6B665B] dark:text-[#B5B0A4]">
                      {group.title}
                    </p>
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                      {group.items.map((bank) => {
                        const isSelected = selectedBank === bank.id && !customMode;
                        return (
                          <button
                            key={bank.id}
                            type="button"
                            onClick={() => {
                              setSelectedBank(bank.id);
                              setCustomMode(false);
                              setWalletName(bank.name);
                              setSelectedCardTier('');
                            }}
                            className={`bg-white dark:bg-[#272A25] rounded-2xl p-2 flex flex-col items-center gap-1.5 border-2 transition-all cursor-pointer ${
                              isSelected
                                ? 'border-[#26231D] dark:border-[#C8AD7F] shadow-xs'
                                : 'border-transparent hover:border-[#DED8CB] dark:hover:border-[#3E423C]'
                            }`}
                          >
                            <BankLogoBadge bankItem={bank} size="md" className="w-full h-10" />
                            <span className="text-[11px] font-semibold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight text-center break-words w-full">
                              {bank.name}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <p className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]">
                  {categoryFilter === 'credit_paylater'
                    ? 'Layanan Paylater & Kartu Kredit Bank (BCA, Mandiri, BRI, BNI, CIMB, dll.)'
                    : 'Daftar pilihan tersedia'}
                </p>

                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {filteredBanks.map((bank) => {
                    const isSelected = selectedBank === bank.id && !customMode;
                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => {
                          setSelectedBank(bank.id);
                          setCustomMode(false);
                          setWalletName(bank.name);
                          setSelectedCardTier('');
                        }}
                        className={`bg-white dark:bg-[#272A25] rounded-2xl p-2 flex flex-col items-center gap-1.5 border-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#26231D] dark:border-[#C8AD7F] shadow-xs'
                            : 'border-transparent hover:border-[#DED8CB] dark:hover:border-[#3E423C]'
                        }`}
                      >
                        <BankLogoBadge bankItem={bank} size="md" className="w-full h-10" />
                        <span className="text-[11px] font-semibold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight text-center break-words w-full">
                          {bank.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            <button
              type="button"
              data-testid="custom-bank-toggle-btn"
              onClick={() => {
                setCustomMode(true);
                setSelectedBank(null);
                setWalletName('');
              }}
              className={`w-full px-4 py-3 rounded-2xl text-left text-xs font-semibold flex items-center justify-between cursor-pointer border transition-all ${
                customMode
                  ? 'bg-[#FAF6EE] dark:bg-[#28251C] border-[#C8AD7F] text-[#1F1D18] dark:text-[#F3F1EB]'
                  : 'bg-white dark:bg-[#272A25] border-transparent hover:bg-[#FAF7F0] dark:hover:bg-[#2F332D] text-[#1F1D18] dark:text-[#F3F1EB]'
              }`}
            >
              <span>Tidak ada di daftar? Tulis nama sendiri</span>
              <span className="text-[#8C867A]">›</span>
            </button>

            {customMode && (
              <div
                data-testid="popular-bank-recommendations"
                className="space-y-2.5 pt-2 border-t border-[#E6E0D3] dark:border-[#323630]"
              >
                <div>
                  <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    Rekomendasi Bank Populer
                  </p>
                  <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93] mt-0.5">
                    Pilih cepat untuk memakai logo bank asli, atau ketik nama bank sendiri di bawah.
                  </p>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {POPULAR_BANK_RECOMMENDATIONS.map((bank) => {
                    const isSelected = selectedBank === bank.id;
                    return (
                      <button
                        key={bank.id}
                        type="button"
                        onClick={() => {
                          setSelectedBank(bank.id);
                          setWalletName(bank.name);
                          setSelectedCardTier('');
                        }}
                        className={`bg-white dark:bg-[#272A25] rounded-2xl p-2 flex flex-col items-center gap-1.5 border-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-[#26231D] dark:border-[#C8AD7F] shadow-xs'
                            : 'border-transparent hover:border-[#DED8CB] dark:hover:border-[#3E423C]'
                        }`}
                      >
                        <BankLogoBadge bankItem={bank} size="md" className="w-full h-9" />
                        <span className="text-[11px] font-semibold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight text-center break-words w-full">
                          {bank.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {(selectedBank || customMode) && (
              <div className="space-y-3 pt-2 border-t border-[#E6E0D3] dark:border-[#323630]">
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="new-wallet-name"
                      className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]"
                    >
                      {isCreditOrPaylater ? 'Nama Kartu Kredit / Paylater' : 'Nama Wallet'}
                    </label>
                    {inferredCatalog && (
                      <span className="text-[10px] font-semibold text-[#102A43] dark:text-[#86EFAC]">
                        Logo {inferredCatalog.name} terdeteksi
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <BankLogoBadge
                      bankType={selectedCatalog?.name}
                      walletName={walletName}
                      size="sm"
                      className="shrink-0"
                    />
                    <input
                      id="new-wallet-name"
                      type="text"
                      maxLength={60}
                      value={walletName}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setWalletName(nextVal);
                        if (customMode && selectedBank) {
                          const cur = ALL_BANK_CATALOG.find((b) => b.id === selectedBank);
                          if (cur && !nextVal.toLowerCase().includes(cur.shortLabel.toLowerCase())) {
                            setSelectedBank(null);
                          }
                        }
                      }}
                      placeholder={
                        isCreditOrPaylater
                          ? 'Mis. SPaylater, GoPayLater, Kredivo, CC BCA'
                          : 'Mis. CIMB Niaga, Jenius, Tabungan BCA Usaha'
                      }
                      className="flex-1 min-w-0 px-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                    />
                  </div>
                </div>

                {/* Authentic Card Tier / Type Selector + Live Mini Preview */}
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#4C473E] dark:text-[#C5C0B4]">
                      Tipe &amp; Desain Kartu Bank
                    </span>
                    <span className="text-[10px] font-bold text-[#102A43] dark:text-[#93C5FD]">
                      {activeTierDesign.label}
                    </span>
                  </div>

                  <MiniBankCardPreview
                    design={activeTierDesign}
                    bankType={inferredCatalog?.name}
                    walletName={walletName || selectedCatalog?.name || 'Kartu Baru'}
                    balanceLabel={formatRupiah(Number(initialBalance.replace(/[^\d]/g, '')) || 0)}
                  />

                  {availableCardTiers.length > 1 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {availableCardTiers.map((tier) => {
                        const isPicked = activeTierDesign.id === tier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => setSelectedCardTier(tier.id)}
                            className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border cursor-pointer transition-all ${
                              isPicked
                                ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] border-[#26231D] dark:border-[#C8AD7F] shadow-xs'
                                : 'bg-white dark:bg-[#272A25] text-[#4C473E] dark:text-[#C5C0B4] border-[#E4DEC9] dark:border-[#363A34] hover:border-[#B5AD9B]'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                              style={{ background: tier.bgGradient }}
                            />
                            <span>{tier.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="new-wallet-bal"
                      className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]"
                    >
                      {isCreditOrPaylater
                        ? 'Saldo Awal / Limit Terpakai (Rp)'
                        : 'Saldo Awal (Rp)'}
                    </label>
                    {isCreditOrPaylater && (
                      <span className="text-[10px] text-[#9D6159] dark:text-[#F09A90] font-medium">
                        Tagihan / cicilan saat ini
                      </span>
                    )}
                  </div>
                  <input
                    id="new-wallet-bal"
                    type="text"
                    inputMode="numeric"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value.replace(/[^\d]/g, ''))}
                    placeholder="0"
                    className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                  {isCreditOrPaylater && (
                    <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                      Masukkan 0 jika belum ada tagihan terpakai saat ini.
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="new-wallet-note"
                    className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]"
                  >
                    Keterangan singkat (opsional)
                  </label>
                  <input
                    id="new-wallet-note"
                    type="text"
                    maxLength={120}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={
                      isCreditOrPaylater
                        ? 'Mis. Jatuh tempo tiap tgl 25 / cicilan 0%'
                        : 'Mis. Kas operasional harian'
                    }
                    className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
                  />
                </div>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="py-3.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#E6E2D8] text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || (!selectedBank && !walletName.trim())}
              className="py-3.5 rounded-2xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
            >
              {saving
                ? 'Menyimpan...'
                : selectedBank || walletName.trim()
                  ? isCreditOrPaylater
                    ? 'Simpan CC & Paylater'
                    : 'Simpan Wallet'
                  : 'Pilih opsi dulu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface EditWalletModalProps {
  open: boolean;
  wallet: Wallet | null;
  transactions?: Transaction[];
  savingsGoals?: SavingsGoal[];
  onClose: () => void;
  onSaveWallet: (
    walletId: string,
    updates: {
      name: string;
      balance: number;
      note: string;
      cardTier?: string;
    }
  ) => Promise<void>;
}

export const EditWalletModal: React.FC<EditWalletModalProps> = ({
  open,
  wallet,
  transactions = [],
  savingsGoals = [],
  onClose,
  onSaveWallet,
}) => {
  const [walletName, setWalletName] = useState('');
  const [selectedCardTier, setSelectedCardTier] = useState('');
  const [openingBalanceInput, setOpeningBalanceInput] = useState('0');
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const ledgerStats = wallet
    ? computeWalletLedgerStats(wallet, transactions, savingsGoals)
    : null;

  useEffect(() => {
    if (!open || !wallet) return;
    const stats = computeWalletLedgerStats(wallet, transactions, savingsGoals);
    setWalletName(wallet.name || '');
    setSelectedCardTier(resolveWalletCardDesign(wallet).id);
    setOpeningBalanceInput(String(Math.max(0, Math.round(stats.openingBalance))));
    setNote(wallet.note || '');
    setError(null);
  }, [open, wallet, transactions, savingsGoals]);

  if (!open || !wallet || !ledgerStats) return null;

  const availableCardTiers = getCardTiersForBank(wallet.bankType, walletName || wallet.name);
  const activeTierDesign =
    availableCardTiers.find((t) => t.id === selectedCardTier) ??
    resolveWalletCardDesign({
      bankType: wallet.bankType,
      name: walletName || wallet.name,
      colorTheme: wallet.colorTheme,
      cardTier: wallet.cardTier,
    });

  const sanitizeBalanceText = (raw: string): string => {
    return raw.replace(/[^\d]/g, '');
  };

  const parsedOpeningBalance = (() => {
    if (!openingBalanceInput) return 0;
    const num = Number(openingBalanceInput);
    return Number.isFinite(num) ? Math.max(0, Math.round(num)) : 0;
  })();

  const balanceCalc = computeNewBalanceFromOpeningBalance(
    wallet.balance,
    ledgerStats.openingBalance,
    parsedOpeningBalance
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmedName = walletName.trim().slice(0, 60);
    if (!trimmedName) {
      setError('Nama wallet wajib diisi.');
      return;
    }
    if (!balanceCalc.isValid) {
      setError(
        `Saldo awal minimal ${formatRupiah(balanceCalc.minOpeningBalance)} agar saldo saat ini tidak bernilai minus.`
      );
      return;
    }
    setSaving(true);
    try {
      await onSaveWallet(wallet.id, {
        name: trimmedName,
        balance: balanceCalc.nextBalance,
        note: note.trim().slice(0, 120),
        cardTier: activeTierDesign.id,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memperbarui wallet.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-wallet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#171917] border border-transparent dark:border-[#2C2F2B] w-full sm:max-w-[460px] max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0ECE3] dark:border-[#282B27]">
          <div className="flex items-center gap-3 min-w-0">
            <BankLogoBadge bankType={wallet.bankType} walletName={walletName || wallet.name} size="sm" />
            <div className="min-w-0">
              <h2
                id="edit-wallet-title"
                className="text-lg font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words"
              >
                Edit wallet
              </h2>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] leading-snug break-words">
                {formatWalletLabel(wallet.name)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal edit wallet"
            className="w-10 h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="bg-[#F4F1EA] dark:bg-[#1F221E] rounded-2xl p-4 space-y-3.5">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-medium"
              >
                {error}
              </div>
            )}

            <div className="space-y-1">
              <label
                htmlFor="edit-wallet-name"
                className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]"
              >
                Nama Wallet
              </label>
              <input
                id="edit-wallet-name"
                type="text"
                maxLength={60}
                value={walletName}
                onChange={(e) => setWalletName(e.target.value)}
                placeholder="Mis. Tabungan BCA Usaha"
                autoFocus
                className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
              />
            </div>

            {/* Authentic Card Tier / Type Selector + Live Preview */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#4C473E] dark:text-[#C5C0B4]">
                  Tipe &amp; Desain Kartu ({wallet.bankType})
                </span>
                <span className="text-[10px] font-bold text-[#102A43] dark:text-[#93C5FD]">
                  {activeTierDesign.label}
                </span>
              </div>

              <MiniBankCardPreview
                design={activeTierDesign}
                bankType={wallet.bankType}
                walletName={walletName || wallet.name}
                balanceLabel={formatRupiah(balanceCalc.nextBalance)}
              />

              {availableCardTiers.length > 1 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {availableCardTiers.map((tier) => {
                    const isPicked = activeTierDesign.id === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setSelectedCardTier(tier.id)}
                        className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold inline-flex items-center gap-1.5 border cursor-pointer transition-all ${
                          isPicked
                            ? 'bg-[#26231D] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] border-[#26231D] dark:border-[#C8AD7F] shadow-xs'
                            : 'bg-white dark:bg-[#272A25] text-[#4C473E] dark:text-[#C5C0B4] border-[#E4DEC9] dark:border-[#363A34] hover:border-[#B5AD9B]'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                          style={{ background: tier.bgGradient }}
                        />
                        <span>{tier.label}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="edit-wallet-bal"
                className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]"
              >
                Saldo Awal (manual) (Rp)
              </label>
              <input
                id="edit-wallet-bal"
                type="text"
                inputMode="numeric"
                value={openingBalanceInput}
                onChange={(e) => setOpeningBalanceInput(sanitizeBalanceText(e.target.value))}
                placeholder="0"
                className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-bold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB]"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A7468] dark:text-[#9A9589] font-num tabular-nums">
                <span>
                  Saldo Awal: <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">{formatRupiah(parsedOpeningBalance)}</strong>
                </span>
                <span>
                  Saldo Saat Ini:{' '}
                  <strong
                    className={
                      balanceCalc.isValid
                        ? 'text-[#102A43] dark:text-[#86CF96]'
                        : 'text-[#B45349] dark:text-[#F09A90]'
                    }
                  >
                    {formatRupiah(balanceCalc.nextBalance)}
                  </strong>
                </span>
              </div>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] font-num tabular-nums">
                Masuk {formatRupiah(ledgerStats.inflow)} · Keluar {formatRupiah(ledgerStats.outflow)} · Tabungan {formatRupiah(ledgerStats.savings)}
              </p>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="edit-wallet-note"
                className="text-xs font-medium text-[#6B665B] dark:text-[#A39E93]"
              >
                Keterangan (opsional)
              </label>
              <input
                id="edit-wallet-note"
                type="text"
                maxLength={120}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Mis. Dana operasional harian"
                className="w-full px-4 py-2.5 rounded-2xl bg-white dark:bg-[#272A25] text-sm text-[#1F1D18] dark:text-[#F3F1EB]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pb-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="py-3.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#E6E2D8] text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving || !walletName.trim()}
              className="py-3.5 rounded-2xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-sm font-semibold disabled:opacity-45 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

interface TransferWalletModalProps {
  open: boolean;
  wallets: Wallet[];
  onClose: () => void;
  onTransfer: (payload: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    adminFee: number;
    date: string;
    note: string;
  }) => Promise<void>;
}

export const TransferWalletModal: React.FC<TransferWalletModalProps> = ({
  open,
  wallets,
  onClose,
  onTransfer,
}) => {
  const today = getTodayIsoDate();
  const [fromWalletId, setFromWalletId] = useState('');
  const [toWalletId, setToWalletId] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [adminFeeInput, setAdminFeeInput] = useState('');
  const [date, setDate] = useState(today);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFromWalletId(wallets[0]?.id || '');
    setToWalletId(wallets[1]?.id || wallets[0]?.id || '');
    setAmountInput('');
    setAdminFeeInput('');
    setDate(today);
    setNote('');
    setError(null);
  }, [open, wallets, today]);

  if (!open) return null;

  const parsedAmount = Number(amountInput.replace(/[^\d]/g, '')) || 0;
  const parsedFee = Number(adminFeeInput.replace(/[^\d]/g, '')) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fromWalletId || !toWalletId || fromWalletId === toWalletId) {
      setError('Pilih dua wallet yang berbeda.');
      return;
    }
    if (parsedAmount <= 0) {
      setError('Jumlah transfer harus lebih dari Rp 0.');
      return;
    }
    const sourceWallet = wallets.find((w) => w.id === fromWalletId);
    if (sourceWallet && sourceWallet.balance < parsedAmount + parsedFee) {
      setError(
        `Saldo wallet "${formatWalletLabel(sourceWallet.name)}" (${formatRupiah(sourceWallet.balance)}) tidak mencukupi. Saldo tidak boleh minus.`
      );
      return;
    }
    setSaving(true);
    try {
      await onTransfer({
        fromWalletId,
        toWalletId,
        amount: parsedAmount,
        adminFee: parsedFee,
        date,
        note: note.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal melakukan transfer.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-wallet-title"
    >
      <div className="bg-white dark:bg-[#171917] border border-transparent dark:border-[#2C2F2B] w-full sm:max-w-[460px] max-h-[90vh] rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F0ECE3] dark:border-[#282B27]">
          <h2
            id="transfer-wallet-title"
            className="text-lg font-bold text-[#1F1D18] dark:text-[#F3F1EB]"
          >
            Transfer antar wallet
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal transfer antar wallet"
            className="w-10 h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="bg-[#F4F1EA] dark:bg-[#1F221E] rounded-2xl p-4 space-y-3.5">
            {error && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-medium"
              >
                {error}
              </div>
            )}

            <div className="space-y-2">
              <label htmlFor="tf-from" className="sr-only">
                Dari Wallet
              </label>
              <select
                id="tf-from"
                value={fromWalletId}
                onChange={(e) => setFromWalletId(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    Dari: {formatWalletLabel(w.name)} ({formatRupiah(w.balance)})
                  </option>
                ))}
              </select>

              <label htmlFor="tf-to" className="sr-only">
                Ke Wallet
              </label>
              <select
                id="tf-to"
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    Ke: {formatWalletLabel(w.name)} ({formatRupiah(w.balance)})
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              inputMode="numeric"
              aria-label="Jumlah transfer (Rp)"
              value={amountInput}
              onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Jumlah transfer (Rp)"
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] placeholder:font-normal placeholder:text-[#A8A296] dark:placeholder:text-[#7A756B]"
            />

            <input
              type="text"
              inputMode="numeric"
              aria-label="Biaya admin transfer (opsional)"
              value={adminFeeInput}
              onChange={(e) => setAdminFeeInput(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="Biaya admin transfer, kalau ada (opsional)"
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-num text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#A8A296] dark:placeholder:text-[#7A756B]"
            />

            <input
              type="date"
              aria-label="Tanggal transfer"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#272A25] text-sm font-semibold text-center text-[#1F1D18] dark:text-[#F3F1EB]"
            />

            <div className="bg-white dark:bg-[#272A25] rounded-2xl p-3 flex items-center gap-2.5 text-xs text-[#6B665B] dark:text-[#A39E93]">
              <span className="w-8 h-8 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-white flex items-center justify-center shrink-0">
                <ArrowLeftRight className="w-4 h-4" />
              </span>
              <span>
                Uang hanya berpindah kantong wallet dan tidak dihitung sebagai pengeluaran pokok
                (kecuali biaya admin jika ada).
              </span>
            </div>

            <input
              type="text"
              maxLength={200}
              aria-label="Keterangan transfer"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Keterangan, kalau ada (opsional)"
              className="w-full px-4 py-3 rounded-2xl bg-white dark:bg-[#272A25] text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#A8A296] dark:placeholder:text-[#7A756B]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pb-2">
            <button
              type="button"
              onClick={onClose}
              className="py-3.5 rounded-2xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#E6E2D8] text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="py-3.5 rounded-2xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-sm font-semibold disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Memproses...' : 'Transfer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
