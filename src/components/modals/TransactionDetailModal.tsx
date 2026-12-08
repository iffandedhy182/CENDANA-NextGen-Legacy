import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Calendar,
  CreditCard,
  FileText,
  MapPin,
  Pencil,
  PiggyBank,
  SlidersHorizontal,
  Tag,
  Trash2,
  User,
  Wallet as WalletIcon,
  X,
} from 'lucide-react';
import type { Transaction, Wallet } from '../../types/kasbon';
import {
  formatGroupDateID,
  formatPaymentChannelLabel,
  formatRupiah,
  formatWalletLabel,
  getSavingsAdjustmentDirection,
  getTransactionDetailNote,
  getTransactionHeaderLabel,
  isDirectTransferExpense,
  isSavingsAdjustmentTransaction,
  isSavingsAllocationTransaction,
  isSavingsReleaseTransaction,
} from '../../utils/finance';

interface TransactionDetailModalProps {
  tx: Transaction | null;
  wallets: Wallet[];
  masked: boolean;
  onClose: () => void;
  onEdit?: (tx: Transaction) => void;
  onDelete?: (tx: Transaction) => Promise<void>;
}

function formatFullDateID(isoDate: string): string {
  const parts = isoDate.split('-');
  const base = formatGroupDateID(isoDate);
  if (parts.length === 3 && parts[0]) {
    return `${base} ${parts[0]}`;
  }
  return base;
}

export const TransactionDetailModal: React.FC<TransactionDetailModalProps> = ({
  tx,
  wallets,
  masked,
  onClose,
  onEdit,
  onDelete,
}) => {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setConfirmDelete(false);
    setDeleting(false);
    setError(null);
  }, [tx?.id]);

  useEffect(() => {
    if (!tx) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [tx, onClose]);

  if (!tx) return null;

  const isTransfer = tx.type === 'transfer';
  const isIncome = tx.type === 'income';
  const isSavingsAlloc = isSavingsAllocationTransaction(tx);
  const isSavingsRel = isSavingsReleaseTransaction(tx);
  const isSavingsAdj = isSavingsAdjustmentTransaction(tx);
  const adjDirection = isSavingsAdj ? getSavingsAdjustmentDirection(tx) : 'up';
  const isDirect = isDirectTransferExpense(tx);
  const headerLabel = getTransactionHeaderLabel(tx);
  const detailNote = getTransactionDetailNote(tx);
  const channelLabel = formatPaymentChannelLabel(tx.needOrWant);

  const fromWallet = wallets.find((w) => w.id === tx.walletId);
  const toWallet = tx.toWalletId ? wallets.find((w) => w.id === tx.toWalletId) : undefined;
  const fromWalletLabel = fromWallet ? formatWalletLabel(fromWallet.name) : 'Wallet';
  const toWalletLabel = toWallet ? formatWalletLabel(toWallet.name) : 'Wallet Tujuan';

  const typeLabel = isTransfer
    ? 'Transfer Antar Akun'
    : isSavingsAlloc
      ? 'Alokasi NabungYuk!!'
      : isSavingsRel
        ? 'Pelepasan Dana Tabungan'
        : isSavingsAdj
          ? 'Jurnal Penyesuaian Tabungan'
          : isDirect
            ? 'Transfer Direct'
            : isIncome
              ? 'Pemasukan'
              : 'Pengeluaran';

  const badgeColors = isTransfer
    ? 'bg-[#5E8B94] text-white'
    : isSavingsAlloc
      ? 'bg-[#102A43] text-white'
      : isSavingsRel
        ? 'bg-[#2E6A40] text-white'
        : isSavingsAdj
          ? 'bg-[#8C6D1F] text-white'
          : isDirect
            ? 'bg-[#C8AD7F] text-white'
            : isIncome
              ? 'bg-[#102A43] text-white'
              : 'bg-[#9D6159] text-white';

  const amountColor = isTransfer
    ? 'text-[#3F6F79] dark:text-[#82B6C0]'
    : isSavingsAlloc
      ? 'text-[#102A43] dark:text-[#82B6C0]'
      : isSavingsRel
        ? 'text-[#2E6A40] dark:text-[#7BC48B]'
        : isSavingsAdj
          ? 'text-[#8C6D1F] dark:text-[#E2BC59]'
          : isIncome
            ? 'text-[#102A43] dark:text-[#7BC48B]'
            : 'text-[#1F1D18] dark:text-[#F3F1EB]';

  const totalDebit = tx.amount + (tx.adminFee || 0);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-detail-modal-title"
      data-testid="tx-detail-modal"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-white dark:bg-[#181A17] border border-[#EAE6DC] dark:border-[#2E312C] rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-[#EFECE4] dark:border-[#282B27] flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${badgeColors}`}
            >
              {isTransfer ? (
                <ArrowLeftRight className="w-5 h-5" />
              ) : isSavingsAlloc || isSavingsRel ? (
                <PiggyBank className="w-5 h-5" />
              ) : isSavingsAdj ? (
                <SlidersHorizontal className="w-5 h-5" />
              ) : isIncome ? (
                <ArrowDownLeft className="w-5 h-5" />
              ) : (
                <ArrowUpRight className="w-5 h-5" />
              )}
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                {typeLabel}
              </p>
              <h2
                id="tx-detail-modal-title"
                className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words"
              >
                {headerLabel}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail transaksi"
            className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#5E594F] dark:text-[#C8C3B8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] border border-[#F3C6C2] dark:border-[#5D312E] text-[#9A3A31] dark:text-[#F5B0A8] text-xs font-semibold"
            >
              {error}
            </div>
          )}

          {/* Amount summary card */}
          <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#212420] border border-[#EFECE4] dark:border-[#2E322C] p-4 text-center space-y-1">
            <p className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
              {isSavingsAlloc
                ? 'Nominal Alokasi Virtual'
                : isSavingsRel
                  ? 'Nominal Pelepasan Dana'
                  : isSavingsAdj
                    ? 'Nominal Penyesuaian Saldo'
                    : 'Nominal Transaksi'}
            </p>
            <p className={`text-2xl sm:text-3xl font-extrabold font-num tabular-nums ${amountColor}`}>
              {isTransfer || isSavingsRel
                ? '⇄ '
                : isSavingsAlloc
                  ? '+ '
                  : isSavingsAdj
                    ? adjDirection === 'down'
                      ? '-'
                      : '+'
                    : isIncome
                      ? '+'
                      : '-'}
              {formatRupiah(tx.amount, masked)}
            </p>
            {(isSavingsAlloc || isSavingsRel || isSavingsAdj) && (
              <p className="text-[11px] font-semibold text-[#5E594F] dark:text-[#B5B0A4]">
                Catatan alokasi virtual — tidak mengurangi total aset aktual
              </p>
            )}
            {tx.adminFee > 0 && (
              <p className="text-xs font-semibold font-num text-[#9A3A31] dark:text-[#F09A90]">
                + Biaya Admin {formatRupiah(tx.adminFee, masked)} · Total {formatRupiah(totalDebit, masked)}
              </p>
            )}
          </div>

          {/* Catatan / Keterangan Pembelian */}
          <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#212420] border border-[#EFECE4] dark:border-[#2E322C] p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
              <FileText className="w-3.5 h-3.5 text-[#102A43] dark:text-[#E2BC59]" />
              <span>Catatan / Keterangan</span>
            </div>
            {detailNote ? (
              <p className="text-sm font-medium text-[#1F1D18] dark:text-[#F3F1EB] leading-relaxed whitespace-pre-wrap break-words">
                {detailNote}
              </p>
            ) : (
              <p className="text-xs italic text-[#8C867A] dark:text-[#8E897E]">
                Tidak ada catatan tambahan pada transaksi ini.
              </p>
            )}
          </div>

          {/* Metadata rows */}
          <div className="rounded-2xl border border-[#EFECE4] dark:border-[#2E322C] divide-y divide-[#EFECE4] dark:divide-[#282B27] bg-white dark:bg-[#1B1D1A]">
            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                <Tag className="w-3.5 h-3.5" />
                Kategori
              </span>
              <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right break-words">
                {headerLabel}
              </span>
            </div>

            <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                <Calendar className="w-3.5 h-3.5" />
                Tanggal
              </span>
              <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right font-num">
                {formatFullDateID(tx.date)}
                {tx.time ? ` · ${tx.time}` : ''}
              </span>
            </div>

            {isTransfer ? (
              <>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                    <WalletIcon className="w-3.5 h-3.5" />
                    Dari Wallet
                  </span>
                  <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right">
                    {fromWalletLabel}
                  </span>
                </div>
                <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                    <WalletIcon className="w-3.5 h-3.5" />
                    Ke Wallet
                  </span>
                  <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right">
                    {toWalletLabel}
                  </span>
                </div>
              </>
            ) : (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                  <WalletIcon className="w-3.5 h-3.5" />
                  Sumber Wallet
                </span>
                <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right">
                  {fromWalletLabel}
                </span>
              </div>
            )}

            {channelLabel && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                  <CreditCard className="w-3.5 h-3.5" />
                  Tujuan Transaksi
                </span>
                <span className="text-xs font-bold text-[#102A43] dark:text-[#E2BC59] text-right">
                  {channelLabel}
                </span>
              </div>
            )}

            {tx.place && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                  <MapPin className="w-3.5 h-3.5" />
                  {isDirect ? 'Bank Tujuan' : 'Tempat / Merchant'}
                </span>
                <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right break-words">
                  {tx.place}
                </span>
              </div>
            )}

            {tx.personName && (
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 text-xs font-medium text-[#7A7468] dark:text-[#9A9589] shrink-0">
                  <User className="w-3.5 h-3.5" />
                  {isDirect ? 'Penerima' : isIncome ? 'Sumber / Pihak' : 'Pencatat'}
                </span>
                <span className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] text-right break-words">
                  {tx.personName}
                </span>
              </div>
            )}
          </div>

          {confirmDelete && onDelete && (
            <div className="rounded-2xl bg-[#FDECEB] dark:bg-[#3A201E] border border-[#F3C6C2] dark:border-[#5D312E] p-3.5 space-y-2.5">
              <p className="text-xs font-semibold text-[#9A3A31] dark:text-[#F5B0A8]">
                Yakin ingin menghapus transaksi &quot;{headerLabel}&quot; ini? Saldo wallet akan disesuaikan kembali.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-[#232622] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={async () => {
                    setError(null);
                    setDeleting(true);
                    try {
                      await onDelete(tx);
                      onClose();
                    } catch (err) {
                      setError(err instanceof Error ? err.message : 'Gagal menghapus transaksi.');
                    } finally {
                      setDeleting(false);
                    }
                  }}
                  className="px-3 py-1.5 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {deleting ? 'Menghapus...' : 'Ya, Hapus'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#EFECE4] dark:border-[#282B27] flex items-center justify-between gap-2">
          <div>
            {onDelete && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] hover:bg-[#F9D7D4] text-[#9A3A31] dark:text-[#F5B0A8] text-xs font-bold cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#F4F1EA] dark:bg-[#242723] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold cursor-pointer transition-colors"
            >
              Tutup
            </button>
            {onEdit && !isTransfer && !isSavingsRel && !isSavingsAdj && (
              <button
                type="button"
                onClick={() => onEdit(tx)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#223F29] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs font-bold cursor-pointer transition-colors"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
