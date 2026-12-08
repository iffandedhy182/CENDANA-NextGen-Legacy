import React, { useEffect, useState } from 'react';
import {
  ArrowRightLeft,
  ChevronRight,
  Crown,
  FileBarChart2,
  LayoutDashboard,
  Layers,
  Palette,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Wallet,
} from 'lucide-react';
import type { MoreSubView, TabId } from '../types/kasbon';
import {
  CLGMS_FRAMEWORK_SPEC,
  CONCIERGE_LOCKED_PALETTE,
  EXECUTIVE_TRIO_PALETTES,
  EXECUTIVE_TRIO_REGISTRY,
  getActiveImperialCaste,
  isConciergeExecutiveCaste,
  setActiveImperialCaste,
  subscribeImperialCasteChange,
  type ImperialCasteSpec,
} from './founderVisualFoundation';
import {
  CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL,
  CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL,
  CONCIERGE_EMBLEM_TITLE,
  FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL,
  FOUNDER_EMBLEM_TITLE,
} from './founderEmblemAssets';

export interface ImperialLivingSuiteSectionProps {
  activeWalletsCount: number;
  onNavigateTab: (tab: TabId, moreSub?: MoreSubView) => void;
  onOpenWallet: () => void;
  onOpenAvatarPicker: () => void;
  onOpenImperialConsole: () => void;
}

export const ImperialLivingSuiteSection: React.FC<ImperialLivingSuiteSectionProps> = ({
  activeWalletsCount,
  onNavigateTab,
  onOpenWallet,
  onOpenAvatarPicker,
  onOpenImperialConsole,
}) => {
  const [activeCaste, setActiveCaste] = useState<ImperialCasteSpec>(() =>
    getActiveImperialCaste()
  );

  useEffect(() => {
    const sync = () => setActiveCaste(getActiveImperialCaste());
    sync();
    return subscribeImperialCasteChange(sync);
  }, []);

  const isConciergePreview = isConciergeExecutiveCaste(activeCaste.id);
  const activeSymbolUrl = isConciergePreview
    ? CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL || FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL
    : FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL;
  const activeEmblemTitle = isConciergePreview ? CONCIERGE_EMBLEM_TITLE : FOUNDER_EMBLEM_TITLE;
  const activeConciergePalette =
    EXECUTIVE_TRIO_PALETTES[
      (isConciergePreview ? activeCaste.id : 'executive_silver') as
        | 'executive_silver'
        | 'executive_teal'
        | 'executive_amethyst'
    ] || CONCIERGE_LOCKED_PALETTE;

  const experiences: Array<{
    id: string;
    number: string;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    onClick: () => void;
    quickLinks?: Array<{ label: string; onClick: () => void }>;
  }> = [
    {
      id: 'imperial_dashboard',
      number: '01',
      title: 'Imperial Dashboard',
      subtitle: 'Neraca real-time, ringkasan periode & grafik budget',
      icon: <LayoutDashboard className="w-4 h-4" />,
      onClick: () => onNavigateTab('beranda'),
    },
    {
      id: 'imperial_wallet',
      number: '02',
      title: 'Imperial Wallet',
      subtitle: `${activeWalletsCount} akun aktif · Pass2Wallet & kartu bank asli`,
      icon: <Wallet className="w-4 h-4" />,
      onClick: onOpenWallet,
    },
    {
      id: 'complete_financial_ecosystem',
      number: '03',
      title: 'Complete Financial Ecosystem',
      subtitle: 'Transaksi, Budget, NabungYuk!!, Tagihan, Investasi & Pinjaman',
      icon: <Layers className="w-4 h-4" />,
      onClick: () => onNavigateTab('transaksi'),
      quickLinks: [
        { label: 'Transaksi', onClick: () => onNavigateTab('transaksi') },
        { label: 'Budget', onClick: () => onNavigateTab('anggaran') },
        { label: 'NabungYuk!!', onClick: () => onNavigateTab('nabung') },
        { label: 'Tagihan', onClick: () => onNavigateTab('lainnya', 'bills') },
        { label: 'Investasi', onClick: () => onNavigateTab('lainnya', 'investments') },
        { label: 'Pinjaman', onClick: () => onNavigateTab('lainnya', 'debts') },
      ],
    },
    {
      id: 'imperial_appearance',
      number: '04',
      title: 'Imperial Appearance',
      subtitle: `${activeCaste.fullTitle} · ${activeCaste.materialName}`,
      icon: <Palette className="w-4 h-4" />,
      onClick: () => onNavigateTab('lainnya', 'display_settings'),
    },
    {
      id: 'private_avatar_identity',
      number: '05',
      title: 'Private Avatar & Identity',
      subtitle: 'Avatar eksklusif Founder, foto perangkat & emblem berlian',
      icon: <UserCheck className="w-4 h-4" />,
      onClick: onOpenAvatarPicker,
    },
    {
      id: 'signature_financial_reports',
      number: '06',
      title: 'Signature Financial Reports',
      subtitle: 'Arus kas 6 bulan, dana aset, analisis AI & cetak PDF',
      icon: <FileBarChart2 className="w-4 h-4" />,
      onClick: () => onNavigateTab('laporan'),
    },
    {
      id: 'soraya_private_intelligence',
      number: '07',
      title: 'Soraya Private Intelligence',
      subtitle: 'Asisten keuangan AI pribadi, input suara & scan struk',
      icon: <Sparkles className="w-4 h-4" />,
      onClick: () => onNavigateTab('lainnya', 'ai_advisor'),
    },
    {
      id: 'founder_private_account',
      number: '08',
      title: 'Founder Private Account',
      subtitle: 'Identitas Founder, kredensial login, PIN 6 digit & status akun',
      icon: <ShieldCheck className="w-4 h-4" />,
      onClick: () => onNavigateTab('lainnya', 'account_security'),
    },
  ];

  return (
    <section
      data-testid="imperial-living-suite-section"
      aria-labelledby="imperial-living-heading"
      className="space-y-3"
    >
      {/* Dual-Space Access Header: Imperial Living <-> Imperial Console */}
      <div className="rounded-3xl founder-imperial-profile p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl founder-emblem-showcase flex items-center justify-center shrink-0 p-1.5">
              {activeSymbolUrl ? (
                <img
                  src={activeSymbolUrl}
                  alt={activeEmblemTitle}
                  className="w-full h-full object-contain select-none"
                />
              ) : (
                <Crown className="w-5 h-5 founder-gold-text" />
              )}
            </div>
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  id="imperial-living-heading"
                  className="founder-membership-typography text-sm sm:text-base text-[var(--founder-ivory)] leading-snug"
                >
                  {isConciergePreview ? 'THE CONCIERGE — THE EXECUTIVE SUITE' : 'IMPERIAL LIVING'}
                </h2>
                <span className="px-2 py-0.5 rounded-md founder-status-pill text-[9.5px] font-extrabold tracking-[0.08em] uppercase whitespace-nowrap">
                  {isConciergePreview
                    ? `EXECUTIVE TRIO · ${activeCaste.name}`
                    : '8 EXPERIENCES'}
                </span>
              </div>
              <p className="text-[11px] text-[var(--founder-ivory-muted)] leading-snug truncate">
                {activeCaste.fullTitle} · {activeCaste.materialName} · {CLGMS_FRAMEWORK_SPEC.version}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 flex-wrap">
            <button
              type="button"
              data-testid="toggle-concierge-founder-preview-btn"
              onClick={() =>
                setActiveImperialCaste(isConciergePreview ? 'imperial' : 'executive_silver')
              }
              className="flex-1 sm:flex-initial h-9 px-3 rounded-xl founder-flat-data-box hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[11px] font-bold text-[var(--founder-ivory)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Palette className="w-3.5 h-3.5 founder-gold-text shrink-0" />
              <span>
                {isConciergePreview ? 'Switch: Founder Imperial' : 'Preview: The Concierge'}
              </span>
            </button>
            <button
              type="button"
              data-testid="switch-to-imperial-dashboard-btn"
              onClick={() => onNavigateTab('beranda')}
              className="flex-1 sm:flex-initial h-9 px-3 rounded-xl founder-flat-data-box hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[11px] font-bold text-[var(--founder-ivory)] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <LayoutDashboard className="w-3.5 h-3.5 founder-gold-text shrink-0" />
              <span>Imperial Living</span>
            </button>
            <button
              type="button"
              data-testid="switch-to-imperial-console-btn"
              onClick={onOpenImperialConsole}
              className="flex-1 sm:flex-initial h-9 px-3 rounded-xl founder-console-btn text-[11px] font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
              <span>Imperial Console</span>
            </button>
          </div>
        </div>

        {/* Concierge Executive Suite Emblem & Executive Trio Quick Selector Banner */}
        <div
          data-testid="living-concierge-preview-banner"
          className="rounded-2xl founder-flat-data-box p-3.5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="founder-membership-typography text-xs text-[var(--founder-ivory)]">
                  THE CONCIERGE GATEWAY — SIGNATURE EDITION V1.0
                </span>
                <span className="px-2 py-0.5 rounded-md founder-status-pill text-[9.5px] font-extrabold uppercase">
                  The Executive Trio
                </span>
              </div>
              <p className="text-[11px] text-[var(--founder-ivory-muted)] leading-snug">
                Pilih palet resmi The Executive Trio (Silver · Teal · Amethyst) untuk preview langsung di seluruh tampilan.
              </p>
              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                {activeConciergePalette.map((hex) => (
                  <span
                    key={hex}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-semibold bg-[var(--founder-card-surface)] border border-[var(--founder-border-soft)] text-[var(--founder-ivory)]"
                  >
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: hex,
                        border: '1px solid rgba(226, 232, 240, 0.5)',
                      }}
                    />
                    <span>{hex}</span>
                  </span>
                ))}
              </div>
            </div>

            {CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL && (
              <div className="founder-emblem-showcase rounded-2xl px-3 py-2 flex items-center justify-center shrink-0 self-center sm:self-auto">
                <img
                  src={CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL}
                  alt={CONCIERGE_EMBLEM_TITLE}
                  className="w-28 sm:w-32 h-auto object-contain select-none"
                />
              </div>
            )}
          </div>

          {/* 3 Interactive Quick Switcher Buttons for Executive Trio (Silver, Teal, Amethyst) */}
          <div
            data-testid="living-executive-trio-switcher"
            className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1"
          >
            {EXECUTIVE_TRIO_REGISTRY.map((trio) => {
              const isSelected = activeCaste.id === trio.id;
              const paletteHexes =
                EXECUTIVE_TRIO_PALETTES[
                  trio.id as 'executive_silver' | 'executive_teal' | 'executive_amethyst'
                ] || CONCIERGE_LOCKED_PALETTE;
              return (
                <button
                  key={trio.id}
                  type="button"
                  data-testid={`living-trio-btn-${trio.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setActiveImperialCaste(trio.id)}
                  className="text-left rounded-xl p-2.5 flex items-center justify-between gap-2 transition-all cursor-pointer"
                  style={{
                    backgroundColor: trio.primary,
                    backgroundImage: trio.heroGradient,
                    border: isSelected
                      ? `1.5px solid ${trio.metallicText}`
                      : `1px solid ${trio.borderSoft}`,
                    color: trio.ivory,
                  }}
                >
                  <div className="min-w-0">
                    <p
                      className="founder-membership-typography text-[11px] truncate"
                      style={{ color: trio.metallicText }}
                    >
                      {trio.fullTitle}
                    </p>
                    <p
                      className="text-[10px] font-mono truncate mt-0.5"
                      style={{ color: trio.ivoryMuted }}
                    >
                      {paletteHexes.join(' · ')}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {paletteHexes.slice(1, 4).map((hex) => (
                      <span
                        key={`${trio.id}-dot-${hex}`}
                        className="w-2.5 h-2.5 rounded-full"
                        style={{
                          backgroundColor: hex,
                          border: `1px solid ${trio.borderHairline}`,
                        }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 8 Imperial Living Experiences Grid (FRLP 70:25:5 Flat Data Surfaces, Zero Duplication) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {experiences.map((exp) => (
            <div
              key={exp.id}
              className={`rounded-2xl founder-flat-data-box transition-colors hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] ${
                exp.quickLinks ? 'sm:col-span-2' : ''
              }`}
            >
              <button
                type="button"
                data-testid={`imperial-living-exp-${exp.id}`}
                onClick={exp.onClick}
                className="w-full text-left p-3.5 flex items-start gap-3 cursor-pointer rounded-2xl focus-visible:outline-none"
              >
                <span className="w-9 h-9 rounded-xl founder-icon-btn flex items-center justify-center shrink-0 mt-0.5">
                  {exp.icon}
                </span>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-[10px] font-mono font-bold founder-gold-text shrink-0">
                        {exp.number}
                      </span>
                      <h3 className="text-xs sm:text-[13px] font-extrabold text-[var(--founder-ivory)] truncate">
                        {exp.title}
                      </h3>
                    </div>
                    <ChevronRight className="w-3.5 h-3.5 text-[var(--founder-ivory-muted)] shrink-0" />
                  </div>
                  <p className="text-[11px] text-[var(--founder-ivory-muted)] leading-snug">
                    {exp.subtitle}
                  </p>
                </div>
              </button>

              {exp.quickLinks && (
                <div className="px-3.5 pb-3 pt-0.5 flex flex-wrap items-center gap-1.5">
                  {exp.quickLinks.map((ql) => (
                    <button
                      key={ql.label}
                      type="button"
                      onClick={ql.onClick}
                      className="px-2.5 py-1 rounded-lg bg-[var(--founder-card-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-selected-surface)] hover:border-[var(--founder-border-hairline)] text-[10.5px] font-semibold text-[var(--founder-ivory)] hover:text-[var(--founder-metallic-text)] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {ql.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
