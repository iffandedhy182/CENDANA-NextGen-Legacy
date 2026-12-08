import React from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Crown,
  ExternalLink,
  Receipt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  BillingInvoice,
  PaywallFeatureKey,
  ProPricingPromoConfig,
  UserProfile,
} from '../types/kasbon';
import {
  formatSubscriptionDateID,
  FREE_PLAN_LIMITS,
  isAllowedLynkPaymentUrl,
  normalizePricingConfig,
  type EffectiveSubscriptionState,
} from '../utils/subscription';
import { formatRupiah } from '../utils/finance';
import { type CheckoutOrderResponse } from '../services/billingApi';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';
import { PlanBadge } from './PlanBadge';

interface SubscriptionTabProps {
  profile: UserProfile;
  subscription: EffectiveSubscriptionState;
  pricingConfig?: ProPricingPromoConfig;
  invoices: BillingInvoice[];
  serverOrders: CheckoutOrderResponse[];
  walletsCount: number;
  customCategoriesCount: number;
  activeGoalsCount: number;
  activeBillsCount: number;
  onBack: () => void;
  onOpenUpgrade: (feature?: PaywallFeatureKey) => void;
  onOpenSuperuserConsole?: () => void;
  onDeleteInvoice?: (orderId: string, invoiceDocId?: string) => Promise<void>;
}

export const SubscriptionTab: React.FC<SubscriptionTabProps> = ({
  profile,
  subscription,
  pricingConfig,
  invoices,
  serverOrders,
  walletsCount,
  customCategoriesCount,
  activeGoalsCount,
  activeBillsCount,
  onBack,
  onOpenUpgrade,
  onOpenSuperuserConsole,
  onDeleteInvoice,
}) => {
  const vf = useFounderVisualFoundation(Boolean(subscription.isSuperuser));
  const [deletingOrderId, setDeletingOrderId] = React.useState<string | null>(null);
  const livePricing = React.useMemo(
    () => normalizePricingConfig(pricingConfig),
    [pricingConfig]
  );

  // Merge Firestore invoices and server checkout orders deduplicated by orderId
  const mergedInvoices = React.useMemo(() => {
    const map = new Map<
      string,
      {
        id: string;
        orderId: string;
        planCycle: string;
        amount: number;
        gateway: string;
        paymentMethod: string;
        status: string;
        paidAt: string;
        expiresAt: string;
        checkoutUrl: string;
        note: string;
      }
    >();

    for (const inv of invoices) {
      map.set(inv.orderId, {
        id: inv.id,
        orderId: inv.orderId,
        planCycle: inv.planCycle,
        amount: inv.amount,
        gateway: inv.gateway,
        paymentMethod: inv.paymentMethod,
        status: inv.status,
        paidAt: inv.paidAt,
        expiresAt: inv.expiresAt,
        checkoutUrl: inv.checkoutUrl,
        note: inv.note,
      });
    }

    for (const ord of serverOrders) {
      const existing = map.get(ord.orderId);
      if (!existing || ord.status === 'paid') {
        map.set(ord.orderId, {
          id: existing?.id && existing.id !== ord.orderId ? existing.id : ord.orderId,
          orderId: ord.orderId,
          planCycle: ord.planCycle,
          amount: ord.amount,
          gateway: ord.gateway,
          paymentMethod: ord.paymentMethod,
          status: ord.status,
          paidAt: ord.paidAt,
          expiresAt: ord.expiresAt,
          checkoutUrl: ord.checkoutUrl,
          note: `Pembayaran ${ord.gateway.toUpperCase()} (${ord.paymentMethod.toUpperCase()})`,
        });
      }
    }

    return Array.from(map.values())
      .map((item) => {
        if (item.status === 'pending' && item.gateway !== 'superuser') {
          const isLifetimePlan = item.planCycle === 'lifetime' || item.planCycle === 'yearly';
          const syncedAmount = isLifetimePlan
            ? livePricing.yearlyAmount
            : livePricing.monthlyAmount;
          const syncedUrl = isLifetimePlan
            ? livePricing.yearlyPaymentLink
            : livePricing.monthlyPaymentLink;
          const safeExistingUrl =
            item.checkoutUrl && isAllowedLynkPaymentUrl(item.checkoutUrl)
              ? item.checkoutUrl
              : '';
          return {
            ...item,
            amount: syncedAmount,
            checkoutUrl: safeExistingUrl || syncedUrl,
          };
        }
        return item;
      })
      .sort((a, b) => b.orderId.localeCompare(a.orderId));
  }, [invoices, serverOrders, livePricing]);

  return (
    <div className="space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Akun</span>
      </button>

      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
          Langganan &amp; Riwayat Tagihan
        </h1>
        <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
          Status paket CENDANA, masa berlaku langganan, kuota fitur, dan daftar invoice pembayaran
        </p>
      </div>

      {/* Active Subscription Status Card */}
      <section
        data-testid="subscription-status-bubble"
        className={`relative overflow-hidden rounded-3xl p-5 sm:p-6 space-y-4 border ${
          subscription.isSuperuser
            ? vf
              ? vf.profileCardClasses
              : 'bg-gradient-to-br from-[#161410] via-[#221D15] to-[#110F0C] dark:from-[#100E0C] dark:via-[#1C1811] dark:to-[#0A0907] text-[#FAF6EC] border-[#D4AF37]/45 shadow-sm'
            : 'bg-[#102A43] dark:bg-[#102A43] text-white border-transparent dark:border-[#102A43]'
        }`}
      >
        {subscription.isSuperuser && !vf && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-14 -right-14 w-52 h-52 rounded-full bg-[#D4AF37]/12 blur-2xl"
          />
        )}
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <PlanBadge
                isPro={subscription.isPro}
                isSuperuser={subscription.isSuperuser}
                isFounder={subscription.isFounder}
                isConcierge={subscription.isConcierge}
                isLifetime={subscription.isPermanent}
                isTrial={subscription.isTrial}
              />
              <span
                className={`text-xs font-semibold ${
                  subscription.isSuperuser
                    ? vf
                      ? 'founder-gold-text'
                      : 'text-[#E8C563]'
                    : 'text-white/80'
                }`}
              >
                {subscription.isSuperuser
                  ? 'Akses Developer LIFETIME PRO'
                  : subscription.isPermanent
                    ? 'Akses LIFETIME PRO Permanen'
                    : subscription.isTrial
                      ? 'Masa Uji Coba Gratis 7 Hari'
                      : subscription.isPro
                        ? 'Langganan Aktif'
                        : 'Paket Starter Gratis'}
              </span>
            </div>
            <h2
              className={`text-xl font-extrabold tracking-tight ${
                subscription.isSuperuser && vf ? 'founder-membership-typography text-[#F7F4ED]' : ''
              }`}
            >
              {subscription.isSuperuser
                ? vf
                  ? 'CENDANA THE FOUNDER'
                  : 'CENDANA FOUNDER'
                : subscription.isPermanent
                  ? 'CENDANA LIFETIME PRO'
                  : subscription.isTrial
                    ? 'CENDANA Pro (Trial 7 Hari)'
                    : subscription.isPro
                      ? 'CENDANA Pro'
                      : 'CENDANA Starter (Free)'}
            </h2>
            {subscription.isSuperuser && vf && (
              <p className="founder-tagline-typography text-[10px] leading-snug">
                {vf.tagline}
              </p>
            )}
            <p
              className={`text-xs break-all ${
                subscription.isSuperuser ? 'text-[#D8D0C0]' : 'text-white/80'
              }`}
            >
              {profile.email}
            </p>
          </div>

          {subscription.isSuperuser && vf?.emblemFullUrl && (
            <div
              data-testid="founder-subscription-full-emblem"
              className="founder-emblem-showcase rounded-2xl px-3.5 py-2.5 flex items-center justify-center shrink-0 mx-auto sm:mx-0"
            >
              <img
                src={vf.emblemFullUrl}
                alt={vf.emblemTitle || 'FOUNDER'}
                className="w-32 sm:w-36 h-auto object-contain select-none"
              />
            </div>
          )}

          {!subscription.isSuperuser && !subscription.isPermanent && (
            <button
              type="button"
              onClick={() => onOpenUpgrade('general')}
              data-testid="subscription-upgrade-btn"
              className="px-4 py-2.5 rounded-2xl bg-[#C8AD7F] hover:bg-[#B38B24] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{subscription.isPro ? 'Perpanjang / Upgrade Pro' : 'Upgrade ke Pro'}</span>
            </button>
          )}
        </div>

        <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div
            className={`rounded-2xl px-4 py-3 space-y-0.5 ${
              subscription.isSuperuser
                ? vf
                  ? 'founder-flat-data-box'
                  : 'bg-[#D4AF37]/[0.07] border border-[#D4AF37]/22'
                : 'bg-white/10'
            }`}
          >
            <p className={`text-[11px] ${subscription.isSuperuser ? 'text-[#C8C0AF]' : 'text-white/70'}`}>
              Status Paket
            </p>
            <p className="text-sm font-extrabold flex items-center gap-1.5">
              <CheckCircle2
                className={`w-4 h-4 ${
                  subscription.isSuperuser
                    ? vf
                      ? 'founder-gold-text'
                      : 'text-[#E8C563]'
                    : 'text-[#9EE8B7]'
                }`}
              />
              <span className="capitalize">
                {subscription.isPermanent
                  ? 'Active (Lifetime Pro)'
                  : subscription.isTrial
                    ? 'Active (Pro Trial)'
                    : subscription.isPro
                      ? 'Active (Pro)'
                      : subscription.planStatus === 'expired'
                        ? 'Expired'
                        : 'Active (Free)'}
              </span>
            </p>
          </div>

          <div
            className={`rounded-2xl px-4 py-3 space-y-0.5 ${
              subscription.isSuperuser
                ? vf
                  ? 'founder-flat-data-box'
                  : 'bg-[#D4AF37]/[0.07] border border-[#D4AF37]/22'
                : 'bg-white/10'
            }`}
          >
            <p className={`text-[11px] ${subscription.isSuperuser ? 'text-[#C8C0AF]' : 'text-white/70'}`}>
              Siklus Langganan
            </p>
            <p className="text-sm font-extrabold">
              {subscription.isPermanent || subscription.planCycle === 'lifetime' || subscription.planCycle === 'yearly'
                ? 'LIFETIME PRO'
                : subscription.planCycle === 'trial'
                  ? 'Uji Coba Gratis (7 Hari)'
                  : subscription.planCycle === 'monthly'
                    ? 'Bulanan (30 Hari)'
                    : 'Gratis Tanpa Batas Waktu'}
            </p>
          </div>

          <div
            className={`rounded-2xl px-4 py-3 space-y-0.5 ${
              subscription.isSuperuser
                ? vf
                  ? 'founder-flat-data-box'
                  : 'bg-[#D4AF37]/[0.07] border border-[#D4AF37]/22'
                : 'bg-white/10'
            }`}
          >
            <p
              className={`text-[11px] flex items-center gap-1 ${
                subscription.isSuperuser ? 'text-[#C8C0AF]' : 'text-white/70'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              <span>Berlaku Hingga</span>
            </p>
            <p className="text-sm font-extrabold font-num">
              {subscription.isPermanent
                ? 'LIFETIME PRO'
                : subscription.isPro && subscription.expiresAt
                  ? `${formatSubscriptionDateID(subscription.expiresAt)}${
                      subscription.daysRemaining !== null
                        ? ` (${subscription.daysRemaining} hr)`
                        : ''
                    }`
                  : '—'}
            </p>
          </div>
        </div>

        {subscription.isSuperuser && onOpenSuperuserConsole && (
          <div
            className={`relative pt-2.5 flex flex-wrap items-center justify-between gap-2 border-t ${
              vf ? 'founder-divider' : 'border-[#D4AF37]/22'
            }`}
          >
            <p className="text-xs text-[#D8D0C0]">
              Anda memiliki akses Developer untuk mengaktifkan atau membatalkan Pro pada akun pengguna terdaftar.
            </p>
            <button
              type="button"
              onClick={onOpenSuperuserConsole}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                vf
                  ? 'founder-console-btn'
                  : 'bg-gradient-to-r from-[#F3DDA0] via-[#E2BC59] to-[#C8AD7F] hover:brightness-105 text-[#171410] shadow-xs'
              }`}
            >
              {vf?.emblemSymbolUrl ? (
                <img
                  src={vf.emblemSymbolUrl}
                  alt={vf.emblemTitle || 'Imperial Console'}
                  className="w-4 h-4 object-contain shrink-0 select-none"
                />
              ) : (
                <Crown className="w-3.5 h-3.5 text-[#171410]" />
              )}
              <span>Buka Imperial Console</span>
            </button>
          </div>
        )}
      </section>

      {/* Usage Quota Overview */}
      <section className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
            Pemakaian Kuota Fitur
          </h2>
          {!subscription.isPro && (
            <button
              type="button"
              onClick={() => onOpenUpgrade('general')}
              className="text-xs font-bold text-[#8C6D1F] dark:text-[#E2BC59] hover:underline cursor-pointer"
            >
              Buka Semua Kuota Pro ›
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-[#ECE7DB] dark:border-[#30342D] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
              Dompet / Rekening
            </p>
            <p className="text-base font-extrabold font-num text-[#1F1D18] dark:text-white">
              {subscription.isPro
                ? `${walletsCount} / ∞`
                : `${walletsCount} / ${FREE_PLAN_LIMITS.maxWallets}`}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-[#ECE7DB] dark:border-[#30342D] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
              Kartu Kategori Kustom
            </p>
            <p className="text-base font-extrabold font-num text-[#1F1D18] dark:text-white">
              {subscription.isPro
                ? `${customCategoriesCount} / ∞`
                : `${customCategoriesCount} / ${FREE_PLAN_LIMITS.maxCustomCategories}`}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-[#ECE7DB] dark:border-[#30342D] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
              Target NabungYuk Aktif
            </p>
            <p className="text-base font-extrabold font-num text-[#1F1D18] dark:text-white">
              {subscription.isPro
                ? `${activeGoalsCount} / ∞`
                : `${activeGoalsCount} / ${FREE_PLAN_LIMITS.maxActiveSavingsGoals}`}
            </p>
          </div>

          <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-[#ECE7DB] dark:border-[#30342D] p-3.5 space-y-1">
            <p className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589]">
              Catatan Tagihan / Kasbon
            </p>
            <p className="text-base font-extrabold font-num text-[#1F1D18] dark:text-white">
              {subscription.isPro
                ? `${activeBillsCount} / ∞`
                : `${activeBillsCount} / ${FREE_PLAN_LIMITS.maxActiveBills}`}
            </p>
          </div>
        </div>
      </section>

      {/* Payment Invoice History */}
      <section className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-[#C8AD7F]" />
            <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Riwayat Pembayaran (Invoice)
            </h2>
          </div>
          <span className="text-xs font-semibold text-[#7A7468] dark:text-[#9A9589] font-num">
            {mergedInvoices.length} transaksi
          </span>
        </div>

        {mergedInvoices.length === 0 ? (
          <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-dashed border-[#DDD6C7] dark:border-[#353932] p-6 text-center space-y-2">
            <CreditCard className="w-7 h-7 text-[#9A9386] mx-auto" />
            <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada riwayat invoice langganan
            </p>
            <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] max-w-sm mx-auto">
              Riwayat transaksi QRIS, E-Wallet (GoPay, OVO, DANA), dan Virtual Account melalui Lynk.id untuk langganan CENDANA Pro akan muncul di sini secara otomatis.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {mergedInvoices.map((inv) => {
              const isPaid = inv.status === 'paid';
              return (
                <div
                  key={inv.orderId}
                  className="rounded-2xl bg-[#FAF8F3] dark:bg-[#222520] border border-[#ECE7DB] dark:border-[#30342D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-extrabold font-num text-[#1F1D18] dark:text-white">
                        {inv.orderId}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          isPaid
                            ? 'bg-[#E3F3E8] dark:bg-[#1E3624] text-[#1D6B36] dark:text-[#86EFAC]'
                            : inv.status === 'pending'
                              ? 'bg-[#FEF3C7] dark:bg-[#362B12] text-[#92400E] dark:text-[#FCD34D]'
                              : 'bg-[#F1F1F4] dark:bg-[#2B2D33] text-[#64748B] dark:text-[#A1A1AA]'
                        }`}
                      >
                        {inv.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93]">
                      CENDANA Pro ({inv.planCycle === 'lifetime' || inv.planCycle === 'yearly' ? 'Lifetime' : 'Bulanan'}) ·{' '}
                      <span className="uppercase">{inv.gateway}</span> ·{' '}
                      <span className="uppercase">{inv.paymentMethod}</span>
                    </p>
                    {inv.paidAt && (
                      <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                        Dibayar: {formatSubscriptionDateID(inv.paidAt)}
                        {inv.expiresAt ? ` · Aktif s/d ${formatSubscriptionDateID(inv.expiresAt)}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="text-sm font-extrabold font-num text-[#1F1D18] dark:text-white">
                      {formatRupiah(inv.amount)}
                    </span>
                    {inv.status === 'pending' &&
                      typeof inv.checkoutUrl === 'string' &&
                      inv.checkoutUrl.trim().startsWith('https://') && (
                      <a
                        href={inv.checkoutUrl.trim()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl bg-[#102A43] text-white text-[11px] font-bold inline-flex items-center gap-1"
                      >
                        <span>Bayar</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {subscription.isSuperuser && onDeleteInvoice && (
                      <button
                        type="button"
                        disabled={deletingOrderId === inv.orderId}
                        aria-label={`Hapus riwayat invoice ${inv.orderId}`}
                        title="Hapus riwayat transaksi invoice"
                        onClick={async () => {
                          setDeletingOrderId(inv.orderId);
                          try {
                            await onDeleteInvoice(
                              inv.orderId,
                              inv.id !== inv.orderId ? inv.id : undefined
                            );
                          } finally {
                            setDeletingOrderId(null);
                          }
                        }}
                        className="w-8 h-8 rounded-xl bg-[#FDECEB] dark:bg-[#3A201E] hover:bg-[#F9D7D4] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center cursor-pointer disabled:opacity-40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
