import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Clock,
  X,
  ArrowUpRight,
  ArrowDownLeft,
  BellRing,
  PiggyBank,
} from 'lucide-react';
import type { RecurringBill, SavingsGoal, Transaction, Wallet } from '../../types/kasbon';
import {
  computeBillCycleStatus,
  formatMonthYearID,
  formatRupiah,
  getPeriodKey,
  getSavingsAdjustmentDirection,
  isSavingsTransaction,
} from '../../utils/finance';

interface CalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  transactions: Transaction[];
  bills: RecurringBill[];
  wallets: Wallet[];
  savingsGoals?: SavingsGoal[];
  selectedYear: number;
  selectedMonth: number; // 1 to 12
  todayIso: string;
  masked: boolean;
  onChangeMonth: (delta: number) => void;
}

const DAYS_OF_WEEK = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

export const CalendarModal: React.FC<CalendarModalProps> = ({
  isOpen,
  onClose,
  transactions,
  bills,
  wallets,
  savingsGoals = [],
  selectedYear,
  selectedMonth,
  todayIso,
  masked,
  onChangeMonth,
}) => {
  const [selectedDay, setSelectedDay] = useState<number>(() => {
    const todayParts = todayIso.split('-').map(Number);
    if (todayParts[0] === selectedYear && todayParts[1] === selectedMonth) {
      return todayParts[2] || 1;
    }
    return 1;
  });

  const periodKey = getPeriodKey(selectedYear, selectedMonth);
  const periodLabel = formatMonthYearID(selectedYear, selectedMonth);

  // Compute days in month
  const daysInMonth = new Date(selectedYear, selectedMonth, 0).getDate();
  const firstDayOfWeek = new Date(selectedYear, selectedMonth - 1, 1).getDay();
  // Adjust so Monday is 0 (Mon=0, Tue=1, ..., Sun=6)
  const adjustedFirstDay = firstDayOfWeek === 0 ? 6 : firstDayOfWeek - 1;

  // Map transactions & bills by day
  const dailyData = useMemo(() => {
    const map = new Map<
      number,
      {
        income: number;
        expense: number;
        transactions: Transaction[];
        billsDue: Array<{ bill: RecurringBill; status: string }>;
      }
    >();

    for (let d = 1; d <= daysInMonth; d++) {
      map.set(d, { income: 0, expense: 0, transactions: [], billsDue: [] });
    }

    // Process transactions in selected month/year
    for (const tx of transactions) {
      if (!tx.date) continue;
      const [y, m, d] = tx.date.split('-').map(Number);
      if (y === selectedYear && m === selectedMonth && map.has(d)) {
        const item = map.get(d)!;
        if (isSavingsTransaction(tx, savingsGoals)) {
          item.expense += tx.adminFee || 0;
        } else if (tx.type === 'income') {
          item.income += tx.amount;
        } else {
          item.expense += tx.amount + (tx.adminFee || 0);
        }
        item.transactions.push(tx);
      }
    }

    // Process bills due in this month
    for (const bill of bills) {
      if (bill.isActive === false) continue;
      const d = bill.dueDay;
      if (d >= 1 && d <= daysInMonth && map.has(d)) {
        const item = map.get(d)!;
        const ev = computeBillCycleStatus(bill, selectedYear, selectedMonth, todayIso);
        item.billsDue.push({ bill, status: ev.status });
      }
    }

    return map;
  }, [transactions, bills, savingsGoals, selectedYear, selectedMonth, daysInMonth, todayIso]);

  const selectedDateIso = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(
    selectedDay
  ).padStart(2, '0')}`;

  const selectedDayInfo = dailyData.get(selectedDay) || {
    income: 0,
    expense: 0,
    transactions: [],
    billsDue: [],
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="calendar-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] w-full sm:max-w-[640px] max-h-[92dvh] overflow-y-auto rounded-3xl p-5 sm:p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[#FAF2DC] dark:bg-[#2D2513] text-[#8C6D1F] dark:text-[#E2BC59] flex items-center justify-center shrink-0">
              <CalendarIcon className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="calendar-modal-title"
                className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
              >
                Kalender Keuangan &amp; Jadwal
              </h2>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589]">
                Pantau mutasi transaksi &amp; tagihan jatuh tempo harian
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup kalender"
            className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer hover:bg-[#EAE5D9]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Month Navigation */}
        <div className="bg-[#FAF8F4] dark:bg-[#222521] border border-[#EAE6DC] dark:border-[#2E312C] rounded-2xl p-2.5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onChangeMonth(-1)}
            aria-label="Bulan sebelumnya"
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#1B1D1A] hover:bg-[#F4F1EA] dark:hover:bg-[#2C302A] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer shadow-xs"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="text-center">
            <p className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              {periodLabel}
            </p>
            <p className="text-[11px] font-medium text-[#8C6D1F] dark:text-[#E2BC59] font-num">
              Periode {periodKey}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onChangeMonth(1)}
            aria-label="Bulan berikutnya"
            className="w-10 h-10 rounded-xl bg-white dark:bg-[#1B1D1A] hover:bg-[#F4F1EA] dark:hover:bg-[#2C302A] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer shadow-xs"
          >
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>

        {/* Calendar Grid */}
        <div className="bg-white dark:bg-[#171917] border border-[#EAE6DC] dark:border-[#2C2F2B] rounded-2xl p-3 sm:p-4 space-y-2">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 gap-1 text-center text-xs font-bold text-[#7A7468] dark:text-[#9A9589] pb-1">
            {DAYS_OF_WEEK.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {/* Empty slots for offset */}
            {Array.from({ length: adjustedFirstDay }).map((_, i) => (
              <div key={`empty-${i}`} className="h-14 sm:h-16 rounded-xl opacity-20 bg-transparent" />
            ))}

            {Array.from({ length: daysInMonth }).map((_, i) => {
              const dayNum = i + 1;
              const info = dailyData.get(dayNum);
              const isSelected = dayNum === selectedDay;
              const isToday =
                todayIso ===
                `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-${String(dayNum).padStart(
                  2,
                  '0'
                )}`;
              const hasActivity =
                (info?.transactions.length || 0) > 0 || (info?.billsDue.length || 0) > 0;

              return (
                <button
                  key={`day-${dayNum}`}
                  type="button"
                  onClick={() => setSelectedDay(dayNum)}
                  className={`h-14 sm:h-16 rounded-xl p-1 sm:p-1.5 flex flex-col justify-between transition-all cursor-pointer relative ${
                    isSelected
                      ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] ring-2 ring-[#C8AD7F]'
                      : isToday
                        ? 'bg-[#FAF2DC] dark:bg-[#322915] border border-[#E7B75F] dark:border-[#8C5E1F] text-[#1F1D18] dark:text-[#F3F1EB]'
                        : 'bg-[#FAF8F4] dark:bg-[#20231F] hover:bg-[#F0ECE1] dark:hover:bg-[#282C27] text-[#1F1D18] dark:text-[#F3F1EB]'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-extrabold font-num ${
                        isSelected
                          ? 'text-white dark:text-[#16140F]'
                          : isToday
                            ? 'text-[#8C6D1F] dark:text-[#F3C15F]'
                            : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                      }`}
                    >
                      {dayNum}
                    </span>
                    {isToday && !isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-[#C8AD7F]" />
                    )}
                  </div>

                  {/* Indicators / Mini sums */}
                  <div className="space-y-0.5 w-full overflow-hidden">
                    {info && info.income > 0 && (
                      <div className="text-[9px] font-bold font-num text-emerald-600 dark:text-emerald-400 truncate">
                        +{formatRupiah(info.income, masked)}
                      </div>
                    )}
                    {info && info.expense > 0 && (
                      <div className="text-[9px] font-bold font-num text-rose-600 dark:text-rose-400 truncate">
                        -{formatRupiah(info.expense, masked)}
                      </div>
                    )}
                    {info && info.billsDue.length > 0 && (
                      <div className="flex items-center gap-0.5 justify-center">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                        <span className="text-[8px] font-bold text-amber-600 dark:text-amber-400">
                          {info.billsDue.length} tagihan
                        </span>
                      </div>
                    )}
                    {!hasActivity && (
                      <div className="text-[9px] text-[#A39E93] dark:text-[#7A7468] text-center">
                        -
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Date Detail Section */}
        <div className="bg-[#FAF8F4] dark:bg-[#20231F] border border-[#EAE6DC] dark:border-[#2E312C] rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#8C6D1F] dark:text-[#E2BC59]" />
              <span>
                Aktivitas Tanggal {selectedDay} {periodLabel}
              </span>
            </h3>
            <span className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589] font-num">
              {selectedDateIso}
            </span>
          </div>

          {selectedDayInfo.transactions.length === 0 && selectedDayInfo.billsDue.length === 0 ? (
            <div className="py-4 text-center text-xs text-[#7A7468] dark:text-[#9A9589]">
              Tidak ada catatan transaksi atau tagihan jatuh tempo pada tanggal ini.
            </div>
          ) : (
            <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
              {/* Bills Due on this day */}
              {selectedDayInfo.billsDue.map(({ bill, status }, idx) => (
                <div
                  key={`bill-due-${bill.id}-${idx}`}
                  className="bg-white dark:bg-[#1B1D1A] border border-amber-200 dark:border-amber-900/50 rounded-xl p-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                      <BellRing className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                        {bill.title}
                      </p>
                      <p className="text-[10px] text-[#7A7468] dark:text-[#9A9589]">
                        Jatuh Tempo Tagihan · {bill.paymentMethod}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB]">
                      {formatRupiah(bill.amount, masked)}
                    </p>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300">
                      {status === 'paid' ? 'Lunas' : 'Jatuh Tempo'}
                    </span>
                  </div>
                </div>
              ))}

              {/* Transactions on this day */}
              {selectedDayInfo.transactions.map((tx) => {
                const isInc = tx.type === 'income';
                const isSav = isSavingsTransaction(tx, savingsGoals);
                const isSavRelease = tx.type === 'savings_release';
                const isSavAdjust = tx.type === 'savings_adjust';
                const savAdjDown = isSavAdjust && getSavingsAdjustmentDirection(tx) === 'down';
                const amountPrefix = isInc
                  ? '+'
                  : isSavRelease
                    ? '↩ '
                    : isSavAdjust
                      ? savAdjDown
                        ? '-'
                        : '+'
                      : isSav
                        ? '⇄ '
                        : '-';
                return (
                  <div
                    key={`tx-${tx.id}`}
                    className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-xl p-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isInc
                            ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400'
                            : isSav
                              ? 'bg-[#FAF2DC] dark:bg-[#2E2716] text-[#8C6D1F] dark:text-[#E2BC59]'
                              : 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {isSav ? (
                          <PiggyBank className="w-4 h-4" />
                        ) : isInc ? (
                          <ArrowDownLeft className="w-4 h-4" />
                        ) : (
                          <ArrowUpRight className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                          {tx.title}
                        </p>
                        <p className="text-[10px] text-[#7A7468] dark:text-[#9A9589]">
                          {tx.categoryName} {tx.place && !isSavAdjust ? `· ${tx.place}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-xs font-extrabold font-num ${
                          isInc
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : isSav
                              ? 'text-[#8C6D1F] dark:text-[#E2BC59]'
                              : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {amountPrefix}
                        {formatRupiah(tx.amount, masked)}
                      </p>
                      {tx.adminFee ? (
                        <p className="text-[9px] text-[#7A7468] dark:text-[#9A9589] font-num">
                          Fee {formatRupiah(tx.adminFee, masked)}
                        </p>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer close */}
        <div className="pt-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#23402A] text-white dark:text-[#16140F] text-xs font-bold cursor-pointer transition-colors"
          >
            Tutup Kalender
          </button>
        </div>
      </div>
    </div>
  );
};
