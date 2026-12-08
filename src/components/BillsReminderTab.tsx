import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Mail,
  MessageCircle,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import type {
  BillCategory,
  PaywallFeatureKey,
  RecurringBill,
  Wallet,
} from '../types/kasbon';
import {
  computeBillCycleStatus,
  formatMonthYearID,
  formatRupiah,
  formatWalletLabel,
  getPeriodKey,
  getWalletCategoryGroup,
  getWalletGroupLabel,
} from '../utils/finance';
import { FREE_PLAN_LIMITS } from '../utils/subscription';
import { BankLogoBadge } from './BankLogoBadge';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { ProFeatureBadge, QuotaMeterBar } from './PlanBadge';

export interface BillFormPayload {
  title: string;
  category: BillCategory;
  paymentMethod: string;
  dueDay: number;
  amount: number;
  adminFee: number;
  walletId: string;
  reminderDaysBefore: number;
  isActive: boolean;
  note: string;
}

interface BillsReminderTabProps {
  bills: RecurringBill[];
  wallets: Wallet[];
  todayIso: string;
  selectedYear: number;
  selectedMonth: number;
  masked: boolean;
  isPro?: boolean;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
  onBack: () => void;
  onChangeMonth: (delta: number) => void;
  onAddBill: (payload: BillFormPayload) => Promise<void>;
  onUpdateBill: (billId: string, payload: BillFormPayload) => Promise<void>;
  onDeleteBill: (bill: RecurringBill) => Promise<void>;
  onPayBill: (
    bill: RecurringBill,
    periodKey: string,
    payDate: string,
    walletId: string
  ) => Promise<void>;
  onUnmarkBillPaid: (bill: RecurringBill, periodKey: string) => Promise<void>;
}



const BILL_CATEGORIES: BillCategory[] = [
  'Tagihan Rutin',
  'Cicilan',
  'Utilitas & Rumah',
  'Langganan',
];

const PAYMENT_METHOD_PRESETS = [
  'Virtual Account',
  'Transfer Bank',
  'Bank BCA',
  'Bank BSI',
  'Bank Mandiri',
  'Auto Debit',
  'QRIS',
];

export const BillsReminderTab: React.FC<BillsReminderTabProps> = ({
  bills,
  wallets,
  todayIso,
  selectedYear,
  selectedMonth,
  masked,
  isPro = false,
  onOpenUpgrade,
  onBack,
  onChangeMonth,
  onAddBill,
  onUpdateBill,
  onDeleteBill,
  onPayBill,
  onUnmarkBillPaid,
}) => {
  const [sortBy, setSortBy] = useState<
    'largest_amount' | 'smallest_amount' | 'due_date' | 'title'
  >('largest_amount');
  const [sortDropdownOpen, setSortDropdownOpen] = useState(false);

  // Add / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<RecurringBill | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<BillCategory>('Tagihan Rutin');
  const [paymentMethod, setPaymentMethod] = useState('Virtual Account');
  const [dueDay, setDueDay] = useState('20');
  const [amount, setAmount] = useState('');
  const [adminFee, setAdminFee] = useState('0');
  const [walletId, setWalletId] = useState('');
  const [reminderDaysBefore, setReminderDaysBefore] = useState('3');
  const [note, setNote] = useState('');
  const [savingForm, setSavingForm] = useState(false);

  // Pay confirmation modal state
  const [payingBill, setPayingBill] = useState<RecurringBill | null>(null);
  const [payWalletId, setPayWalletId] = useState('');
  const [payDate, setPayDate] = useState(todayIso);
  const [processingPay, setProcessingPay] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  // Delete confirmation modal state
  const [deletingBill, setDeletingBill] = useState<RecurringBill | null>(null);
  const [processingDelete, setProcessingDelete] = useState(false);

  // Pro WhatsApp / Email reminder modal state
  const [remindingItem, setRemindingItem] = useState<{
    bill: RecurringBill;
    formattedDueDate: string;
    totalPayable: number;
  } | null>(null);

  const activeBillsCount = useMemo(
    () => bills.filter((b) => b.isActive !== false).length,
    [bills]
  );
  const isBillsLimitReached = !isPro && activeBillsCount >= FREE_PLAN_LIMITS.maxActiveBills;

  const periodKey = getPeriodKey(selectedYear, selectedMonth);
  const periodLabel = formatMonthYearID(selectedYear, selectedMonth);

  const evaluatedBills = useMemo(() => {
    return bills
      .map((bill) => ({
        bill,
        eval: computeBillCycleStatus(bill, selectedYear, selectedMonth, todayIso),
      }))
      .sort((a, b) => {
        if (sortBy === 'largest_amount') {
          const diff = b.eval.totalPayable - a.eval.totalPayable;
          if (diff !== 0) return diff;
        } else if (sortBy === 'smallest_amount') {
          const diff = a.eval.totalPayable - b.eval.totalPayable;
          if (diff !== 0) return diff;
        } else if (sortBy === 'due_date') {
          const diff = a.bill.dueDay - b.bill.dueDay;
          if (diff !== 0) return diff;
        } else if (sortBy === 'title') {
          const diff = a.bill.title.localeCompare(b.bill.title, 'id');
          if (diff !== 0) return diff;
        }
        return (
          b.eval.totalPayable - a.eval.totalPayable ||
          a.bill.dueDay - b.bill.dueDay ||
          a.bill.title.localeCompare(b.bill.title, 'id')
        );
      });
  }, [bills, selectedYear, selectedMonth, todayIso, sortBy]);

  const urgentBills = useMemo(
    () =>
      evaluatedBills.filter(
        (item) => item.eval.status === 'overdue' || item.eval.status === 'due_today'
      ),
    [evaluatedBills]
  );

  const unpaidBills = useMemo(
    () => evaluatedBills.filter((item) => !item.eval.isPaid),
    [evaluatedBills]
  );

  const paidBills = useMemo(
    () => evaluatedBills.filter((item) => item.eval.isPaid),
    [evaluatedBills]
  );

  const summary = useMemo(() => {
    const totalAll = evaluatedBills.reduce((s, x) => s + x.eval.totalPayable, 0);
    const totalPaid = paidBills.reduce((s, x) => s + x.eval.totalPayable, 0);
    const totalUnpaid = unpaidBills.reduce((s, x) => s + x.eval.totalPayable, 0);
    const totalUrgent = urgentBills.reduce((s, x) => s + x.eval.totalPayable, 0);
    return { totalAll, totalPaid, totalUnpaid, totalUrgent };
  }, [evaluatedBills, paidBills, unpaidBills, urgentBills]);

  const filteredBills = evaluatedBills;

  const openAddModal = () => {
    if (isBillsLimitReached) {
      onOpenUpgrade?.('bills_limit');
      return;
    }
    setEditingBill(null);
    setTitle('');
    setCategory('Tagihan Rutin');
    setPaymentMethod('Virtual Account');
    setDueDay('20');
    setAmount('');
    setAdminFee('0');
    setWalletId(wallets[0]?.id ?? '');
    setReminderDaysBefore('3');
    setNote('');
    setFormOpen(true);
  };

  const handleTriggerBillReminder = (item: (typeof evaluatedBills)[number]) => {
    if (!isPro) {
      onOpenUpgrade?.('bills_reminder');
      return;
    }
    setRemindingItem({
      bill: item.bill,
      formattedDueDate: item.eval.formattedDueDate,
      totalPayable: item.eval.totalPayable,
    });
  };

  const openEditModal = (bill: RecurringBill) => {
    setEditingBill(bill);
    setTitle(bill.title);
    setCategory(bill.category);
    setPaymentMethod(bill.paymentMethod);
    setDueDay(String(bill.dueDay));
    setAmount(String(bill.amount));
    setAdminFee(String(bill.adminFee || 0));
    setWalletId(bill.walletId || wallets[0]?.id || '');
    setReminderDaysBefore(String(bill.reminderDaysBefore ?? 3));
    setNote(bill.note || '');
    setFormOpen(true);
  };

  const openPayModal = (bill: RecurringBill) => {
    setPayingBill(bill);
    const preferredWallet = wallets.find((w) => w.id === bill.walletId) ?? wallets[0];
    setPayWalletId(preferredWallet?.id ?? '');
    setPayDate(todayIso);
    setPayError(null);
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const numericAmount = Math.max(0, Number(amount.replace(/[^\d]/g, '')) || 0);
    const numericFee = Math.max(0, Number(adminFee.replace(/[^\d]/g, '')) || 0);
    const numericDueDay = Math.max(1, Math.min(31, Number(dueDay) || 1));
    const numericLead = Math.max(0, Math.min(30, Number(reminderDaysBefore) || 0));

    if (!cleanTitle || numericAmount <= 0) return;

    const payload: BillFormPayload = {
      title: cleanTitle,
      category,
      paymentMethod: paymentMethod.trim() || 'Transfer Bank',
      dueDay: numericDueDay,
      amount: numericAmount,
      adminFee: numericFee,
      walletId: walletId || wallets[0]?.id || '',
      reminderDaysBefore: numericLead,
      isActive: true,
      note: note.trim(),
    };

    setSavingForm(true);
    try {
      if (editingBill) {
        await onUpdateBill(editingBill.id, payload);
      } else {
        await onAddBill(payload);
      }
      setFormOpen(false);
    } finally {
      setSavingForm(false);
    }
  };

  const handleConfirmPay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingBill) return;
    setPayError(null);
    const selectedWallet = wallets.find((w) => w.id === payWalletId) ?? wallets[0];
    const totalNeeded = Math.max(1, Math.round(payingBill.amount)) + Math.max(0, Math.round(payingBill.adminFee || 0));
    if (selectedWallet && selectedWallet.balance < totalNeeded) {
      setPayError(
        `Saldo wallet "${selectedWallet.name}" (${formatRupiah(selectedWallet.balance)}) tidak mencukupi untuk tagihan ${formatRupiah(totalNeeded)}. Saldo tidak boleh minus.`
      );
      return;
    }
    setProcessingPay(true);
    try {
      await onPayBill(payingBill, periodKey, payDate, payWalletId);
      setPayingBill(null);
    } catch (err) {
      setPayError(err instanceof Error ? err.message : 'Gagal memproses pembayaran tagihan.');
    } finally {
      setProcessingPay(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingBill) return;
    setProcessingDelete(true);
    try {
      await onDeleteBill(deletingBill);
      setDeletingBill(null);
    } finally {
      setProcessingDelete(false);
    }
  };

  const renderStatusPill = (item: (typeof evaluatedBills)[number]) => {
    const { status, daysDiff } = item.eval;
    if (status === 'paid') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EBF3EC] dark:bg-[#1B3320] text-[#2E6A40] dark:text-[#7BC48B] border border-[#CBE2CF] dark:border-[#2C5234] whitespace-nowrap">
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>Lunas</span>
        </span>
      );
    }
    if (status === 'overdue') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#F8E7E5] dark:bg-[#3A1E1C] text-[#9A3A31] dark:text-[#F59B92] border border-[#EAC6C2] dark:border-[#5C2E2B] whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span>Terlambat {Math.abs(daysDiff)} hari</span>
        </span>
      );
    }
    if (status === 'due_today') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#FAF1D7] dark:bg-[#382C14] text-[#8C6414] dark:text-[#F0CA6C] border border-[#EAD59B] dark:border-[#5C481E] whitespace-nowrap">
          <AlertTriangle className="w-3 h-3 shrink-0" />
          <span>Jatuh tempo hari ini</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#EEF3F5] dark:bg-[#1D282D] text-[#456771] dark:text-[#9BC2CE] border border-[#D4E1E6] dark:border-[#2F424A] whitespace-nowrap">
        <Clock className="w-3 h-3 shrink-0" />
        <span>Terjadwal ({daysDiff} hari lagi)</span>
      </span>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeatureHeroHeader
        onBack={onBack}
        topRightActions={
          <button
            type="button"
            onClick={openAddModal}
            data-testid="add-bill-btn"
            className="h-9 px-3.5 rounded-2xl bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#2457A7]/60 text-[#081B2C] dark:text-[#E8EDF5] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tambah Tagihan</span>
            {isBillsLimitReached && <ProFeatureBadge locked label="PRO" />}
          </button>
        }
        eyebrow="KEWAJIBAN & JADWAL RUTIN"
        title="Pengingat Tagihan"
        subtitle={`Tagihan bulanan tetap periode ${periodLabel}`}
        badgeText={
          urgentBills.length > 0
            ? `${urgentBills.length} Segera`
            : `${paidBills.length}/${bills.length} Lunas`
        }
        badgeTone={urgentBills.length > 0 ? 'warning' : 'positive'}
        stats={[
          {
            label: `Total Tagihan (${periodKey})`,
            value: formatRupiah(summary.totalAll, masked),
          },
          {
            label: 'Sudah Dibayar',
            value: formatRupiah(summary.totalPaid, masked),
            valueTone: 'positive',
          },
          {
            label: 'Belum Dibayar',
            value: formatRupiah(summary.totalUnpaid, masked),
            valueTone: 'negative',
          },
        ]}
      />

      {/* Starter Plan Quota Usage Meter */}
      {!isPro && (
        <QuotaMeterBar
          label="Paket Starter"
          used={activeBillsCount}
          limit={FREE_PLAN_LIMITS.maxActiveBills}
          unitLabel="Catatan Tagihan / Kasbon"
          onUpgrade={() => onOpenUpgrade?.('bills_limit')}
        />
      )}

      {/* Period Selector */}
      <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onChangeMonth(-1)}
          aria-label="Bulan sebelumnya"
          className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div className="text-center min-w-0">
          <p className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">{periodLabel}</p>
          <p className="text-[11px] font-medium text-[#8C6D1F] dark:text-[#E2BC59] font-num">
            Periode {periodKey}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChangeMonth(1)}
          aria-label="Bulan berikutnya"
          className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Urgent / Unpaid Alert Banner (inspired by user reference screenshot) */}
      {(urgentBills.length > 0 || unpaidBills.length > 0) && (
        <section
          aria-label="Peringatan Tagihan"
          data-testid="bills-alert-banner"
          className={`rounded-2xl p-4 border space-y-1.5 ${
            urgentBills.length > 0
              ? 'bg-[#FFF6E5] dark:bg-[#2B2012] border-[#E7B75F] dark:border-[#8C5E1F]'
              : 'bg-[#F8F5EC] dark:bg-[#232018] border-[#E2D6B4] dark:border-[#493E22]'
          }`}
        >
          <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-[#9A5B0A] dark:text-[#F3C15F]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {urgentBills.length > 0
                ? `Perhatian: ${urgentBills.length} Tagihan Perlu Segera Dibayar (Periode ${periodKey})`
                : `Pengingat: ${unpaidBills.length} Tagihan Terjadwal Belum Dibayar (Periode ${periodKey})`}
            </span>
          </div>
          <p className="text-xs text-[#7D4F12] dark:text-[#E5BD72] leading-relaxed">
            {(urgentBills.length > 0 ? urgentBills : unpaidBills)
              .map((x) => x.bill.title)
              .join(' · ')}{' '}
            — Total estimasi belum dibayar:{' '}
            <strong className="font-num whitespace-nowrap">
              {formatRupiah(summary.totalUnpaid, masked)}
            </strong>
          </p>
        </section>
      )}

      {/* Sort Filter Dropdown Pill (compact size matching user request) */}
      <div className="relative inline-block">
        <button
          type="button"
          onClick={() => setSortDropdownOpen(!sortDropdownOpen)}
          className="h-9 px-3 rounded-xl bg-[#1F1D18] dark:bg-[#282B26] hover:bg-[#2A2720] dark:hover:bg-[#323630] text-white text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs transition-transform active:scale-95"
        >
          <Calendar className="w-3.5 h-3.5 text-[#E2BC59]" />
          <span>
            Urutkan:{' '}
            {sortBy === 'largest_amount'
              ? 'Cicilan Terbesar'
              : sortBy === 'smallest_amount'
                ? 'Cicilan Terkecil'
                : sortBy === 'due_date'
                  ? 'Tanggal Jatuh Tempo'
                  : 'Nama Tagihan (A–Z)'}
          </span>
          <ChevronDown
            className={`w-3 h-3 transition-transform ${sortDropdownOpen ? 'rotate-180' : ''}`}
          />
        </button>

        {sortDropdownOpen && (
          <div className="absolute left-0 mt-2 z-30 w-52 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-2xl shadow-xl overflow-hidden py-1.5 animate-fadeIn">
            {(
              [
                { id: 'largest_amount', label: 'Cicilan Terbesar' },
                { id: 'smallest_amount', label: 'Cicilan Terkecil' },
                { id: 'due_date', label: 'Tanggal Jatuh Tempo' },
                { id: 'title', label: 'Nama Tagihan (A–Z)' },
              ] as const
            ).map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSortBy(s.id);
                  setSortDropdownOpen(false);
                }}
                className={`w-full text-left px-3.5 py-2 text-[11px] font-bold transition-colors flex items-center justify-between cursor-pointer ${
                  sortBy === s.id
                    ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F]'
                    : 'hover:bg-[#F4F1EA] dark:hover:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB]'
                }`}
              >
                <span>{s.label}</span>
                {sortBy === s.id && <Check className="w-3 h-3 shrink-0" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Bills List: Empty State / Desktop Table / Mobile Cards */}
      {filteredBills.length === 0 ? (
        <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F1EA] dark:bg-[#262924] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center mx-auto">
            <BellRing className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              {bills.length === 0
                ? 'Belum ada pengingat tagihan bulanan'
                : 'Tidak ada tagihan pada filter ini'}
            </p>
            <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
              {bills.length === 0
                ? 'Tambahkan tagihan bulanan fixed seperti cicilan, listrik, internet, atau langganan agar tidak terlewat.'
                : 'Pilih filter "Semua" untuk melihat seluruh jadwal tagihan bulan ini.'}
            </p>
          </div>
          {bills.length === 0 && (
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white text-xs font-bold cursor-pointer"
            >
              + Tambah Tagihan Pertama
            </button>
          )}
        </div>
      ) : (
        <>
          {/* DESKTOP STRUCTURED 5-COLUMN TABLE (matches reference layout without clipping) */}
          <div className="hidden md:block bg-white dark:bg-[#171A17] border border-[#EAE6DC] dark:border-[#2B302B] rounded-3xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFECE4] dark:border-[#272B27] bg-[#FAF8F4] dark:bg-[#1E221E] text-[11px] font-bold tracking-wide text-[#6B665B] dark:text-[#9A9589]">
                    <th className="py-3.5 pl-4 pr-3 lg:pl-5 whitespace-nowrap">
                      Tagihan / Langganan
                    </th>
                    <th className="py-3.5 px-3 whitespace-nowrap">Jadwal &amp; Status</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Nominal Pokok</th>
                    <th className="py-3.5 px-3 text-right whitespace-nowrap">Fee Admin</th>
                    <th className="py-3.5 pl-3 pr-4 lg:pr-5 text-right whitespace-nowrap">
                      Tindakan
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0EDE5] dark:divide-[#242824]">
                  {filteredBills.map((item) => {
                    const { bill, eval: ev } = item;
                    return (
                      <tr
                        key={bill.id}
                        data-testid={`bill-row-${bill.id}`}
                        className="hover:bg-[#FAF8F3] dark:hover:bg-[#1D211D] transition-colors"
                      >
                        <td className="py-3.5 pl-4 pr-3 lg:pl-5 align-middle">
                          <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                            {bill.title}
                          </p>
                          <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                            {bill.category} · {bill.paymentMethod}
                          </p>
                          {bill.note && (
                            <p className="text-[11px] text-[#8C867A] dark:text-[#7E7A71] mt-0.5 leading-relaxed break-words max-w-[260px]">
                              {bill.note}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-3 align-middle whitespace-nowrap">
                          <div className="space-y-1.5">
                            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F1D18] dark:text-[#E8E4DA] font-num">
                              <Calendar className="w-3.5 h-3.5 text-[#5E8B94] shrink-0" />
                              <span>{ev.formattedDueDate}</span>
                            </div>
                            <div>{renderStatusPill(item)}</div>
                          </div>
                        </td>

                        <td className="py-3.5 px-3 text-right align-middle whitespace-nowrap">
                          <span className="text-sm font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB]">
                            {formatRupiah(bill.amount, masked)}
                          </span>
                        </td>

                        <td className="py-3.5 px-3 text-right align-middle whitespace-nowrap">
                          <span className="text-xs font-semibold font-num text-[#6B665B] dark:text-[#A39E93]">
                            {formatRupiah(bill.adminFee, masked)}
                          </span>
                        </td>

                        <td className="py-3.5 pl-3 pr-4 lg:pr-5 text-right align-middle whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {ev.isPaid ? (
                              <button
                                type="button"
                                onClick={() => onUnmarkBillPaid(bill, periodKey)}
                                title="Batalkan status lunas bulan ini"
                                className="h-8 px-3 rounded-xl bg-[#EBF3EC] dark:bg-[#1B3320] hover:bg-[#DCEBDD] dark:hover:bg-[#25452B] text-[#2E6A40] dark:text-[#7BC48B] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <RotateCcw className="w-3 h-3 shrink-0" />
                                <span>Batal Lunas</span>
                              </button>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleTriggerBillReminder(item)}
                                  title="Kirim pengingat jatuh tempo via WhatsApp atau Email (Pro)"
                                  className="h-8 px-2.5 rounded-xl bg-[#FAF2DC] dark:bg-[#2D2513] hover:bg-[#F3E5BF] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  <BellRing className="w-3.5 h-3.5 shrink-0" />
                                  <span>Ingatkan</span>
                                  {!isPro && <ProFeatureBadge locked label="PRO" />}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openPayModal(bill)}
                                  data-testid={`pay-bill-${bill.id}`}
                                  className="h-8 px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#1F3C26] dark:hover:bg-[#B28922] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  Bayar
                                </button>
                              </>
                            )}

                            <button
                              type="button"
                              onClick={() => openEditModal(bill)}
                              aria-label={`Edit ${bill.title}`}
                              data-testid={`edit-bill-${bill.id}`}
                              className="w-8 h-8 rounded-xl bg-[#F4F1EA] dark:bg-[#252824] hover:bg-[#EAE5D9] dark:hover:bg-[#313530] border border-[#E6E0D3] dark:border-[#343832] text-[#4A463E] dark:text-[#D5D0C5] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setDeletingBill(bill)}
                              aria-label={`Hapus ${bill.title}`}
                              data-testid={`delete-bill-${bill.id}`}
                              className="w-8 h-8 rounded-xl bg-[#FAF2F1] dark:bg-[#32201F] hover:bg-[#F3DFDD] dark:hover:bg-[#442928] border border-[#EAD4D1] dark:border-[#51312F] text-[#9A3A31] dark:text-[#F29A90] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MOBILE NATIVE CARD LIST */}
          <div className="md:hidden space-y-3">
            {filteredBills.map((item) => {
              const { bill, eval: ev } = item;
              return (
                <article
                  key={bill.id}
                  data-testid={`bill-card-${bill.id}`}
                  className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                        {bill.title}
                      </h3>
                      <p className="text-xs text-[#7A7468] dark:text-[#9A9589] mt-0.5">
                        {bill.category} · {bill.paymentMethod}
                      </p>
                    </div>
                    {renderStatusPill(item)}
                  </div>

                  <div className="flex items-center justify-between gap-2 bg-[#FAF8F4] dark:bg-[#222521] rounded-2xl px-3.5 py-2.5">
                    <div>
                      <p className="text-[10px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
                        Jatuh Tempo
                      </p>
                      <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] font-num mt-0.5 flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#5E8B94]" />
                        <span>{ev.formattedDueDate}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
                        Nominal {bill.adminFee > 0 ? '+ Fee' : 'Pokok'}
                      </p>
                      <p className="text-sm font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap mt-0.5">
                        {formatRupiah(bill.amount, masked)}
                      </p>
                      {bill.adminFee > 0 && (
                        <p className="text-[10px] font-medium font-num text-[#7A7468] dark:text-[#9A9589]">
                          Fee admin {formatRupiah(bill.adminFee, masked)}
                        </p>
                      )}
                    </div>
                  </div>

                  {bill.note && (
                    <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                      {bill.note}
                    </p>
                  )}

                  {ev.isPaid ? (
                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onUnmarkBillPaid(bill, periodKey)}
                        className="flex-1 h-10 px-3 rounded-xl bg-[#EBF3EC] dark:bg-[#1B3320] text-[#2E6A40] dark:text-[#7BC48B] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                        <span>Batal Lunas</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditModal(bill)}
                        aria-label={`Edit ${bill.title}`}
                        className="h-10 px-3.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252824] border border-[#E6E0D3] dark:border-[#343832] text-[#4A463E] dark:text-[#D5D0C5] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingBill(bill)}
                        aria-label={`Hapus ${bill.title}`}
                        className="w-10 h-10 rounded-xl bg-[#FAF2F1] dark:bg-[#32201F] border border-[#EAD4D1] dark:border-[#51312F] text-[#9A3A31] dark:text-[#F29A90] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2 pt-0.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPayModal(bill)}
                          data-testid={`mobile-pay-bill-${bill.id}`}
                          className="flex-1 h-10 px-3.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#1F3C26] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Bayar Tagihan</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleTriggerBillReminder(item)}
                          className="h-10 px-3 rounded-xl bg-[#FAF2DC] dark:bg-[#2D2513] border border-[#EDE0B8] dark:border-[#493B1D] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <BellRing className="w-3.5 h-3.5 shrink-0" />
                          <span>Ingatkan</span>
                          {!isPro && <ProFeatureBadge locked label="PRO" />}
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(bill)}
                          aria-label={`Edit ${bill.title}`}
                          className="h-9 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#252824] border border-[#E6E0D3] dark:border-[#343832] text-[#4A463E] dark:text-[#D5D0C5] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Pencil className="w-3.5 h-3.5 shrink-0" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingBill(bill)}
                          aria-label={`Hapus ${bill.title}`}
                          className="h-9 px-3 rounded-xl bg-[#FAF2F1] dark:bg-[#32201F] border border-[#EAD4D1] dark:border-[#51312F] text-[#9A3A31] dark:text-[#F29A90] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>Hapus</span>
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </>
      )}

      {/* ADD / EDIT RECURRING BILL MODAL */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bill-form-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFormOpen(false);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[500px] max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="bill-form-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  {editingBill ? 'Edit Pengingat Tagihan' : 'Tambah Tagihan Bulanan'}
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Otomatis berulang setiap bulan pada tanggal jatuh tempo
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Tutup form tagihan"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Nama Tagihan
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Tagihan Listrik PLN / Cicilan BSI / WiFi"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-medium text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Jenis Tagihan
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {BILL_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`py-2 px-3 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        category === cat
                          ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white'
                          : 'bg-[#F4F1EA] dark:bg-[#222521] text-[#5E594F] dark:text-[#B5B0A4]'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Metode / Tujuan Pembayaran
                </label>
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {PAYMENT_METHOD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setPaymentMethod(preset)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                        paymentMethod === preset
                          ? 'bg-[#26231D] dark:bg-[#E2BC59] text-white dark:text-[#1A1916]'
                          : 'bg-[#F4F1EA] dark:bg-[#242722] text-[#5E594F] dark:text-[#A39E93]'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  placeholder="Contoh: Virtual Account, Bank BSI, Bank BCA"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-medium text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                    Nominal Pokok (Rp)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="1500000"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                    Fee Admin (Rp)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={adminFee}
                    onChange={(e) => setAdminFee(e.target.value)}
                    placeholder="0"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                    Tanggal Jatuh Tempo (1–31)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={31}
                    value={dueDay}
                    onChange={(e) => setDueDay(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                    Ingatkan H- (Hari)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={reminderDaysBefore}
                    onChange={(e) => setReminderDaysBefore(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Sumber Wallet Default
                </label>
                <select
                  value={walletId}
                  onChange={(e) => setWalletId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      [{getWalletGroupLabel(getWalletCategoryGroup(w))}] {formatWalletLabel(w.name)}{' '}
                      ({formatRupiah(w.balance, masked)})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Catatan (Opsional)
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Nomor VA / keterangan cicilan"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingForm || !title.trim() || !amount}
                  data-testid="save-bill-submit"
                  className="px-5 py-2.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#213F28] dark:hover:bg-[#B28922] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {savingForm
                    ? 'Menyimpan...'
                    : editingBill
                      ? 'Simpan Perubahan'
                      : 'Simpan Tagihan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QUICK PAY BILL MODAL */}
      {payingBill && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-bill-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPayingBill(null);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[440px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2
                  id="pay-bill-title"
                  className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                >
                  Bayar Tagihan Bulanan
                </h2>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                  Otomatis tercatat sebagai pengeluaran &amp; memotong saldo wallet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingBill(null)}
                aria-label="Tutup konfirmasi bayar"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-[#FAF8F4] dark:bg-[#222521] border border-[#EAE6DC] dark:border-[#323630] rounded-2xl p-4 space-y-2">
              <p className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                {payingBill.title}
              </p>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                {payingBill.category} · {payingBill.paymentMethod} · Periode {periodKey}
              </p>
              <div className="pt-2 border-t border-[#EAE6DC] dark:border-[#323630] space-y-1 text-xs font-num">
                <div className="flex justify-between">
                  <span className="text-[#7A7468] dark:text-[#9A9589]">Nominal Pokok</span>
                  <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    {formatRupiah(payingBill.amount, masked)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#7A7468] dark:text-[#9A9589]">Fee Admin</span>
                  <span className="font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                    {formatRupiah(payingBill.adminFee, masked)}
                  </span>
                </div>
                <div className="flex justify-between pt-1 text-sm font-extrabold text-[#102A43] dark:text-[#E2BC59]">
                  <span>Total Dibayar</span>
                  <span>{formatRupiah(payingBill.amount + payingBill.adminFee, masked)}</span>
                </div>
              </div>
            </div>

            <form onSubmit={handleConfirmPay} className="space-y-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Pilih Sumber Wallet Pembayaran
                </label>
                <div className="grid grid-cols-1 gap-2 max-h-44 overflow-y-auto">
                  {wallets.map((w) => {
                    const selected = payWalletId === w.id;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setPayWalletId(w.id);
                          setPayError(null);
                        }}
                        className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#EAF2EC] dark:bg-[#1E3323] border-[#102A43] dark:border-[#7BC48B]'
                            : 'bg-[#FAF8F4] dark:bg-[#222521] border-[#EAE6DC] dark:border-[#323630]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <BankLogoBadge bankType={w.bankType} walletName={w.name} size="sm" />
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                              {formatWalletLabel(w.name)}
                            </p>
                            <p className="text-[10px] text-[#7A7468] dark:text-[#9A9589]">
                              {getWalletGroupLabel(getWalletCategoryGroup(w))}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] whitespace-nowrap">
                          {formatRupiah(w.balance, masked)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-[#4A463E] dark:text-[#C8C3B8]">
                  Tanggal Pembayaran
                </label>
                <input
                  type="date"
                  required
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-medium text-[#1F1D18] dark:text-[#F3F1EB]"
                />
              </div>

              {payError && (
                <p className="text-xs font-semibold text-[#9A3A31] dark:text-[#F29B91] bg-[#FAF0EE] dark:bg-[#331E1C] border border-[#EBCAC5] dark:border-[#552C28] rounded-xl px-3.5 py-2.5">
                  {payError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setPayingBill(null)}
                  className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={processingPay}
                  data-testid="confirm-pay-bill-btn"
                  className="px-5 py-2.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <WalletIcon className="w-3.5 h-3.5" />
                  <span>{processingPay ? 'Memproses...' : 'Konfirmasi Bayar'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingBill && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-bill-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeletingBill(null);
          }}
        >
          <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full max-w-[380px] rounded-3xl p-5 space-y-4 shadow-2xl">
            <div className="space-y-1.5">
              <h2
                id="delete-bill-title"
                className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
              >
                Hapus Pengingat Tagihan?
              </h2>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                Tagihan <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">{deletingBill.title}</strong>{' '}
                akan dihapus dari daftar pengingat bulanan. Riwayat transaksi pembayaran sebelumnya
                tetap aman tersimpan.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingBill(null)}
                className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-semibold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={processingDelete}
                data-testid="confirm-delete-bill-btn"
                className="px-4 py-2.5 rounded-xl bg-[#9A3A31] hover:bg-[#822F27] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {processingDelete ? 'Menghapus...' : 'Hapus Tagihan'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* PRO WHATSAPP / EMAIL DUE REMINDER MODAL */}
      {remindingItem && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reminder-bill-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRemindingItem(null);
          }}
        >
          {(() => {
            const reminderMessage = `Pengingat Jatuh Tempo CENDANA\n\nTagihan: ${remindingItem.bill.title}\nJatuh Tempo: ${remindingItem.formattedDueDate}\nTotal Tagihan: ${formatRupiah(remindingItem.totalPayable, false)}\nMetode: ${remindingItem.bill.paymentMethod}${remindingItem.bill.note ? `\nCatatan: ${remindingItem.bill.note}` : ''}\n\nDicatat dengan CENDANA Pro · Powered by Kai Studio Project`;
            const waUrl = `https://wa.me/?text=${encodeURIComponent(reminderMessage)}`;
            const mailUrl = `mailto:?subject=${encodeURIComponent(`Pengingat Tagihan: ${remindingItem.bill.title} (${remindingItem.formattedDueDate})`)}&body=${encodeURIComponent(reminderMessage)}`;
            return (
              <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] w-full sm:max-w-[440px] rounded-t-3xl sm:rounded-3xl p-5 space-y-4 shadow-2xl">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2
                      id="reminder-bill-title"
                      className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                    >
                      Kirim Pengingat Jatuh Tempo
                    </h2>
                    <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                      Fitur CENDANA Pro — Bagikan pengingat ke WhatsApp atau Email Anda
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setRemindingItem(null)}
                    aria-label="Tutup pengingat"
                    className="w-8 h-8 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <pre className="whitespace-pre-wrap font-sans text-xs text-[#4A463E] dark:text-[#C8C3B8] bg-[#FAF8F4] dark:bg-[#222521] border border-[#EAE6DC] dark:border-[#323630] rounded-2xl p-3.5 leading-relaxed">
                  {reminderMessage}
                </pre>

                <div className="grid grid-cols-2 gap-2.5">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>WhatsApp</span>
                  </a>
                  <a
                    href={mailUrl}
                    className="h-11 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Mail className="w-4 h-4" />
                    <span>Kirim Email</span>
                  </a>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
};
