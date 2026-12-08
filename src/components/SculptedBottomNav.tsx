import React, { useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bell,
  Crown,
  FolderArchive,
  Home,
  LayoutGrid,
  Plus,
  User,
  Wallet,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { SorayaAvatar } from './SorayaAvatar';
import {
  resolveNavigationThemePalette,
  type HeaderCardTheme,
} from '../utils/displayPreferences';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

export type ImperialConsoleNavTab = 'command' | 'workspaces' | 'notifications' | 'vault';

interface SculptedBottomNavProps {
  widthClass: string;
  headerCardTheme: HeaderCardTheme;
  isSuperuser: boolean;
  isFounder?: boolean;
  isConcierge?: boolean;
  isLifetime: boolean;
  isPro: boolean;
  isHomeActive: boolean;
  isWalletActive: boolean;
  isSorayaActive: boolean;
  isAccountActive: boolean;
  onSelectHome: () => void;
  onSelectWallet: () => void;
  onOpenAddTransaction: () => void;
  onSelectSoraya: () => void;
  onSelectAccount: () => void;
  isConsoleMode?: boolean;
  activeConsoleTab?: ImperialConsoleNavTab;
  consoleNotificationCount?: number;
  onSelectConsoleCommand?: () => void;
  onSelectConsoleWorkspaces?: () => void;
  onSelectConsoleNotifications?: () => void;
  onSelectConsoleVault?: () => void;
  onSelectBackToLiving?: () => void;
}

const BAR_TOP = 15;
const BAR_BOTTOM = 79;
const BAR_HEIGHT = BAR_BOTTOM - BAR_TOP; // 64px
const PILL_RADIUS = BAR_HEIGHT / 2; // 32px
const SVG_HEIGHT = 86;
const FAB_CENTER_Y = 39;

export const SculptedBottomNav: React.FC<SculptedBottomNavProps> = ({
  widthClass,
  headerCardTheme,
  isSuperuser,
  isFounder = false,
  isConcierge = false,
  isLifetime,
  isPro,
  isHomeActive,
  isWalletActive,
  isSorayaActive,
  isAccountActive,
  onSelectHome,
  onSelectWallet,
  onOpenAddTransaction,
  onSelectSoraya,
  onSelectAccount,
  isConsoleMode = false,
  activeConsoleTab = 'command',
  consoleNotificationCount = 0,
  onSelectConsoleCommand,
  onSelectConsoleWorkspaces,
  onSelectConsoleNotifications,
  onSelectConsoleVault,
  onSelectBackToLiving,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [measuredWidth, setMeasuredWidth] = useState<number>(420);
  const uid = useId().replace(/:/g, '');

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.round(el.getBoundingClientRect().width);
      if (next >= 260) {
        setMeasuredWidth(next);
      }
    };

    updateWidth();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateWidth);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const effectiveFounder = Boolean(isFounder || (isSuperuser && !isConcierge));
  const effectiveConcierge = Boolean(isConcierge);

  const vf = useFounderVisualFoundation(effectiveFounder);
  const isFounderDefaultNav = Boolean(
    effectiveFounder && (headerCardTheme === 'role_default' || isConsoleMode) && vf
  );

  const palette = isFounderDefaultNav && vf
    ? vf.navPalette
    : resolveNavigationThemePalette(headerCardTheme, {
        isFounder: effectiveFounder,
        isConcierge: effectiveConcierge,
        isSuperuser: effectiveFounder,
        isLifetime,
        isPro,
      });

  const isExecutiveTheme =
    effectiveConcierge ||
    headerCardTheme === 'executive_silver' ||
    headerCardTheme === 'executive_teal' ||
    headerCardTheme === 'executive_amethyst';

  const isDefaultOrFree =
    (headerCardTheme === 'role_default' && !effectiveFounder && !effectiveConcierge && !isLifetime && !isPro) ||
    headerCardTheme === 'emerald_forest';

  const activeIndicatorClass = isFounderDefaultNav && vf
    ? vf.navActiveIndicatorClasses
    : isExecutiveTheme
      ? 'w-6 h-[2.8px] rounded-full bg-gradient-to-r from-[#94A3B8] via-[#F8FAFC] to-[#CBD5E1] shadow-[0_0_8px_rgba(203,213,225,0.65)]'
      : isDefaultOrFree
        ? 'w-6 h-[2.8px] rounded-full bg-gradient-to-r from-[#C8AD7F] via-[#F5E8D0] to-[#E5C78E] shadow-[0_0_8px_rgba(245,232,208,0.55)]'
        : 'w-6 h-[2.8px] rounded-full bg-gradient-to-r from-[#DFB24C] via-[#FFF0B8] to-[#D4A43F] shadow-[0_0_8px_rgba(248,224,142,0.55)]';

  const W = Math.max(300, measuredWidth);
  const cx = W / 2;
  const inset = 2;
  const leftCapX = inset + PILL_RADIUS;
  const rightCapX = W - inset - PILL_RADIUS;
  const notchScale = Math.min(1, W / 390);
  const notchHalf = 60 * notchScale;
  const ctrlTopX = 36 * notchScale;
  const ctrlBottomX = 39 * notchScale;
  const notchBottomY = 72;

  // Sculpted pill silhouette with graceful S-curve center cradle in Living mode, full continuous pill in Console mode
  const livingDockPath = [
    `M ${leftCapX} ${BAR_TOP}`,
    `L ${cx - notchHalf} ${BAR_TOP}`,
    `C ${cx - ctrlTopX} ${BAR_TOP}, ${cx - ctrlBottomX} ${notchBottomY}, ${cx} ${notchBottomY}`,
    `C ${cx + ctrlBottomX} ${notchBottomY}, ${cx + ctrlTopX} ${BAR_TOP}, ${cx + notchHalf} ${BAR_TOP}`,
    `L ${rightCapX} ${BAR_TOP}`,
    `A ${PILL_RADIUS} ${PILL_RADIUS} 0 0 1 ${rightCapX} ${BAR_BOTTOM}`,
    `L ${leftCapX} ${BAR_BOTTOM}`,
    `A ${PILL_RADIUS} ${PILL_RADIUS} 0 0 1 ${leftCapX} ${BAR_TOP}`,
    'Z',
  ].join(' ');

  const consoleDockPath = [
    `M ${leftCapX} ${BAR_TOP}`,
    `L ${rightCapX} ${BAR_TOP}`,
    `A ${PILL_RADIUS} ${PILL_RADIUS} 0 0 1 ${rightCapX} ${BAR_BOTTOM}`,
    `L ${leftCapX} ${BAR_BOTTOM}`,
    `A ${PILL_RADIUS} ${PILL_RADIUS} 0 0 1 ${leftCapX} ${BAR_TOP}`,
    'Z',
  ].join(' ');

  const dockPath = isConsoleMode ? consoleDockPath : livingDockPath;

  // Subtle sculpted upper-shoulder bevel waves peeking gently behind left & right caps
  const leftWavePath = `M ${inset + 6} ${BAR_TOP + 12} C ${inset + 14} ${BAR_TOP - 3}, ${inset + 42} ${BAR_TOP - 4}, ${inset + 76} ${BAR_TOP + 2} L ${inset + 76} ${BAR_TOP + 16} Z`;
  const rightWavePath = `M ${W - inset - 6} ${BAR_TOP + 12} C ${W - inset - 14} ${BAR_TOP - 3}, ${W - inset - 42} ${BAR_TOP - 4}, ${W - inset - 76} ${BAR_TOP + 2} L ${W - inset - 76} ${BAR_TOP + 16} Z`;

  // Subtle vertical hairline divider positions (between slots 1-2 and slots 4-5)
  const leftDividerX = Math.round(W * 0.215);
  const rightDividerX = Math.round(W * 0.785);
  const consoleDividersX = [
    Math.round(W * 0.205),
    Math.round(W * 0.4),
    Math.round(W * 0.6),
    Math.round(W * 0.795),
  ];

  const surfaceGradId = `kb-nav-surface-${uid}`;
  const sheenGradId = `kb-nav-sheen-${uid}`;
  const goldStrokeId = `kb-nav-gold-stroke-${uid}`;
  const bottomGlowId = `kb-nav-bottom-glow-${uid}`;
  const haloGradId = `kb-nav-halo-${uid}`;
  const bevelGradId = `kb-nav-bevel-${uid}`;
  const dividerGradId = `kb-nav-divider-${uid}`;
  const activeGoldIconId = `kb-nav-active-gold-${uid}`;
  const clipDockId = `kb-nav-clip-${uid}`;

  const activeTextColor =
    isFounderDefaultNav && vf ? vf.navGoldStops[1]?.color || palette.bevelTop : '#F8E4A0';

  return (
    <nav
      aria-label={isConsoleMode ? 'Navigasi bawah Imperial Console' : 'Navigasi bawah'}
      data-testid={isConsoleMode ? 'console-bottom-nav' : 'living-bottom-nav'}
      className="fixed bottom-0 inset-x-0 z-30 no-print px-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] sm:px-4 sm:pb-4 pointer-events-none"
    >
      <div
        ref={containerRef}
        className={`relative pointer-events-auto ${widthClass} mx-auto h-[86px] select-none`}
        style={{
          filter: isFounderDefaultNav
            ? `drop-shadow(0 2px 8px ${palette.shadowColor})`
            : `drop-shadow(0 12px 24px ${palette.shadowColor})`,
        }}
      >
        {/* Sculpted SVG Backdrop with Center Cradle & Metallic Champagne Gold Rim */}
        <svg
          width={W}
          height={SVG_HEIGHT}
          viewBox={`0 0 ${W} ${SVG_HEIGHT}`}
          fill="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full overflow-visible pointer-events-none"
        >
          <defs>
            {/* Theme-harmonized vertical + diagonal depth fill */}
            <linearGradient id={surfaceGradId} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={palette.surfaceStart} />
              <stop offset="50%" stopColor={palette.surfaceMid} />
              <stop offset="100%" stopColor={palette.surfaceEnd} />
            </linearGradient>

            {/* Subtle glass sheen along top interior */}
            <linearGradient id={sheenGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="rgba(255, 255, 255, 0.14)" />
              <stop offset="38%" stopColor="rgba(255, 255, 255, 0.02)" />
              <stop offset="100%" stopColor="rgba(0, 0, 0, 0.24)" />
            </linearGradient>

            {/* Sculpted outer shoulder bevel gradient */}
            <linearGradient id={bevelGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={palette.bevelTop} stopOpacity="0.95" />
              <stop offset="100%" stopColor={palette.bevelBottom} stopOpacity="0.4" />
            </linearGradient>

            {/* Luminous halo behind center FAB */}
            <radialGradient id={haloGradId} cx="50%" cy="50%" r="50%">
              <stop offset="52%" stopColor={palette.haloInner} />
              <stop offset="86%" stopColor={palette.haloOuter} />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>

            {/* Metallic Champagne Gold or Executive Silver/Platinum Rim Stroke */}
            <linearGradient id={goldStrokeId} x1="0%" y1="0%" x2="100%" y2="100%">
              {isFounderDefaultNav && vf ? (
                vf.navGoldStops.map((stop) => (
                  <stop key={stop.offset} offset={stop.offset} stopColor={stop.color} />
                ))
              ) : isExecutiveTheme ? (
                <>
                  <stop offset="0%" stopColor="#64748B" />
                  <stop offset="25%" stopColor="#94A3B8" />
                  <stop offset="50%" stopColor="#F8FAFC" />
                  <stop offset="75%" stopColor="#CBD5E1" />
                  <stop offset="100%" stopColor="#475569" />
                </>
              ) : isDefaultOrFree ? (
                <>
                  <stop offset="0%" stopColor="#9C7E52" />
                  <stop offset="20%" stopColor="#C8AD7F" />
                  <stop offset="40%" stopColor="#E5C78E" />
                  <stop offset="55%" stopColor="#F5E8D0" />
                  <stop offset="70%" stopColor="#E5C78E" />
                  <stop offset="88%" stopColor="#C8AD7F" />
                  <stop offset="100%" stopColor="#8A6F45" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor="#B88E38" />
                  <stop offset="18%" stopColor="#F5E1A4" />
                  <stop offset="34%" stopColor="#D4A94B" />
                  <stop offset="50%" stopColor="#FFF6D1" />
                  <stop offset="68%" stopColor="#C89B3C" />
                  <stop offset="84%" stopColor="#F4DE9D" />
                  <stop offset="100%" stopColor="#A97F2B" />
                </>
              )}
            </linearGradient>

            {/* Subtle champagne or silver bottom-center specular glint */}
            <linearGradient id={bottomGlowId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#CBD5E1' : isDefaultOrFree ? '#F5E8D0' : '#FFF7D6'} stopOpacity="0" />
              <stop offset="45%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#F8FAFC' : isDefaultOrFree ? '#F5E8D0' : '#FFF7D6'} stopOpacity="0.85" />
              <stop offset="55%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#CBD5E1' : isDefaultOrFree ? '#E5C78E' : '#FFE89E'} stopOpacity="0.95" />
              <stop offset="100%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#CBD5E1' : isDefaultOrFree ? '#F5E8D0' : '#FFF7D6'} stopOpacity="0" />
            </linearGradient>

            {/* Hairline vertical divider fade */}
            <linearGradient id={dividerGradId} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#94A3B8' : '#F2DA91'} stopOpacity="0" />
              <stop offset="50%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#94A3B8' : '#F2DA91'} stopOpacity="0.42" />
              <stop offset="100%" stopColor={isFounderDefaultNav && vf ? palette.bevelTop : isExecutiveTheme ? '#94A3B8' : '#F2DA91'} stopOpacity="0" />
            </linearGradient>

            {/* Fill gradient for active Home glyph */}
            <linearGradient id={activeGoldIconId} x1="0%" y1="0%" x2="0%" y2="100%">
              {isExecutiveTheme ? (
                <>
                  <stop offset="0%" stopColor="#FFFFFF" />
                  <stop offset="55%" stopColor="#E2E8F0" />
                  <stop offset="100%" stopColor="#94A3B8" />
                </>
              ) : (
                <>
                  <stop offset="0%" stopColor={isFounderDefaultNav && vf ? vf.navGoldStops[2]?.color || palette.bevelTop : '#FFF2BF'} />
                  <stop offset="55%" stopColor={isFounderDefaultNav && vf ? vf.navGoldStops[1]?.color || palette.bevelTop : '#F0C96A'} />
                  <stop offset="100%" stopColor={isFounderDefaultNav && vf ? vf.navGoldStops[0]?.color || palette.bevelTop : '#C99635'} />
                </>
              )}
            </linearGradient>

            <clipPath id={clipDockId}>
              <path d={dockPath} />
            </clipPath>
          </defs>

          {/* Soft translucent bridge halo behind the center circular FAB */}
          {!isConsoleMode && (
            <circle cx={cx} cy={FAB_CENTER_Y} r={37.5} fill={`url(#${haloGradId})`} />
          )}

          {/* Subtle curved 3D shoulder bevel waves behind the top-left and top-right caps */}
          <path d={leftWavePath} fill={`url(#${bevelGradId})`} />
          <path d={rightWavePath} fill={`url(#${bevelGradId})`} />

          {/* Main sculpted bar body */}
          <path d={dockPath} fill={`url(#${surfaceGradId})`} />
          <path d={dockPath} fill={`url(#${sheenGradId})`} />

          {/* Internal hairline gold dividers */}
          <g clipPath={`url(#${clipDockId})`}>
            {isConsoleMode ? (
              consoleDividersX.map((divX) => (
                <line
                  key={divX}
                  x1={divX}
                  y1={BAR_TOP + 13}
                  x2={divX}
                  y2={BAR_BOTTOM - 13}
                  stroke={`url(#${dividerGradId})`}
                  strokeWidth="1"
                />
              ))
            ) : (
              <>
                <line
                  x1={leftDividerX}
                  y1={BAR_TOP + 13}
                  x2={leftDividerX}
                  y2={BAR_BOTTOM - 13}
                  stroke={`url(#${dividerGradId})`}
                  strokeWidth="1"
                />
                <line
                  x1={rightDividerX}
                  y1={BAR_TOP + 13}
                  x2={rightDividerX}
                  y2={BAR_BOTTOM - 13}
                  stroke={`url(#${dividerGradId})`}
                  strokeWidth="1"
                />
              </>
            )}
          </g>

          {/* Continuous metallic champagne gold outer border tracing pill + center cradle */}
          <path
            d={dockPath}
            stroke={`url(#${goldStrokeId})`}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />

          {/* Crisp champagne specular shimmer along the bottom center rim */}
          <line
            x1={cx - 54}
            y1={BAR_BOTTOM}
            x2={cx + 54}
            y2={BAR_BOTTOM}
            stroke={`url(#${bottomGlowId})`}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>

        {/* Center Raised Circular FAB (Catat Transaksi Baru — Living Mode only) */}
        {!isConsoleMode && (
          <div
            className="absolute z-20 -translate-x-1/2 -translate-y-1/2"
            style={{ left: '50%', top: `${FAB_CENTER_Y}px` }}
          >
            <motion.button
              type="button"
              onClick={onOpenAddTransaction}
              aria-label="Catat Transaksi Baru"
              title="Catat Transaksi Baru"
              data-testid="bottom-nav-add-tx-btn"
              whileHover={{ scale: 1.07 }}
              whileTap={{ scale: 0.93 }}
              transition={{ type: 'spring', stiffness: 400, damping: 20 }}
              className={`group relative w-[58px] h-[58px] rounded-full p-[3.2px] ${
                isFounderDefaultNav && vf
                  ? vf.navFabRingClasses
                  : isDefaultOrFree
                    ? 'bg-gradient-to-b from-[#F5E8D0] via-[#E5C78E] to-[#C8AD7F] shadow-[0_6px_18px_rgba(0,0,0,0.36)]'
                    : 'bg-gradient-to-b from-[#FFF5CC] via-[#DFB756] to-[#9B7220] shadow-[0_6px_18px_rgba(0,0,0,0.36)]'
              } cursor-pointer focus-visible:outline-none ${
                isFounderDefaultNav
                  ? 'focus-visible:ring-2 focus-visible:ring-[var(--founder-focus-ring)]'
                  : 'focus-visible:ring-2 focus-visible:ring-[#FFF0B8]'
              }`}
            >
              <span
                className={`relative w-full h-full rounded-full flex items-center justify-center overflow-hidden border ${
                  isFounderDefaultNav ? 'border-[var(--founder-border-hairline)]' : 'border-white/20'
                }`}
                style={{
                  background: `radial-gradient(circle at 32% 24%, ${palette.fabLight} 0%, ${palette.fabMid} 54%, ${palette.fabDark} 100%)`,
                }}
              >
                {/* Glossy dome top specular highlight */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-[3px] inset-x-[9px] h-[18px] rounded-full ${
                    isFounderDefaultNav
                      ? 'bg-gradient-to-b from-[var(--founder-specular-top)] to-transparent'
                      : 'bg-gradient-to-b from-white/28 to-transparent'
                  }`}
                />
                <Plus
                  className={`relative z-10 w-7 h-7 stroke-[2.7] drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)] group-hover:rotate-90 transition-transform duration-200 ${
                    isFounderDefaultNav ? 'text-[var(--founder-ivory)]' : 'text-white'
                  }`}
                  aria-hidden="true"
                />
              </span>
            </motion.button>
          </div>
        )}

        {isConsoleMode ? (
          <div
            className="absolute inset-x-0 z-10 grid grid-cols-5 items-center h-[64px] px-1.5 sm:px-3"
            style={{ top: `${BAR_TOP}px` }}
          >
            {/* Console Slot 1: Command */}
            <motion.button
              type="button"
              onClick={onSelectConsoleCommand}
              data-testid="console-nav-command-btn"
              aria-current={activeConsoleTab === 'command' ? 'page' : undefined}
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              style={activeConsoleTab === 'command' ? { color: activeTextColor } : undefined}
              className={`relative min-h-[48px] w-full flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
                activeConsoleTab === 'command'
                  ? ''
                  : 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
              }`}
            >
              <Crown
                style={activeConsoleTab === 'command' ? { color: activeTextColor } : undefined}
                className={`w-[19px] h-[19px] shrink-0 ${
                  activeConsoleTab === 'command' ? 'stroke-[2.2]' : 'stroke-[1.9]'
                }`}
                aria-hidden="true"
              />
              <span
                style={activeConsoleTab === 'command' ? { color: activeTextColor } : undefined}
                className={`text-[10px] sm:text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                  activeConsoleTab === 'command' ? 'font-bold' : 'font-medium'
                }`}
              >
                Command
              </span>
              {activeConsoleTab === 'command' && (
                <motion.span
                  layoutId="sculptedConsoleNavActiveIndicator"
                  aria-hidden="true"
                  className={activeIndicatorClass}
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </motion.button>

            {/* Console Slot 2: Workspaces */}
            <motion.button
              type="button"
              onClick={onSelectConsoleWorkspaces}
              data-testid="console-nav-workspaces-btn"
              aria-current={activeConsoleTab === 'workspaces' ? 'page' : undefined}
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              style={activeConsoleTab === 'workspaces' ? { color: activeTextColor } : undefined}
              className={`relative min-h-[48px] w-full flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
                activeConsoleTab === 'workspaces'
                  ? ''
                  : 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
              }`}
            >
              <LayoutGrid
                style={activeConsoleTab === 'workspaces' ? { color: activeTextColor } : undefined}
                className={`w-[19px] h-[19px] shrink-0 ${
                  activeConsoleTab === 'workspaces' ? 'stroke-[2.2]' : 'stroke-[1.9]'
                }`}
                aria-hidden="true"
              />
              <span
                style={activeConsoleTab === 'workspaces' ? { color: activeTextColor } : undefined}
                className={`text-[10px] sm:text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                  activeConsoleTab === 'workspaces' ? 'font-bold' : 'font-medium'
                }`}
              >
                Workspaces
              </span>
              {activeConsoleTab === 'workspaces' && (
                <motion.span
                  layoutId="sculptedConsoleNavActiveIndicator"
                  aria-hidden="true"
                  className={activeIndicatorClass}
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </motion.button>

            {/* Console Slot 3: Notifikasi */}
            <motion.button
              type="button"
              onClick={onSelectConsoleNotifications}
              data-testid="console-nav-notifications-btn"
              aria-current={activeConsoleTab === 'notifications' ? 'page' : undefined}
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              style={activeConsoleTab === 'notifications' ? { color: activeTextColor } : undefined}
              className={`relative min-h-[48px] w-full flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
                activeConsoleTab === 'notifications'
                  ? ''
                  : 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
              }`}
            >
              <span className="relative inline-flex items-center justify-center">
                <Bell
                  style={activeConsoleTab === 'notifications' ? { color: activeTextColor } : undefined}
                  className={`w-[19px] h-[19px] shrink-0 ${
                    activeConsoleTab === 'notifications' ? 'stroke-[2.2]' : 'stroke-[1.9]'
                  }`}
                  aria-hidden="true"
                />
                {consoleNotificationCount > 0 && (
                  <span
                    data-testid="console-nav-notifications-badge"
                    className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-[#C94A38] text-white text-[9px] font-extrabold leading-none flex items-center justify-center shadow-2xs"
                  >
                    {consoleNotificationCount > 99 ? '99+' : consoleNotificationCount}
                  </span>
                )}
              </span>
              <span
                style={activeConsoleTab === 'notifications' ? { color: activeTextColor } : undefined}
                className={`text-[10px] sm:text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                  activeConsoleTab === 'notifications' ? 'font-bold' : 'font-medium'
                }`}
              >
                Notifikasi
              </span>
              {activeConsoleTab === 'notifications' && (
                <motion.span
                  layoutId="sculptedConsoleNavActiveIndicator"
                  aria-hidden="true"
                  className={activeIndicatorClass}
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </motion.button>

            {/* Console Slot 4: Vault */}
            <motion.button
              type="button"
              onClick={onSelectConsoleVault}
              data-testid="console-nav-vault-btn"
              aria-current={activeConsoleTab === 'vault' ? 'page' : undefined}
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              style={activeConsoleTab === 'vault' ? { color: activeTextColor } : undefined}
              className={`relative min-h-[48px] w-full flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
                activeConsoleTab === 'vault'
                  ? ''
                  : 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
              }`}
            >
              <FolderArchive
                style={activeConsoleTab === 'vault' ? { color: activeTextColor } : undefined}
                className={`w-[19px] h-[19px] shrink-0 ${
                  activeConsoleTab === 'vault' ? 'stroke-[2.2]' : 'stroke-[1.9]'
                }`}
                aria-hidden="true"
              />
              <span
                style={activeConsoleTab === 'vault' ? { color: activeTextColor } : undefined}
                className={`text-[10px] sm:text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                  activeConsoleTab === 'vault' ? 'font-bold' : 'font-medium'
                }`}
              >
                Vault
              </span>
              {activeConsoleTab === 'vault' && (
                <motion.span
                  layoutId="sculptedConsoleNavActiveIndicator"
                  aria-hidden="true"
                  className={activeIndicatorClass}
                  transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                />
              )}
            </motion.button>

            {/* Console Slot 5: Kembali ke Living */}
            <motion.button
              type="button"
              onClick={onSelectBackToLiving}
              data-testid="console-nav-back-living-btn"
              whileTap={{ scale: 0.92 }}
              whileHover={{ scale: 1.03 }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              className="relative min-h-[48px] w-full px-0.5 flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45"
            >
              <ArrowLeftRight
                className="w-[18px] h-[18px] shrink-0 stroke-[1.9]"
                aria-hidden="true"
              />
              <span className="text-[8.5px] sm:text-[10px] leading-[1.05] tracking-tighter sm:tracking-tight text-center font-semibold">
                Kembali ke Living
              </span>
            </motion.button>
          </div>
        ) : (
        /* Interactive 5-Slot Grid (Left 2 + Center Spacer + Right 2) */
        <div
          className="absolute inset-x-0 z-10 grid grid-cols-5 items-center h-[64px] px-2 sm:px-3"
          style={{ top: `${BAR_TOP}px` }}
        >
          {/* Slot 1: Beranda */}
          <motion.button
            type="button"
            onClick={onSelectHome}
            aria-current={isHomeActive ? 'page' : undefined}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={
              isHomeActive && isFounderDefaultNav && vf
                ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                : undefined
            }
            className={`relative min-h-[48px] w-full flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
              isHomeActive
                ? isFounderDefaultNav
                  ? ''
                  : isExecutiveTheme
                    ? 'text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#F8E4A0] focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
                : isFounderDefaultNav
                  ? 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
                  : isExecutiveTheme
                    ? 'text-[#94A3B8] hover:text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#E7EFEA]/85 hover:text-white focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
            }`}
          >
            {isHomeActive ? (
              <svg
                viewBox="0 0 24 24"
                className="w-[21px] h-[21px] shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M11.29 2.68a1.1 1.1 0 0 1 1.42 0l8 6.82a1.1 1.1 0 0 1 .39.84V19.6A1.4 1.4 0 0 1 19.7 21h-4.4a.8.8 0 0 1-.8-.8v-5a1.5 1.5 0 0 0-1.5-1.5h-2a1.5 1.5 0 0 0-1.5 1.5v5a.8.8 0 0 1-.8.8H4.3a1.4 1.4 0 0 1-1.4-1.4v-9.26a1.1 1.1 0 0 1 .39-.84l8-6.82Z"
                  fill={`url(#${activeGoldIconId})`}
                />
              </svg>
            ) : (
              <Home className="w-[20px] h-[20px] shrink-0 stroke-[1.9]" aria-hidden="true" />
            )}
            <span
              style={
                isHomeActive && isFounderDefaultNav && vf
                  ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                  : undefined
              }
              className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                isHomeActive
                  ? isFounderDefaultNav
                    ? 'font-bold'
                    : isExecutiveTheme
                      ? 'font-bold text-[#F8FAFC]'
                      : 'font-bold text-[#F8E4A0]'
                  : isFounderDefaultNav
                    ? 'font-medium'
                    : isExecutiveTheme
                      ? 'font-medium text-[#94A3B8]'
                      : 'font-medium text-[#E7EFEA]/85'
              }`}
            >
              Beranda
            </span>
            {isHomeActive && (
              <motion.span
                layoutId="sculptedNavActiveIndicator"
                aria-hidden="true"
                className={activeIndicatorClass}
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </motion.button>

          {/* Slot 2: Wallet */}
          <motion.button
            type="button"
            onClick={onSelectWallet}
            data-testid="bottom-nav-wallet-btn"
            aria-current={isWalletActive ? 'page' : undefined}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={
              isWalletActive && isFounderDefaultNav && vf
                ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                : undefined
            }
            className={`relative min-h-[48px] w-full pr-2 sm:pr-3 flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
              isWalletActive
                ? isFounderDefaultNav
                  ? ''
                  : isExecutiveTheme
                    ? 'text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#F8E4A0] focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
                : isFounderDefaultNav
                  ? 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
                  : isExecutiveTheme
                    ? 'text-[#94A3B8] hover:text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#E7EFEA]/85 hover:text-white focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
            }`}
          >
            <Wallet
              style={
                isWalletActive && isFounderDefaultNav && vf
                  ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                  : undefined
              }
              className={`w-[20px] h-[20px] shrink-0 transition-transform ${
                isWalletActive
                  ? isFounderDefaultNav
                    ? 'stroke-[2.2]'
                    : isExecutiveTheme
                      ? 'stroke-[2.2] text-[#F8FAFC] drop-shadow-[0_1px_5px_rgba(203,213,225,0.45)]'
                      : 'stroke-[2.2] text-[#F5D882] drop-shadow-[0_1px_5px_rgba(245,215,120,0.35)]'
                  : 'stroke-[1.9]'
              }`}
              aria-hidden="true"
            />
            <span
              style={
                isWalletActive && isFounderDefaultNav && vf
                  ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                  : undefined
              }
              className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                isWalletActive
                  ? isFounderDefaultNav
                    ? 'font-bold'
                    : isExecutiveTheme
                      ? 'font-bold text-[#F8FAFC]'
                      : 'font-bold text-[#F8E4A0]'
                  : isFounderDefaultNav
                    ? 'font-medium'
                    : isExecutiveTheme
                      ? 'font-medium text-[#94A3B8]'
                      : 'font-medium text-[#E7EFEA]/85'
              }`}
            >
              Wallet
            </span>
            {isWalletActive && (
              <motion.span
                layoutId="sculptedNavActiveIndicator"
                aria-hidden="true"
                className={activeIndicatorClass}
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </motion.button>

          {/* Slot 3: Spacer beneath the raised center FAB */}
          <div aria-hidden="true" className="w-full h-full pointer-events-none" />

          {/* Slot 4: Soraya AI */}
          <motion.button
            type="button"
            onClick={onSelectSoraya}
            data-testid="bottom-nav-soraya-btn"
            aria-current={isSorayaActive ? 'page' : undefined}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={
              isSorayaActive && isFounderDefaultNav && vf
                ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                : undefined
            }
            className={`relative min-h-[48px] w-full pl-2 sm:pl-3 flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
              isSorayaActive
                ? isFounderDefaultNav
                  ? ''
                  : isExecutiveTheme
                    ? 'text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#F8E4A0] focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
                : isFounderDefaultNav
                  ? 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
                  : isExecutiveTheme
                    ? 'text-[#94A3B8] hover:text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#E7EFEA]/85 hover:text-white focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
            }`}
          >
            <span
              style={
                isSorayaActive && isFounderDefaultNav && vf
                  ? {
                      background: `linear-gradient(180deg, ${vf.navGoldStops[2]?.color || palette.bevelTop} 0%, ${vf.navGoldStops[0]?.color || palette.bevelTop} 100%)`,
                    }
                  : undefined
              }
              className={`rounded-full flex items-center justify-center transition-all ${
                isSorayaActive
                  ? isFounderDefaultNav
                    ? 'p-[1.5px]'
                    : isExecutiveTheme
                      ? 'p-[1.5px] bg-gradient-to-b from-[#FFFFFF] to-[#94A3B8]'
                      : 'p-[1.5px] bg-gradient-to-b from-[#FFF1BC] to-[#C89632]'
                  : 'opacity-90 hover:opacity-100'
              }`}
            >
              <SorayaAvatar
                size="xs"
                className={
                  isSorayaActive
                    ? 'w-[19px] h-[19px] shrink-0 rounded-full'
                    : 'w-[20px] h-[20px] shrink-0 rounded-full'
                }
              />
            </span>
            <span
              style={
                isSorayaActive && isFounderDefaultNav && vf
                  ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                  : undefined
              }
              className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                isSorayaActive
                  ? isFounderDefaultNav
                    ? 'font-bold'
                    : isExecutiveTheme
                      ? 'font-bold text-[#F8FAFC]'
                      : 'font-bold text-[#F8E4A0]'
                  : isFounderDefaultNav
                    ? 'font-medium'
                    : isExecutiveTheme
                      ? 'font-medium text-[#94A3B8]'
                      : 'font-medium text-[#E7EFEA]/85'
              }`}
            >
              Soraya
            </span>
            {isSorayaActive && (
              <motion.span
                layoutId="sculptedNavActiveIndicator"
                aria-hidden="true"
                className={activeIndicatorClass}
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </motion.button>

          {/* Slot 5: Akun */}
          <motion.button
            type="button"
            onClick={onSelectAccount}
            data-testid="bottom-nav-akun-btn"
            aria-current={isAccountActive ? 'page' : undefined}
            whileTap={{ scale: 0.92 }}
            whileHover={{ scale: 1.03 }}
            transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            style={
              isAccountActive && isFounderDefaultNav && vf
                ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                : undefined
            }
            className={`relative min-h-[48px] w-full flex flex-col items-center justify-center gap-1 rounded-2xl cursor-pointer focus-visible:outline-none transition-colors ${
              isAccountActive
                ? isFounderDefaultNav
                  ? ''
                  : isExecutiveTheme
                    ? 'text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#F8E4A0] focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
                : isFounderDefaultNav
                  ? 'text-[var(--founder-ivory-muted)] hover:text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)]/45'
                  : isExecutiveTheme
                    ? 'text-[#94A3B8] hover:text-[#F8FAFC] focus-visible:ring-2 focus-visible:ring-[#94A3B8]/80'
                    : 'text-[#E7EFEA]/85 hover:text-white focus-visible:ring-2 focus-visible:ring-[#F5E0A0]/80'
            }`}
          >
            <User
              style={
                isAccountActive && isFounderDefaultNav && vf
                  ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                  : undefined
              }
              className={`w-[20px] h-[20px] shrink-0 transition-transform ${
                isAccountActive
                  ? isFounderDefaultNav
                    ? 'stroke-[2.2]'
                    : isExecutiveTheme
                      ? 'stroke-[2.2] text-[#F8FAFC] drop-shadow-[0_1px_5px_rgba(203,213,225,0.45)]'
                      : 'stroke-[2.2] text-[#F5D882] drop-shadow-[0_1px_5px_rgba(245,215,120,0.35)]'
                  : 'stroke-[1.9]'
              }`}
              aria-hidden="true"
            />
            <span
              style={
                isAccountActive && isFounderDefaultNav && vf
                  ? { color: vf.navGoldStops[1]?.color || palette.bevelTop }
                  : undefined
              }
              className={`text-[10.5px] leading-none tracking-tight whitespace-nowrap ${
                isAccountActive
                  ? isFounderDefaultNav
                    ? 'font-bold'
                    : isExecutiveTheme
                      ? 'font-bold text-[#F8FAFC]'
                      : 'font-bold text-[#F8E4A0]'
                  : isFounderDefaultNav
                    ? 'font-medium'
                    : isExecutiveTheme
                      ? 'font-medium text-[#94A3B8]'
                      : 'font-medium text-[#E7EFEA]/85'
              }`}
            >
              Akun
            </span>
            {isAccountActive && (
              <motion.span
                layoutId="sculptedNavActiveIndicator"
                aria-hidden="true"
                className={activeIndicatorClass}
                transition={{ type: 'spring', stiffness: 500, damping: 35 }}
              />
            )}
          </motion.button>
        </div>
        )}
      </div>
    </nav>
  );
};
