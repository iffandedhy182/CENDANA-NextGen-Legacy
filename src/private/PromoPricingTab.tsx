import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Check,
  Copy,
  Crown,
  Film,
  Image as ImageIcon,
  Italic,
  Link2,
  ListChecks,
  Loader2,
  Megaphone,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
} from 'lucide-react';
import { DeveloperMediaStudio } from './DeveloperMediaStudio';
import { PromoPostersGallery } from './PromoPostersGallery';
import type { ComparisonFeatureRow, ProPricingPromoConfig } from '../types/kasbon';
import {
  DEFAULT_COMPARISON_ROWS,
  DEFAULT_PRO_PRICING_CONFIG,
  isDefaultPlaceholderPaymentLink,
  normalizePricingConfig,
  sanitizeLynkPaymentUrl,
} from '../utils/subscription';
import { formatRupiah } from '../utils/finance';
import {
  applyInlineFormatToInput,
  hasBoldFormatting,
  renderFormattedText,
} from '../utils/richText';
import { resetProPricingConfig, saveProPricingConfig } from '../services/kasbonStore';
import { getApiBaseUrl } from '../services/apiBase';

interface FormattedPaywallFieldProps {
  label: string;
  labelClassName?: string;
  value: string;
  onChange: (next: string) => void;
  maxLength: number;
  required?: boolean;
  placeholder?: string;
  testId?: string;
  inputClassName: string;
}

const FormattedPaywallField: React.FC<FormattedPaywallFieldProps> = ({
  label,
  labelClassName = 'text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]',
  value,
  onChange,
  maxLength,
  required,
  placeholder,
  testId,
  inputClassName,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleApplyFormat = (format: 'bold' | 'italic') => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? value.length;
    const end = el?.selectionEnd ?? value.length;
    const result = applyInlineFormatToInput(value, start, end, format, maxLength);
    onChange(result.nextValue);
    window.requestAnimationFrame(() => {
      const target = inputRef.current;
      if (!target) return;
      target.focus();
      target.setSelectionRange(result.nextSelectionStart, result.nextSelectionEnd);
    });
  };

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className={`block truncate ${labelClassName}`}>{label}</label>
        <div className="inline-flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            title="Tebalkan teks terpilih (**teks** · Ctrl+B)"
            aria-label={`Bold untuk ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleApplyFormat('bold')}
            className="w-6 h-6 rounded-md bg-[#F4F1EA] dark:bg-[#272B26] hover:bg-[#E7E1D3] dark:hover:bg-[#323730] border border-[#E2DCCE] dark:border-[#383D36] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bold className="w-3 h-3" strokeWidth={2.75} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="Miringkan teks terpilih (*teks* · Ctrl+I)"
            aria-label={`Italic untuk ${label}`}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => handleApplyFormat('italic')}
            className="w-6 h-6 rounded-md bg-[#F4F1EA] dark:bg-[#272B26] hover:bg-[#E7E1D3] dark:hover:bg-[#323730] border border-[#E2DCCE] dark:border-[#383D36] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Italic className="w-3 h-3" strokeWidth={2.5} />
          </button>
        </div>
      </div>
      <input
        ref={inputRef}
        type="text"
        required={required}
        maxLength={maxLength}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && !e.altKey) {
            const key = e.key.toLowerCase();
            if (key === 'b') {
              e.preventDefault();
              handleApplyFormat('bold');
            } else if (key === 'i') {
              e.preventDefault();
              handleApplyFormat('italic');
            }
          }
        }}
        placeholder={placeholder}
        data-testid={testId}
        className={inputClassName}
      />
    </div>
  );
};

interface PromoPricingTabProps {
  currentEmail: string;
  pricingConfig: ProPricingPromoConfig;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

export const PromoPricingTab: React.FC<PromoPricingTabProps> = ({
  currentEmail,
  pricingConfig,
  onBack,
  onNotify,
}) => {
  const normalized = normalizePricingConfig(pricingConfig);

  const [monthlyAmount, setMonthlyAmount] = useState(String(normalized.monthlyAmount));
  const [monthlyNormalAmount, setMonthlyNormalAmount] = useState(
    String(normalized.monthlyNormalAmount || '')
  );
  const [yearlyAmount, setYearlyAmount] = useState(String(normalized.yearlyAmount));
  const [yearlyNormalAmount, setYearlyNormalAmount] = useState(
    String(normalized.yearlyNormalAmount || '')
  );
  const [promoBannerEnabled, setPromoBannerEnabled] = useState(normalized.promoBannerEnabled);
  const [promoBannerText, setPromoBannerText] = useState(normalized.promoBannerText);
  const [paywallHeadline, setPaywallHeadline] = useState(normalized.paywallHeadline);
  const [paywallSubheadline, setPaywallSubheadline] = useState(normalized.paywallSubheadline);
  const [monthlyBadge, setMonthlyBadge] = useState(normalized.monthlyBadge);
  const [monthlySubtitle, setMonthlySubtitle] = useState(normalized.monthlySubtitle);
  const [yearlyBadge, setYearlyBadge] = useState(normalized.yearlyBadge);
  const [yearlyHighlightNote, setYearlyHighlightNote] = useState(normalized.yearlyHighlightNote);
  const [monthlyPaymentLink, setMonthlyPaymentLink] = useState(normalized.monthlyPaymentLink);
  const [yearlyPaymentLink, setYearlyPaymentLink] = useState(normalized.yearlyPaymentLink);
  const [comparisonRows, setComparisonRows] = useState<ComparisonFeatureRow[]>(
    normalized.comparisonRows
  );

  const [promoTab, setPromoTab] = useState<'pricing' | 'posters' | 'video'>('pricing');
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedWebhook, setCopiedWebhook] = useState(false);
  const [resolvedWebhookUrl, setResolvedWebhookUrl] = useState(() =>
    typeof window !== 'undefined' ? `${window.location.origin}/api/webhooks/lynk` : '/api/webhooks/lynk'
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void getApiBaseUrl().then((base) => {
      if (!active) return;
      if (base) {
        setResolvedWebhookUrl(`${base}/api/webhooks/lynk`);
      } else if (typeof window !== 'undefined') {
        setResolvedWebhookUrl(`${window.location.origin}/api/webhooks/lynk`);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const next = normalizePricingConfig(pricingConfig);
    setMonthlyAmount(String(next.monthlyAmount));
    setMonthlyNormalAmount(next.monthlyNormalAmount > 0 ? String(next.monthlyNormalAmount) : '');
    setYearlyAmount(String(next.yearlyAmount));
    setYearlyNormalAmount(next.yearlyNormalAmount > 0 ? String(next.yearlyNormalAmount) : '');
    setPromoBannerEnabled(next.promoBannerEnabled);
    setPromoBannerText(next.promoBannerText);
    setPaywallHeadline(next.paywallHeadline);
    setPaywallSubheadline(next.paywallSubheadline);
    setMonthlyBadge(next.monthlyBadge);
    setMonthlySubtitle(next.monthlySubtitle);
    setYearlyBadge(next.yearlyBadge);
    setYearlyHighlightNote(next.yearlyHighlightNote);
    setMonthlyPaymentLink(next.monthlyPaymentLink);
    setYearlyPaymentLink(next.yearlyPaymentLink);
    setComparisonRows(next.comparisonRows);
  }, [pricingConfig]);

  const parsedMonthly = Number(monthlyAmount.replace(/[^\d]/g, '')) || 0;
  const parsedMonthlyNormal = Number(monthlyNormalAmount.replace(/[^\d]/g, '')) || 0;
  const parsedYearly = Number(yearlyAmount.replace(/[^\d]/g, '')) || 0;
  const parsedYearlyNormal = Number(yearlyNormalAmount.replace(/[^\d]/g, '')) || 0;
  const previewLifetimeSavings = Math.max(0, parsedYearlyNormal - parsedYearly);

  const applyPreset = (preset: 'promo_launch' | 'promo_gajian' | 'standard') => {
    setError(null);
    if (preset === 'standard') {
      setMonthlyAmount(String(DEFAULT_PRO_PRICING_CONFIG.monthlyAmount));
      setMonthlyNormalAmount('');
      setYearlyAmount(String(DEFAULT_PRO_PRICING_CONFIG.yearlyAmount));
      setYearlyNormalAmount(String(DEFAULT_PRO_PRICING_CONFIG.yearlyNormalAmount));
      setPromoBannerEnabled(false);
      setPromoBannerText(DEFAULT_PRO_PRICING_CONFIG.promoBannerText);
      setPaywallHeadline('');
      setPaywallSubheadline('');
      setMonthlyBadge(DEFAULT_PRO_PRICING_CONFIG.monthlyBadge);
      setMonthlySubtitle(DEFAULT_PRO_PRICING_CONFIG.monthlySubtitle);
      setYearlyBadge(DEFAULT_PRO_PRICING_CONFIG.yearlyBadge);
      setYearlyHighlightNote(DEFAULT_PRO_PRICING_CONFIG.yearlyHighlightNote);
      setComparisonRows(DEFAULT_COMPARISON_ROWS.map((r) => ({ ...r })));
      return;
    }

    if (preset === 'promo_launch') {
      setMonthlyAmount('15000');
      setMonthlyNormalAmount('25000');
      setYearlyAmount('149000');
      setYearlyNormalAmount('300000');
      setPromoBannerEnabled(true);
      setPromoBannerText(
        'PROMO PELANGGAN BARU! Pilih Berlangganan Bulanan atau langsung Lifetime — hemat hingga 50% selama masa promo.'
      );
      setPaywallHeadline('Promo Spesial CENDANA Pro — Hemat Hingga 50%!');
      setPaywallSubheadline(
        'Catat transaksi, kelola multi-wallet tanpa batas, ekspor PDF, dan pantau Dana Aset lebih cerdas dengan harga promo terbatas.'
      );
      setMonthlyBadge('PROMO 40% OFF');
      setMonthlySubtitle('Harga promo berlangganan bulanan khusus periode peluncuran.');
      setYearlyBadge('SUPER HEMAT • LIFETIME 50% OFF');
      setYearlyHighlightNote('Hemat Rp 151.000 — sekali bayar langsung aktif LIFETIME PRO');
      return;
    }

    setMonthlyAmount('19000');
    setMonthlyNormalAmount('25000');
    setYearlyAmount('180000');
    setYearlyNormalAmount('300000');
    setPromoBannerEnabled(true);
    setPromoBannerText(
      'PROMO PAYDAY CENDANA PRO! Gunakan harga spesial gajian untuk Berlangganan atau Lifetime sebelum berakhir.'
    );
    setPaywallHeadline('Promo Gajian CENDANA Pro');
    setPaywallSubheadline(
      'Investasi cerdas untuk atur gaji, Budget bulanan, dan tabungan NabungYuk!! tanpa batas.'
    );
    setMonthlyBadge('PROMO GAJIAN');
    setMonthlySubtitle('Berlangganan lebih hemat dibanding harga normal Rp 25.000/bulan.');
    setYearlyBadge('PROMO GAJIAN • LIFETIME PRO');
    setYearlyHighlightNote('Sekali bayar langsung aktif selamanya tanpa tagihan bulanan lagi');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!monthlyBadge.trim()) {
      setError('Label badge paket Bulanan tidak boleh kosong.');
      return;
    }
    if (!monthlySubtitle.trim()) {
      setError('Deskripsi promosi paket Bulanan tidak boleh kosong.');
      return;
    }
    if (!yearlyBadge.trim()) {
      setError('Label badge paket Lifetime tidak boleh kosong.');
      return;
    }
    if (!yearlyHighlightNote.trim()) {
      setError('Catatan penghematan paket Lifetime tidak boleh kosong.');
      return;
    }

    const safeMonthlyLink = sanitizeLynkPaymentUrl(monthlyPaymentLink, '');
    const safeYearlyLink = sanitizeLynkPaymentUrl(yearlyPaymentLink, '');
    if (!safeMonthlyLink || !safeYearlyLink) {
      setError('Link pembayaran Bulanan & Lifetime wajib berupa tautan resmi https://lynk.id/... yang valid.');
      return;
    }

    const cleanedRows = comparisonRows
      .map((r) => ({
        feature: r.feature.trim().slice(0, 100),
        freeValue: r.freeValue.trim().slice(0, 80),
        proValue: r.proValue.trim().slice(0, 100),
      }))
      .filter((r) => r.feature || r.freeValue || r.proValue);

    if (cleanedRows.length === 0) {
      setError('Tabel perbandingan fitur minimal harus memiliki 1 baris.');
      return;
    }
    if (cleanedRows.some((r) => !r.feature || !r.freeValue || !r.proValue)) {
      setError('Setiap baris perbandingan fitur wajib diisi lengkap (Fitur, Starter Free, dan CENDANA Pro).');
      return;
    }

    setSaving(true);
    try {
      await saveProPricingConfig(
        {
          monthlyAmount: parsedMonthly,
          monthlyNormalAmount: parsedMonthlyNormal,
          yearlyAmount: parsedYearly,
          yearlyNormalAmount: parsedYearlyNormal,
          promoBannerEnabled,
          promoBannerText: promoBannerText.trim(),
          paywallHeadline: paywallHeadline.trim(),
          paywallSubheadline: paywallSubheadline.trim(),
          monthlyBadge: monthlyBadge.trim(),
          monthlySubtitle: monthlySubtitle.trim(),
          yearlyBadge: yearlyBadge.trim(),
          yearlyHighlightNote: yearlyHighlightNote.trim(),
          monthlyPaymentLink: safeMonthlyLink,
          yearlyPaymentLink: safeYearlyLink,
          comparisonRows: cleanedRows.slice(0, 20),
        },
        currentEmail
      );
      onNotify('Harga, promosi, & perbandingan fitur CENDANA Pro tersinkron real-time ke Paywall.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan harga promo.');
    } finally {
      setSaving(false);
    }
  };

  const updateComparisonRow = (
    index: number,
    field: keyof ComparisonFeatureRow,
    value: string
  ) => {
    setComparisonRows((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, [field]: value } : row))
    );
  };

  const moveComparisonRow = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= comparisonRows.length) return;
    setComparisonRows((prev) => {
      const next = [...prev];
      const [removed] = next.splice(index, 1);
      next.splice(target, 0, removed);
      return next;
    });
  };

  const addComparisonRow = () => {
    if (comparisonRows.length >= 20) return;
    setComparisonRows((prev) => [
      ...prev,
      {
        feature: 'Fitur Baru CENDANA',
        freeValue: 'Terbatas',
        proValue: 'Tanpa batas',
      },
    ]);
  };

  const removeComparisonRow = (index: number) => {
    if (comparisonRows.length <= 1) return;
    setComparisonRows((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleConfirmReset = async () => {
    setResetting(true);
    setConfirmReset(false);
    setError(null);
    try {
      await resetProPricingConfig(currentEmail);
      onNotify('Harga & teks Paywall dikembalikan ke pengaturan standar.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mereset ke harga standar.');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Imperial Console</span>
        </button>

        {promoTab === 'pricing' && (confirmReset ? (
          <div className="inline-flex items-center gap-2">
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleConfirmReset()}
              className="h-9 px-3.5 rounded-xl bg-[#9A3A31] text-white text-xs font-bold cursor-pointer"
            >
              {resetting ? 'Mereset...' : 'Ya, Reset Standar'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-9 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] text-xs font-bold cursor-pointer"
            >
              Batal
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={saving || resetting}
            onClick={() => setConfirmReset(true)}
            data-testid="reset-pricing-btn"
            className="h-9 px-3.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Standar</span>
          </button>
        ))}
      </div>

      {/* Hero Summary */}
      <section className="rounded-3xl bg-[#1A2F23] dark:bg-[#19281F] text-white p-5 sm:p-6 space-y-4 border border-transparent dark:border-[#2C4736]">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#E8D59B]">
              SINKRONISASI HARGA &amp; PROMOSI PAYWALL
            </p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
              CENDANA Pro Promotion
            </h1>
            <p className="text-xs text-white/75 max-w-2xl">
              Setiap perubahan harga dan teks promosi di sini langsung tersinkronisasi secara real-time ke modal Upgrade CENDANA Pro semua pengguna.
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-lg text-[11px] font-extrabold uppercase whitespace-nowrap ${
              promoBannerEnabled
                ? 'bg-[#C8AD7F] text-[#16140F]'
                : 'bg-white/15 text-white/90'
            }`}
          >
            {promoBannerEnabled ? 'Banner Promo Aktif' : 'Mode Harga Normal'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-2xl bg-white/10 p-3.5">
            <p className="text-[11px] text-white/70">Harga Bulanan di Paywall</p>
            <p className="text-lg font-extrabold font-num text-white mt-0.5">
              {formatRupiah(parsedMonthly, false)}
              <span className="text-xs font-medium text-white/70"> / bln</span>
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5">
            <p className="text-[11px] text-white/70">Harga Lifetime di Paywall</p>
            <p className="text-lg font-extrabold font-num text-[#E8D59B] mt-0.5">
              {formatRupiah(parsedYearly, false)}
              <span className="text-xs font-medium text-white/70"> / selamanya</span>
            </p>
          </div>

          <div className="rounded-2xl bg-white/10 p-3.5">
            <p className="text-[11px] text-white/70">Hemat Promo Lifetime</p>
            <p className="text-lg font-extrabold font-num text-[#9EE8B7] mt-0.5">
              {previewLifetimeSavings > 0
                ? formatRupiah(previewLifetimeSavings, false)
                : 'Sekali Bayar'}
              <span className="text-xs font-medium text-white/70">
                {previewLifetimeSavings > 0 ? ' diskon' : ' · permanen'}
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Sub-Tabs for CENDANA Pro Promotion */}
      <div
        role="tablist"
        aria-label="Menu CENDANA Pro Promotion"
        className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5"
      >
        {(
          [
            { id: 'pricing', label: 'Harga & Paywall', icon: Tag },
            { id: 'posters', label: 'Poster Promosi (3 JPG)', icon: ImageIcon },
            { id: 'video', label: 'Video Promosi Sosmed', icon: Film },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = promoTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              data-testid={`promo-tab-${tab.id}`}
              onClick={() => setPromoTab(tab.id)}
              className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                active
                  ? 'bg-[#102A43] dark:bg-[#C8AD7F] border-transparent text-white dark:text-[#16140F] shadow-xs'
                  : 'bg-white dark:bg-[#1B1D1A] border-[#EAE6DC] dark:border-[#2E312C] text-[#5E594F] dark:text-[#C5C0B5] hover:border-[#C8AD7F]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {promoTab === 'posters' ? (
        <PromoPostersGallery onNotify={onNotify} />
      ) : promoTab === 'video' ? (
        <DeveloperMediaStudio
          mode="video"
          developerEmail={currentEmail}
          onNotify={onNotify}
        />
      ) : (
        <>
          {/* Quick Presets */}
          <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589] mr-1">
          Template Cepat:
        </span>
        <button
          type="button"
          onClick={() => applyPreset('promo_launch')}
          className="px-3 py-1.5 rounded-xl bg-[#FAF3DF] dark:bg-[#2B2413] border border-[#E7DAB7] dark:border-[#493D1E] text-xs font-bold text-[#7A5E18] dark:text-[#E8D59B] cursor-pointer"
        >
          Promo Pelanggan Baru (50%)
        </button>
        <button
          type="button"
          onClick={() => applyPreset('promo_gajian')}
          className="px-3 py-1.5 rounded-xl bg-[#EAF3EC] dark:bg-[#1B2D20] border border-[#C8E1CE] dark:border-[#2D4D35] text-xs font-bold text-[#081B2C] dark:text-[#86EFAC] cursor-pointer"
        >
          Promo Gajian
        </button>
        <button
          type="button"
          onClick={() => applyPreset('standard')}
          className="px-3 py-1.5 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-bold text-[#5E594F] dark:text-[#C5C0B5] cursor-pointer"
        >
          Tarif Standar (25rb / 225rb Lifetime)
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-[#FDECEB] dark:bg-[#3A201E] border border-[#F3C6C2] dark:border-[#5D312E] p-4 text-xs font-medium text-[#9A3A31] dark:text-[#F5B0A8]">
          {error}
        </div>
      )}

      {/* Main Editor Form */}
      <form onSubmit={handleSave} className="space-y-5">
        {/* SECTION 1: HARGA & LINK PEMBAYARAN */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Tag className="w-4 h-4 text-[#081B2C] dark:text-[#E2BC59]" />
            <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              1. Nominal Harga Langganan &amp; Tautan Lynk.id
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
                Harga Bulanan Aktif (Rp) *
              </label>
              <input
                type="number"
                required
                min={0}
                max={100000000}
                value={monthlyAmount}
                onChange={(e) => setMonthlyAmount(e.target.value)}
                data-testid="promo-monthly-amount-input"
                className="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/35"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
                Harga Coret Bulanan (Opsional, 0 = sembunyi)
              </label>
              <input
                type="number"
                min={0}
                max={100000000}
                value={monthlyNormalAmount}
                onChange={(e) => setMonthlyNormalAmount(e.target.value)}
                placeholder="Contoh: 25000 atau kosongkan"
                className="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
                Harga Lifetime Aktif (Rp · Sekali Bayar) *
              </label>
              <input
                type="number"
                required
                min={0}
                max={100000000}
                value={yearlyAmount}
                onChange={(e) => setYearlyAmount(e.target.value)}
                data-testid="promo-lifetime-amount-input"
                className="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/35"
              />
              <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589]">
                Tampil di Paywall sebagai paket <strong>LIFETIME PRO</strong> sekali bayar selamanya
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
                Harga Coret Lifetime (Opsional, 0 = sembunyi)
              </label>
              <input
                type="number"
                min={0}
                max={100000000}
                value={yearlyNormalAmount}
                onChange={(e) => setYearlyNormalAmount(e.target.value)}
                placeholder="Contoh: 300000"
                className="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
                Link Checkout Lynk.id Bulanan (Berlangganan)
              </label>
              <input
                type="url"
                required
                maxLength={300}
                value={monthlyPaymentLink}
                onChange={(e) => setMonthlyPaymentLink(e.target.value)}
                placeholder="https://lynk.id/username/produk-bulanan"
                className="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-xs font-mono text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
                Link Checkout Lynk.id Lifetime
              </label>
              <input
                type="url"
                required
                maxLength={300}
                value={yearlyPaymentLink}
                onChange={(e) => setYearlyPaymentLink(e.target.value)}
                placeholder="https://lynk.id/username/produk-lifetime"
                className="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-xs font-mono text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />
            </div>
          </div>

          {(isDefaultPlaceholderPaymentLink(monthlyPaymentLink) ||
            isDefaultPlaceholderPaymentLink(yearlyPaymentLink)) && (
            <div className="rounded-2xl bg-[#FAF3DF] dark:bg-[#2C2412] border border-[#E6D49A] dark:border-[#53421B] px-4 py-3 flex items-start gap-2.5 text-xs text-[#7A5E18] dark:text-[#F4D98D]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#C8AD7F]" />
              <p className="leading-relaxed">
                Tautan checkout masih memakai contoh placeholder. Ganti kedua kolom di atas dengan link produk digital <strong>Lynk.id</strong> milik Anda sebelum publish agar tombol bayar langsung mengarah ke halaman Lynk.id Anda.
              </p>
            </div>
          )}

          {/* Lynk.id Webhook Integration Info Card */}
          <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#222520] border border-[#E4DFD3] dark:border-[#32362F] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-[#081B2C] dark:text-[#86EFAC]" />
                <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Integrasi Webhook Lynk.id (Aktivasi Pro Otomatis)
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#EAF3EC] dark:bg-[#1B2D20] text-[10px] font-bold text-[#081B2C] dark:text-[#86EFAC]">
                POST · X-Lynk-Signature
              </span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-[#171A16] border border-[#DFD9CC] dark:border-[#31362F] text-[11px] font-mono text-[#1F1D18] dark:text-[#E8D59B] break-all">
                {resolvedWebhookUrl}
              </code>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(resolvedWebhookUrl);
                    setCopiedWebhook(true);
                    window.setTimeout(() => setCopiedWebhook(false), 2000);
                  } catch {
                    // ignore clipboard error
                  }
                }}
                className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#D4CEC0] dark:border-[#3A3F38] hover:bg-[#F4F1EA] text-xs font-bold text-[#081B2C] dark:text-[#86EFAC] inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedWebhook ? 'URL Tersalin' : 'Salin URL Webhook'}</span>
              </button>
            </div>

            <ol className="text-[11px] text-[#5E594F] dark:text-[#A8A396] space-y-1 list-decimal pl-4 leading-relaxed">
              <li>
                Tempel URL Webhook di atas pada Dashboard Lynk.id → <strong>Settings → Integrations → Webhooks</strong>.
              </li>
              <li>
                Salin <strong>Merchant Key</strong> dari Lynk.id lalu simpan sebagai secret server <code className="font-mono font-semibold">LYNK_MERCHANT_KEY</code>.
              </li>
              <li>
                Pastikan kolom <strong>Email Pembeli</strong> diaktifkan di produk Lynk.id agar akun CENDANA otomatis naik ke Pro setelah bayar.
              </li>
            </ol>

            {(resolvedWebhookUrl.includes('ais-dev-') || resolvedWebhookUrl.includes('ais-pre-')) && (
              <p className="rounded-xl bg-[#FAF3DF] dark:bg-[#2C2412] border border-[#E6D49A] dark:border-[#53421B] px-3 py-2 text-[11px] text-[#7A5E18] dark:text-[#F4D98D] leading-relaxed">
                <strong>Catatan:</strong> URL <code className="font-mono">ais-dev / ais-pre</code> milik AI Studio mengembalikan <strong>HTTP 302</strong> untuk server luar (seperti Lynk.id). Untuk webhook otomatis aktif, deploy <strong>ZIP Source Code</strong> ke Cloud Run (akses publik) atau Node.js App cPanel, lalu gunakan URL publik tersebut.
              </p>
            )}
          </div>
        </section>

        {/* SECTION 2: KATA-KATA PROMOSI */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#C8AD7F]" />
              <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                2. Kata-Kata &amp; Materi Promosi Paywall
              </h2>
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={promoBannerEnabled}
                onChange={(e) => setPromoBannerEnabled(e.target.checked)}
                data-testid="promo-banner-toggle"
                className="w-4 h-4 accent-[#081B2C] rounded cursor-pointer"
              />
              <span>Tampilkan Banner Promo di Paywall</span>
            </label>
          </div>

          <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#222520] border border-[#E6E1D5] dark:border-[#32362F] px-3.5 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#5E594F] dark:text-[#A8A396]">
            <span className="inline-flex items-center gap-1 font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              <Bold className="w-3 h-3" />
              <Italic className="w-3 h-3" />
              <span>Format Teks Paywall:</span>
            </span>
            <span>
              Sorot teks lalu klik <strong>B</strong> / <em>I</em> (atau <kbd className="px-1 py-0.5 rounded bg-white dark:bg-[#1B1D1A] border border-[#DFD9CC] dark:border-[#343832] font-mono text-[10px]">Ctrl+B</kbd> / <kbd className="px-1 py-0.5 rounded bg-white dark:bg-[#1B1D1A] border border-[#DFD9CC] dark:border-[#343832] font-mono text-[10px]">Ctrl+I</kbd>), bisa juga ketik <code className="font-mono font-semibold text-[#1F1D18] dark:text-[#E8D59B]">**tebal**</code> &amp; <code className="font-mono font-semibold text-[#1F1D18] dark:text-[#E8D59B]">*miring*</code>.
            </span>
          </div>

          <div className="space-y-3.5">
            <FormattedPaywallField
              label="Teks Banner Promo Utama"
              value={promoBannerText}
              onChange={setPromoBannerText}
              maxLength={180}
              placeholder="Contoh: **PROMO SPESIAL!** Diskon hingga *50%* hanya minggu ini."
              testId="promo-banner-text-input"
              inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/35"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormattedPaywallField
                label="Judul Promosi Paywall (Opsional)"
                value={paywallHeadline}
                onChange={setPaywallHeadline}
                maxLength={120}
                placeholder="Kosongkan untuk judul otomatis sesuai fitur"
                testId="promo-headline-input"
                inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />

              <FormattedPaywallField
                label="Subjudul / Ajakan Promosi (Opsional)"
                value={paywallSubheadline}
                onChange={setPaywallSubheadline}
                maxLength={260}
                placeholder="Kosongkan untuk deskripsi otomatis fitur"
                testId="promo-subheadline-input"
                inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />

              <FormattedPaywallField
                label="Badge Kartu Bulanan *"
                value={monthlyBadge}
                onChange={setMonthlyBadge}
                required
                maxLength={60}
                placeholder="Contoh: 30 Hari atau **PROMO 40% OFF**"
                inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />

              <FormattedPaywallField
                label="Badge Sorotan Kartu Lifetime *"
                value={yearlyBadge}
                onChange={setYearlyBadge}
                required
                maxLength={60}
                placeholder="Contoh: SEKALI BAYAR • LIFETIME PRO"
                inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />

              <FormattedPaywallField
                label="Keterangan Promo Paket Bulanan *"
                value={monthlySubtitle}
                onChange={setMonthlySubtitle}
                required
                maxLength={180}
                inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />

              <FormattedPaywallField
                label="Poin Hemat Paket Lifetime *"
                value={yearlyHighlightNote}
                onChange={setYearlyHighlightNote}
                required
                maxLength={140}
                inputClassName="w-full h-10 px-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#232622] border border-[#E4DFD3] dark:border-[#353933] text-sm text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
              />
            </div>
          </div>
        </section>

        {/* SECTION 3: TABEL PERBANDINGAN FITUR FREE VS KASBON PRO */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <ListChecks className="w-4 h-4 text-[#081B2C] dark:text-[#E2BC59]" />
              <div>
                <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  3. Perbandingan Fitur Free vs CENDANA Pro (Sarana Promosi)
                </h2>
                <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                  Sesuaikan daftar fitur unggulan untuk meyakinkan pengguna upgrade ke CENDANA Pro (maks. 20 baris)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setComparisonRows(DEFAULT_COMPARISON_ROWS.map((r) => ({ ...r })))}
                className="h-8 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5D9] text-[11px] font-bold text-[#5E594F] dark:text-[#C8C3B8] cursor-pointer"
              >
                Reset Tabel
              </button>
              <button
                type="button"
                disabled={comparisonRows.length >= 20}
                onClick={addComparisonRow}
                data-testid="add-comparison-row-btn"
                className="h-8 px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Baris</span>
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            {comparisonRows.map((row, idx) => (
              <div
                key={idx}
                data-testid={`comparison-editor-row-${idx}`}
                className="rounded-2xl bg-[#FAF8F4] dark:bg-[#222520] border border-[#E6E1D5] dark:border-[#32362F] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                    Baris #{idx + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveComparisonRow(idx, -1)}
                      aria-label={`Geser baris ${idx + 1} ke atas`}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#353933] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === comparisonRows.length - 1}
                      onClick={() => moveComparisonRow(idx, 1)}
                      aria-label={`Geser baris ${idx + 1} ke bawah`}
                      className="w-7 h-7 rounded-lg bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#353933] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={comparisonRows.length <= 1}
                      onClick={() => removeComparisonRow(idx)}
                      aria-label={`Hapus baris ${idx + 1}`}
                      className="w-7 h-7 rounded-lg bg-[#FDECEB] dark:bg-[#3A201E] text-[#9A3A31] dark:text-[#F5B0A8] flex items-center justify-center disabled:opacity-35 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  <FormattedPaywallField
                    label="Nama Fitur *"
                    labelClassName="text-[10px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]"
                    value={row.feature}
                    onChange={(next) => updateComparisonRow(idx, 'feature', next)}
                    required
                    maxLength={100}
                    placeholder="Contoh: AI Advisor & Scan Struk"
                    inputClassName="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#353933] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/30"
                  />
                  <FormattedPaywallField
                    label="Starter Free *"
                    labelClassName="text-[10px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]"
                    value={row.freeValue}
                    onChange={(next) => updateComparisonRow(idx, 'freeValue', next)}
                    required
                    maxLength={80}
                    placeholder="Contoh: Maks. 3 dompet"
                    inputClassName="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#353933] text-xs text-[#5E594F] dark:text-[#C5C0B5] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/30"
                  />
                  <FormattedPaywallField
                    label="CENDANA Pro *"
                    labelClassName="text-[10px] font-bold uppercase tracking-wider text-[#081B2C] dark:text-[#86EFAC]"
                    value={row.proValue}
                    onChange={(next) => updateComparisonRow(idx, 'proValue', next)}
                    required
                    maxLength={100}
                    placeholder="Contoh: Tanpa batas"
                    inputClassName="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#C8DEC9] dark:border-[#2F4B36] text-xs font-bold text-[#081B2C] dark:text-[#86EFAC] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/30"
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* SECTION 4: LIVE MINI PREVIEW */}
        <section className="rounded-3xl bg-[#FAF8F4] dark:bg-[#191C18] border border-[#E4DEC9] dark:border-[#2E322B] p-5 space-y-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#C8AD7F]" />
            <h2 className="text-xs font-extrabold uppercase tracking-wider text-[#6B665B] dark:text-[#9A9589]">
              Pratinjau Tampilan Paywall Pengguna
            </h2>
          </div>

          {(paywallHeadline.trim() || paywallSubheadline.trim()) && (
            <div className="rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#2E322C] px-4 py-3 space-y-1">
              {paywallHeadline.trim() && (
                <p
                  className={`text-sm sm:text-base tracking-tight text-[#1A1916] dark:text-[#F8FAFC] ${
                    hasBoldFormatting(paywallHeadline) ? 'font-medium' : 'font-extrabold'
                  }`}
                >
                  {renderFormattedText(paywallHeadline)}
                </p>
              )}
              {paywallSubheadline.trim() && (
                <p className="text-xs text-[#5E594F] dark:text-[#A8A396] leading-relaxed">
                  {renderFormattedText(paywallSubheadline)}
                </p>
              )}
            </div>
          )}

          {promoBannerEnabled && promoBannerText.trim() && (
            <div
              className={`rounded-2xl bg-[#FAF3DF] dark:bg-[#2C2412] border border-[#E6D49A] dark:border-[#53421B] px-4 py-2.5 flex items-center gap-2 text-xs text-[#7A5E18] dark:text-[#F4D98D] ${
                hasBoldFormatting(promoBannerText) ? 'font-medium' : 'font-bold'
              }`}
            >
              <Crown className="w-4 h-4 shrink-0" />
              <span>{renderFormattedText(promoBannerText)}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#2E322C] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Paket Bulanan
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md bg-[#F4F1EA] dark:bg-[#272A25] text-[10px] ${
                    hasBoldFormatting(monthlyBadge) ? 'font-normal' : 'font-bold'
                  }`}
                >
                  {renderFormattedText(monthlyBadge || '30 Hari')}
                </span>
              </div>
              <div className="flex items-baseline gap-2 font-num">
                <span className="text-xl font-extrabold text-[#1F1D18] dark:text-white">
                  {formatRupiah(parsedMonthly, false)}
                </span>
                <span className="text-[11px] text-[#6B665B]">/ bulan</span>
                {parsedMonthlyNormal > parsedMonthly && (
                  <span className="text-xs line-through text-[#8C867A]">
                    {formatRupiah(parsedMonthlyNormal, false)}
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589]">
                {renderFormattedText(monthlySubtitle)}
              </p>
            </div>

            <div className="rounded-2xl bg-white dark:bg-[#1E211D] border-2 border-[#081B2C] dark:border-[#C8AD7F] p-4 space-y-1.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Paket Lifetime
                </span>
                <span
                  className={`px-2 py-0.5 rounded-md bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[10px] ${
                    hasBoldFormatting(yearlyBadge) ? 'font-normal' : 'font-extrabold'
                  }`}
                >
                  {renderFormattedText(yearlyBadge || 'LIFETIME PRO')}
                </span>
              </div>
              <div className="flex items-baseline gap-2 flex-wrap font-num">
                <span className="text-xl font-extrabold text-[#081B2C] dark:text-[#E8D59B]">
                  {formatRupiah(parsedYearly, false)}
                </span>
                <span className="text-[11px] text-[#6B665B]">/ sekali bayar</span>
                {parsedYearlyNormal > parsedYearly && (
                  <span className="text-xs line-through text-[#8C867A]">
                    {formatRupiah(parsedYearlyNormal, false)}
                  </span>
                )}
              </div>
              <p className="text-[11px] font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                Aktif selamanya tanpa biaya bulanan lagi
              </p>
              <p className="text-[11px] text-[#081B2C] dark:text-[#86EFAC] font-medium">
                ✓ {renderFormattedText(yearlyHighlightNote)}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#1E211D] border border-[#E4DFD3] dark:border-[#2E322C] overflow-hidden">
            <div className="px-3.5 py-2.5 bg-[#F6F3EC] dark:bg-[#222621] border-b border-[#E4DFD3] dark:border-[#2E322C] text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Pratinjau Tabel Perbandingan Fitur Free vs CENDANA Pro
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[#EFEBE2] dark:border-[#282B26] text-[10px] font-bold uppercase text-[#7A7468] dark:text-[#9A9589]">
                    <th className="py-2 px-3">Fitur</th>
                    <th className="py-2 px-2">Starter Free</th>
                    <th className="py-2 px-3 text-[#081B2C] dark:text-[#E2BC59]">CENDANA Pro</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3EFE6] dark:divide-[#262924]">
                  {comparisonRows.map((row, idx) => (
                    <tr key={idx}>
                      <td
                        className={`py-2 px-3 text-[#1F1D18] dark:text-[#EAE6DC] ${
                          hasBoldFormatting(row.feature) ? 'font-normal' : 'font-semibold'
                        }`}
                      >
                        {row.feature ? renderFormattedText(row.feature) : '-'}
                      </td>
                      <td className="py-2 px-2 text-[#6B665B] dark:text-[#9A9589]">
                        {row.freeValue ? renderFormattedText(row.freeValue) : '-'}
                      </td>
                      <td
                        className={`py-2 px-3 text-[#081B2C] dark:text-[#86EFAC] ${
                          hasBoldFormatting(row.proValue) ? 'font-normal' : 'font-bold'
                        }`}
                      >
                        ✓ {row.proValue ? renderFormattedText(row.proValue) : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving || resetting}
            data-testid="save-promo-pricing-btn"
            className="h-11 px-6 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:opacity-95 text-white dark:text-[#16140F] text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            <span>Simpan &amp; Sinkronkan ke Paywall</span>
          </button>
        </div>
      </form>
        </>
      )}
    </div>
  );
};
