import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Crown,
  ExternalLink,
  Info,
  Mail,
  Pencil,
  QrCode,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import type { PaywallFeatureKey, ProPricingPromoConfig } from '../types/kasbon';
import {
  APP_BRAND_CREDIT,
  isDefaultPlaceholderPaymentLink,
  normalizePricingConfig,
  PAYWALL_FEATURE_COPY,
  SUPERUSER_EMAIL,
  type ServerEntitlementState,
} from '../utils/subscription';
import { formatRupiah } from '../utils/finance';
import { hasBoldFormatting, renderFormattedText } from '../utils/richText';
import {
  fetchServerEntitlement,
  type CheckoutOrderResponse,
} from '../services/billingApi';

interface UpgradeModalProps {
  open: boolean;
  triggerFeature: PaywallFeatureKey;
  isPro: boolean;
  isSuperuser: boolean;
  isDemoMode: boolean;
  userEmail?: string;
  pricingConfig?: ProPricingPromoConfig;
  onClose: () => void;
  onOpenPromoEditor?: () => void;
  onRequireLogin: () => Promise<void>;
  onRecordPendingInvoice?: (order: CheckoutOrderResponse) => Promise<void>;
  onActivatedPro: (entitlement: ServerEntitlementState) => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({
  open,
  triggerFeature,
  isPro,
  isSuperuser,
  isDemoMode,
  userEmail,
  pricingConfig,
  onClose,
  onOpenPromoEditor,
  onRequireLogin,
  onRecordPendingInvoice,
  onActivatedPro,
}) => {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedConfirmPlan, setSelectedConfirmPlan] = useState<'monthly' | 'lifetime'>('lifetime');
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedTemplate, setCopiedTemplate] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusCheckMessage, setStatusCheckMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setConfirmOpen(false);
    setCopiedEmail(false);
    setCopiedTemplate(false);
    setCheckingStatus(false);
    setStatusCheckMessage(null);
  }, [open, triggerFeature]);

  if (!open) return null;

  const pricing = normalizePricingConfig(pricingConfig);
  const featureCopy = PAYWALL_FEATURE_COPY[triggerFeature] ?? PAYWALL_FEATURE_COPY.general;
  const displayHeadline =
    pricing.paywallHeadline.trim() && triggerFeature === 'general'
      ? pricing.paywallHeadline.trim()
      : pricing.paywallHeadline.trim() && pricing.promoBannerEnabled
        ? pricing.paywallHeadline.trim()
        : featureCopy.title;
  const displaySubheadline = pricing.paywallSubheadline.trim()
    ? pricing.paywallSubheadline.trim()
    : featureCopy.subtitle;
  const cleanEmail = (userEmail || '').trim();
  const hasRegisteredEmail = !isDemoMode && Boolean(cleanEmail) && cleanEmail !== 'user@kasbon.app';

  const confirmationMessage = [
    'Halo Admin CENDANA, saya sudah menyelesaikan pembayaran Upgrade CENDANA Pro via Lynk.id.',
    `• Email Akun CENDANA: ${hasRegisteredEmail ? cleanEmail : '(isi email akun CENDANA Anda)'}`,
    `• Paket Dipilih: ${
      selectedConfirmPlan === 'lifetime'
        ? `Lifetime (${formatRupiah(pricing.yearlyAmount)} · sekali bayar selamanya)`
        : `Berlangganan Bulanan (${formatRupiah(pricing.monthlyAmount)} / bulan)`
    }`,
    `• Layanan: CENDANA Pro · ${APP_BRAND_CREDIT}`,
    'Mohon bantu aktifkan status CENDANA Pro untuk akun tersebut. Bukti pembayaran terlampir.',
  ].join('\n');

  const mailtoHref = `mailto:${SUPERUSER_EMAIL}?subject=${encodeURIComponent(
    `[Konfirmasi CENDANA Pro] ${hasRegisteredEmail ? cleanEmail : 'Akun CENDANA'}`
  )}&body=${encodeURIComponent(confirmationMessage)}`;

  const handleCopyEmail = async () => {
    if (!hasRegisteredEmail || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(cleanEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleSelectPlanLink = (planCycle: 'monthly' | 'lifetime') => {
    setSelectedConfirmPlan(planCycle);
    if (isDemoMode || !onRecordPendingInvoice) return;
    const amount = planCycle === 'lifetime' ? pricing.yearlyAmount : pricing.monthlyAmount;
    const checkoutUrl =
      planCycle === 'lifetime' ? pricing.yearlyPaymentLink : pricing.monthlyPaymentLink;
    const orderId = `KBPRO-${Date.now().toString(36).toUpperCase()}`;
    void onRecordPendingInvoice({
      orderId,
      uid: '',
      email: cleanEmail,
      planCycle,
      amount,
      gateway: 'lynk',
      paymentMethod: 'qris',
      mode: 'live',
      status: 'pending',
      checkoutUrl,
      paymentCode: orderId,
      createdAt: new Date().toISOString(),
      paidAt: '',
      expiresAt: '',
    }).catch(() => {
      // Non-fatal if user closes quickly
    });
  };

  const handleCheckLynkStatus = async () => {
    if (isDemoMode) {
      setStatusCheckMessage('Masuk dengan akun Google/Email terlebih dahulu untuk memeriksa status pembayaran Lynk.id.');
      return;
    }
    setCheckingStatus(true);
    setStatusCheckMessage(null);
    try {
      const entitlement = await fetchServerEntitlement();
      if (entitlement && entitlement.plan === 'pro' && entitlement.planStatus === 'active') {
        onActivatedPro(entitlement);
        setStatusCheckMessage('Pembayaran Lynk.id terverifikasi! Paket CENDANA Pro Anda sudah aktif.');
        onClose();
        return;
      }
      setStatusCheckMessage(
        'Pembayaran Lynk.id belum terdeteksi otomatis untuk akun ini. Pastikan transaksi sudah selesai dan email di checkout Lynk.id sama dengan email akun CENDANA Anda, atau kirim bukti bayar via email di bawah.'
      );
    } catch {
      setStatusCheckMessage('Gagal memeriksa status ke server. Coba lagi sebentar atau konfirmasi via email di bawah.');
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleCopyConfirmationText = async () => {
    if (!navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(confirmationMessage);
      setCopiedTemplate(true);
      window.setTimeout(() => setCopiedTemplate(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upgrade-paywall-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        data-testid="upgrade-paywall-modal"
        className="relative w-full sm:max-w-[820px] max-h-[93dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#FAF8F3] dark:bg-[#141613] border border-[#E6E1D6] dark:border-[#2C302A] p-5 sm:p-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl text-[#1A1916] dark:text-[#F3F1EB]"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup jendela Upgrade CENDANA Pro"
          className="absolute top-4 right-4 w-9 h-9 rounded-xl bg-white dark:bg-[#1E211D] border border-[#E6E1D6] dark:border-[#2E332C] hover:bg-[#F4F1EA] dark:hover:bg-[#272B26] text-[#4A463D] dark:text-[#D5D1C8] flex items-center justify-center cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="space-y-6">
          {/* Header Section */}
          <div className="space-y-2 pr-10">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EAF3EC] dark:bg-[#1C2F22] border border-[#D1E5D6] dark:border-[#2B4A34] text-[11px] font-bold text-[#081B2C] dark:text-[#86EFAC]">
              <Crown className="w-3.5 h-3.5 text-[#C8AD7F] dark:text-[#E2BC59]" />
              <span>CENDANA PRO · KAS &amp; BUDGETING ONLINE</span>
            </div>

            <h2
              id="upgrade-paywall-title"
              className={`text-xl sm:text-2xl tracking-tight text-[#1A1916] dark:text-[#F8FAFC] [text-wrap:balance] ${
                hasBoldFormatting(displayHeadline) ? 'font-medium' : 'font-extrabold'
              }`}
            >
              {renderFormattedText(displayHeadline)}
            </h2>
            <p className="text-xs sm:text-sm text-[#5E594F] dark:text-[#A8A396] leading-relaxed max-w-2xl">
              {renderFormattedText(displaySubheadline)}
            </p>
          </div>

          {pricing.promoBannerEnabled && pricing.promoBannerText.trim() && (
            <div
              data-testid="paywall-promo-banner"
              className={`rounded-2xl bg-[#FAF3DF] dark:bg-[#2C2412] border border-[#E6D49A] dark:border-[#53421B] px-4 py-3 flex items-center gap-2.5 text-xs text-[#7A5E18] dark:text-[#F4D98D] ${
                hasBoldFormatting(pricing.promoBannerText) ? 'font-medium' : 'font-extrabold'
              }`}
            >
              <Crown className="w-4 h-4 shrink-0 text-[#C8AD7F] dark:text-[#E8D59B]" />
              <span>{renderFormattedText(pricing.promoBannerText)}</span>
            </div>
          )}

          {isSuperuser && (
            <div className="rounded-2xl bg-gradient-to-r from-[#161410] via-[#221D15] to-[#161410] border border-[#D4AF37]/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs shadow-xs">
              <span className="font-bold text-[#F5E3A9] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#E8C563]" />
                <span>Akun Anda berstatus FOUNDER (LIFETIME PRO aktif permanen).</span>
              </span>
              <span className="text-[11px] font-medium text-[#D8C589]">
                Pratinjau halaman Upgrade pengguna
              </span>
            </div>
          )}

          {isSuperuser &&
            (isDefaultPlaceholderPaymentLink(pricing.monthlyPaymentLink) ||
              isDefaultPlaceholderPaymentLink(pricing.yearlyPaymentLink)) && (
              <div className="rounded-2xl bg-[#FAF3DF] dark:bg-[#2C2412] border border-[#E6D49A] dark:border-[#53421B] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-[#7A5E18] dark:text-[#F4D98D]">
                <div className="flex items-start gap-2 min-w-0 flex-1">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C8AD7F]" />
                  <span>
                    Link checkout Lynk.id belum diisi dengan link produk asli Anda (masih memakai link bawaan). Silakan tempel link produk Lynk.id Anda di menu CENDANA Pro Promotion.
                  </span>
                </div>
                {onOpenPromoEditor && (
                  <button
                    type="button"
                    onClick={onOpenPromoEditor}
                    className="px-3 py-1.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[11px] font-extrabold whitespace-nowrap cursor-pointer"
                  >
                    Atur Link Lynk.id
                  </button>
                )}
              </div>
            )}

          {!isSuperuser && isPro && (
            <div className="rounded-2xl bg-[#FAF3DF] dark:bg-[#292313] border border-[#E7DAB7] dark:border-[#493D1E] px-4 py-3 flex items-center gap-2 text-xs font-semibold text-[#7A5E18] dark:text-[#E8D59B]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Paket CENDANA Pro Anda sedang aktif. Anda tetap dapat memperpanjang masa aktif kapan saja.</span>
            </div>
          )}

          {/* TWO SUBSCRIPTION PLAN CARDS */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
            {/* 1. PAKET BERLANGGANAN BULANAN */}
            <section className="rounded-2xl bg-white dark:bg-[#1B1E1A] border border-[#E4DFD3] dark:border-[#2E322C] p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                      Berlangganan Fleksibel
                    </p>
                    <h3 className="text-lg font-extrabold text-[#1A1916] dark:text-[#F3F1EB]">
                      Paket Bulanan
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg bg-[#F4F1EA] dark:bg-[#262924] text-[11px] text-[#5E594F] dark:text-[#C5C0B5] ${
                      hasBoldFormatting(pricing.monthlyBadge) ? 'font-normal' : 'font-bold'
                    }`}
                  >
                    {renderFormattedText(pricing.monthlyBadge)}
                  </span>
                </div>

                <div className="pt-1 space-y-1">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold font-num tracking-tight text-[#1A1916] dark:text-white">
                      {formatRupiah(pricing.monthlyAmount)}
                    </span>
                    <span className="text-xs font-semibold text-[#6B665B] dark:text-[#9A9589]">
                      / bulan
                    </span>
                    {pricing.monthlyNormalAmount > pricing.monthlyAmount && (
                      <span className="text-xs font-num line-through text-[#8C867A] dark:text-[#847F73] ml-1">
                        {formatRupiah(pricing.monthlyNormalAmount)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#6B665B] dark:text-[#9A9589]">
                    {renderFormattedText(pricing.monthlySubtitle)}
                  </p>
                </div>

                <ul className="space-y-2 pt-2 border-t border-[#F1EDE4] dark:border-[#282B26]">
                  <li className="flex items-center gap-2 text-xs text-[#3D3A33] dark:text-[#D5D1C8]">
                    <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#7BC48B] shrink-0" />
                    <span>Semua fitur CENDANA Pro terbuka penuh</span>
                  </li>
                  <li className="flex items-center gap-2 text-xs text-[#3D3A33] dark:text-[#D5D1C8]">
                    <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#7BC48B] shrink-0" />
                    <span>Bayar via QRIS, GoPay, OVO, DANA, atau VA</span>
                  </li>
                </ul>
              </div>

              <a
                href={pricing.monthlyPaymentLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSelectPlanLink('monthly')}
                data-testid="choose-monthly-link"
                className="w-full h-11 px-4 rounded-xl bg-[#1F1D18] dark:bg-[#2A2E28] hover:bg-[#333028] dark:hover:bg-[#363B34] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Berlangganan Bulanan · Lynk.id</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </section>

            {/* 2. PAKET LIFETIME (HIGHLIGHTED) */}
            <section className="relative rounded-2xl bg-white dark:bg-[#1B1F1B] border-2 border-[#081B2C] dark:border-[#C8AD7F] p-5 flex flex-col justify-between space-y-5">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#081B2C] dark:text-[#E2BC59]">
                      Rekomendasi Utama
                    </p>
                    <h3 className="text-lg font-extrabold text-[#1A1916] dark:text-[#F3F1EB]">
                      Paket Lifetime
                    </h3>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-lg bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#181611] text-[10px] tracking-wide whitespace-nowrap ${
                      hasBoldFormatting(pricing.yearlyBadge) ? 'font-normal' : 'font-extrabold'
                    }`}
                  >
                    {renderFormattedText(pricing.yearlyBadge)}
                  </span>
                </div>

                <div className="pt-1 space-y-1">
                  <div className="flex items-baseline gap-1.5 flex-wrap">
                    <span className="text-2xl sm:text-3xl font-extrabold font-num tracking-tight text-[#081B2C] dark:text-[#E8D59B]">
                      {formatRupiah(pricing.yearlyAmount)}
                    </span>
                    <span className="text-xs font-semibold text-[#5E594F] dark:text-[#B5B0A4]">
                      / sekali bayar
                    </span>
                    {pricing.yearlyNormalAmount > pricing.yearlyAmount && (
                      <span className="text-xs font-num line-through text-[#8C867A] dark:text-[#847F73] ml-1">
                        {formatRupiah(pricing.yearlyNormalAmount)}
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#1A1916] dark:text-[#F3F1EB]">
                    Langsung LIFETIME PRO · aktif selamanya tanpa tagihan bulanan
                  </p>
                </div>

                <ul className="space-y-2 pt-2 border-t border-[#ECE7DC] dark:border-[#2A2F2A]">
                  <li className="flex items-center gap-2 text-xs font-medium text-[#1F1D18] dark:text-[#E5E3DC]">
                    <Check className="w-3.5 h-3.5 text-[#081B2C] dark:text-[#E2BC59] shrink-0" />
                    <span>{renderFormattedText(pricing.yearlyHighlightNote)}</span>
                  </li>
                  <li className="flex items-center gap-2 text-xs font-medium text-[#1F1D18] dark:text-[#E5E3DC]">
                    <Check className="w-3.5 h-3.5 text-[#081B2C] dark:text-[#E2BC59] shrink-0" />
                    <span>Akses permanen seumur hidup + prioritas fitur baru</span>
                  </li>
                </ul>
              </div>

              <a
                href={pricing.yearlyPaymentLink}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => handleSelectPlanLink('lifetime')}
                data-testid="choose-lifetime-link"
                className="w-full h-11 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#093122] dark:hover:bg-[#B28921] text-white dark:text-[#16140F] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>Bayar Lifetime · Lynk.id</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            </section>
          </div>

          {/* FREE VS PRO FEATURE COMPARISON TABLE */}
          <section className="rounded-2xl bg-white dark:bg-[#1B1E1A] border border-[#E4DFD3] dark:border-[#2E322C] overflow-hidden">
            <div className="px-4 py-3 bg-[#F6F3EC] dark:bg-[#222621] border-b border-[#E4DFD3] dark:border-[#2E322C] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xs sm:text-sm font-extrabold text-[#1A1916] dark:text-[#F3F1EB]">
                  Perbandingan Fitur Free vs CENDANA Pro
                </h3>
                {isSuperuser && onOpenPromoEditor && (
                  <button
                    type="button"
                    onClick={onOpenPromoEditor}
                    data-testid="paywall-edit-comparison-btn"
                    className="h-7 px-2.5 rounded-lg bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[10px] font-extrabold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>Edit Tabel</span>
                  </button>
                )}
              </div>
              <div className="inline-flex flex-wrap items-center gap-2 text-[11px] font-semibold text-[#5E594F] dark:text-[#A39E93]">
                <span className="inline-flex items-center gap-1">
                  <QrCode className="w-3.5 h-3.5" />
                  <span>QRIS</span>
                </span>
                <span>·</span>
                <span className="inline-flex items-center gap-1">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>E-Wallet · Virtual Account</span>
                </span>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#EFEBE2] dark:border-[#282B26] text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                    <th className="py-2.5 px-3 sm:px-4">Fitur</th>
                    <th className="py-2.5 px-2 sm:px-3 w-[27%]">Starter Free</th>
                    <th className="py-2.5 px-3 sm:px-4 w-[33%] text-[#081B2C] dark:text-[#E2BC59]">
                      CENDANA Pro
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE6] dark:divide-[#262924] text-[11px] sm:text-xs">
                  {pricing.comparisonRows.map((row, idx) => (
                    <tr
                      key={`${row.feature}-${idx}`}
                      className="hover:bg-[#FAF8F4] dark:hover:bg-[#20241F] transition-colors"
                    >
                      <td
                        className={`py-2.5 px-3 sm:px-4 text-[#1F1D18] dark:text-[#EAE6DC] leading-snug break-words align-top ${
                          hasBoldFormatting(row.feature) ? 'font-normal' : 'font-semibold'
                        }`}
                      >
                        {renderFormattedText(row.feature)}
                      </td>
                      <td className="py-2.5 px-2 sm:px-3 text-[#6B665B] dark:text-[#9A9589] leading-snug break-words align-top">
                        {renderFormattedText(row.freeValue)}
                      </td>
                      <td
                        className={`py-2.5 px-3 sm:px-4 text-[#081B2C] dark:text-[#86EFAC] leading-snug break-words align-top ${
                          hasBoldFormatting(row.proValue) ? 'font-normal' : 'font-bold'
                        }`}
                      >
                        <span className="inline-flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                          <span>{renderFormattedText(row.proValue)}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* BOTTOM INFORMATION & PAYMENT CONFIRMATION BOX */}
          <section className="rounded-2xl bg-[#F5F2EA] dark:bg-[#1E221D] border border-[#E3DDD0] dark:border-[#2F342D] p-4 sm:p-5 space-y-3.5">
            <div className="flex items-start gap-3">
              <span className="w-8 h-8 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#181611] flex items-center justify-center shrink-0 mt-0.5">
                <Info className="w-4 h-4" />
              </span>
              <div className="space-y-1.5 min-w-0 flex-1">
                <p className="text-xs sm:text-[13px] font-bold text-[#1A1916] dark:text-[#F3F1EB]">
                  Penting Sebelum Membayar di Lynk.id
                </p>
                <p className="text-xs text-[#4F4B42] dark:text-[#C4BFB3] leading-relaxed">
                  Pastikan Anda memasukkan{' '}
                  <strong className="text-[#1A1916] dark:text-white">
                    alamat email yang sama dengan akun CENDANA Anda
                  </strong>{' '}
                  pada formulir halaman pembayaran Lynk.id agar aktivasi paket Pro dapat dicocokkan secara otomatis dengan tepat.
                </p>

                {hasRegisteredEmail ? (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#151814] border border-[#DFD9CC] dark:border-[#323730] text-[11px] font-mono font-semibold text-[#1A1916] dark:text-[#E8D59B] break-all">
                      Email akun Anda: {cleanEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#262A24] border border-[#DFD9CC] dark:border-[#353A33] hover:bg-[#FAF8F4] text-[11px] font-bold text-[#081B2C] dark:text-[#86EFAC] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedEmail ? 'Tersalin' : 'Salin Email'}</span>
                    </button>
                  </div>
                ) : (
                  <div className="pt-1 flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-medium text-[#8B4F47] dark:text-[#F2B5AD]">
                      Anda sedang berada di Mode Demo Lokal. Masuk ke akun Google/Email Anda agar status Pro tersimpan ke akun.
                    </span>
                    <button
                      type="button"
                      onClick={() => void onRequireLogin()}
                      className="px-3 py-1 rounded-lg bg-[#102A43] text-white text-[11px] font-bold cursor-pointer"
                    >
                      Masuk dengan Google
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E4DEC9] dark:border-[#2E332C]">
              <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589]">
                Pembayaran diproses aman melalui Lynk.id Payment Gateway.
              </p>
              <button
                type="button"
                onClick={() => setConfirmOpen((prev) => !prev)}
                data-testid="already-paid-confirm-btn"
                className="px-3.5 py-2 rounded-xl bg-white dark:bg-[#252923] border border-[#D4CEC0] dark:border-[#3A3F38] hover:bg-[#FAF8F4] dark:hover:bg-[#2E332C] text-xs font-bold text-[#1A1916] dark:text-[#F3F1EB] inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#102A43] dark:text-[#86EFAC]" />
                <span>Sudah Bayar? Konfirmasi di Sini</span>
              </button>
            </div>

            {confirmOpen && (
              <div
                data-testid="payment-confirmation-panel"
                className="rounded-xl bg-white dark:bg-[#171A16] border border-[#DFD9CC] dark:border-[#31362F] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-extrabold text-[#1A1916] dark:text-[#F3F1EB]">
                    Konfirmasi Aktivasi CENDANA Pro
                  </p>
                  <div className="inline-flex rounded-lg bg-[#F4F1EA] dark:bg-[#232722] p-0.5 text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setSelectedConfirmPlan('monthly')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        selectedConfirmPlan === 'monthly'
                          ? 'bg-white dark:bg-[#161915] text-[#1A1916] dark:text-white'
                          : 'text-[#6B665B] dark:text-[#9A9589]'
                      }`}
                    >
                      Bulanan
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedConfirmPlan('lifetime')}
                      className={`px-2.5 py-1 rounded-md cursor-pointer transition-colors ${
                        selectedConfirmPlan === 'lifetime'
                          ? 'bg-white dark:bg-[#161915] text-[#1A1916] dark:text-white'
                          : 'text-[#6B665B] dark:text-[#9A9589]'
                      }`}
                    >
                      Lifetime
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={checkingStatus}
                    onClick={() => void handleCheckLynkStatus()}
                    data-testid="check-lynk-status-btn"
                    className="px-3.5 py-2 rounded-xl bg-[#081B2C] dark:bg-[#102A43] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                    <span>{checkingStatus ? 'Memeriksa...' : 'Cek Status Otomatis (Lynk.id)'}</span>
                  </button>
                </div>

                {statusCheckMessage && (
                  <p className="rounded-lg bg-[#FAF8F4] dark:bg-[#222520] border border-[#E4DFD3] dark:border-[#32362F] px-3 py-2 text-[11px] text-[#4F4B42] dark:text-[#C4BFB3] leading-relaxed">
                    {statusCheckMessage}
                  </p>
                )}

                <p className="text-[11px] sm:text-xs text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed">
                  Jika status belum aktif otomatis, kirimkan email akun CENDANA beserta bukti pembayaran Lynk.id Anda ke tim dukungan resmi ({SUPERUSER_EMAIL}) agar paket Pro langsung diaktifkan ke akun Anda.
                </p>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={mailtoHref}
                    className="px-3.5 py-2 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-xs font-bold inline-flex items-center gap-1.5"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Kirim Konfirmasi via Email</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleCopyConfirmationText()}
                    className="px-3.5 py-2 rounded-xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE5D9] text-[#1A1916] dark:text-[#F3F1EB] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedTemplate ? 'Format Tersalin!' : 'Salin Format Konfirmasi'}</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
