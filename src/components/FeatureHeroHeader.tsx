import React from 'react';
import { ArrowLeft } from 'lucide-react';
import {
  HEADER_FONT_OPTIONS,
  loadActiveRoleTheme,
  loadDisplayPreferences,
  resolveHeaderCardClasses,
} from '../utils/displayPreferences';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

export interface FeatureHeroStat {
  label: string;
  value: string;
  testId?: string;
  valueTone?: 'default' | 'positive' | 'negative' | 'gold';
}

interface FeatureHeroHeaderProps {
  onBack?: () => void;
  backLabel?: string;
  backAriaLabel?: string;
  topRightActions?: React.ReactNode;
  eyebrow: string;
  title: string;
  leading?: React.ReactNode;
  titleAccessory?: React.ReactNode;
  subtitle?: string;
  badgeText?: string;
  badgeTone?: 'neutral' | 'positive' | 'negative' | 'warning';
  badgeNode?: React.ReactNode;
  stats: FeatureHeroStat[];
  heroAriaLabel?: string;
  heroClassName?: string;
  topBarClassName?: string;
  compact?: boolean;
  children?: React.ReactNode;
}

const BADGE_CLASSES: Record<NonNullable<FeatureHeroHeaderProps['badgeTone']>, string> = {
  neutral: 'bg-white/12 text-[#E8D59B]',
  positive: 'bg-[#9EE8B7]/20 text-[#86EFAC]',
  negative: 'bg-red-500/20 text-red-300',
  warning: 'bg-[#E2BC59]/20 text-[#F5D782]',
};

const STAT_VALUE_CLASSES: Record<NonNullable<FeatureHeroStat['valueTone']>, string> = {
  default: 'text-white',
  positive: 'text-[#86EFAC]',
  negative: 'text-[#F09A90]',
  gold: 'text-[#E8D59B]',
};

export const FeatureHeroHeader: React.FC<FeatureHeroHeaderProps> = ({
  onBack,
  backLabel = 'Beranda',
  backAriaLabel = 'Kembali ke Beranda',
  topRightActions,
  eyebrow,
  title,
  leading,
  titleAccessory,
  subtitle,
  badgeText,
  badgeTone = 'neutral',
  badgeNode,
  stats,
  heroAriaLabel,
  heroClassName = '',
  topBarClassName = '',
  compact = false,
  children,
}) => {
  const prefs = loadDisplayPreferences();
  const roleTheme = loadActiveRoleTheme();
  const vf = useFounderVisualFoundation(Boolean(roleTheme.isSuperuser));
  const isFounderSuiteActive = Boolean(
    roleTheme.isSuperuser && prefs.headerCardTheme === 'role_default' && vf
  );
  const gradientClasses =
    isFounderSuiteActive && vf
      ? vf.heroCardClasses
      : resolveHeaderCardClasses(prefs.headerCardTheme, roleTheme);
  const fontClass = HEADER_FONT_OPTIONS.find((f) => f.id === prefs.headerFontFamily)?.fontClass ?? '';

  return (
    <div className={compact ? 'space-y-2.5 sm:space-y-3.5' : 'space-y-3 sm:space-y-4'}>
      {(onBack || topRightActions) && (
        <div className={`flex items-center justify-between gap-2.5 sm:gap-3 ${topBarClassName}`}>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label={backAriaLabel}
              className="inline-flex items-center gap-1.5 min-h-[44px] pr-2 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#8C6D1F] dark:hover:text-[#E2BC59] active:opacity-75 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 shrink-0" />
              <span>{backLabel}</span>
            </button>
          ) : (
            <span />
          )}

          {topRightActions && (
            <div className="flex items-center gap-2 shrink-0 min-w-0">
              {topRightActions}
            </div>
          )}
        </div>
      )}

      <section
        aria-label={heroAriaLabel ?? title}
        className={`rounded-3xl ${gradientClasses} ${fontClass} ${
          compact ? 'p-3 sm:p-5 space-y-2.5 sm:space-y-3' : 'p-4 sm:p-6 space-y-3.5 sm:space-y-4'
        } ${isFounderSuiteActive ? '' : 'shadow-md'} ${heroClassName}`}
      >
        <div className="space-y-1.5 sm:space-y-2">
          <div className="flex items-center justify-between gap-2 flex-nowrap">
            <div className="inline-flex items-center gap-1.5 min-w-0">
              {isFounderSuiteActive && vf?.emblemSymbolUrl && (
                <img
                  src={vf.emblemSymbolUrl}
                  alt={vf.emblemTitle || 'CENDANA THE FOUNDER'}
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 object-contain shrink-0 select-none"
                />
              )}
              <p
                className={`text-[10px] sm:text-[11px] font-extrabold uppercase tracking-wider leading-tight truncate ${
                  isFounderSuiteActive ? '' : 'text-[#E8D59B]'
                }`}
                style={isFounderSuiteActive ? { color: 'var(--founder-metallic-text)' } : undefined}
              >
                {eyebrow}
              </p>
            </div>
            {badgeNode ? (
              <div className="shrink-0 whitespace-nowrap">{badgeNode}</div>
            ) : (
              badgeText && (
                <span
                  className={`px-2.5 sm:px-3 py-1 rounded-xl text-[11px] sm:text-xs font-extrabold font-num whitespace-nowrap shrink-0 ${
                    isFounderSuiteActive
                      ? badgeTone === 'positive'
                        ? 'founder-flat-data-box text-[#7BE09C]'
                        : badgeTone === 'negative'
                          ? 'founder-flat-data-box text-[#F5ACA2]'
                          : 'founder-flat-data-box text-[var(--founder-metallic-text)]'
                      : BADGE_CLASSES[badgeTone]
                  }`}
                >
                  {badgeText}
                </span>
              )
            )}
          </div>

          <div className="flex items-center gap-3 min-w-0">
            {leading && <div className="shrink-0">{leading}</div>}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <h1
                  className={`${
                    compact
                      ? 'text-[17px] min-[390px]:text-lg sm:text-2xl'
                      : 'text-[19px] min-[390px]:text-[21px] sm:text-2xl'
                  } font-extrabold tracking-tight leading-snug ${
                    isFounderSuiteActive ? 'text-[var(--founder-ivory)]' : 'text-white'
                  }`}
                >
                  {title}
                </h1>
                {titleAccessory}
              </div>
              {subtitle && (
                <p
                  className={`${
                    compact ? 'text-[11.5px] sm:text-xs' : 'text-xs sm:text-[13px]'
                  } ${
                    isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/80'
                  } mt-0.5 leading-snug sm:leading-relaxed break-words`}
                >
                  {subtitle}
                </p>
              )}
            </div>
          </div>
        </div>

        {stats.length > 0 && (
          <div
            className={`grid gap-2 sm:gap-3 ${
              stats.length === 2
                ? compact
                  ? 'grid-cols-2'
                  : 'grid-cols-1 sm:grid-cols-2'
                : 'grid-cols-2 sm:grid-cols-3'
            }`}
          >
            {stats.map((stat, idx) => {
              const spanFullMobile = stats.length === 3 && idx === 0;
              return (
                <div
                  key={stat.label}
                  className={`${
                    spanFullMobile ? 'col-span-2 sm:col-span-1' : 'col-span-1'
                  } rounded-2xl ${
                    isFounderSuiteActive ? 'founder-flat-data-box' : 'bg-white/10'
                  } ${
                    compact ? 'px-2.5 py-2 sm:p-3 space-y-0.5' : 'p-3 sm:p-3.5 space-y-0.5'
                  } min-w-0`}
                >
                  <p
                    className={`text-[11px] sm:text-xs leading-snug ${
                      isFounderSuiteActive ? 'text-[var(--founder-ivory-muted)]' : 'text-white/75'
                    }`}
                  >
                    {stat.label}
                  </p>
                  <p
                    data-testid={stat.testId}
                    className={`${
                      compact
                        ? 'text-[13px] min-[390px]:text-sm sm:text-base'
                        : spanFullMobile
                          ? 'text-lg sm:text-lg'
                          : 'text-[15px] sm:text-lg'
                    } font-extrabold font-num leading-tight break-words ${
                      isFounderSuiteActive
                        ? stat.valueTone === 'positive'
                          ? 'text-[#7BE09C]'
                          : stat.valueTone === 'negative'
                            ? 'text-[#F5ACA2]'
                            : stat.valueTone === 'gold'
                              ? 'text-[var(--founder-metallic-text)]'
                              : 'text-[var(--founder-ivory)]'
                        : STAT_VALUE_CLASSES[stat.valueTone ?? 'default']
                    }`}
                  >
                    {stat.value}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        {children}
      </section>
    </div>
  );
};
