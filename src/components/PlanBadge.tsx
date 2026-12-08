import React from 'react';
import { Crown, Lock, ShieldAlert, ShieldCheck, Sparkles } from 'lucide-react';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

interface PlanBadgeProps {
  isPro: boolean;
  isSuperuser?: boolean;
  isFounder?: boolean;
  isConcierge?: boolean;
  isLifetime?: boolean;
  isTrial?: boolean;
  onClick?: () => void;
  size?: 'xs' | 'sm';
  testId?: string;
}

export const PlanBadge: React.FC<PlanBadgeProps> = ({
  isPro,
  isSuperuser = false,
  isFounder = false,
  isConcierge = false,
  isLifetime = false,
  isTrial = false,
  onClick,
  size = 'sm',
  testId,
}) => {
  const vf = useFounderVisualFoundation(Boolean(isFounder || isConcierge || (isSuperuser && !isConcierge)));
  const padding = size === 'xs' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]';

  const conciergeEmblem = vf?.conciergeEmblemSymbolUrl;
  const content = isConcierge ? (
    <span
      data-testid="concierge-role-badge"
      className={`inline-flex items-center gap-1.5 rounded-full whitespace-nowrap font-extrabold tracking-[0.06em] bg-gradient-to-r from-[#0F2942] via-[#163857] to-[#0D2237] text-[#D8B4FE] border border-[#A78BFA]/60 shadow-2xs ${padding}`}
    >
      {conciergeEmblem ? (
        <img
          src={conciergeEmblem}
          alt={vf?.conciergeEmblemTitle || 'CENDANA THE CONCIERGE'}
          data-testid="concierge-badge-emblem"
          className={`${size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4'} object-contain shrink-0 select-none`}
        />
      ) : (
        <ShieldCheck className="w-3 h-3 shrink-0 text-[#D8B4FE]" />
      )}
      <span>THE CONCIERGE</span>
    </span>
  ) : isFounder || (isSuperuser && !isConcierge) ? (
    <span
      data-testid="developer-role-badge"
      className={`inline-flex items-center gap-1.5 rounded-full whitespace-nowrap ${
        vf
          ? vf.badgeClasses
          : 'font-extrabold tracking-[0.06em] bg-gradient-to-r from-[#173B33] via-[#1E4D3E] to-[#122B24] text-[#E8C563] border border-[#C8AD7F]/75 shadow-2xs'
      } ${padding}`}
    >
      {vf?.emblemSymbolUrl ? (
        <img
          src={vf.emblemSymbolUrl}
          alt={vf.emblemTitle || 'CENDANA THE FOUNDER'}
          data-testid="founder-badge-emblem"
          className={`${size === 'xs' ? 'w-3.5 h-3.5' : 'w-4 h-4'} object-contain shrink-0 select-none`}
        />
      ) : (
        <Crown className={`w-3 h-3 shrink-0 ${vf ? '' : 'text-[#E8C563]'}`} />
      )}
      <span>THE FOUNDER</span>
    </span>
  ) : isPro && isLifetime ? (
    <span
      className={`inline-flex items-center gap-1 rounded-lg font-extrabold tracking-wide bg-gradient-to-r from-[#102A43] via-[#1B3A57] to-[#081B2C] text-[#E8D59B] border border-[#C8AD7F]/65 shadow-xs whitespace-nowrap ${padding}`}
    >
      <Crown className="w-3 h-3 shrink-0 text-[#C8AD7F]" />
      <span>LIFETIME PRO</span>
    </span>
  ) : isPro && isTrial ? (
    <span
      className={`inline-flex items-center gap-1 rounded-lg font-extrabold tracking-wide bg-gradient-to-r from-[#102A43] via-[#081B2C] to-[#C8AD7F] text-[#E8D59B] border border-[#C8AD7F]/55 shadow-xs whitespace-nowrap ${padding}`}
    >
      <Sparkles className="w-3 h-3 shrink-0 text-[#E8D59B]" />
      <span>PRO Trial</span>
    </span>
  ) : isPro ? (
    <span
      className={`inline-flex items-center gap-1 rounded-lg font-extrabold tracking-wide bg-gradient-to-r from-[#102A43] via-[#1B3A57] to-[#081B2C] text-[#E8D59B] border border-[#C8AD7F]/60 shadow-xs whitespace-nowrap ${padding}`}
    >
      <Sparkles className="w-3 h-3 shrink-0 text-[#C8AD7F]" />
      <span>PRO</span>
    </span>
  ) : (
    <span
      className={`inline-flex items-center gap-1 rounded-lg font-extrabold tracking-wide bg-[#ECE8DF] dark:bg-[#2A2D28] text-[#5E594F] dark:text-[#C5C0B5] border border-[#DCD6C8] dark:border-[#3A3E37] ${padding}`}
    >
      <span>FREE</span>
    </span>
  );

  if (!onClick) return content;

  return (
    <button
      type="button"
      onClick={onClick}
      data-testid={testId}
      title={
        isSuperuser
          ? vf
            ? `${vf.suiteName} · ${vf.tagline}`
            : 'Akun Developer LIFETIME PRO (Imperial Console)'
          : isPro && isLifetime
            ? 'CENDANA LIFETIME PRO — Akses Pro Permanen Tanpa Batas Waktu'
            : isPro && isTrial
              ? 'CENDANA PRO (TRIAL 7 Hari) — Klik untuk detail langganan'
              : isPro
                ? 'CENDANA PRO — Klik untuk kelola langganan'
                : 'Paket Free — Klik untuk Upgrade ke CENDANA Pro'
      }
      className="inline-flex items-center cursor-pointer hover:opacity-90 active:scale-[0.97] transition-all shrink-0"
    >
      {content}
    </button>
  );
};

interface ProFeatureBadgeProps {
  locked?: boolean;
  label?: string;
}

export const ProFeatureBadge: React.FC<ProFeatureBadgeProps> = ({
  locked = true,
  label = 'PRO',
}) => {
  return (
    <span
      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-extrabold tracking-wide shrink-0 ${
        locked
          ? 'bg-[#FAF2DC] dark:bg-[#2D2513] text-[#8C6D1F] dark:text-[#E2BC59] border border-[#E7D7A7] dark:border-[#4B3D1C]'
          : 'bg-[#E9F3EC] dark:bg-[#1E3123] text-[#102A43] dark:text-[#86CF96]'
      }`}
    >
      {locked && <Lock className="w-2.5 h-2.5 shrink-0" />}
      <span>{label}</span>
    </span>
  );
};

interface QuotaMeterBarProps {
  label: string;
  used: number;
  limit: number;
  unitLabel: string;
  onUpgrade: () => void;
}

export const QuotaMeterBar: React.FC<QuotaMeterBarProps> = ({
  label,
  used,
  limit,
  unitLabel,
  onUpgrade,
}) => {
  const ratio = Math.min(1, Math.max(0, used / Math.max(1, limit)));
  const isFull = used >= limit;

  return (
    <div
      data-testid="quota-meter-bar"
      className={`rounded-2xl px-4 py-3 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
        isFull
          ? 'bg-[#FDF5E7] dark:bg-[#282114] border-[#E6CFA0] dark:border-[#493A1E]'
          : 'bg-white dark:bg-[#1B1D1A] border-[#EAE6DC] dark:border-[#2E312C]'
      }`}
    >
      <div className="flex-1 min-w-0 space-y-1.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB] flex items-center gap-1.5">
            {isFull && <ShieldAlert className="w-3.5 h-3.5 text-[#B47D1A] dark:text-[#E2BC59] shrink-0" />}
            <span>
              {used}/{limit} {unitLabel} Terpakai
            </span>
            <span className="text-[#7A7468] dark:text-[#9A9589] font-medium hidden sm:inline">
              · {label}
            </span>
          </span>
          <span className="text-[11px] font-semibold text-[#7A7468] dark:text-[#9A9589] font-num">
            {Math.round(ratio * 100)}%
          </span>
        </div>
        <div className="h-2 rounded-full bg-[#ECE7DC] dark:bg-[#2B2E29] overflow-hidden">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              isFull ? 'bg-[#C8AD7F]' : 'bg-[#102A43] dark:bg-[#52835B]'
            }`}
            style={{ width: `${Math.max(8, Math.round(ratio * 100))}%` }}
          />
        </div>
      </div>
      <button
        type="button"
        onClick={onUpgrade}
        className="w-full sm:w-auto h-9 px-3.5 rounded-xl bg-[#0F172A] dark:bg-[#C8AD7F] hover:opacity-90 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer transition-opacity whitespace-nowrap"
      >
        <Sparkles className="w-3.5 h-3.5" />
        <span>Upgrade Pro</span>
      </button>
    </div>
  );
};
