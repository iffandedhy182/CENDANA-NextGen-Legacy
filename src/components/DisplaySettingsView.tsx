import React from 'react';
import {
  ArrowLeft,
  Check,
  Monitor,
  MonitorSmartphone,
  Moon,
  Smartphone,
  Sparkles,
  Sun,
  Type,
} from 'lucide-react';
import {
  FONT_SCALE_OPTIONS,
  HEADER_CARD_THEMES,
  HEADER_FONT_OPTIONS,
  PAPER_TONES,
  type DisplayPreferences,
  type FontScaleOption,
  type HeaderCardTheme,
  type HeaderFontFamily,
  type LayoutMode,
  type PaperTone,
  type ThemeMode,
} from '../utils/displayPreferences';
import { useFounderPrivateModules } from '../services/privateModuleBridge';

interface DisplaySettingsViewProps {
  prefs: DisplayPreferences;
  effectiveDark: boolean;
  isSuperuser?: boolean;
  isLifetime?: boolean;
  isPro?: boolean;
  isConcierge?: boolean;
  isFounder?: boolean;
  onChangePrefs: (patch: Partial<DisplayPreferences>) => void;
  onNotify?: (msg: string) => void;
  onBack: () => void;
}

const THEME_OPTIONS: Array<{
  id: ThemeMode;
  label: string;
  subtitle: string;
}> = [
  { id: 'light', label: 'Terang', subtitle: 'Jernih siang hari' },
  { id: 'dark', label: 'Gelap', subtitle: 'Teduh di mata' },
  { id: 'system', label: 'Sistem', subtitle: 'Ikut perangkat' },
];

const LAYOUT_MODE_OPTIONS: Array<{
  id: LayoutMode;
  label: string;
  badge?: string;
  description: string;
  icon: 'mobile' | 'adaptive' | 'web';
}> = [
  {
    id: 'mobile',
    label: 'Mode Mobile',
    description:
      'Bingkai ringkas seperti aplikasi ponsel dengan navigasi satu tangan. Dirancang khusus untuk pengalaman mobile CENDANA.',
    icon: 'mobile',
  },
  {
    id: 'adaptive',
    label: 'Adaptif',
    badge: 'Default',
    description:
      'Otomatis mendeteksi dan menyesuaikan lebar layar perangkat (ponsel, tablet, maupun desktop) secara proporsional.',
    icon: 'adaptive',
  },
  {
    id: 'web',
    label: 'Mode Web',
    description:
      'Tampilan layar lebar penuh agar grafik, tabel, dan ringkasan keuangan di laptop terasa lebih lapang.',
    icon: 'web',
  },
];

export const DisplaySettingsView: React.FC<DisplaySettingsViewProps> = ({
  prefs,
  effectiveDark,
  isSuperuser = false,
  isLifetime = false,
  isPro = false,
  isConcierge = false,
  isFounder = false,
  onChangePrefs,
  onNotify,
  onBack,
}) => {
  const [activeSubView, setActiveSubView] = React.useState<'main' | 'theme' | 'font' | 'layout'>('main');
  const isFounderUser = Boolean(isFounder || (isSuperuser && !isConcierge));
  const { modules: privateModules } = useFounderPrivateModules(isFounderUser);
  const PrivateCasteSelector = isFounderUser ? privateModules?.ImperialSixThemeSelector : undefined;

  const allowedThemes = React.useMemo(() => {
    if (isFounderUser) {
      return HEADER_CARD_THEMES.filter(t => t.id === 'role_default');
    }
    if (isConcierge) {
      return HEADER_CARD_THEMES.filter(t => 
        t.id === 'executive_silver' ||
        t.id === 'executive_teal' ||
        t.id === 'executive_amethyst'
      );
    }
    if (isLifetime) {
      return HEADER_CARD_THEMES.filter(t => 
        t.id === 'role_default' ||
        t.id === 'royal_heritage' ||
        t.id === 'royal_midnight' ||
        t.id === 'champagne_gold' ||
        t.id === 'royal_legacy' ||
        t.id === 'eternal_champagne' ||
        t.id === 'prestige_titanium'
      );
    }
    if (isPro) {
      return HEADER_CARD_THEMES.filter(t => 
        t.id === 'role_default' ||
        t.id === 'royal_heritage' ||
        t.id === 'royal_midnight' ||
        t.id === 'champagne_gold'
      );
    }
    // Free: Royal Navy, Warm Ivory + role_default
    return HEADER_CARD_THEMES.filter(t => 
      t.id === 'role_default' ||
      t.id === 'emerald_forest' ||
      t.id === 'warm_ivory'
    );
  }, [isSuperuser, isFounder, isConcierge, isLifetime, isPro]);

  React.useEffect(() => {
    const isAllowed = allowedThemes.some(t => t.id === prefs.headerCardTheme);
    if (!isAllowed && prefs.headerCardTheme !== 'role_default') {
      onChangePrefs({ headerCardTheme: 'role_default' });
    }
  }, [allowedThemes, prefs.headerCardTheme, onChangePrefs]);

  const activeThemeLabel = THEME_OPTIONS.find((t) => t.id === prefs.themeMode)?.label || 'Terang';
  const activePaperLabel = PAPER_TONES.find((p) => p.id === prefs.paperTone)?.label || 'Linen';
  const activeHeaderThemeLabel = HEADER_CARD_THEMES.find((h) => h.id === prefs.headerCardTheme)?.label || 'Role Default';

  const activeFontOpt = FONT_SCALE_OPTIONS.find((o) => o.value === prefs.fontScale);
  const activeFontSummary = activeFontOpt ? `${activeFontOpt.value} px (${activeFontOpt.badge})` : '15 px';

  const activeLayoutOpt = LAYOUT_MODE_OPTIONS.find((l) => l.id === prefs.layoutMode);
  const activeLayoutSummary = activeLayoutOpt ? activeLayoutOpt.label : 'Adaptif';

  const handleSelectTheme = (themeMode: ThemeMode) => {
    onChangePrefs({ themeMode });
  };

  const handleSelectPaper = (paperTone: PaperTone) => {
    onChangePrefs({ paperTone });
  };

  const handleSelectFont = (fontScale: FontScaleOption) => {
    onChangePrefs({ fontScale });
  };

  const handleSelectLayout = (layoutMode: LayoutMode) => {
    onChangePrefs({ layoutMode });
  };

  const handleSelectHeaderTheme = (headerCardTheme: HeaderCardTheme) => {
    onChangePrefs({ headerCardTheme });
  };

  const handleSelectHeaderFont = (headerFontFamily: HeaderFontFamily) => {
    onChangePrefs({ headerFontFamily });
  };

  if (activeSubView === 'theme') {
    return (
      <div className="space-y-5" data-testid="theme-selector-subview">
        <button
          type="button"
          onClick={() => setActiveSubView('main')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#102A43] dark:hover:text-[#E2BC59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Tampilan</span>
        </button>

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
            Theme Selector
          </h1>
          <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-1">
            Pilih mode terang/gelap, background kertas khas CENDANA, ukuran huruf header, dan warna kartu sesuai preferensi Anda.
          </p>
        </div>

        {PrivateCasteSelector && (
          <PrivateCasteSelector
            onSelectCaste={(casteName, materialName) => {
              if (prefs.headerCardTheme !== 'role_default') {
                onChangePrefs({ headerCardTheme: 'role_default' });
              }
              onNotify?.(`${casteName} · ${materialName} aktif.`);
            }}
          />
        )}

        {/* Mode Aplikasi & Background Kertas */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 space-y-5">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#102A43] text-[#E8D59B] flex items-center justify-center shrink-0">
              <Sun className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Mode Aplikasi
              </h2>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-relaxed">
                Tersimpan khusus di perangkat yang Anda pakai saat ini.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {THEME_OPTIONS.map((option) => {
              const active = prefs.themeMode === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => handleSelectTheme(option.id)}
                  data-testid={`display-theme-${option.id}`}
                  aria-pressed={active}
                  className={`text-left rounded-2xl p-2.5 sm:p-3 border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#EEF5F0] dark:bg-[#1F2D23] border-2 border-[#102A43] dark:border-[#C8AD7F] shadow-xs'
                      : 'bg-[#FAF8F3] dark:bg-[#151714] border-[#EAE6DC] dark:border-[#2C302A] hover:border-[#C8AD7F]/60'
                  }`}
                >
                  <div className="relative h-12 rounded-xl overflow-hidden border border-[#E5DFD2] dark:border-[#323630] mb-2.5">
                    {option.id === 'light' && (
                      <div className="w-full h-full bg-[#FAF8F3] p-2 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="w-6 h-1.5 rounded-full bg-[#102A43]" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#C8AD7F]" />
                        </div>
                        <span className="w-10 h-1.5 rounded-full bg-[#D7D1C4]" />
                      </div>
                    )}
                    {option.id === 'dark' && (
                      <div className="w-full h-full bg-[#141714] p-2 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="w-6 h-1.5 rounded-full bg-[#4B8557]" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#E2BC59]" />
                        </div>
                        <span className="w-10 h-1.5 rounded-full bg-[#363A34]" />
                      </div>
                    )}
                    {option.id === 'system' && (
                      <div className="w-full h-full bg-gradient-to-r from-[#FAF8F3] via-[#E2DFD4] to-[#141714] p-2 flex flex-col justify-between">
                        <div className="flex items-center justify-between">
                          <span className="w-6 h-1.5 rounded-full bg-[#102A43]" />
                          <span className="w-2.5 h-2.5 rounded-full bg-[#E2BC59]" />
                        </div>
                        <span className="w-10 h-1.5 rounded-full bg-[#6B665B]" />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                      {option.label}
                    </span>
                    {active && <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#E2BC59]" />}
                  </div>
                  <p className="text-[10px] text-[#6B665B] dark:text-[#A39E93] mt-0.5">
                    {option.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="space-y-3 pt-3 border-t border-[#F0ECE3] dark:border-[#282B27]">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Warna Background Kertas CENDANA
                </p>
                <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93]">
                  Memberikan nuansa hangat buku kas tradisional atau bersih modern.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {PAPER_TONES.map((tone) => {
                const active = prefs.paperTone === tone.id;
                return (
                  <button
                    key={tone.id}
                    type="button"
                    onClick={() => handleSelectPaper(tone.id)}
                    data-testid={`paper-tone-${tone.id}`}
                    aria-pressed={active}
                    className={`text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#EEF5F0] dark:bg-[#1F2D23] border-2 border-[#102A43] dark:border-[#C8AD7F] shadow-xs'
                        : 'bg-[#FAF8F3] dark:bg-[#151714] border-[#EAE6DC] dark:border-[#2C302A] hover:border-[#102A43]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        data-founder-preserve-bg="true"
                        className="w-6 h-6 rounded-full border shadow-2xs"
                        style={{
                          backgroundColor: tone.swatchHex,
                          borderColor: tone.borderHex,
                        }}
                      />
                      {active && <Check className="w-3.5 h-3.5 text-[#102A43] dark:text-[#E2BC59]" />}
                    </div>
                    <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                      {tone.label}
                    </p>
                    <p className="text-[10px] text-[#6B665B] dark:text-[#A39E93] mt-0.5">
                      {tone.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Warna Kartu Header & Kombinasi Font */}
        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 space-y-5">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#E4F5F0] dark:bg-[#102A43] border border-[#BCE8DD] dark:border-[#234E44] text-[#102A43] dark:text-[#E8D59B] flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Warna Kartu Header &amp; Kombinasi Font
              </h2>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-relaxed">
                Selaraskan warna kartu header, Neraca CENDANA, dan navigation bar otomatis per role atau pilih tema warna eksklusif sesuai entitlement Anda.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-xs font-bold text-[#8C6D1F] dark:text-[#E2BC59]">
              Pilih Tema Warna Kartu Header
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {allowedThemes.map((theme) => {
                const active = prefs.headerCardTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectHeaderTheme(theme.id)}
                    data-testid={`header-theme-${theme.id}`}
                    aria-pressed={active}
                    className={`text-left rounded-2xl p-3 border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#EEF5F0] dark:bg-[#1F2D23] border-2 border-[#102A43] dark:border-[#C8AD7F] shadow-xs'
                        : 'bg-[#FAF8F3] dark:bg-[#151714] border-[#EAE6DC] dark:border-[#2C302A] hover:border-[#102A43]/50 dark:hover:border-[#C8AD7F]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                        {theme.label}
                      </p>
                      <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93] truncate mt-0.5">
                        {theme.subtitle}
                      </p>
                    </div>
                    {active && (
                      <Check className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-[#F0ECE3] dark:border-[#282B27]">
            <p className="text-xs font-bold text-[#8C6D1F] dark:text-[#E2BC59]">
              Kombinasi Gaya Font Header
            </p>
            <div className="grid grid-cols-3 gap-2">
              {HEADER_FONT_OPTIONS.map((font) => {
                const active = prefs.headerFontFamily === font.id;
                return (
                  <button
                    key={font.id}
                    type="button"
                    onClick={() => handleSelectHeaderFont(font.id)}
                    data-testid={`header-font-${font.id}`}
                    aria-pressed={active}
                    className={`text-left rounded-2xl p-3 border transition-all cursor-pointer ${
                      active
                        ? 'bg-[#102A43] dark:bg-[#C8AD7F] border-[#102A43] dark:border-[#C8AD7F] text-white dark:text-[#16140F] shadow-sm'
                        : 'bg-[#FAF8F3] dark:bg-[#151714] border-[#EAE6DC] dark:border-[#2C302A] hover:border-[#102A43]/50 text-[#1F1D18] dark:text-[#F3F1EB]'
                    }`}
                  >
                    <p className="text-xs font-extrabold truncate">
                      {font.label}
                    </p>
                    <p className={`text-[10px] mt-1 truncate ${active ? 'text-white/85 dark:text-[#16140F]/80' : 'text-[#6B665B] dark:text-[#A39E93]'}`}>
                      {font.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (activeSubView === 'font') {
    return (
      <div className="space-y-5" data-testid="font-scale-subview">
        <button
          type="button"
          onClick={() => setActiveSubView('main')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#102A43] dark:hover:text-[#E2BC59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Tampilan</span>
        </button>

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
            Skala Huruf
          </h1>
          <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-1">
            Menyesuaikan kenyamanan baca di seluruh halaman CENDANA.
          </p>
        </div>

        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] text-[#8C6D1F] dark:text-[#E8C563] flex items-center justify-center shrink-0">
              <Type className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Pilih Ukuran Huruf
              </h2>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-relaxed">
                Berlaku langsung secara instan.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {FONT_SCALE_OPTIONS.map((opt) => {
              const active = prefs.fontScale === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => handleSelectFont(opt.value)}
                  data-testid={`display-font-${opt.value}`}
                  aria-pressed={active}
                  className={`text-left rounded-2xl p-3.5 border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#102A43] dark:bg-[#C8AD7F] border-[#102A43] dark:border-[#C8AD7F] text-white dark:text-[#16140F] shadow-sm'
                      : 'bg-[#FAF8F3] dark:bg-[#151714] border-[#EAE6DC] dark:border-[#2C302A] hover:border-[#102A43]/50 dark:hover:border-[#C8AD7F]/60 text-[#1F1D18] dark:text-[#F3F1EB]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-base font-extrabold font-num leading-none">
                      {opt.value} px
                    </span>
                    <span
                      className={`text-[11px] font-bold ${
                        active
                          ? 'text-[#E8D59B] dark:text-[#16140F]/80'
                          : 'text-[#102A43] dark:text-[#E2BC59]'
                      }`}
                    >
                      {opt.badge}
                    </span>
                  </div>
                  <p
                    className={`text-[11px] mt-1.5 leading-snug ${
                      active
                        ? 'text-white/85 dark:text-[#16140F]/80'
                        : 'text-[#6B665B] dark:text-[#A39E93]'
                    }`}
                  >
                    {opt.subtitle}
                  </p>
                </button>
              );
            })}
          </div>

          {/* Live Sample Transaction Preview */}
          <div className="rounded-2xl bg-[#FAF8F3] dark:bg-[#151714] border border-[#EAE6DC] dark:border-[#2C302A] p-4 space-y-2">
            <p className="text-xs font-bold text-[#8C6D1F] dark:text-[#E2BC59]">
              Contoh Tampilan Catatan
            </p>
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                  Belanja Kebutuhan Rumah
                </p>
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] truncate mt-0.5">
                  Pos Harian · Bank Mandiri · Hari ini
                </p>
              </div>
              <div className="text-right shrink-0 font-num">
                <p className="text-sm font-extrabold text-[#9A3A31] dark:text-[#F5B0A8]">
                  -Rp 425.000
                </p>
                <p className="text-xs font-bold text-[#102A43] dark:text-[#7BC48B] mt-0.5">
                  +Rp 6.200.000
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (activeSubView === 'layout') {
    return (
      <div className="space-y-5" data-testid="layout-mode-subview">
        <button
          type="button"
          onClick={() => setActiveSubView('main')}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#102A43] dark:hover:text-[#E2BC59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Tampilan</span>
        </button>

        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
            Mode Tampilan
          </h1>
          <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-1">
            Khusus browser pada perangkat ini. Default aktif adalah Mode Adaptif.
          </p>
        </div>

        <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 space-y-4">
          <div className="flex items-start gap-3">
            <span className="w-11 h-11 rounded-2xl bg-[#EDF3F7] dark:bg-[#1A252E] border border-[#CBD8E4] dark:border-[#2C3E4D] text-[#2B4C65] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
              <Smartphone className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Mode Tampilan
              </h2>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-relaxed">
                Pilih tata letak yang paling nyaman untuk perangkat Anda.
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {LAYOUT_MODE_OPTIONS.map((opt) => {
              const active = prefs.layoutMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelectLayout(opt.id)}
                  data-testid={`display-layout-${opt.id}`}
                  aria-pressed={active}
                  className={`w-full text-left rounded-2xl p-4 border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#EEF5F0] dark:bg-[#1F2D23] border-2 border-[#102A43] dark:border-[#C8AD7F]'
                      : 'bg-[#FAF8F3] dark:bg-[#151714] border-[#EAE6DC] dark:border-[#2C302A] hover:border-[#102A43]/50 dark:hover:border-[#C8AD7F]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {opt.icon === 'mobile' && (
                        <Smartphone className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                      )}
                      {opt.icon === 'adaptive' && (
                        <MonitorSmartphone className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                      )}
                      {opt.icon === 'web' && (
                        <Monitor className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                      )}
                      <span className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                        {opt.label}
                      </span>
                      {opt.badge && (
                        <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#FAF3DF] dark:bg-[#382E17] text-[#8C6D1F] dark:text-[#FCD34D] border border-[#E6D49A] dark:border-[#53421B]">
                          {opt.badge}
                        </span>
                      )}
                    </div>
                    {active && (
                      <Check className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-1.5 leading-relaxed">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>

          <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
            Pilihan <strong>Mode Mobile</strong> menjadi standar karena CENDANA dirancang khusus untuk kenyamanan pencatatan cepat di ponsel, sementara <strong>Adaptif</strong> dan <strong>Mode Web</strong> siap dipakai kapan saja saat Anda membuka CENDANA di laptop atau monitor besar.
          </p>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5" data-testid="display-settings-view">
      {/* Back Header */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#102A43] dark:hover:text-[#E2BC59] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Akun</span>
      </button>

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
          Tampilan &amp; Halaman
        </h1>
        <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-1">
          Sesuaikan mode aplikasi, background kertas khas CENDANA, ukuran huruf, warna kartu header, dan mode tampilan layar.
        </p>
      </div>

      {/* 1. Theme Selector Navigation Button */}
      <button
        type="button"
        onClick={() => setActiveSubView('theme')}
        data-testid="open-theme-selector-btn"
        className="w-full rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4.5 sm:p-5 flex items-center justify-between gap-3 hover:border-[#102A43] dark:hover:border-[#C8AD7F] transition-colors cursor-pointer shadow-xs group"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-[#102A43] text-[#E8D59B] flex items-center justify-center shrink-0">
            <Sun className="w-5 h-5" />
          </span>
          <div className="text-left min-w-0">
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Theme Selector
            </h2>
            <p className="text-xs text-[#8C6D1F] dark:text-[#E2BC59] font-bold truncate mt-0.5">
              Aktif: {activeThemeLabel} · {activePaperLabel} · {activeHeaderThemeLabel}
            </p>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 group-hover:bg-[#102A43] group-hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 rotate-180" />
        </div>
      </button>

      {/* 2. Skala Huruf Navigation Button */}
      <button
        type="button"
        onClick={() => setActiveSubView('font')}
        data-testid="open-font-scale-btn"
        className="w-full rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4.5 sm:p-5 flex items-center justify-between gap-3 hover:border-[#102A43] dark:hover:border-[#C8AD7F] transition-colors cursor-pointer shadow-xs group"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] text-[#8C6D1F] dark:text-[#E8C563] flex items-center justify-center shrink-0">
            <Type className="w-5 h-5" />
          </span>
          <div className="text-left min-w-0">
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Skala Huruf
            </h2>
            <p className="text-xs text-[#8C6D1F] dark:text-[#E2BC59] font-bold truncate mt-0.5">
              Aktif: {activeFontSummary}
            </p>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 group-hover:bg-[#102A43] group-hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 rotate-180" />
        </div>
      </button>

      {/* 3. Mode Tampilan Navigation Button */}
      <button
        type="button"
        onClick={() => setActiveSubView('layout')}
        data-testid="open-layout-mode-btn"
        className="w-full rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4.5 sm:p-5 flex items-center justify-between gap-3 hover:border-[#102A43] dark:hover:border-[#C8AD7F] transition-colors cursor-pointer shadow-xs group"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <span className="w-11 h-11 rounded-2xl bg-[#EDF3F7] dark:bg-[#1A252E] border border-[#CBD8E4] dark:border-[#2C3E4D] text-[#2B4C65] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </span>
          <div className="text-left min-w-0">
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Mode Tampilan
            </h2>
            <p className="text-xs text-[#8C6D1F] dark:text-[#E2BC59] font-bold truncate mt-0.5">
              Aktif: {activeLayoutSummary}
            </p>
          </div>
        </div>
        <div className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center shrink-0 group-hover:bg-[#102A43] group-hover:text-white transition-colors">
          <ArrowLeft className="w-4 h-4 rotate-180" />
        </div>
      </button>
    </div>
  );
};