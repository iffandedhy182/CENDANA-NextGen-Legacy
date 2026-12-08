import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  ChevronDown,
  Copy,
  FolderPlus,
  Info,
  Lock,
  PiggyBank,
  PlusCircle,
  Tag,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import { ALL_BANK_CATALOG } from '../../data/seedData';
import type {
  Category,
  NeedOrWant,
  PaywallFeatureKey,
  SavingsGoal,
  Transaction,
  Wallet,
  WalletColorTheme,
} from '../../types/kasbon';
import {
  computeSavingsGoalProgress,
  formatRupiah,
  formatWalletLabel,
  getTodayIsoDate,
  getTransactionDetailNote,
  getWalletCategoryGroup,
  isDirectTransferExpense,
  validateSavingsNominal,
} from '../../utils/finance';
import { BankLogoBadge } from '../BankLogoBadge';
import { ProFeatureBadge } from '../PlanBadge';

export const DIRECT_TRANSFER_CATEGORY_ID = '__direct_transfer__';
export const DIRECT_TRANSFER_CATEGORY_NAME = 'Direct Transfer Ke Bank Lain';
export const SAVINGS_GOAL_PREFIX = '__goal__:';
export const ORPHAN_GOAL_PREFIX = '__orphan_goal__:';

const MONTHS_SELECT_ID = [
  { value: 1, label: '01 · Januari' },
  { value: 2, label: '02 · Februari' },
  { value: 3, label: '03 · Maret' },
  { value: 4, label: '04 · April' },
  { value: 5, label: '05 · Mei' },
  { value: 6, label: '06 · Juni' },
  { value: 7, label: '07 · Juli' },
  { value: 8, label: '08 · Agustus' },
  { value: 9, label: '09 · September' },
  { value: 10, label: '10 · Oktober' },
  { value: 11, label: '11 · November' },
  { value: 12, label: '12 · Desember' },
];

const FEE_PRESETS = [
  { value: 2500, shortLabel: 'Rp 2.500 (BI-FAST)', desc: 'BI-FAST Beda Bank' },
  { value: 0, shortLabel: 'Rp 0 (Gratis / Sesama)', desc: 'Gratis / Sesama Bank' },
  { value: 6500, shortLabel: 'Rp 6.500 (Transfer Online)', desc: 'Transfer Online Beda Bank' },
  { value: 1000, shortLabel: 'Rp 1.000 (Top-up E-Wallet)', desc: 'Admin E-Wallet' },
  { value: 5000, shortLabel: 'Rp 5.000 (Admin Lainnya)', desc: 'Biaya Admin Transfer' },
];

const DESTINATION_BANKS = [
  ...ALL_BANK_CATALOG.filter((b) => b.id !== 'tunai' && !b.id.startsWith('kartu-kredit-')).map((b) => b.name),
  'Bank Lainnya',
];

function getDaysInMonth(year: number, month1To12: number): number {
  return new Date(year, month1To12, 0).getDate();
}

function parseIsoParts(iso: string): { year: number; month: number; day: number } {
  const parts = iso.split('-').map(Number);
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n) && n > 0)) {
    return { year: parts[0], month: parts[1], day: parts[2] };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

export interface TransactionFormPayload {
  type: 'expense' | 'income' | 'savings_allocate';
  amount: number;
  adminFee: number;
  walletId: string;
  categoryId: string;
  categoryName: string;
  title: string;
  date: string;
  time: string;
  personName: string;
  place: string;
  needOrWant: NeedOrWant;
  note: string;
}

export interface TransactionQuickPreset {
  id: 'qris' | 'ewallet_topup' | 'bank_transfer';
  label: string;
  type?: 'expense' | 'income';
  needOrWant?: NeedOrWant;
  directTransfer?: boolean;
  categoryKeywords?: string[];
  defaultNote?: string;
  preferredWalletGroup?: 'cash' | 'bank' | 'ewallet';
  defaultDestBank?: string;
  defaultFee?: number;
}

interface TransactionModalProps {
  open: boolean;
  editingTx: Transaction | null;
  initialDirectTransfer?: boolean;
  initialGoalId?: string | null;
  initialPreset?: TransactionQuickPreset | null;
  recentlyCreatedWalletId?: string | null;
  initialWalletId?: string | null;
  walletLocked?: boolean;
  wallets: Wallet[];
  categories: Category[];
  savingsGoals?: SavingsGoal[];
  defaultPersonName: string;
  onClose: () => void;
  onSubmit: (payload: TransactionFormPayload, editingTx: Transaction | null) => Promise<void>;
  onDelete?: (tx: Transaction) => Promise<void>;
  onDuplicate?: (payload: TransactionFormPayload) => Promise<void>;
  onCreateCategory?: (payload: {
    name: string;
    type: 'expense' | 'income';
    monthlyBudget: number;
    colorTheme: WalletColorTheme;
  }) => Promise<string | null>;
  onRequestCreateWallet?: () => void;
  isPro?: boolean;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
}

type OpenDropdownKey = 'category' | 'wallet' | 'destBank' | 'fee' | 'calendar' | null;

export const TransactionModal: React.FC<TransactionModalProps> = ({
  open,
  editingTx,
  initialDirectTransfer = false,
  initialGoalId = null,
  initialPreset = null,
  recentlyCreatedWalletId = null,
  initialWalletId = null,
  walletLocked = false,
  wallets,
  categories,
  savingsGoals = [],
  defaultPersonName,
  onClose,
  onSubmit,
  onDelete,
  onDuplicate,
  onCreateCategory,
  onRequestCreateWallet,
  isPro = false,
  onOpenUpgrade,
}) => {
  const today = useMemo(() => getTodayIsoDate(), []);
  const todayParts = useMemo(() => parseIsoParts(today), [today]);

  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [amountInput, setAmountInput] = useState('');
  const [walletId, setWalletId] = useState('');
  const [categorySelection, setCategorySelection] = useState('');

  // Structured DD - MM - YYYY date selector (no optional time field)
  const [day, setDay] = useState(todayParts.day);
  const [month, setMonth] = useState(todayParts.month);
  const [year, setYear] = useState(todayParts.year);

  // Direct transfer ke bank lain fields
  const [destBank, setDestBank] = useState('Mandiri');
  const [recipientName, setRecipientName] = useState('');
  const [includeFee, setIncludeFee] = useState(true);
  const [feeAmount, setFeeAmount] = useState(2500);

  // Regular transaction metadata (Tujuan Transaksi: QRIS / Virtual Account / Transfer Bank)
  const [needOrWant, setNeedOrWant] = useState<NeedOrWant>('qris');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Custom KasBon dropdown state + "Lainnya" quick-create panel
  const [openDropdown, setOpenDropdown] = useState<OpenDropdownKey>(null);
  const [showFeatureInfo, setShowFeatureInfo] = useState(false);
  const [otherPanelMode, setOtherPanelMode] = useState<'choose' | 'category' | null>(null);
  const [newCatName, setNewCatName] = useState('');
  const [newCatBudget, setNewCatBudget] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);
  const [quickCatError, setQuickCatError] = useState<string | null>(null);

  const categoryDropdownRef = useRef<HTMLDivElement | null>(null);
  const walletDropdownRef = useRef<HTMLDivElement | null>(null);
  const destBankDropdownRef = useRef<HTMLDivElement | null>(null);
  const feeDropdownRef = useRef<HTMLDivElement | null>(null);
  const calendarDropdownRef = useRef<HTMLDivElement | null>(null);
  const featureInfoRef = useRef<HTMLDivElement | null>(null);

  const isCompactWalletMode = walletLocked && !editingTx;

  const wasOpenRef = useRef(false);
  const lastEditingIdRef = useRef<string | null>(null);

  const expenseCategories = useMemo(
    () => categories.filter((c) => c.type === 'expense'),
    [categories]
  );
  const incomeCategories = useMemo(
    () => categories.filter((c) => c.type === 'income'),
    [categories]
  );

  const isDirectTransfer =
    !isCompactWalletMode && type === 'expense' && categorySelection === DIRECT_TRANSFER_CATEGORY_ID;

  const selectedSavingsGoal = useMemo(() => {
    if (type !== 'expense' || !categorySelection.startsWith(SAVINGS_GOAL_PREFIX)) return null;
    const goalId = categorySelection.slice(SAVINGS_GOAL_PREFIX.length);
    return savingsGoals.find((g) => g.id === goalId) ?? null;
  }, [type, categorySelection, savingsGoals]);

  const isOrphanGoalSelection =
    type === 'expense' && categorySelection.startsWith(ORPHAN_GOAL_PREFIX);

  const yearOptions = useMemo(() => {
    const base = todayParts.year;
    const set = new Set<number>([base - 2, base - 1, base, base + 1, base + 2, year]);
    return Array.from(set).sort((a, b) => a - b);
  }, [todayParts.year, year]);

  const maxDays = getDaysInMonth(year, month);
  const safeDay = Math.min(day, maxDays);

  // Initialize form ONLY when opening the modal or switching editing target
  // so creating a new category/wallet inline never wipes user-entered fields.
  useEffect(() => {
    if (!open) {
      wasOpenRef.current = false;
      lastEditingIdRef.current = null;
      return;
    }

    const editingKey = editingTx?.id ?? '__new__';
    if (wasOpenRef.current && lastEditingIdRef.current === editingKey) {
      return;
    }
    wasOpenRef.current = true;
    lastEditingIdRef.current = editingKey;

    setError(null);
    setOpenDropdown(null);
    setShowFeatureInfo(false);
    setOtherPanelMode(null);
    setNewCatName('');
    setNewCatBudget('');
    setQuickCatError(null);

    if (editingTx) {
      const normalizedType = editingTx.type === 'income' ? 'income' : 'expense';
      const isDirect = isDirectTransferExpense(editingTx);

      setType(normalizedType);
      setAmountInput(String(editingTx.amount));
      setWalletId(editingTx.walletId || wallets[0]?.id || '');

      if (isDirect) {
        setCategorySelection(DIRECT_TRANSFER_CATEGORY_ID);
        setDestBank(
          DESTINATION_BANKS.includes(editingTx.place) ? editingTx.place : 'Mandiri'
        );
        setRecipientName(editingTx.personName || '');
        const existingFee = editingTx.adminFee || 0;
        setIncludeFee(existingFee > 0);
        setFeeAmount(existingFee > 0 ? existingFee : 2500);
      } else {
        const matchedGoal = savingsGoals.find((g) => g.id === editingTx.categoryId);
        const wasGoalTx =
          editingTx.type === 'savings_allocate' ||
          (editingTx.categoryName || '').startsWith('NabungYuk!!');
        setCategorySelection(
          matchedGoal
            ? `${SAVINGS_GOAL_PREFIX}${matchedGoal.id}`
            : wasGoalTx
              ? `${ORPHAN_GOAL_PREFIX}${editingTx.categoryId || 'deleted'}`
              : editingTx.categoryId || ''
        );
        setPlace(editingTx.place || '');
        setRecipientName(editingTx.personName || '');
        setIncludeFee(false);
        setFeeAmount(2500);
      }

      const dParts = parseIsoParts(editingTx.date);
      setYear(dParts.year);
      setMonth(dParts.month);
      setDay(dParts.day);
      setNeedOrWant(editingTx.needOrWant || 'none');
      setNote(getTransactionDetailNote(editingTx));
    } else {
      const nextType = initialPreset?.type ?? 'expense';
      setType(nextType);
      setAmountInput('');

      const preferredGroupWallet =
        initialPreset?.preferredWalletGroup
          ? wallets.find(
              (w) => getWalletCategoryGroup(w) === initialPreset.preferredWalletGroup && w.isPrimary
            ) ??
            wallets.find(
              (w) => getWalletCategoryGroup(w) === initialPreset.preferredWalletGroup
            )
          : undefined;

      const targetWallet = initialWalletId
        ? wallets.find((w) => w.id === initialWalletId)
        : preferredGroupWallet ?? wallets[0];
      setWalletId(targetWallet?.id || wallets[0]?.id || '');

      const expList = categories.filter((c) => c.type === 'expense');
      const firstExp = expList[0];
      const presetGoal = initialGoalId
        ? savingsGoals.find((g) => g.id === initialGoalId)
        : undefined;

      let matchedPresetCategoryId = '';
      if (initialPreset?.categoryKeywords && initialPreset.categoryKeywords.length > 0) {
        const matched = expList.find((cat) => {
          const lower = cat.name.toLowerCase();
          return initialPreset.categoryKeywords!.some((kw) => lower.includes(kw.toLowerCase()));
        });
        matchedPresetCategoryId = matched?.id || '';
      }

      if (presetGoal) {
        setCategorySelection(`${SAVINGS_GOAL_PREFIX}${presetGoal.id}`);
        setNote(presetGoal.description || '');
      } else if ((initialDirectTransfer || initialPreset?.directTransfer) && !walletLocked) {
        setCategorySelection(DIRECT_TRANSFER_CATEGORY_ID);
        setNote(initialPreset?.defaultNote || '');
      } else {
        setCategorySelection(
          matchedPresetCategoryId ||
            firstExp?.id ||
            (walletLocked ? '' : DIRECT_TRANSFER_CATEGORY_ID)
        );
        setNote(initialPreset?.defaultNote || '');
      }

      setYear(todayParts.year);
      setMonth(todayParts.month);
      setDay(todayParts.day);

      const resolvedDestBank =
        initialPreset?.defaultDestBank &&
        DESTINATION_BANKS.includes(initialPreset.defaultDestBank)
          ? initialPreset.defaultDestBank
          : targetWallet?.bankType === 'Mandiri'
            ? 'BCA'
            : 'Mandiri';
      setDestBank(resolvedDestBank);
      setRecipientName('');
      const resolvedFee =
        typeof initialPreset?.defaultFee === 'number' ? initialPreset.defaultFee : 2500;
      setIncludeFee(resolvedFee > 0);
      setFeeAmount(resolvedFee > 0 ? resolvedFee : 2500);
      setNeedOrWant(initialPreset?.needOrWant ?? 'qris');
      setPlace('');
    }
  }, [open, editingTx, initialDirectTransfer, initialGoalId, initialPreset, initialWalletId, walletLocked, wallets, categories, savingsGoals, todayParts]);

  // Auto-select newly created wallet without resetting form inputs
  useEffect(() => {
    if (open && recentlyCreatedWalletId && !walletLocked) {
      setWalletId(recentlyCreatedWalletId);
    }
  }, [open, recentlyCreatedWalletId, walletLocked]);

  // Ensure walletId stays valid if wallets array populates asynchronously
  useEffect(() => {
    if (open && !walletId && wallets.length > 0) {
      setWalletId(wallets[0].id);
    }
  }, [open, walletId, wallets]);

  // Close open custom dropdown or feature-info popover on click-outside or Escape
  useEffect(() => {
    if (!openDropdown && !showFeatureInfo) return;
    const handlePointerDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (openDropdown) {
        const activeContainer =
          openDropdown === 'category'
            ? categoryDropdownRef.current
            : openDropdown === 'wallet'
              ? walletDropdownRef.current
              : openDropdown === 'destBank'
                ? destBankDropdownRef.current
                : openDropdown === 'calendar'
                  ? calendarDropdownRef.current
                  : feeDropdownRef.current;
        if (activeContainer && !activeContainer.contains(target)) {
          setOpenDropdown(null);
        }
      }
      if (showFeatureInfo && featureInfoRef.current && !featureInfoRef.current.contains(target)) {
        setShowFeatureInfo(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setShowFeatureInfo(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDropdown, showFeatureInfo]);

  if (!open) return null;

  const parsedAmount = Number(amountInput.replace(/[^\d]/g, '')) || 0;
  const effectiveFee = isDirectTransfer && includeFee ? feeAmount : 0;
  const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(safeDay).padStart(2, '0')}`;
  const previewDDMMYYYY = `${String(safeDay).padStart(2, '0')}-${String(month).padStart(2, '0')}-${year}`;
  const activeFeePreset = FEE_PRESETS.find((f) => f.value === feeAmount) ?? FEE_PRESETS[0];
  const selectedWallet = wallets.find((w) => w.id === walletId) ?? wallets[0];
  const isCashWallet = selectedWallet
    ? getWalletCategoryGroup(selectedWallet) === 'cash'
    : false;

  const selectedCategoryObj = categories.find((c) => c.id === categorySelection);
  const categoryDisplayLabel = isDirectTransfer
    ? DIRECT_TRANSFER_CATEGORY_NAME
    : selectedSavingsGoal
      ? `NabungYuk!! · ${selectedSavingsGoal.title}`
      : isOrphanGoalSelection
        ? editingTx?.categoryName || 'NabungYuk!! · Goal Terhapus'
        : selectedCategoryObj?.name ||
          (type === 'income'
            ? incomeCategories.length === 0
              ? 'Pemasukan Umum'
              : 'Pilih Kategori Pemasukan'
            : 'Pilih Kategori Pengeluaran');

  const handleQuickCreateCategory = async () => {
    if (!isPro) {
      setOtherPanelMode(null);
      onOpenUpgrade?.('custom_category');
      return;
    }
    const cleanName = newCatName.trim();
    if (!cleanName) {
      setQuickCatError('Nama kategori baru wajib diisi.');
      return;
    }
    if (!onCreateCategory) return;
    setQuickCatError(null);
    setCreatingCategory(true);
    try {
      const createdId = await onCreateCategory({
        name: cleanName,
        type,
        monthlyBudget:
          type === 'expense' ? Number(newCatBudget.replace(/[^\d]/g, '')) || 0 : 0,
        colorTheme: type === 'income' ? 'forest' : 'gold',
      });
      if (createdId) {
        setCategorySelection(createdId);
      }
      setNewCatName('');
      setNewCatBudget('');
      setOtherPanelMode(null);
    } catch (err) {
      setQuickCatError(
        err instanceof Error ? err.message : 'Gagal membuat kategori baru.'
      );
    } finally {
      setCreatingCategory(false);
    }
  };

  const buildPayload = (): TransactionFormPayload => {
    if (isDirectTransfer) {
      return {
        type: 'expense',
        amount: parsedAmount,
        adminFee: effectiveFee,
        walletId: walletId || wallets[0]?.id || '',
        categoryId: '',
        categoryName: DIRECT_TRANSFER_CATEGORY_NAME,
        title: DIRECT_TRANSFER_CATEGORY_NAME,
        date: isoDate,
        time: editingTx?.time || '',
        personName: recipientName.trim() || defaultPersonName,
        place: destBank,
        needOrWant: 'transfer_bank',
        note: note.trim(),
      };
    }

    if (selectedSavingsGoal) {
      const catLabel = `NabungYuk!! · ${selectedSavingsGoal.title}`.slice(0, 60);
      const preservedType =
        editingTx && editingTx.type === 'expense' ? 'expense' : 'savings_allocate';
      return {
        type: preservedType,
        amount: parsedAmount,
        adminFee: 0,
        walletId: walletId || wallets[0]?.id || '',
        categoryId: selectedSavingsGoal.id,
        categoryName: catLabel,
        title: catLabel,
        date: isoDate,
        time: editingTx?.time || '',
        personName: recipientName.trim() || defaultPersonName,
        place: '',
        needOrWant: isCashWallet ? 'none' : needOrWant,
        note: note.trim(),
      };
    }

    if (isOrphanGoalSelection && editingTx) {
      return {
        type: editingTx.type === 'savings_allocate' ? 'savings_allocate' : 'expense',
        amount: parsedAmount,
        adminFee: 0,
        walletId: walletId || wallets[0]?.id || '',
        categoryId: editingTx.categoryId || '',
        categoryName: editingTx.categoryName || 'NabungYuk!! · Goal Terhapus',
        title: editingTx.title || editingTx.categoryName || 'NabungYuk!!',
        date: isoDate,
        time: editingTx.time || '',
        personName: recipientName.trim() || defaultPersonName,
        place: '',
        needOrWant: isCashWallet ? 'none' : needOrWant,
        note: note.trim(),
      };
    }

    const selectedCat = categories.find((c) => c.id === categorySelection);
    const resolvedCategoryName =
      selectedCat?.name || (type === 'income' ? 'Pemasukan' : 'Pengeluaran');
    const resolvedWalletId = isCompactWalletMode
      ? (selectedWallet?.id || initialWalletId || walletId || wallets[0]?.id || '')
      : (walletId || wallets[0]?.id || '');
    return {
      type,
      amount: parsedAmount,
      adminFee: 0,
      walletId: resolvedWalletId,
      categoryId: selectedCat?.id || '',
      categoryName: resolvedCategoryName,
      title: resolvedCategoryName,
      date: isoDate,
      time: editingTx?.time || '',
      personName: recipientName.trim() || defaultPersonName,
      place: place.trim(),
      needOrWant: isCompactWalletMode
        ? needOrWant
        : type === 'expense' && !isCashWallet
          ? needOrWant
          : 'none',
      note: note.trim(),
    };
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (wallets.length === 0 || !selectedWallet) {
      setError('Belum ada wallet tersedia. Silakan buat wallet baru terlebih dahulu.');
      return;
    }
    const nominalCheck = validateSavingsNominal(parsedAmount, { label: 'Nominal transaksi' });
    if (!nominalCheck.valid) {
      setError(nominalCheck.error || 'Nominal transaksi tidak valid.');
      return;
    }
    const payload = buildPayload();
    if (payload.type === 'savings_allocate' && selectedWallet.balance < payload.amount) {
      setError(
        `Saldo wallet "${formatWalletLabel(selectedWallet.name)}" (${formatRupiah(selectedWallet.balance)}) tidak mencukupi untuk alokasi ini.`
      );
      return;
    }
    if (payload.type === 'expense' && selectedWallet) {
      const prevSameWalletDelta =
        editingTx && editingTx.walletId === selectedWallet.id
          ? editingTx.type === 'income'
            ? editingTx.amount
            : editingTx.type === 'expense'
              ? -(editingTx.amount + (editingTx.adminFee || 0))
              : 0
          : 0;
      const effectiveBefore = selectedWallet.balance - prevSameWalletDelta;
      const nextBalance = Math.round(
        effectiveBefore - (payload.amount + (payload.adminFee || 0))
      );
      if (nextBalance < 0) {
        setError(
          `Saldo wallet "${formatWalletLabel(selectedWallet.name)}" (${formatRupiah(selectedWallet.balance)}) tidak mencukupi. Saldo tidak boleh minus.`
        );
        return;
      }
    }
    setSaving(true);
    try {
      await onSubmit(payload, editingTx);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan transaksi.');
    } finally {
      setSaving(false);
    }
  };

  const renderWalletDropdown = (bgSurface: string) => (
    <div className="space-y-1 relative" ref={walletDropdownRef}>
      <div className="flex items-center justify-between gap-1">
        <label
          htmlFor="tx-wallet"
          className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8] truncate"
        >
          Sumber Dana
        </label>
        {selectedWallet && !isDirectTransfer && (
          <span className="text-[10px] font-bold font-num text-[#102A43] dark:text-[#86EFAC] truncate">
            {formatRupiah(selectedWallet.balance)}
          </span>
        )}
      </div>

      {wallets.length === 0 ? (
        <button
          id="tx-wallet"
          type="button"
          onClick={() => onRequestCreateWallet?.()}
          className={`w-full h-10 px-2.5 rounded-xl ${bgSurface} border border-dashed border-[#102A43]/50 dark:border-[#C8AD7F]/60 flex items-center gap-2 text-left hover:bg-[#EAF2EC]/60 dark:hover:bg-[#1E2F23] transition-colors cursor-pointer`}
        >
          <PlusCircle className="w-4 h-4 text-[#102A43] dark:text-[#86EFAC] shrink-0" />
          <span className="text-xs font-bold text-[#102A43] dark:text-[#86EFAC] truncate">
            Buat Wallet Baru
          </span>
        </button>
      ) : (
        <>
          <button
            id="tx-wallet"
            type="button"
            aria-haspopup="listbox"
            aria-expanded={openDropdown === 'wallet'}
            onClick={() =>
              setOpenDropdown((prev) => (prev === 'wallet' ? null : 'wallet'))
            }
            className={`w-full h-10 px-2.5 rounded-xl ${bgSurface} border text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
              openDropdown === 'wallet'
                ? 'border-[#102A43] dark:border-[#C8AD7F] ring-2 ring-[#102A43]/20 dark:ring-[#C8AD7F]/30'
                : 'border-[#E4DFD3] dark:border-[#343832] hover:border-[#C8C1B2] dark:hover:border-[#494E45]'
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0 flex-1">
              <BankLogoBadge
                bankType={selectedWallet?.bankType}
                walletName={selectedWallet?.name}
                size="xs"
              />
              <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                {selectedWallet ? formatWalletLabel(selectedWallet.name) : 'Pilih Wallet'}
              </span>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-[#6B665B] dark:text-[#9D988C] shrink-0 transition-transform ${
                openDropdown === 'wallet' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openDropdown === 'wallet' && (
            <div
              role="listbox"
              aria-label="Pilih Rekening Bank atau Wallet Sumber"
              className="absolute left-0 top-full mt-1 z-40 w-[260px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#343832] shadow-xl max-h-60 overflow-y-auto p-1.5 space-y-1"
            >
              <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-extrabold tracking-wider uppercase text-[#8C867A] dark:text-[#9A9589]">
                Pilih Wallet / Rekening
              </p>
              {wallets.map((w) => {
                const isSelected = w.id === selectedWallet?.id;
                return (
                  <button
                    key={w.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setWalletId(w.id);
                      setOpenDropdown(null);
                    }}
                    className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                        : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <BankLogoBadge
                        bankType={w.bankType}
                        walletName={w.name}
                        size="xs"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold truncate leading-tight">
                          {formatWalletLabel(w.name)}
                        </p>
                        <p className="text-[10px] font-num text-[#6B665B] dark:text-[#9D988C] leading-tight mt-0.5">
                          {formatRupiah(w.balance)}
                        </p>
                      </div>
                    </div>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#86EFAC] shrink-0" />
                    )}
                  </button>
                );
              })}

              {onRequestCreateWallet && (
                <div className="pt-1 mt-1 border-t border-[#EFECE4] dark:border-[#2C2F2B]">
                  <button
                    type="button"
                    data-testid="tx-wallet-option-lainnya"
                    onClick={() => {
                      setOpenDropdown(null);
                      if (!isPro) {
                        onOpenUpgrade?.('multi_wallet');
                        return;
                      }
                      onRequestCreateWallet();
                    }}
                    className="w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left bg-[#FAF6EE] dark:bg-[#262318] hover:bg-[#F3ECD9] dark:hover:bg-[#312C1D] text-[#8C6D1F] dark:text-[#E2BC59] transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2 min-w-0 flex-1">
                      <span className="w-6 h-6 rounded-lg bg-[#102A43] text-white flex items-center justify-center shrink-0">
                        {isPro ? (
                          <PlusCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Lock className="w-3 h-3" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 block">
                        <span className="block text-xs font-extrabold leading-tight">
                          Lainnya · Buat Wallet Baru
                        </span>
                        <span className="block text-[10px] text-[#7A7468] dark:text-[#A39E93] leading-tight mt-0.5">
                          {isPro
                            ? 'Tambah Bank, E-Wallet, atau CC'
                            : 'Akses khusus CENDANA Pro'}
                        </span>
                      </span>
                    </span>
                    {!isPro && <ProFeatureBadge locked label="PRO" />}
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );

  if (isCompactWalletMode) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-modal-title"
      >
        <div
          data-testid="wallet-quick-tx-modal"
          className={`bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full max-w-[500px] rounded-3xl flex flex-col shadow-2xl ${
            openDropdown ? 'overflow-visible' : 'max-h-[95dvh] overflow-y-auto'
          }`}
        >
          {/* Compact Symmetrical Header */}
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#EFECE4] dark:border-[#282B27]">
            <div className="min-w-0">
              <h2
                id="tx-modal-title"
                className="text-base sm:text-lg font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB] truncate"
              >
                Catat / Top Up Wallet
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal transaksi"
              className="px-3 py-1.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] hover:bg-[#EAE5D9] dark:hover:bg-[#2F332E] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] transition-colors cursor-pointer shrink-0"
            >
              Tutup
            </button>
          </div>

          <form onSubmit={handleSave} className="px-4 py-3 space-y-2.5">
            {error && (
              <div
                role="alert"
                className="px-3 py-2 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] border border-[#E8CEC9] dark:border-[#59332F] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold"
              >
                {error}
              </div>
            )}

            {/* Fixed / Locked Sumber Dana */}
            <div
              data-testid="locked-wallet-banner"
              className="px-3 py-2 rounded-2xl bg-[#FAF8F4] dark:bg-[#20231F] border border-[#E4DFD3] dark:border-[#323630] flex items-center justify-between gap-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BankLogoBadge
                  bankType={selectedWallet?.bankType}
                  walletName={selectedWallet?.name}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589] leading-none">
                    Sumber Dana
                  </p>
                  <p className="text-xs sm:text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate leading-tight mt-0.5">
                    {selectedWallet ? formatWalletLabel(selectedWallet.name) : 'Wallet'}
                    {selectedWallet && (
                      <span className="ml-1.5 font-num font-bold text-[#102A43] dark:text-[#86EFAC]">
                        · {formatRupiah(selectedWallet.balance)}
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EAF2EC] dark:bg-[#1E3324] text-[#102A43] dark:text-[#86EFAC] text-[10px] font-extrabold shrink-0">
                <Lock className="w-3 h-3" />
                <span>Tetap</span>
              </span>
            </div>

            {/* 2-Way Segmented Toggle: Pengeluaran | Pemasukan */}
            <div className="grid grid-cols-2 gap-1.5 bg-[#F4F1EA] dark:bg-[#20231F] p-1 rounded-2xl border border-[#EAE6DC] dark:border-[#2D302B]">
              <button
                type="button"
                onClick={() => {
                  setType('expense');
                  setOpenDropdown(null);
                  if (
                    !categorySelection.startsWith(SAVINGS_GOAL_PREFIX) &&
                    !expenseCategories.some((c) => c.id === categorySelection)
                  ) {
                    setCategorySelection(expenseCategories[0]?.id || '');
                  }
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  type === 'expense'
                    ? 'bg-[#26231D] dark:bg-[#102A43] text-white shadow-xs'
                    : 'text-[#6B665B] dark:text-[#9D988C] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => {
                  setType('income');
                  setOpenDropdown(null);
                  if (!incomeCategories.some((c) => c.id === categorySelection)) {
                    setCategorySelection(incomeCategories[0]?.id || '');
                  }
                }}
                className={`py-2 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                  type === 'income'
                    ? 'bg-[#26231D] dark:bg-[#102A43] text-white shadow-xs'
                    : 'text-[#6B665B] dark:text-[#9D988C] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
                }`}
              >
                Pemasukan
              </button>
            </div>

            {/* Row 1 (Full Width): Kategori */}
            <div className="space-y-1 relative" ref={categoryDropdownRef}>
              <label
                htmlFor="tx-category"
                className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
              >
                Kategori
              </label>
              <button
                id="tx-category"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={openDropdown === 'category'}
                onClick={() =>
                  setOpenDropdown((prev) => (prev === 'category' ? null : 'category'))
                }
                className={`w-full h-10 px-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                  openDropdown === 'category'
                    ? 'border-[#102A43] dark:border-[#C8AD7F] ring-2 ring-[#102A43]/20'
                    : 'border-[#E4DFD3] dark:border-[#343832]'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="w-6 h-6 rounded-lg bg-[#102A43] text-white flex items-center justify-center shrink-0">
                    {selectedSavingsGoal ? (
                      <PiggyBank className="w-3 h-3" />
                    ) : (
                      <Tag className="w-3 h-3" />
                    )}
                  </span>
                  <span className="text-xs sm:text-[13px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                    {selectedSavingsGoal
                      ? `NabungYuk!! · ${selectedSavingsGoal.title}`
                      : selectedCategoryObj?.name ||
                        (type === 'income' ? 'Pemasukan Umum' : 'Pilih Kategori')}
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#6B665B] shrink-0 transition-transform ${
                    openDropdown === 'category' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'category' && (
                <div
                  role="listbox"
                  aria-label="Pilih Kategori Transaksi"
                  className="absolute left-0 right-0 top-full mt-1 z-40 rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#343832] shadow-xl max-h-56 overflow-y-auto p-1.5 space-y-0.5"
                >
                  {type === 'expense' ? (
                    <>
                      {expenseCategories.map((c) => {
                        const isSelected = categorySelection === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setCategorySelection(c.id);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                                : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                            }`}
                          >
                            <span className="truncate">{c.name}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                      {savingsGoals.map((g) => {
                        const val = `${SAVINGS_GOAL_PREFIX}${g.id}`;
                        const isSelected = categorySelection === val;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setCategorySelection(val);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                                : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                            }`}
                          >
                            <span className="truncate">NabungYuk!! · {g.title}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </>
                  ) : incomeCategories.length === 0 ? (
                    <button
                      type="button"
                      role="option"
                      aria-selected={categorySelection === ''}
                      onClick={() => {
                        setCategorySelection('');
                        setOpenDropdown(null);
                      }}
                      className="w-full px-2.5 py-2 rounded-xl text-left bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC] text-xs font-semibold cursor-pointer"
                    >
                      Pemasukan Umum
                    </button>
                  ) : (
                    incomeCategories.map((c) => {
                      const isSelected = categorySelection === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setCategorySelection(c.id);
                            setOpenDropdown(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                              : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                          }`}
                        >
                          <span className="truncate">{c.name}</span>
                          {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {/* Row 2 (2-Col Symmetrical): Tanggal Transaksi & Nominal (Rp) */}
            <div className="grid grid-cols-2 gap-2.5">
              {/* Tanggal Transaksi */}
              <div className="space-y-1 relative" ref={calendarDropdownRef}>
                <span className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                  Tanggal Transaksi
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setOpenDropdown((prev) => (prev === 'calendar' ? null : 'calendar'))
                  }
                  className="w-full h-10 px-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-between gap-1.5 cursor-pointer hover:border-[#102A43] transition-colors"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-[#102A43] dark:bg-[#1E3825] text-[#E8C563] flex items-center justify-center shrink-0">
                      <svg
                        className="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </span>
                    <span className="text-xs font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                      {String(safeDay).padStart(2, '0')}{' '}
                      {MONTHS_SELECT_ID.find((m) => m.value === month)?.label
                        .split('·')[1]
                        ?.trim()
                        .slice(0, 3) || 'Des'}{' '}
                      {year}
                    </span>
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#6B665B] shrink-0 transition-transform ${
                      openDropdown === 'calendar' ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {openDropdown === 'calendar' && (
                  <div className="absolute top-full left-0 mt-1 z-50 w-[285px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#343832] rounded-2xl p-3 shadow-2xl space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const now = new Date();
                            setDay(now.getDate());
                            setMonth(now.getMonth() + 1);
                            setYear(now.getFullYear());
                            setOpenDropdown(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#102A43] text-white text-[11px] font-extrabold cursor-pointer"
                        >
                          Hari Ini
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const yest = new Date(Date.now() - 86400_000);
                            setDay(yest.getDate());
                            setMonth(yest.getMonth() + 1);
                            setYear(yest.getFullYear());
                            setOpenDropdown(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] dark:bg-[#252823] border border-[#E4DFD3] dark:border-[#343832] text-[11px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
                        >
                          Kemarin
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenDropdown(null)}
                        className="w-6 h-6 rounded-full bg-[#FAF8F4] dark:bg-[#252823] flex items-center justify-center text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between px-1">
                      <button
                        type="button"
                        onClick={() => {
                          if (month === 1) {
                            setMonth(12);
                            setYear((y) => y - 1);
                          } else {
                            setMonth((m) => m - 1);
                          }
                        }}
                        className="w-7 h-7 rounded-lg bg-[#FAF8F4] dark:bg-[#252823] border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-center text-xs font-bold cursor-pointer"
                      >
                        &lt;
                      </button>
                      <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                        {MONTHS_SELECT_ID.find((m) => m.value === month)?.label
                          .split('·')[1]
                          ?.trim() || 'Desember'}{' '}
                        {year}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          if (month === 12) {
                            setMonth(1);
                            setYear((y) => y + 1);
                          } else {
                            setMonth((m) => m + 1);
                          }
                        }}
                        className="w-7 h-7 rounded-lg bg-[#FAF8F4] dark:bg-[#252823] border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-center text-xs font-bold cursor-pointer"
                      >
                        &gt;
                      </button>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#8C867A]">
                      <span>Min</span>
                      <span>Sen</span>
                      <span>Sel</span>
                      <span>Rab</span>
                      <span>Kam</span>
                      <span>Jum</span>
                      <span>Sab</span>
                    </div>

                    <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold">
                      {(() => {
                        const firstDayIndex = new Date(year, month - 1, 1).getDay();
                        const daysInMonth = getDaysInMonth(year, month);
                        const cells = [];
                        for (let i = 0; i < firstDayIndex; i++) {
                          cells.push(<div key={`empty-${i}`} />);
                        }
                        for (let d = 1; d <= daysInMonth; d++) {
                          const isSelected = d === safeDay;
                          cells.push(
                            <button
                              key={d}
                              type="button"
                              onClick={() => {
                                setDay(d);
                                setOpenDropdown(null);
                              }}
                              className={`h-7 rounded-lg flex items-center justify-center font-num transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white font-extrabold'
                                  : 'hover:bg-[#FAF8F4] dark:hover:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB]'
                              }`}
                            >
                              {d}
                            </button>
                          );
                        }
                        return cells;
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Nominal (Rp) */}
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <label
                    htmlFor="tx-amount"
                    className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Nominal (Rp)
                  </label>
                  {parsedAmount > 0 && (
                    <span className="text-[10px] font-bold font-num text-[#8C6D1F] dark:text-[#D4A938] truncate">
                      {formatRupiah(parsedAmount)}
                    </span>
                  )}
                </div>
                <input
                  id="tx-amount"
                  type="text"
                  inputMode="numeric"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ''))}
                  placeholder="Contoh: 150000"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:font-normal placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                />
              </div>
            </div>

            {/* Row 3 (Full Width): Merchant (Opsional) */}
            <div className="space-y-1">
              <label
                htmlFor="tx-place"
                className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
              >
                Merchant (Opsional)
              </label>
              <input
                id="tx-place"
                type="text"
                maxLength={100}
                value={place}
                onChange={(e) => setPlace(e.target.value)}
                placeholder={type === 'income' ? 'Gaji / Pengirim' : 'SPBU, Kopi, Toko'}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
              />
            </div>

            {/* Row 4 (3-Col Symmetrical): Tujuan Transaksi */}
            <div className="space-y-1">
              <span className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                Tujuan Transaksi
              </span>
              <div
                data-testid="tujuan-transaksi-group"
                className="grid grid-cols-3 gap-1.5 sm:gap-2"
              >
                {(
                  [
                    { id: 'qris', label: 'QRIS' },
                    { id: 'virtual_account', label: 'Virtual Account' },
                    { id: 'transfer_bank', label: 'Transfer Bank' },
                  ] as const
                ).map((opt) => {
                  const active = needOrWant === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setNeedOrWant(active ? 'none' : opt.id)}
                      aria-pressed={active}
                      className={`h-10 py-1.5 px-1.5 rounded-xl flex items-center justify-center text-center text-[11px] font-bold leading-tight transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#102A43] dark:bg-[#C8AD7F] border border-transparent text-white shadow-xs'
                          : 'bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-[#5E594F] dark:text-[#B5B0A4] hover:border-[#C8AD7F]/60'
                      }`}
                    >
                      <span className="truncate">{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Row 5 (Bottom-most): Catatan */}
            <div className="space-y-1">
              <label
                htmlFor="tx-note"
                className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
              >
                Catatan (Opsional)
              </label>
              <input
                id="tx-note"
                type="text"
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={
                  type === 'income'
                    ? 'Contoh: Top up saldo, gaji, atau transfer masuk...'
                    : 'Contoh: Beli makan siang, top up e-wallet...'
                }
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
              />
            </div>

            {/* Symmetrical Footer Buttons */}
            <div className="pt-2 border-t border-[#EFECE4] dark:border-[#282B27] grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClose}
                className="h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#1F1D18] dark:text-[#E6E2D8] text-xs sm:text-sm font-semibold cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={saving}
                className="h-10 rounded-xl bg-[#C8AD7F] hover:bg-[#B28922] text-white text-xs sm:text-sm font-bold shadow-xs disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-2.5 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className={`bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full max-w-[540px] rounded-3xl flex flex-col shadow-2xl ${
          openDropdown || showFeatureInfo || otherPanelMode
            ? 'overflow-visible'
            : 'max-h-[95dvh] overflow-y-auto'
        }`}
      >
        {/* Compact Header with Info Pop-up Trigger */}
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#EFECE4] dark:border-[#282B27]">
          <div className="flex items-center gap-2 min-w-0 relative" ref={featureInfoRef}>
            <h2
              id="tx-modal-title"
              className="text-base sm:text-lg font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB] truncate"
            >
              {editingTx
                ? 'Ubah Transaksi'
                : initialPreset
                  ? initialPreset.label
                  : 'Catat Transaksi Baru'}
            </h2>
            {!editingTx && initialPreset && (
              <span
                data-testid="tx-modal-preset-banner"
                className="px-2 py-0.5 rounded-lg bg-[#EAF4ED] dark:bg-[#1E3324] border border-[#CBE3D2] dark:border-[#2E5239] text-[#102A43] dark:text-[#86EFAC] text-[10px] font-extrabold whitespace-nowrap shrink-0"
              >
                Shortcut Aktif
              </span>
            )}
            <button
              type="button"
              data-testid="tx-feature-info-btn"
              aria-label="Detail fitur Catat Transaksi"
              aria-expanded={showFeatureInfo}
              onClick={() => {
                setOpenDropdown(null);
                setShowFeatureInfo((prev) => !prev);
              }}
              className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                showFeatureInfo
                  ? 'bg-[#102A43] border-transparent text-white dark:bg-[#C8AD7F] dark:text-[#16140F]'
                  : 'bg-[#F4F1EA] dark:bg-[#242723] border-[#E4DFD3] dark:border-[#343832] text-[#6B665B] dark:text-[#C8C3B8] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E]'
              }`}
            >
              <Info className="w-3.5 h-3.5" />
            </button>

            {showFeatureInfo && (
              <div
                data-testid="tx-feature-info-popover"
                role="dialog"
                aria-label="Detail fitur Catat Transaksi"
                className="absolute left-0 top-full mt-2 z-50 w-[290px] sm:w-[330px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#343832] shadow-2xl p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                    Detail Fitur Catat Transaksi
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowFeatureInfo(false)}
                    aria-label="Tutup detail fitur"
                    className="w-6 h-6 rounded-full bg-[#F4F1EA] dark:bg-[#272A25] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[11px] text-[#5E594F] dark:text-[#B8B3A8] leading-relaxed">
                  Mendukung pengeluaran rutin, konsumtif, jual beli barang, target tabungan{' '}
                  <strong className="text-[#102A43] dark:text-[#86EFAC]">NabungYuk!!</strong>, dan{' '}
                  <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">
                    transfer direct antar/sesama bank
                  </strong>
                  .
                </p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal transaksi"
            className="px-3 py-1.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] hover:bg-[#EAE5D9] dark:hover:bg-[#2F332E] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] transition-colors cursor-pointer shrink-0"
          >
            Tutup
          </button>
        </div>

        <form onSubmit={handleSave} className="px-4 py-3 space-y-2.5">
          {error && (
            <div
              role="alert"
              className="px-3 py-2 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] border border-[#E8CEC9] dark:border-[#59332F] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold"
            >
              {error}
            </div>
          )}

          {/* 2-Way Segmented Toggle (Pengeluaran / Pemasukan only) */}
          <div className="grid grid-cols-2 gap-1.5 bg-[#F4F1EA] dark:bg-[#20231F] p-1 rounded-2xl border border-[#EAE6DC] dark:border-[#2D302B]">
            <button
              type="button"
              onClick={() => {
                setType('expense');
                setOtherPanelMode(null);
                setOpenDropdown(null);
                if (
                  categorySelection !== DIRECT_TRANSFER_CATEGORY_ID &&
                  !categorySelection.startsWith(SAVINGS_GOAL_PREFIX) &&
                  !expenseCategories.some((c) => c.id === categorySelection)
                ) {
                  setCategorySelection(
                    expenseCategories[0]?.id || DIRECT_TRANSFER_CATEGORY_ID
                  );
                }
              }}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                type === 'expense'
                  ? 'bg-[#26231D] dark:bg-[#102A43] text-white shadow-xs'
                  : 'text-[#6B665B] dark:text-[#9D988C] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
              }`}
            >
              Pengeluaran
            </button>
            <button
              type="button"
              onClick={() => {
                setType('income');
                setOtherPanelMode(null);
                setOpenDropdown(null);
                if (!incomeCategories.some((c) => c.id === categorySelection)) {
                  setCategorySelection(incomeCategories[0]?.id || '');
                }
              }}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                type === 'income'
                  ? 'bg-[#26231D] dark:bg-[#102A43] text-white shadow-xs'
                  : 'text-[#6B665B] dark:text-[#9D988C] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB]'
              }`}
            >
              Pemasukan
            </button>
          </div>

          {/* Row 1 (Full Width): Kategori */}
          <div className="space-y-1 relative" ref={categoryDropdownRef}>
            <label
              htmlFor="tx-category"
              className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
            >
              Kategori
            </label>

            <button
              id="tx-category"
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openDropdown === 'category'}
              onClick={() =>
                setOpenDropdown((prev) => (prev === 'category' ? null : 'category'))
              }
              className={`w-full h-10 px-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border text-left flex items-center justify-between gap-2 transition-all cursor-pointer ${
                openDropdown === 'category'
                  ? 'border-[#102A43] dark:border-[#C8AD7F] ring-2 ring-[#102A43]/20 dark:ring-[#C8AD7F]/30'
                  : 'border-[#E4DFD3] dark:border-[#343832] hover:border-[#C8C1B2] dark:hover:border-[#494E45]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0 flex-1">
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    isDirectTransfer
                      ? 'bg-[#FAF2DC] dark:bg-[#2E2614] text-[#8C6D1F] dark:text-[#E2BC59]'
                      : selectedSavingsGoal
                        ? 'bg-[#EAF2EC] dark:bg-[#1E3324] text-[#102A43] dark:text-[#86EFAC]'
                        : 'bg-[#102A43] text-white'
                  }`}
                >
                  {isDirectTransfer ? (
                    <ArrowLeftRight className="w-3 h-3" />
                  ) : selectedSavingsGoal ? (
                    <PiggyBank className="w-3 h-3" />
                  ) : (
                    <Tag className="w-3 h-3" />
                  )}
                </span>
                <span className="text-xs sm:text-[13px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                  {categoryDisplayLabel}
                </span>
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[#6B665B] dark:text-[#9D988C] shrink-0 transition-transform ${
                  openDropdown === 'category' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openDropdown === 'category' && (
              <div
                role="listbox"
                aria-label="Pilih Kategori Transaksi"
                className="absolute left-0 right-0 top-full mt-1 z-40 rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#343832] shadow-xl max-h-64 overflow-y-auto p-1.5 space-y-0.5"
              >
                {type === 'expense' ? (
                  <>
                    <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-extrabold tracking-wider uppercase text-[#8C867A] dark:text-[#9A9589]">
                      Kategori Pengeluaran
                    </p>
                    <button
                      type="button"
                      role="option"
                      aria-selected={categorySelection === DIRECT_TRANSFER_CATEGORY_ID}
                      onClick={() => {
                        setCategorySelection(DIRECT_TRANSFER_CATEGORY_ID);
                        setOpenDropdown(null);
                        setOtherPanelMode(null);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                        categorySelection === DIRECT_TRANSFER_CATEGORY_ID
                          ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                          : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className="w-6 h-6 rounded-lg bg-[#FAF2DC] dark:bg-[#2E2614] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center shrink-0">
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                        </span>
                        <span className="text-xs font-semibold truncate">
                          {DIRECT_TRANSFER_CATEGORY_NAME}
                        </span>
                      </span>
                      {categorySelection === DIRECT_TRANSFER_CATEGORY_ID && (
                        <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#86EFAC] shrink-0" />
                      )}
                    </button>

                    {expenseCategories.map((c) => {
                      const isSelected = categorySelection === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            setCategorySelection(c.id);
                            setOpenDropdown(null);
                            setOtherPanelMode(null);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                              : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-[#F4F1EA] dark:bg-[#272A25] text-[#102A43] dark:text-[#86EFAC] flex items-center justify-center shrink-0">
                              <Tag className="w-3.5 h-3.5" />
                            </span>
                            <span className="text-xs font-semibold truncate">{c.name}</span>
                          </span>
                          {isSelected && (
                            <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#86EFAC] shrink-0" />
                          )}
                        </button>
                      );
                    })}

                    {savingsGoals.length > 0 && (
                      <>
                        <p className="px-2.5 pt-2 pb-0.5 text-[10px] font-extrabold tracking-wider uppercase text-[#8C867A] dark:text-[#9A9589]">
                          NabungYuk!! (Target Tabungan)
                        </p>
                        {savingsGoals.map((g) => {
                          const val = `${SAVINGS_GOAL_PREFIX}${g.id}`;
                          const isSelected = categorySelection === val;
                          return (
                            <button
                              key={g.id}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setCategorySelection(val);
                                setOpenDropdown(null);
                                setOtherPanelMode(null);
                              }}
                              className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                                  : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <span className="w-6 h-6 rounded-lg bg-[#EAF2EC] dark:bg-[#1E3324] text-[#102A43] dark:text-[#86EFAC] flex items-center justify-center shrink-0">
                                  <PiggyBank className="w-3.5 h-3.5" />
                                </span>
                                <span className="text-xs font-semibold truncate">
                                  NabungYuk!! · {g.title}
                                </span>
                              </span>
                              {isSelected && (
                                <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#86EFAC] shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    <p className="px-2.5 pt-1 pb-0.5 text-[10px] font-extrabold tracking-wider uppercase text-[#8C867A] dark:text-[#9A9589]">
                      Kategori Pemasukan
                    </p>
                    {incomeCategories.length === 0 ? (
                      <button
                        type="button"
                        role="option"
                        aria-selected={categorySelection === ''}
                        onClick={() => {
                          setCategorySelection('');
                          setOpenDropdown(null);
                        }}
                        className="w-full px-2.5 py-2 rounded-xl flex items-center gap-2 text-left bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC] text-xs font-semibold cursor-pointer"
                      >
                        <Tag className="w-3.5 h-3.5 shrink-0" />
                        <span>Pemasukan Umum</span>
                      </button>
                    ) : (
                      incomeCategories.map((c) => {
                        const isSelected = categorySelection === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setCategorySelection(c.id);
                              setOpenDropdown(null);
                              setOtherPanelMode(null);
                            }}
                            className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                                : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <span className="w-6 h-6 rounded-lg bg-[#F4F1EA] dark:bg-[#272A25] text-[#102A43] dark:text-[#86EFAC] flex items-center justify-center shrink-0">
                                <Tag className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-xs font-semibold truncate">{c.name}</span>
                            </span>
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#86EFAC] shrink-0" />
                            )}
                          </button>
                        );
                      })
                    )}
                  </>
                )}

                {(onCreateCategory || onRequestCreateWallet) && (
                  <div className="pt-1 mt-1 border-t border-[#EFECE4] dark:border-[#2C2F2B]">
                    <button
                      type="button"
                      data-testid="tx-category-option-lainnya"
                      onClick={() => {
                        setOpenDropdown(null);
                        setQuickCatError(null);
                        if (!isPro) {
                          onOpenUpgrade?.('custom_category');
                          return;
                        }
                        setOtherPanelMode('choose');
                      }}
                      className="w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left bg-[#FAF6EE] dark:bg-[#262318] hover:bg-[#F3ECD9] dark:hover:bg-[#312C1D] text-[#8C6D1F] dark:text-[#E2BC59] transition-colors cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0 flex-1">
                        <span className="w-6 h-6 rounded-lg bg-[#102A43] text-white flex items-center justify-center shrink-0">
                          {isPro ? (
                            <PlusCircle className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                        </span>
                        <span className="min-w-0 flex-1 block">
                          <span className="block text-xs font-extrabold leading-tight">
                            Lainnya
                          </span>
                          <span className="block text-[10px] text-[#7A7468] dark:text-[#A39E93] leading-tight mt-0.5">
                            {isPro ? 'Buat kategori / wallet baru' : 'Khusus CENDANA Pro'}
                          </span>
                        </span>
                      </span>
                      {!isPro && <ProFeatureBadge locked label="PRO" />}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {selectedSavingsGoal && (() => {
            const goalProg = computeSavingsGoalProgress(selectedSavingsGoal, today);
            return (
              <div
                data-testid="tx-savings-goal-preview"
                className="rounded-2xl bg-[#EEF4F0] dark:bg-[#1B2A20] border border-[#CFE0D5] dark:border-[#2C4735] p-3 space-y-2"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#1D3B28] dark:text-[#9FD6B0] truncate">
                    Alokasi Virtual · {selectedSavingsGoal.title}
                  </span>
                  <span className="font-extrabold font-num tabular-nums text-[#2E6A40] dark:text-[#7BC48B] shrink-0">
                    {goalProg.percent}%
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-white/80 dark:bg-black/25 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#2E6A40] dark:bg-[#7BC48B] transition-all"
                    style={{ width: `${goalProg.percent}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#2A4C37] dark:text-[#B3E0C0]">
                  <span className="font-num tabular-nums">
                    {goalProg.isCompleted
                      ? `Target tercapai (${formatRupiah(selectedSavingsGoal.currentAmount)})`
                      : `Kurang ${formatRupiah(goalProg.remaining)} lagi`}
                  </span>
                  {!goalProg.isCompleted && goalProg.remaining > 0 && (
                    <button
                      type="button"
                      onClick={() => setAmountInput(String(goalProg.remaining))}
                      className="px-2 py-0.5 rounded-lg bg-[#2E6A40] text-white text-[10px] font-bold cursor-pointer hover:brightness-110"
                    >
                      Penuhi Sisa ({formatRupiah(goalProg.remaining)})
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-[#2A4C37]/85 dark:text-[#9FD6B0]/85 leading-snug">
                  Saldo total wallet tidak berkurang (dicatat di Allocated Savings Ledger).
                </p>
              </div>
            );
          })()}

          {/* Inline Panel "Lainnya": Buat Kategori / Wallet baru */}
          {otherPanelMode && (
            <div
              data-testid="tx-lainnya-panel"
              className="rounded-2xl border border-[#D4DFD6] dark:border-[#2F4735] bg-[#F4F8F5] dark:bg-[#19231B] p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1F3B25] dark:text-[#86EFAC]">
                  {otherPanelMode === 'category'
                    ? `Buat Kategori ${type === 'income' ? 'Pemasukan' : 'Pengeluaran'} Baru`
                    : 'Lainnya · Buat Kategori / Wallet Baru'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setOtherPanelMode(null);
                    setQuickCatError(null);
                  }}
                  aria-label="Tutup panel lainnya"
                  className="w-6 h-6 rounded-lg bg-white/80 dark:bg-[#233227] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {otherPanelMode === 'choose' ? (
                <div className="grid grid-cols-2 gap-2">
                  {onCreateCategory && (
                    <button
                      type="button"
                      data-testid="tx-lainnya-buat-kategori"
                      onClick={() => {
                        setQuickCatError(null);
                        setOtherPanelMode('category');
                      }}
                      className="px-2.5 py-2 rounded-xl bg-white dark:bg-[#222C24] border border-[#DCE6DE] dark:border-[#324536] hover:border-[#102A43] text-left flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <span className="w-6 h-6 rounded-lg bg-[#EAF2EC] dark:bg-[#1E3324] text-[#102A43] dark:text-[#86EFAC] flex items-center justify-center shrink-0">
                        <FolderPlus className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
                        Kategori Baru
                      </span>
                    </button>
                  )}
                  {onRequestCreateWallet && (
                    <button
                      type="button"
                      data-testid="tx-lainnya-buat-wallet"
                      onClick={() => {
                        setOtherPanelMode(null);
                        onRequestCreateWallet();
                      }}
                      className="px-2.5 py-2 rounded-xl bg-white dark:bg-[#222C24] border border-[#DCE6DE] dark:border-[#324536] hover:border-[#102A43] text-left flex items-center gap-2 cursor-pointer transition-colors"
                    >
                      <span className="w-6 h-6 rounded-lg bg-[#FAF2DC] dark:bg-[#2E2614] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center shrink-0">
                        <WalletIcon className="w-3.5 h-3.5" />
                      </span>
                      <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
                        Wallet Baru
                      </span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    maxLength={60}
                    value={newCatName}
                    onChange={(e) => {
                      setNewCatName(e.target.value);
                      if (quickCatError) setQuickCatError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void handleQuickCreateCategory();
                      }
                    }}
                    placeholder="Nama kategori baru (misal: Kopi, Skincare)"
                    className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#222521] border border-[#DCE6DE] dark:border-[#324536] text-xs text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/30"
                  />
                  {type === 'expense' && (
                    <input
                      type="text"
                      inputMode="numeric"
                      value={newCatBudget}
                      onChange={(e) => setNewCatBudget(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          void handleQuickCreateCategory();
                        }
                      }}
                      placeholder="Batas budget bulanan Rp (opsional)"
                      className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#222521] border border-[#DCE6DE] dark:border-[#324536] text-xs font-num text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/30"
                    />
                  )}
                  {quickCatError && (
                    <p className="text-[11px] font-semibold text-[#9A3A31] dark:text-[#F5B0A8]">
                      {quickCatError}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={creatingCategory}
                      onClick={() => setOtherPanelMode('choose')}
                      className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#252823] text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
                    >
                      Kembali
                    </button>
                    <button
                      type="button"
                      disabled={creatingCategory}
                      onClick={() => void handleQuickCreateCategory()}
                      className="px-3.5 py-1.5 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
                    >
                      {creatingCategory ? 'Menyimpan...' : 'Simpan Kategori'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Row 2 (2-Col Symmetrical): Tanggal Transaksi & Nominal (Rp) */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Tanggal Transaksi */}
            <div className="space-y-1 relative" ref={calendarDropdownRef}>
              <span className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                Tanggal Transaksi
              </span>
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) => (prev === 'calendar' ? null : 'calendar'))
                }
                className="w-full h-10 px-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-between gap-1.5 cursor-pointer hover:border-[#102A43] transition-colors"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <span className="w-6 h-6 rounded-lg bg-[#102A43] dark:bg-[#1E3825] text-[#E8C563] flex items-center justify-center shrink-0">
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                      />
                    </svg>
                  </span>
                  <span className="text-xs font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                    {String(safeDay).padStart(2, '0')}{' '}
                    {MONTHS_SELECT_ID.find((m) => m.value === month)?.label
                      .split('·')[1]
                      ?.trim()
                      .slice(0, 3) || 'Des'}{' '}
                    {year}
                  </span>
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#6B665B] shrink-0 transition-transform ${
                    openDropdown === 'calendar' ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {openDropdown === 'calendar' && (
                <div className="absolute top-full left-0 mt-1 z-50 w-[285px] max-w-[calc(100vw-2rem)] bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#343832] rounded-2xl p-3 shadow-2xl space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          const now = new Date();
                          setDay(now.getDate());
                          setMonth(now.getMonth() + 1);
                          setYear(now.getFullYear());
                          setOpenDropdown(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#102A43] text-white text-[11px] font-extrabold cursor-pointer"
                      >
                        Hari Ini
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const yest = new Date(Date.now() - 86400_000);
                          setDay(yest.getDate());
                          setMonth(yest.getMonth() + 1);
                          setYear(yest.getFullYear());
                          setOpenDropdown(null);
                        }}
                        className="px-2.5 py-1 rounded-lg bg-[#FAF8F4] dark:bg-[#252823] border border-[#E4DFD3] dark:border-[#343832] text-[11px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
                      >
                        Kemarin
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setOpenDropdown(null)}
                      className="w-6 h-6 rounded-full bg-[#FAF8F4] dark:bg-[#252823] flex items-center justify-center text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (month === 1) {
                          setMonth(12);
                          setYear((y) => y - 1);
                        } else {
                          setMonth((m) => m - 1);
                        }
                      }}
                      className="w-7 h-7 rounded-lg bg-[#FAF8F4] dark:bg-[#252823] border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-center text-xs font-bold cursor-pointer"
                    >
                      &lt;
                    </button>
                    <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                      {MONTHS_SELECT_ID.find((m) => m.value === month)?.label
                        .split('·')[1]
                        ?.trim() || 'Desember'}{' '}
                      {year}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (month === 12) {
                          setMonth(1);
                          setYear((y) => y + 1);
                        } else {
                          setMonth((m) => m + 1);
                        }
                      }}
                      className="w-7 h-7 rounded-lg bg-[#FAF8F4] dark:bg-[#252823] border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-center text-xs font-bold cursor-pointer"
                    >
                      &gt;
                    </button>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-[#8C867A]">
                    <span>Min</span>
                    <span>Sen</span>
                    <span>Sel</span>
                    <span>Rab</span>
                    <span>Kam</span>
                    <span>Jum</span>
                    <span>Sab</span>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold">
                    {(() => {
                      const firstDayIndex = new Date(year, month - 1, 1).getDay();
                      const daysInMonth = getDaysInMonth(year, month);
                      const cells = [];
                      for (let i = 0; i < firstDayIndex; i++) {
                        cells.push(<div key={`empty-${i}`} />);
                      }
                      for (let d = 1; d <= daysInMonth; d++) {
                        const isSelected = d === safeDay;
                        cells.push(
                          <button
                            key={d}
                            type="button"
                            onClick={() => {
                              setDay(d);
                              setOpenDropdown(null);
                            }}
                            className={`h-7 rounded-lg flex items-center justify-center font-num transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white font-extrabold'
                                : 'hover:bg-[#FAF8F4] dark:hover:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB]'
                            }`}
                          >
                            {d}
                          </button>
                        );
                      }
                      return cells;
                    })()}
                  </div>
                </div>
              )}
            </div>

            {/* Nominal (Rp) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-1">
                <label
                  htmlFor="tx-amount"
                  className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Nominal (Rp)
                </label>
                {parsedAmount > 0 && (
                  <span className="text-[10px] font-bold font-num text-[#8C6D1F] dark:text-[#D4A938] truncate">
                    {formatRupiah(parsedAmount)}
                  </span>
                )}
              </div>
              <input
                id="tx-amount"
                type="text"
                inputMode="numeric"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value.replace(/[^\d]/g, ''))}
                placeholder="Contoh: 150000"
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:font-normal placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
              />
              {selectedSavingsGoal && (
                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                  {[
                    { label: '+50rb', val: 50_000 },
                    { label: '+100rb', val: 100_000 },
                    { label: '+500rb', val: 500_000 },
                  ].map((chip) => (
                    <button
                      key={chip.label}
                      type="button"
                      onClick={() => setAmountInput(String(parsedAmount + chip.val))}
                      className="px-2 py-0.5 rounded-lg bg-[#EAF2EC] dark:bg-[#1F3525] text-[10px] font-bold font-num text-[#1F3B25] dark:text-[#86EFAC] cursor-pointer"
                    >
                      {chip.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Row 3+: Sumber Dana & Merchant / Contextual Fields, with Catatan always at bottom */}
          {isDirectTransfer ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {renderWalletDropdown('bg-[#FAF8F4] dark:bg-[#222521]')}

                {/* Bank / E-Wallet Tujuan */}
                <div className="space-y-1 relative" ref={destBankDropdownRef}>
                  <label
                    htmlFor="tx-dest-bank"
                    className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Bank / E-Wallet Tujuan
                  </label>
                  <button
                    id="tx-dest-bank"
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={openDropdown === 'destBank'}
                    onClick={() =>
                      setOpenDropdown((prev) => (prev === 'destBank' ? null : 'destBank'))
                    }
                    className={`w-full h-10 px-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border text-left flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                      openDropdown === 'destBank'
                        ? 'border-[#102A43] dark:border-[#C8AD7F] ring-2 ring-[#102A43]/20'
                        : 'border-[#E4DFD3] dark:border-[#343832]'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0 flex-1">
                      <BankLogoBadge bankType={destBank} size="xs" />
                      <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                        {destBank}
                      </span>
                    </span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6B665B] shrink-0 transition-transform ${
                        openDropdown === 'destBank' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openDropdown === 'destBank' && (
                    <div
                      role="listbox"
                      aria-label="Pilih Bank atau E-Wallet Tujuan"
                      className="absolute right-0 top-full mt-1 z-40 w-[235px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#343832] shadow-xl max-h-56 overflow-y-auto p-1.5 space-y-0.5"
                    >
                      {DESTINATION_BANKS.map((bankName) => {
                        const isSelected = bankName === destBank;
                        return (
                          <button
                            key={bankName}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setDestBank(bankName);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                                : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <BankLogoBadge bankType={bankName} size="xs" />
                              <span className="truncate">{bankName}</span>
                            </span>
                            {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Nama Penerima */}
                <div className="space-y-1">
                  <label
                    htmlFor="tx-recipient"
                    className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Nama Penerima
                  </label>
                  <input
                    id="tx-recipient"
                    type="text"
                    maxLength={100}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder="Contoh: Budi / Merchant"
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                  />
                </div>

                {/* Fee Admin */}
                <div className="space-y-1 relative" ref={feeDropdownRef}>
                  <div className="flex items-center justify-between gap-1">
                    <label
                      htmlFor="tx-fee"
                      className="text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                    >
                      Fee Admin
                    </label>
                    <label className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1F1D18] dark:text-[#E6E2D8] cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeFee}
                        onChange={(e) => setIncludeFee(e.target.checked)}
                        className="w-3 h-3 rounded accent-[#102A43] dark:accent-[#C8AD7F] cursor-pointer"
                      />
                      <span>Include Fee</span>
                    </label>
                  </div>
                  <button
                    id="tx-fee"
                    type="button"
                    disabled={!includeFee}
                    aria-haspopup="listbox"
                    aria-expanded={openDropdown === 'fee'}
                    onClick={() =>
                      setOpenDropdown((prev) => (prev === 'fee' ? null : 'fee'))
                    }
                    className="w-full h-10 px-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-left flex items-center justify-between gap-1.5 text-xs font-semibold font-num text-[#1F1D18] dark:text-[#F3F1EB] disabled:opacity-45 cursor-pointer"
                  >
                    <span className="truncate">{activeFeePreset.shortLabel}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-[#6B665B] shrink-0 transition-transform ${
                        openDropdown === 'fee' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {openDropdown === 'fee' && includeFee && (
                    <div
                      role="listbox"
                      aria-label="Pilih Biaya Admin"
                      className="absolute right-0 top-full mt-1 z-40 w-[235px] max-w-[calc(100vw-2rem)] rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#343832] shadow-xl p-1.5 space-y-0.5"
                    >
                      {FEE_PRESETS.map((preset) => {
                        const isSelected = preset.value === feeAmount;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setFeeAmount(preset.value);
                              setOpenDropdown(null);
                            }}
                            className={`w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 text-left text-xs font-semibold font-num transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#EAF2EC] dark:bg-[#1F3525] text-[#1F3B25] dark:text-[#86EFAC]'
                                : 'hover:bg-[#F4F1EA] dark:hover:bg-[#272A25] text-[#1F1D18] dark:text-[#F3F1EB]'
                            }`}
                          >
                            <span className="truncate">{preset.shortLabel}</span>
                            {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Catatan (Bottom-most) */}
              <div className="space-y-1">
                <label
                  htmlFor="tx-note"
                  className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Catatan (Opsional)
                </label>
                <input
                  id="tx-note"
                  type="text"
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Transfer supplier / titip..."
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                />
              </div>
            </>
          ) : type === 'income' ? (
            <>
              <div className="grid grid-cols-2 gap-2.5">
                {renderWalletDropdown('bg-[#FAF8F4] dark:bg-[#222521]')}

                <div className="space-y-1">
                  <label
                    htmlFor="tx-place"
                    className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                  >
                    Merchant / Asal (Opsional)
                  </label>
                  <input
                    id="tx-place"
                    type="text"
                    maxLength={100}
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    placeholder="Contoh: Transfer Payroll"
                    className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="tx-person"
                  className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Sumber / Pihak (Opsional)
                </label>
                <input
                  id="tx-person"
                  type="text"
                  maxLength={100}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="Contoh: Kantor, Pembeli"
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                />
              </div>

              {/* Catatan (Bottom-most) */}
              <div className="space-y-1">
                <label
                  htmlFor="tx-note"
                  className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Catatan (Opsional)
                </label>
                <input
                  id="tx-note"
                  type="text"
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Gaji bulanan, bonus, atau hasil jual barang..."
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                />
              </div>
            </>
          ) : (
            <>
              {/* Row 3 (2-Col Symmetrical): Sumber Dana & Merchant */}
              <div className={selectedSavingsGoal || isOrphanGoalSelection ? '' : 'grid grid-cols-2 gap-2.5'}>
                {renderWalletDropdown('bg-[#FAF8F4] dark:bg-[#222521]')}

                {!selectedSavingsGoal && !isOrphanGoalSelection && (
                  <div className="space-y-1">
                    <label
                      htmlFor="tx-place"
                      className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                    >
                      Merchant (Opsional)
                    </label>
                    <input
                      id="tx-place"
                      type="text"
                      maxLength={100}
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      placeholder="SPBU, Kopi, Toko"
                      className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                    />
                  </div>
                )}
              </div>

              {(selectedSavingsGoal || isOrphanGoalSelection) && (
                <div className="rounded-xl bg-[#EEF4F0] dark:bg-[#1E2E23] border border-[#CFE0D5] dark:border-[#2C4735] px-3 py-2 text-[11px] text-[#1D3B28] dark:text-[#9FD6B0] leading-snug">
                  <strong>Alokasi Virtual NabungYuk!!</strong> — Dana tetap berada di wallet sumber tanpa mengurangi total aset atau masuk ke pengeluaran konsumtif.
                </div>
              )}

              {!isCashWallet && (
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                    Tujuan Transaksi
                  </span>
                  <div
                    data-testid="tujuan-transaksi-group"
                    className="grid grid-cols-3 gap-1.5 sm:gap-2"
                  >
                    {(
                      [
                        { id: 'qris', label: 'QRIS' },
                        { id: 'virtual_account', label: 'Virtual Account' },
                        { id: 'transfer_bank', label: 'Transfer Bank' },
                      ] as const
                    ).map((opt) => {
                      const active = needOrWant === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setNeedOrWant(active ? 'none' : opt.id)}
                          aria-pressed={active}
                          className={`h-10 py-1.5 px-1.5 rounded-xl flex items-center justify-center text-center text-[11px] font-bold leading-tight transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#102A43] dark:bg-[#C8AD7F] border border-transparent text-white shadow-xs'
                              : 'bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-[#5E594F] dark:text-[#B5B0A4] hover:border-[#C8AD7F]/60'
                          }`}
                        >
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Bottom-most Row: Catatan */}
              <div className="space-y-1">
                <label
                  htmlFor="tx-note"
                  className="block text-[11px] font-semibold text-[#5E594F] dark:text-[#C8C3B8]"
                >
                  Catatan (Opsional)
                </label>
                <input
                  id="tx-note"
                  type="text"
                  maxLength={500}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Beli susu, makan siang..."
                  className="w-full h-10 px-3 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-xs sm:text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[11px] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/25"
                />
              </div>
            </>
          )}

          {/* Edit-only secondary actions (Hapus & Salin) */}
          {editingTx && (
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              {onDelete && (
                <button
                  type="button"
                  onClick={async () => {
                    setError(null);
                    try {
                      await onDelete(editingTx);
                      onClose();
                    } catch (err) {
                      setError(
                        err instanceof Error ? err.message : 'Gagal menghapus transaksi.'
                      );
                    }
                  }}
                  className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              )}
              {onDuplicate && (
                <button
                  type="button"
                  onClick={async () => {
                    if (parsedAmount > 0) {
                      setError(null);
                      try {
                        await onDuplicate(buildPayload());
                        onClose();
                      } catch (err) {
                        setError(
                          err instanceof Error ? err.message : 'Gagal menyalin transaksi.'
                        );
                      }
                    }
                  }}
                  className="h-9 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#F2EDF5] dark:bg-[#2E2635] text-[#7F6192] dark:text-[#CEB6DF] text-xs font-semibold cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Salin</span>
                </button>
              )}
            </div>
          )}

          {isDirectTransfer && (
            <p className="text-[11px] text-[#6B665B] dark:text-[#9D988C] leading-snug">
              {effectiveFee > 0 ? (
                <>
                  Otomatis mencatat nominal +{' '}
                  <strong className="font-num text-[#B6483C] dark:text-[#F08A7E]">
                    {formatRupiah(effectiveFee)}
                  </strong>{' '}
                  ({activeFeePreset.desc})
                </>
              ) : (
                <>
                  Transfer Direct ke{' '}
                  <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">{destBank}</strong> (tanpa
                  fee admin)
                </>
              )}
            </p>
          )}

          {/* Symmetrical Footer Buttons */}
          <div className="pt-2 border-t border-[#EFECE4] dark:border-[#282B27] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#1F1D18] dark:text-[#E6E2D8] text-xs sm:text-sm font-semibold cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-10 rounded-xl bg-[#C8AD7F] hover:bg-[#B28922] text-white text-xs sm:text-sm font-bold shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Menyimpan...' : 'Simpan Transaksi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
