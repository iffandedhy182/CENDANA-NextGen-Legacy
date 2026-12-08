import type { NavigationThemePalette } from '../utils/displayPreferences';
import {
  CONCIERGE_EMBLEM_AVATAR_URL,
  CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL,
  CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL,
  CONCIERGE_EMBLEM_TITLE,
  FOUNDER_EMBLEM_AVATAR_URL,
  FOUNDER_EMBLEM_FULL_TRANSPARENT_URL,
  FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL,
  FOUNDER_EMBLEM_TITLE,
} from './founderEmblemAssets';
import {
  CLGMS_FRAMEWORK_SPEC,
  CONCIERGE_AMETHYST_PALETTE,
  CONCIERGE_EXECUTIVE_AMETHYST_SPEC,
  CONCIERGE_EXECUTIVE_SILVER_SPEC,
  CONCIERGE_EXECUTIVE_TEAL_SPEC,
  CONCIERGE_LOCKED_PALETTE,
  CONCIERGE_ROLE_PROVISIONED,
  CONCIERGE_TEAL_PALETTE,
  EXECUTIVE_TRIO_PALETTES,
  EXECUTIVE_TRIO_REGISTRY,
  IMPERIAL_SIX_REGISTRY,
  PRIVATE_SUITES_CASTES,
  getImperialCasteById,
  isConciergeExecutiveCaste,
  loadSavedImperialCasteId,
  saveImperialCasteId,
  type ImperialCasteId,
  type ImperialCasteSpec,
} from './imperialSixRegistry';

const FOUNDER_FONT_LINK_ID = 'cendana-private-founder-font';
const FOUNDER_STYLE_TAG_ID = 'cendana-private-founder-styles';
const FOUNDER_THEME_EVENT = 'cendana:founder-caste-change';

export interface FounderVisualFoundationSpec {
  suiteName: string;
  designPhilosophy: string;
  tagline: string;
  baseSurface: string;
  signatureGold: string;
  membershipFont: string;
  uiFont: string;
  emblemTitle: string;
  emblemSymbolUrl: string;
  emblemFullUrl: string;
  emblemAvatarUrl: string;
  conciergeEmblemTitle?: string;
  conciergeEmblemSymbolUrl?: string;
  conciergeEmblemFullUrl?: string;
  conciergeEmblemAvatarUrl?: string;
  activeCasteId: string;
  activeCasteName: string;
  activeMaterialName: string;
  metallicText: string;
  ivory: string;
  ivoryMuted: string;
  modalSurface: string;
  borderSoft: string;
  borderHairline: string;
  chartTrack: string;
  chartInflowColor: string;
  chartOutflowColor: string;
  heroCardClasses: string;
  headerSurfaceClasses: string;
  headerBellClasses: string;
  badgeClasses: string;
  badgeText: string;
  profileCardClasses: string;
  quickModalClasses: string;
  navActiveIndicatorClasses: string;
  navFabRingClasses: string;
  navGoldStops: Array<{ offset: string; color: string }>;
  navPalette: NavigationThemePalette;
  setActiveCaste: (casteId: string) => void;
  injectStyles: () => void;
  cleanupStyles: () => void;
}

const casteListeners = new Set<() => void>();
let initialCasteId = loadSavedImperialCasteId();
if (isConciergeExecutiveCaste(initialCasteId)) {
  initialCasteId = 'imperial';
}
let currentCaste: ImperialCasteSpec = getImperialCasteById(initialCasteId);

const FOUNDER_THEME_ATTR = 'data-founder-imperial';

function buildCasteCssVariables(caste: ImperialCasteSpec): string {
  const texUrl =
    caste.officialTextureVerified && caste.paperTextureUrl
      ? `url("${caste.paperTextureUrl}")`
      : 'none';
  const patUrl =
    caste.officialPatternVerified && caste.heritagePatternUrl
      ? `url("${caste.heritagePatternUrl}")`
      : 'none';
  return `
:root,
html[${FOUNDER_THEME_ATTR}],
html.dark[${FOUNDER_THEME_ATTR}] {
  --founder-caste-id: "${caste.id}";
  --founder-base-surface: ${caste.primary};
  --founder-elevated-surface: ${caste.secondary};
  --founder-app-canvas: ${caste.appCanvas};
  --founder-card-surface: ${caste.cardSurface};
  --founder-header-surface: ${caste.headerSurface};
  --founder-modal-surface: ${caste.modalSurface};
  --founder-input-surface: ${caste.inputSurface};
  --founder-hover-surface: ${caste.hoverSurface};
  --founder-active-surface: ${caste.activeSurface};
  --founder-selected-surface: ${caste.selectedSurface};
  --founder-focus-ring: ${caste.focusRing};
  --founder-placeholder: ${caste.placeholderColor};
  --founder-chart-track: ${caste.chartTrack};
  --founder-chart-inflow: ${caste.chartInflowColor};
  --founder-chart-outflow: ${caste.chartOutflowColor};
  --founder-wallet-holder: ${caste.walletHolderSurface};
  --founder-wallet-pocket-top: ${caste.walletPocketTop};
  --founder-wallet-pocket-bottom: ${caste.walletPocketBottom};
  --founder-flat-data-surface: ${caste.flatDataSurface};
  --founder-period-bar-surface: ${caste.periodBarSurface};
  --founder-deep-surface: ${caste.midnight};
  --founder-signature-gold: ${caste.accent};
  --founder-metallic-text: ${caste.metallicText};
  --founder-highlight: ${caste.highlight};
  --founder-ivory: ${caste.ivory};
  --founder-ivory-muted: ${caste.ivoryMuted};
  --founder-border-hairline: ${caste.borderHairline};
  --founder-border-soft: ${caste.borderSoft};
  --founder-specular-top: ${caste.specularTop};
  --founder-ambient-primary: ${caste.ambientGlowPrimary};
  --founder-ambient-secondary: ${caste.ambientGlowSecondary};
  --founder-metallic-gradient: ${caste.metallicGradient};
  --founder-badge-bg: ${caste.badgeGradient};
  --founder-hero-bg: ${caste.heroGradient};
  --founder-profile-bg: ${caste.profileGradient};
  --founder-showcase-bg: ${caste.showcaseGradient};
  --founder-texture-url: ${texUrl};
  --founder-pattern-url: ${patUrl};
  --founder-texture-cap: ${isConciergeExecutiveCaste(caste.id) ? '0.04' : '0.05'};
  --founder-texture-opacity: ${
    caste.officialTextureVerified
      ? Math.min(
          isConciergeExecutiveCaste(caste.id)
            ? CLGMS_FRAMEWORK_SPEC.conciergeTextureIntensityCap
            : CLGMS_FRAMEWORK_SPEC.founderTextureIntensityCap,
          CLGMS_FRAMEWORK_SPEC.textureIntensity
        )
      : 0
  };
  --founder-texture-effective-intensity: ${
    caste.officialTextureVerified
      ? Math.min(
          isConciergeExecutiveCaste(caste.id)
            ? CLGMS_FRAMEWORK_SPEC.conciergeTextureIntensityCap
            : CLGMS_FRAMEWORK_SPEC.founderTextureIntensityCap,
          CLGMS_FRAMEWORK_SPEC.textureIntensity
        )
      : 0
  };
  --founder-pattern-cap: ${isConciergeExecutiveCaste(caste.id) ? '0.08' : '0.12'};
  --founder-pattern-opacity: ${
    caste.officialPatternVerified
      ? Math.min(
          isConciergeExecutiveCaste(caste.id)
            ? CLGMS_FRAMEWORK_SPEC.conciergePatternOpacityCap
            : CLGMS_FRAMEWORK_SPEC.founderPatternOpacityCap,
          CLGMS_FRAMEWORK_SPEC.heritagePatternOpacity
        )
      : 0
  };
  --founder-pattern-effective-opacity: ${
    caste.officialPatternVerified
      ? Math.min(
          isConciergeExecutiveCaste(caste.id)
            ? CLGMS_FRAMEWORK_SPEC.conciergePatternOpacityCap
            : CLGMS_FRAMEWORK_SPEC.founderPatternOpacityCap,
          CLGMS_FRAMEWORK_SPEC.heritagePatternOpacity
        )
      : 0
  };
  --founder-font-membership: 'Cinzel', Georgia, serif;
  --founder-font-ui: 'Plus Jakarta Sans', sans-serif;
  --kb-bg: ${caste.appCanvas};
  --kb-outer-bg: ${caste.midnight};
  --kb-surface: ${caste.cardSurface};
  --kb-linen: ${caste.flatDataSurface};
  --kb-linen-hover: ${caste.hoverSurface};
  --kb-border: ${caste.borderSoft};
  color-scheme: dark;
}
`;
}

const FOUNDER_CLGMS_BASE_CSS = `
/* CLGMS V1.2 + Global Imperial Six Synchronization (Private Founder Distribution) */

html[${FOUNDER_THEME_ATTR}],
html[${FOUNDER_THEME_ATTR}] body {
  background-color: var(--founder-app-canvas) !important;
  color: var(--founder-ivory) !important;
  font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;
}

.founder-membership-typography {
  font-family: 'Cinzel', Georgia, serif !important;
  font-weight: 600 !important;
  letter-spacing: 0.15em !important;
}

.founder-tagline-typography {
  font-family: 'Cinzel', Georgia, serif !important;
  font-weight: 600 !important;
  letter-spacing: 0.14em !important;
  color: var(--founder-metallic-text) !important;
  text-transform: uppercase;
}

@media (max-width: 430px) {
  .founder-tagline-typography {
    letter-spacing: 0.06em !important;
  }
}

.founder-ui-typography {
  font-family: 'Plus Jakarta Sans', sans-serif !important;
}

/* Founder Membership Badge */
.founder-imperial-badge {
  background:
    radial-gradient(ellipse at 18% 0%, var(--founder-ambient-primary) 0%, transparent 65%),
    var(--founder-badge-bg) !important;
  color: var(--founder-metallic-text) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top), 0 1px 3px rgba(3, 4, 6, 0.22) !important;
  font-family: 'Cinzel', Georgia, serif !important;
  font-weight: 600 !important;
  letter-spacing: 0.15em !important;
}

.founder-imperial-badge svg {
  color: var(--founder-metallic-text) !important;
}

/* Dashboard Neraca & Feature Hero Cards */
.founder-imperial-neraca {
  position: relative !important;
  overflow: hidden !important;
  background-color: var(--founder-base-surface) !important;
  background-image:
    radial-gradient(ellipse 72% 58% at 14% 0%, var(--founder-ambient-primary) 0%, transparent 66%),
    radial-gradient(ellipse 64% 52% at 92% 100%, var(--founder-ambient-secondary) 0%, transparent 68%),
    var(--founder-hero-bg) !important;
  color: var(--founder-ivory) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  box-shadow: 0 2px 8px rgba(3, 4, 6, 0.22), inset 0 1px 0 var(--founder-specular-top) !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
}

.founder-imperial-neraca > *:not(.absolute),
.founder-imperial-profile > *:not(.absolute),
.founder-emblem-showcase > *:not(.absolute) {
  position: relative;
  z-index: 1;
}

.founder-imperial-neraca > .absolute.pointer-events-none,
.founder-imperial-profile > .absolute.pointer-events-none,
.founder-emblem-showcase > .absolute.pointer-events-none {
  position: absolute !important;
  z-index: 0 !important;
}

.founder-imperial-neraca > .absolute:not(.pointer-events-none),
.founder-imperial-profile > .absolute:not(.pointer-events-none),
.founder-emblem-showcase > .absolute:not(.pointer-events-none) {
  position: absolute !important;
  z-index: 10 !important;
}

/* Strictly Flat Financial Data Surfaces for maximum numeric legibility */
.founder-imperial-neraca .founder-flat-data-box,
.founder-flat-data-box {
  background-color: var(--founder-flat-data-surface) !important;
  background-image: none !important;
  border: 1px solid var(--founder-border-soft) !important;
  box-shadow: none !important;
}

.founder-imperial-neraca .founder-period-bar {
  background-color: var(--founder-period-bar-surface) !important;
  background-image: none !important;
  border: 1px solid var(--founder-border-soft) !important;
  box-shadow: none !important;
}

.founder-imperial-neraca .founder-period-tab-active {
  background-color: var(--founder-elevated-surface) !important;
  color: var(--founder-metallic-text) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  box-shadow: none !important;
}

.founder-imperial-neraca .founder-net-chip {
  background-color: var(--founder-flat-data-surface) !important;
  background-image: none !important;
  border: 1px solid var(--founder-border-soft) !important;
  color: var(--founder-ivory) !important;
}

.founder-imperial-neraca .founder-report-link {
  color: var(--founder-metallic-text) !important;
}

/* Header & Notification Bell */
html[${FOUNDER_THEME_ATTR}] header.founder-imperial-header {
  background-color: var(--founder-header-surface) !important;
  border-bottom-color: var(--founder-border-soft) !important;
}

.founder-header-bell {
  background:
    radial-gradient(circle at 25% 15%, var(--founder-ambient-primary) 0%, transparent 70%),
    var(--founder-badge-bg) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  color: var(--founder-metallic-text) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.founder-header-bell:hover {
  background: var(--founder-hover-surface) !important;
  border-color: var(--founder-metallic-text) !important;
}

.founder-header-bell:active {
  background: var(--founder-active-surface) !important;
}

/* Founder Profile, Identity Cards, Quick Modal & Imperial Console Banner */
.founder-imperial-profile {
  position: relative !important;
  overflow: hidden !important;
  background-color: var(--founder-base-surface) !important;
  background-image:
    radial-gradient(ellipse 70% 56% at 15% 0%, var(--founder-ambient-primary) 0%, transparent 66%),
    radial-gradient(ellipse 62% 50% at 92% 100%, var(--founder-ambient-secondary) 0%, transparent 68%),
    var(--founder-profile-bg) !important;
  color: var(--founder-ivory) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  box-shadow: 0 2px 6px rgba(3, 4, 6, 0.22), inset 0 1px 0 var(--founder-specular-top) !important;
  font-family: 'Plus Jakarta Sans', sans-serif !important;
}

.founder-imperial-profile .founder-avatar-ring {
  background: var(--founder-metallic-gradient) !important;
  box-shadow: none !important;
}

.founder-imperial-profile .founder-camera-badge {
  background-color: var(--founder-deep-surface) !important;
  border-color: var(--founder-metallic-text) !important;
  color: var(--founder-metallic-text) !important;
  box-shadow: none !important;
}

.founder-imperial-profile .founder-status-pill {
  background-color: var(--founder-flat-data-surface) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  color: var(--founder-metallic-text) !important;
}

.founder-imperial-profile .founder-console-btn,
.founder-console-btn {
  background-color: var(--founder-flat-data-surface) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  color: var(--founder-metallic-text) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.founder-imperial-profile .founder-console-btn:hover,
.founder-console-btn:hover {
  background-color: var(--founder-hover-surface) !important;
  border-color: var(--founder-metallic-text) !important;
  color: var(--founder-ivory) !important;
}

.founder-imperial-profile .founder-console-btn:active,
.founder-console-btn:active {
  background-color: var(--founder-active-surface) !important;
}

.founder-imperial-profile .founder-icon-btn,
.founder-icon-btn {
  background-color: var(--founder-flat-data-surface) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  color: var(--founder-metallic-text) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
  transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
}

.founder-imperial-profile .founder-icon-btn:hover,
.founder-icon-btn:hover {
  background-color: var(--founder-hover-surface) !important;
  border-color: var(--founder-metallic-text) !important;
  color: var(--founder-ivory) !important;
}

.founder-imperial-profile .founder-icon-btn:active,
.founder-icon-btn:active {
  background-color: var(--founder-active-surface) !important;
}

.founder-imperial-profile .founder-gold-text {
  color: var(--founder-metallic-text) !important;
}

.founder-imperial-profile .founder-divider {
  border-color: var(--founder-border-soft) !important;
}

.founder-imperial-profile .founder-console-stat {
  background-color: var(--founder-flat-data-surface) !important;
  background-image: none !important;
  border: 1px solid var(--founder-border-soft) !important;
}

/* Bottom Navigation Metallic Accent */
.founder-nav-active-indicator {
  width: 1.5rem;
  height: 2.8px;
  border-radius: 9999px;
  background: var(--founder-metallic-gradient) !important;
  box-shadow: none !important;
}

.founder-nav-fab-ring {
  background: var(--founder-metallic-gradient) !important;
  box-shadow: 0 2px 6px rgba(3, 4, 6, 0.28) !important;
}

/* Imperial Diamond Emblem V1.0 Showcase Surface */
.founder-emblem-showcase {
  position: relative !important;
  overflow: hidden !important;
  background-color: var(--founder-deep-surface) !important;
  background-image:
    radial-gradient(circle at 50% 24%, var(--founder-ambient-primary) 0%, transparent 72%),
    var(--founder-showcase-bg) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
}

/* Soraya Card & Hero Synchronization */
html[${FOUNDER_THEME_ATTR}] .founder-soraya-hero,
html[${FOUNDER_THEME_ATTR}] .founder-soraya-card {
  background-color: var(--founder-base-surface) !important;
  background-image:
    radial-gradient(ellipse 70% 56% at 14% 0%, var(--founder-ambient-primary) 0%, transparent 66%),
    var(--founder-hero-bg) !important;
  color: var(--founder-ivory) !important;
  border: 1px solid var(--founder-border-hairline) !important;
  box-shadow: 0 2px 6px rgba(3, 4, 6, 0.20), inset 0 1px 0 var(--founder-specular-top) !important;
}

/* Pass2Wallet Holder & Pocket Synchronization (Bank Card Artwork stays untouched) */
html[${FOUNDER_THEME_ATTR}] .founder-wallet-holder {
  background-color: var(--founder-wallet-holder) !important;
  background-image: none !important;
  border-color: var(--founder-border-soft) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
}

html[${FOUNDER_THEME_ATTR}] .founder-wallet-pocket {
  background: linear-gradient(180deg, var(--founder-wallet-pocket-top) 0%, var(--founder-wallet-pocket-bottom) 100%) !important;
  border-top: 1px solid var(--founder-border-hairline) !important;
  box-shadow: 0 -2px 8px rgba(3, 4, 6, 0.26) !important;
}

html[${FOUNDER_THEME_ATTR}] .founder-menu-icon-tile {
  background-color: var(--founder-flat-data-surface) !important;
  border: 1px solid var(--founder-border-soft) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
  transition: background-color 150ms ease, border-color 150ms ease;
}

html[${FOUNDER_THEME_ATTR}] .group:hover .founder-menu-icon-tile {
  background-color: var(--founder-hover-surface) !important;
  border-color: var(--founder-border-hairline) !important;
}

/* ============================================================================
 * GLOBAL FOUNDER IMPERIAL SYNCHRONIZATION & FRLP 70:25:5 POLISH (IMP-03.6)
 * Strictly excludes [data-bank-card-artwork] and [data-founder-preserve-bg]
 * Preserves semantic financial indicators (income green / expense red / warn)
 * ============================================================================ */

/* Mobile shell outer/inner canvas (70% Canvas Foundation) */
html[${FOUNDER_THEME_ATTR}] .bg-\\[var\\(--kb-outer-bg\\)\\] {
  background-color: var(--founder-deep-surface) !important;
}

html[${FOUNDER_THEME_ATTR}] .bg-\\[var\\(--kb-bg\\)\\] {
  background-color: var(--founder-app-canvas) !important;
}

/* 25% Elevated Card & Dialog Surfaces */
html[${FOUNDER_THEME_ATTR}] :is(
  .bg-white,
  .bg-white\\/90,
  .bg-\\[\\#FFFDFA\\],
  .bg-\\[\\#FCF9F0\\],
  .bg-\\[\\#FAF8F4\\],
  .bg-\\[\\#FAF8F3\\],
  .bg-\\[\\#FAF8F2\\],
  .bg-\\[\\#FAF9F5\\],
  .bg-\\[\\#FAF7F0\\],
  .bg-\\[\\#FAF7EE\\],
  .bg-\\[\\#FAF6EE\\],
  .bg-\\[\\#FAF6EC\\],
  .bg-\\[\\#FAF6EB\\],
  .bg-\\[\\#F9F6EE\\],
  .bg-\\[\\#F8FAFC\\],
  .bg-\\[\\#F8F6F1\\],
  .bg-\\[\\#F8F5EC\\],
  .bg-\\[\\#F7F6F2\\],
  .bg-\\[\\#F7F5F0\\],
  .bg-\\[\\#F7F5EE\\],
  .bg-\\[\\#F7F4ED\\],
  .bg-\\[\\#F7F3EB\\],
  .bg-\\[\\#F6F3EC\\],
  .bg-\\[\\#FBF8EF\\],
  .dark\\:bg-\\[\\#1B1D1A\\],
  .dark\\:bg-\\[\\#1B1E1A\\],
  .dark\\:bg-\\[\\#1B1F1B\\],
  .dark\\:bg-\\[\\#1D201C\\],
  .dark\\:bg-\\[\\#1A1C19\\],
  .dark\\:bg-\\[\\#1A1D19\\],
  .dark\\:bg-\\[\\#1C1E1B\\],
  .dark\\:bg-\\[\\#1C1F1B\\],
  .dark\\:bg-\\[\\#1E211D\\],
  .dark\\:bg-\\[\\#1E201D\\],
  .dark\\:bg-\\[\\#1E221D\\],
  .dark\\:bg-\\[\\#1E221E\\],
  .dark\\:bg-\\[\\#1F221E\\],
  .dark\\:bg-\\[\\#191B18\\],
  .dark\\:bg-\\[\\#191C18\\],
  .dark\\:bg-\\[\\#181A17\\],
  .dark\\:bg-\\[\\#171916\\],
  .dark\\:bg-\\[\\#171917\\],
  .dark\\:bg-\\[\\#171A16\\],
  .dark\\:bg-\\[\\#171A17\\],
  .dark\\:bg-\\[\\#161915\\],
  .dark\\:bg-\\[\\#151714\\],
  .dark\\:bg-\\[\\#151814\\],
  .dark\\:bg-\\[\\#141613\\],
  .dark\\:bg-\\[\\#141714\\],
  .dark\\:bg-\\[\\#121311\\],
  .dark\\:bg-\\[\\#121411\\],
  .dark\\:bg-\\[\\#0A0B09\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):not([data-founder-preserve-bg] *):not(.founder-imperial-neraca):not(.founder-imperial-profile):not(.founder-imperial-badge):not(.founder-emblem-showcase):not(.founder-soraya-hero):not(.founder-soraya-card):not(.founder-wallet-holder):not(.founder-wallet-pocket) {
  background-color: var(--founder-card-surface) !important;
  border-color: var(--founder-border-soft);
}

/* Nested flat data surfaces, pills, segmented controls & secondary tiles */
html[${FOUNDER_THEME_ATTR}] :is(
  .bg-\\[\\#F4F1EA\\],
  .bg-\\[\\#F5F2EA\\],
  .bg-\\[\\#F4EFE0\\],
  .bg-\\[\\#F3F0E8\\],
  .bg-\\[\\#F3EFE6\\],
  .bg-\\[\\#F2EFE7\\],
  .bg-\\[\\#F2EDE2\\],
  .bg-\\[\\#F1F5F9\\],
  .bg-\\[\\#F0ECE3\\],
  .bg-\\[\\#F0ECE2\\],
  .bg-\\[\\#F0ECE1\\],
  .bg-\\[\\#EFECE4\\],
  .bg-\\[\\#EFECE3\\],
  .bg-\\[\\#EFEBE3\\],
  .bg-\\[\\#ECE8DF\\],
  .bg-\\[\\#ECE7DC\\],
  .bg-\\[\\#EAE6DC\\],
  .bg-\\[\\#EAE5DA\\],
  .bg-\\[\\#EAE5D9\\],
  .bg-\\[\\#EAE4D7\\],
  .bg-\\[\\#E9E4D8\\],
  .bg-\\[\\#E9DEC2\\],
  .bg-\\[\\#E8E3D9\\],
  .bg-\\[\\#E8E3D8\\],
  .bg-\\[\\#E8E2D5\\],
  .bg-\\[\\#E7E1D3\\],
  .bg-\\[\\#E5DED2\\],
  .bg-\\[\\#E3DDD1\\],
  .bg-\\[\\#F1F1F4\\],
  .dark\\:bg-\\[\\#242722\\],
  .dark\\:bg-\\[\\#242622\\],
  .dark\\:bg-\\[\\#242823\\],
  .dark\\:bg-\\[\\#242723\\],
  .dark\\:bg-\\[\\#252823\\],
  .dark\\:bg-\\[\\#252824\\],
  .dark\\:bg-\\[\\#252923\\],
  .dark\\:bg-\\[\\#262924\\],
  .dark\\:bg-\\[\\#262A24\\],
  .dark\\:bg-\\[\\#262A25\\],
  .dark\\:bg-\\[\\#272A25\\],
  .dark\\:bg-\\[\\#272B25\\],
  .dark\\:bg-\\[\\#272B26\\],
  .dark\\:bg-\\[\\#282B26\\],
  .dark\\:bg-\\[\\#2A2D27\\],
  .dark\\:bg-\\[\\#2A2D28\\],
  .dark\\:bg-\\[\\#2A2E28\\],
  .dark\\:bg-\\[\\#2B2D33\\],
  .dark\\:bg-\\[\\#2B2E28\\],
  .dark\\:bg-\\[\\#2B2E29\\],
  .dark\\:bg-\\[\\#2C2F2B\\],
  .dark\\:bg-\\[\\#2C302A\\],
  .dark\\:bg-\\[\\#2E312C\\],
  .dark\\:bg-\\[\\#2E322C\\],
  .dark\\:bg-\\[\\#31352F\\],
  .dark\\:bg-\\[\\#32352F\\],
  .dark\\:bg-\\[\\#3A3E38\\],
  .dark\\:bg-\\[\\#20231F\\],
  .dark\\:bg-\\[\\#21241F\\],
  .dark\\:bg-\\[\\#212420\\],
  .dark\\:bg-\\[\\#22251F\\],
  .dark\\:bg-\\[\\#222520\\],
  .dark\\:bg-\\[\\#222521\\],
  .dark\\:bg-\\[\\#222621\\],
  .dark\\:bg-\\[\\#23251F\\],
  .dark\\:bg-\\[\\#232620\\],
  .dark\\:bg-\\[\\#232622\\],
  .dark\\:bg-\\[\\#232722\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):not([data-founder-preserve-bg] *):not(.founder-imperial-neraca):not(.founder-imperial-profile):not(.founder-wallet-holder):not(.founder-wallet-pocket) {
  background-color: var(--founder-flat-data-surface) !important;
}

/* Free Navy / Forest / Amber CTA buttons -> Caste Elevated Surface + Crisp Metallic Rim */
html[${FOUNDER_THEME_ATTR}] :is(
  .bg-\\[\\#102A43\\],
  .bg-\\[\\#1B3A57\\],
  .bg-\\[\\#081B2C\\],
  .bg-\\[\\#0F172A\\],
  .bg-\\[\\#1A2F23\\],
  .bg-\\[\\#23402A\\],
  .bg-\\[\\#26231D\\],
  .bg-\\[\\#1F1D18\\],
  .dark\\:bg-\\[\\#102A43\\],
  .dark\\:bg-\\[\\#19281F\\],
  .dark\\:bg-\\[\\#24422C\\],
  .dark\\:bg-\\[\\#26231D\\],
  button.dark\\:bg-\\[\\#C8AD7F\\],
  button.bg-\\[\\#C8AD7F\\],
  a.dark\\:bg-\\[\\#C8AD7F\\],
  a.bg-\\[\\#C8AD7F\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):not([data-founder-preserve-bg] *):not(.founder-imperial-neraca):not(.founder-imperial-profile):not(.founder-soraya-hero):not(.founder-soraya-card) {
  background-color: var(--founder-selected-surface) !important;
  background-image: none !important;
  border: 1px solid var(--founder-border-hairline) !important;
  color: var(--founder-ivory) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  button.dark\\:bg-\\[\\#C8AD7F\\],
  button.bg-\\[\\#C8AD7F\\],
  a.dark\\:bg-\\[\\#C8AD7F\\],
  a.bg-\\[\\#C8AD7F\\],
  button.bg-\\[\\#102A43\\],
  button.bg-\\[\\#0F172A\\],
  button.bg-\\[\\#26231D\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  color: var(--founder-metallic-text) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  button.dark\\:bg-\\[\\#C8AD7F\\],
  button.bg-\\[\\#C8AD7F\\],
  button.bg-\\[\\#102A43\\],
  button.bg-\\[\\#0F172A\\],
  button.bg-\\[\\#26231D\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):hover {
  background-color: var(--founder-hover-surface) !important;
  border-color: var(--founder-metallic-text) !important;
  color: var(--founder-ivory) !important;
}

/* Legacy Free/Pro mint-to-cream & navy gradient pill buttons (Reports/Budgets/Bills/Debts/Investments/Savings top actions) */
html[${FOUNDER_THEME_ATTR}] :is(
  button.from-\\[\\#EAF5ED\\],
  button.dark\\:from-\\[\\#102A43\\],
  a.from-\\[\\#EAF5ED\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  background-image: none !important;
  background-color: var(--founder-flat-data-surface) !important;
  border-color: var(--founder-border-hairline) !important;
  color: var(--founder-ivory) !important;
  box-shadow: inset 0 1px 0 var(--founder-specular-top) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  button.from-\\[\\#EAF5ED\\],
  button.dark\\:from-\\[\\#102A43\\],
  a.from-\\[\\#EAF5ED\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):hover {
  background-color: var(--founder-hover-surface) !important;
  border-color: var(--founder-metallic-text) !important;
  color: var(--founder-metallic-text) !important;
}

/* Progress bars & legend swatches using Free Gold -> Caste Metallic Accent */
html[${FOUNDER_THEME_ATTR}] :is(div, span):is(.bg-\\[\\#C8AD7F\\], .bg-\\[\\#D4AF37\\], .dark\\:bg-\\[\\#E2BC59\\]):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  background: var(--founder-metallic-gradient) !important;
  color: var(--founder-deep-surface) !important;
  border-color: var(--founder-deep-surface) !important;
}

/* Light Mint / Teal / Blue / Cream info & feature panels (not semantic red/green transaction alerts) */
html[${FOUNDER_THEME_ATTR}] :is(
  .bg-\\[\\#EAF5ED\\],
  .bg-\\[\\#EAF4ED\\],
  .bg-\\[\\#EAF4EE\\],
  .bg-\\[\\#EAF3EC\\],
  .bg-\\[\\#EAF2EC\\],
  .bg-\\[\\#EBF3EC\\],
  .bg-\\[\\#E8F5EC\\],
  .bg-\\[\\#E9F3EC\\],
  .bg-\\[\\#ECF4ED\\],
  .bg-\\[\\#ECFDF5\\],
  .bg-\\[\\#EEF4F0\\],
  .bg-\\[\\#EEF5F0\\],
  .bg-\\[\\#EEF6F0\\],
  .bg-\\[\\#EEF8F0\\],
  .bg-\\[\\#E1ECE5\\],
  .bg-\\[\\#E1F2E6\\],
  .bg-\\[\\#E3F3E8\\],
  .bg-\\[\\#E5F2E8\\],
  .bg-\\[\\#F4F8F5\\],
  .bg-\\[\\#DCECE0\\],
  .bg-\\[\\#DCEBDD\\],
  .bg-\\[\\#D5EAD9\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  background-color: rgba(46, 139, 87, 0.16) !important;
  border-color: rgba(123, 224, 155, 0.32) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .bg-\\[\\#F6E9E7\\],
  .bg-\\[\\#F7ECEA\\],
  .bg-\\[\\#F8E7E5\\],
  .bg-\\[\\#F8EBE9\\],
  .bg-\\[\\#F9E7E5\\],
  .bg-\\[\\#F8D7D5\\],
  .bg-\\[\\#F9D7D4\\],
  .bg-\\[\\#F3DFDC\\],
  .bg-\\[\\#F3DFDD\\],
  .bg-\\[\\#F2DFDC\\],
  .bg-\\[\\#FDF1EE\\],
  .bg-\\[\\#FDF2F2\\],
  .bg-\\[\\#FDECEB\\],
  .bg-\\[\\#FCE4E4\\],
  .bg-\\[\\#FEF2F2\\],
  .bg-\\[\\#FFF5F4\\],
  .bg-\\[\\#FFF6F5\\],
  .bg-\\[\\#FBEAE6\\],
  .bg-\\[\\#FAF0EE\\],
  .bg-\\[\\#FAF2F1\\],
  .bg-\\[\\#FAF5F4\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  background-color: rgba(201, 74, 56, 0.18) !important;
  border-color: rgba(245, 168, 158, 0.32) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .bg-\\[\\#FAF5E6\\],
  .bg-\\[\\#FAF5E8\\],
  .bg-\\[\\#FAF3DF\\],
  .bg-\\[\\#FAF2DC\\],
  .bg-\\[\\#FAF1D7\\],
  .bg-\\[\\#FAF0D7\\],
  .bg-\\[\\#FBF0CF\\],
  .bg-\\[\\#FDF5E7\\],
  .bg-\\[\\#FDF6E1\\],
  .bg-\\[\\#FDF2E6\\],
  .bg-\\[\\#FEF3C7\\],
  .bg-\\[\\#FFF6E5\\],
  .bg-\\[\\#FCEACA\\],
  .bg-\\[\\#F7EBD2\\],
  .bg-\\[\\#F6E8C3\\],
  .bg-\\[\\#F3ECD9\\],
  .bg-\\[\\#F3E9CE\\],
  .bg-\\[\\#F3E6C3\\],
  .bg-\\[\\#F3E5BF\\],
  .bg-\\[\\#F2E2B1\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  background-color: var(--founder-flat-data-surface) !important;
  border-color: var(--founder-border-soft) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .bg-\\[\\#ECF2FA\\],
  .bg-\\[\\#EFF6FF\\],
  .bg-\\[\\#EEF2F6\\],
  .bg-\\[\\#EDF2F7\\],
  .bg-\\[\\#EDF3F7\\],
  .bg-\\[\\#EDF3F8\\],
  .bg-\\[\\#EEF3F5\\],
  .bg-\\[\\#EEF3F7\\],
  .bg-\\[\\#EEF4F6\\],
  .bg-\\[\\#EAF8F4\\],
  .bg-\\[\\#E7F4F1\\],
  .bg-\\[\\#E4F5F0\\],
  .bg-\\[\\#DCF4ED\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  background-color: rgba(56, 139, 209, 0.16) !important;
  border-color: rgba(147, 197, 253, 0.30) !important;
}

/* Zero White Hover & Synchronized Caste Hover / Active / Focus / Selected States */
html[${FOUNDER_THEME_ATTR}] :is(
  .hover\\:bg-white,
  .hover\\:bg-white\\/10,
  .hover\\:bg-white\\/15,
  .hover\\:bg-white\\/16,
  .hover\\:bg-white\\/20,
  .hover\\:bg-white\\/22,
  .hover\\:bg-white\\/24,
  .hover\\:bg-white\\/25,
  .hover\\:bg-white\\/30,
  .hover\\:bg-white\\/34,
  .hover\\:bg-white\\/60,
  .hover\\:bg-white\\/90,
  .dark\\:hover\\:bg-white\\/5,
  .dark\\:hover\\:bg-white\\/10,
  .dark\\:hover\\:bg-white\\/20,
  .dark\\:hover\\:bg-white\\/25,
  .hover\\:bg-\\[\\#FAF8F4\\],
  .hover\\:bg-\\[\\#FAF8F3\\],
  .hover\\:bg-\\[\\#FAF8F2\\],
  .hover\\:bg-\\[\\#FAF7F0\\],
  .hover\\:bg-\\[\\#F8F6F1\\],
  .hover\\:bg-\\[\\#F7F6F2\\],
  .hover\\:bg-\\[\\#F4F1EA\\],
  .hover\\:bg-\\[\\#F4EFE0\\],
  .hover\\:bg-\\[\\#F3EFE6\\],
  .hover\\:bg-\\[\\#F3ECD9\\],
  .hover\\:bg-\\[\\#F2EDE2\\],
  .hover\\:bg-\\[\\#F0ECE1\\],
  .hover\\:bg-\\[\\#EBF3EC\\],
  .hover\\:bg-\\[\\#EAE5DA\\],
  .hover\\:bg-\\[\\#EAE5D9\\],
  .hover\\:bg-\\[\\#EAE4D7\\],
  .hover\\:bg-\\[\\#E8E3D8\\],
  .hover\\:bg-\\[\\#E8E2D5\\],
  .hover\\:bg-\\[\\#E7E1D3\\],
  .hover\\:bg-\\[\\#E1ECE5\\],
  .hover\\:bg-\\[\\#DCECE0\\],
  .hover\\:bg-\\[\\#DCEBDD\\],
  .hover\\:bg-\\[\\#D5EAD9\\],
  .hover\\:bg-\\[\\#EEF8F0\\],
  .hover\\:bg-\\[\\#FDF6E1\\],
  .hover\\:bg-\\[\\#FCEACA\\],
  .hover\\:bg-\\[\\#F3E6C3\\],
  .hover\\:bg-\\[\\#F3E5BF\\],
  .hover\\:bg-black\\/5,
  .hover\\:bg-black\\/18,
  .dark\\:hover\\:bg-\\[\\#222521\\],
  .dark\\:hover\\:bg-\\[\\#242723\\],
  .dark\\:hover\\:bg-\\[\\#252823\\],
  .dark\\:hover\\:bg-\\[\\#252824\\],
  .dark\\:hover\\:bg-\\[\\#262924\\],
  .dark\\:hover\\:bg-\\[\\#27241B\\],
  .dark\\:hover\\:bg-\\[\\#282C26\\],
  .dark\\:hover\\:bg-\\[\\#2B2E29\\],
  .dark\\:hover\\:bg-\\[\\#2E322C\\],
  .dark\\:hover\\:bg-\\[\\#30342E\\],
  .dark\\:hover\\:bg-\\[\\#31352F\\],
  .dark\\:hover\\:bg-\\[\\#313530\\],
  .dark\\:hover\\:bg-\\[\\#323630\\],
  .dark\\:hover\\:bg-\\[\\#323730\\],
  .dark\\:hover\\:bg-\\[\\#363B34\\],
  .hover\\:bg-\\[\\#23402A\\],
  .hover\\:bg-\\[\\#223F28\\],
  .hover\\:bg-\\[\\#1E3B25\\],
  .hover\\:bg-\\[\\#1F3B25\\],
  .hover\\:bg-\\[\\#3A352C\\],
  .dark\\:hover\\:bg-\\[\\#B28921\\],
  .dark\\:hover\\:bg-\\[\\#B28922\\],
  .hover\\:bg-\\[\\#B28922\\],
  .hover\\:bg-\\[\\#B28A20\\]
):hover:not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):not([data-founder-preserve-bg] *) {
  background-color: var(--founder-hover-surface) !important;
  border-color: var(--founder-border-hairline) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .hover\\:bg-\\[\\#FDECEB\\],
  .hover\\:bg-\\[\\#FDF1EE\\],
  .hover\\:bg-\\[\\#F9D7D4\\],
  .hover\\:bg-\\[\\#F8D7D5\\],
  .hover\\:bg-\\[\\#F6E9E7\\],
  .hover\\:bg-\\[\\#F3DFDC\\],
  .hover\\:bg-\\[\\#F3DFDD\\],
  .hover\\:bg-\\[\\#F2DFDC\\],
  .hover\\:bg-\\[\\#FCE4E4\\]
):hover:not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  background-color: rgba(201, 74, 56, 0.24) !important;
  color: #F5ACA2 !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .hover\\:text-white,
  .dark\\:hover\\:text-white,
  .hover\\:text-\\[\\#1F1D18\\],
  .dark\\:hover\\:text-\\[\\#F3F1EB\\]
):hover:not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]):not(.hover\\:bg-red-600) {
  color: var(--founder-metallic-text) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  button,
  [role="button"],
  [role="tab"],
  a
):focus-visible:not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  outline: none !important;
  box-shadow: 0 0 0 2px var(--founder-focus-ring) !important;
}

/* Hairline Caste Borders replacing warm cream/stone borders */
html[${FOUNDER_THEME_ATTR}] :is(
  .border-white,
  .border-\\[\\#EAE6DC\\],
  .border-\\[\\#E5DED2\\],
  .border-\\[\\#E5DFD2\\],
  .border-\\[\\#E5DFD3\\],
  .border-\\[\\#E5E0D3\\],
  .border-\\[\\#E5E0D4\\],
  .border-\\[\\#E5E0D5\\],
  .border-\\[\\#E4DFD3\\],
  .border-\\[\\#E3DDD0\\],
  .border-\\[\\#E3DFD5\\],
  .border-\\[\\#E2DDD2\\],
  .border-\\[\\#E6E0CE\\],
  .border-\\[\\#E6E0D2\\],
  .border-\\[\\#E6E0D3\\],
  .border-\\[\\#E6E1D6\\],
  .border-\\[\\#E6E2D8\\],
  .border-\\[\\#E7E2D5\\],
  .border-\\[\\#E8E4DA\\],
  .border-\\[\\#E9E4D8\\],
  .border-\\[\\#ECE7DB\\],
  .border-\\[\\#ECE7DC\\],
  .border-\\[\\#EFECE4\\],
  .border-\\[\\#EFEBE2\\],
  .border-\\[\\#F0ECE3\\],
  .border-\\[\\#F1EDE4\\],
  .border-\\[\\#F2ECE1\\],
  .border-\\[\\#F2EFE8\\],
  .border-\\[\\#F3EFE6\\],
  .border-\\[\\#DDD6C7\\],
  .border-\\[\\#DDD6C8\\],
  .border-\\[\\#DDD7CA\\],
  .border-\\[\\#DED7C6\\],
  .border-\\[\\#DED8C9\\],
  .border-\\[\\#DED8CB\\],
  .border-\\[\\#DFD9CC\\],
  .border-\\[\\#DCD5C5\\],
  .border-\\[\\#DCD6C8\\],
  .border-\\[\\#D8D1C2\\],
  .border-\\[\\#D4CEC0\\],
  .border-\\[\\#D4CCB8\\],
  .border-\\[\\#D5CFC2\\],
  .border-\\[\\#102A43\\],
  .border-\\[\\#26231D\\],
  .dark\\:border-\\[\\#1B1D1A\\],
  .dark\\:border-\\[\\#262924\\],
  .dark\\:border-\\[\\#2B2F29\\],
  .dark\\:border-\\[\\#2C2F2B\\],
  .dark\\:border-\\[\\#2E312C\\],
  .dark\\:border-\\[\\#2E322C\\],
  .dark\\:border-\\[\\#31352F\\],
  .dark\\:border-\\[\\#32362F\\],
  .dark\\:border-\\[\\#343832\\],
  .border-\\[var\\(--kb-border\\)\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  border-color: var(--founder-border-soft) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .divide-\\[\\#F1EDE4\\],
  .divide-\\[\\#EFECE4\\],
  .divide-\\[\\#EAE6DC\\],
  .dark\\:divide-\\[\\#262924\\],
  .dark\\:divide-\\[\\#2E312C\\],
  .divide-\\[var\\(--kb-border\\)\\]
) > :not(:last-child) {
  border-color: var(--founder-border-soft) !important;
}

/* Primary Text -> Caste Ivory */
html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#0F172A\\],
  .text-\\[\\#14120F\\],
  .text-\\[\\#142B1D\\],
  .text-\\[\\#16311F\\],
  .text-\\[\\#171410\\],
  .text-\\[\\#1A1916\\],
  .text-\\[\\#1A2E1E\\],
  .text-\\[\\#1D1C18\\],
  .text-\\[\\#1E3B25\\],
  .text-\\[\\#1F1D18\\],
  .text-\\[\\#1F3B25\\],
  .text-\\[\\#23402A\\],
  .text-\\[\\#26231D\\],
  .text-\\[\\#2C2A24\\],
  .text-\\[\\#2D2A24\\],
  .text-\\[\\#2E2A23\\],
  .text-\\[\\#2D2A23\\],
  .text-\\[\\#2E2B24\\],
  .text-\\[\\#2F2A21\\],
  .text-\\[\\#334155\\],
  .text-\\[\\#334E68\\],
  .text-\\[\\#374151\\],
  .text-\\[\\#3A352C\\],
  .text-\\[\\#3B372E\\],
  .text-\\[\\#3B3830\\],
  .text-\\[\\#3C372D\\],
  .text-\\[\\#3C382F\\],
  .text-\\[\\#3C3830\\],
  .text-\\[\\#3D3A33\\],
  .text-\\[\\#3E3A32\\],
  .text-\\[\\#3F3B33\\],
  .text-\\[\\#475569\\],
  .text-\\[\\#4A453B\\],
  .text-\\[\\#4A463D\\],
  .text-\\[\\#4A463E\\],
  .text-\\[\\#4B473F\\],
  .text-\\[\\#4B5563\\],
  .text-\\[\\#4C473E\\],
  .text-\\[\\#4E493F\\],
  .text-\\[\\#4F4B42\\],
  .text-\\[\\#102A43\\],
  .text-\\[\\#081B2C\\],
  .text-\\[\\#1A2F23\\],
  .dark\\:text-\\[\\#102A43\\],
  .dark\\:text-\\[\\#16140F\\],
  .dark\\:text-\\[\\#CBD5E1\\],
  .dark\\:text-\\[\\#D5D0C5\\],
  .dark\\:text-\\[\\#D5D1C7\\],
  .dark\\:text-\\[\\#D5D1C8\\],
  .dark\\:text-\\[\\#D9D4C9\\],
  .dark\\:text-\\[\\#DEDAD0\\],
  .dark\\:text-\\[\\#DFDCD3\\],
  .dark\\:text-\\[\\#E1DDD3\\],
  .dark\\:text-\\[\\#E5E3DC\\],
  .dark\\:text-\\[\\#E5E7EB\\],
  .dark\\:text-\\[\\#E6E2D8\\],
  .dark\\:text-\\[\\#E8E4DA\\],
  .dark\\:text-\\[\\#EAE6DC\\],
  .dark\\:text-\\[\\#F3F1EB\\],
  .dark\\:text-\\[\\#F7F3EE\\],
  .dark\\:text-\\[\\#F8FAFC\\],
  .dark\\:text-\\[\\#FAF6EC\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  color: var(--founder-ivory) !important;
}

html[${FOUNDER_THEME_ATTR}] .dark\\:text-\\[\\#16140F\\]\\/80:not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: var(--founder-ivory-muted) !important;
}

/* Secondary / Muted Text -> High-Contrast Caste Ivory Muted (86% Ivory) */
html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#544F45\\],
  .text-\\[\\#5A554A\\],
  .text-\\[\\#5A574F\\],
  .text-\\[\\#5C574D\\],
  .text-\\[\\#5C584E\\],
  .text-\\[\\#5E594E\\],
  .text-\\[\\#5E594F\\],
  .text-\\[\\#5E6570\\],
  .text-\\[\\#64748B\\],
  .text-\\[\\#6A6459\\],
  .text-\\[\\#6B665B\\],
  .text-\\[\\#6B675E\\],
  .text-\\[\\#6B7280\\],
  .text-\\[\\#6B7682\\],
  .text-\\[\\#6E685C\\],
  .text-\\[\\#6F695E\\],
  .text-\\[\\#6F6A5E\\],
  .text-\\[\\#7A7468\\],
  .text-\\[\\#7A756B\\],
  .text-\\[\\#7E7A71\\],
  .text-\\[\\#8A8478\\],
  .text-\\[\\#8C8577\\],
  .text-\\[\\#8C867A\\],
  .text-\\[\\#8E8779\\],
  .text-\\[\\#8E897E\\],
  .text-\\[\\#9A9284\\],
  .text-\\[\\#9A9386\\],
  .text-\\[\\#9A9488\\],
  .text-\\[\\#9B9589\\],
  .text-\\[\\#9E988C\\],
  .text-\\[\\#A39E93\\],
  .text-\\[\\#A8A296\\],
  .dark\\:text-\\[\\#787368\\],
  .dark\\:text-\\[\\#7A7468\\],
  .dark\\:text-\\[\\#7E7A70\\],
  .dark\\:text-\\[\\#7E7A71\\],
  .dark\\:text-\\[\\#847F73\\],
  .dark\\:text-\\[\\#8E897E\\],
  .dark\\:text-\\[\\#969185\\],
  .dark\\:text-\\[\\#9A9589\\],
  .dark\\:text-\\[\\#9AA3AE\\],
  .dark\\:text-\\[\\#9CA3AF\\],
  .dark\\:text-\\[\\#9D988C\\],
  .dark\\:text-\\[\\#9FB3C8\\],
  .dark\\:text-\\[\\#A1A1AA\\],
  .dark\\:text-\\[\\#A39E93\\],
  .dark\\:text-\\[\\#A8A396\\],
  .dark\\:text-\\[\\#A8A397\\],
  .dark\\:text-\\[\\#A8A398\\],
  .dark\\:text-\\[\\#A9A197\\],
  .dark\\:text-\\[\\#A9A396\\],
  .dark\\:text-\\[\\#ABA598\\],
  .dark\\:text-\\[\\#B3AEA2\\],
  .dark\\:text-\\[\\#B5B0A4\\],
  .dark\\:text-\\[\\#B8B3A6\\],
  .dark\\:text-\\[\\#B8B3A8\\],
  .dark\\:text-\\[\\#C4BFB3\\],
  .dark\\:text-\\[\\#C5BEB6\\],
  .dark\\:text-\\[\\#C5C0B4\\],
  .dark\\:text-\\[\\#C5C0B5\\],
  .dark\\:text-\\[\\#C8C3B8\\],
  .dark\\:text-\\[\\#CFCAC0\\],
  .dark\\:text-\\[\\#CFCBC1\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  color: var(--founder-ivory-muted) !important;
}

/* Metallic Accent Text (Adapts cleanly across Gold, Silver-Blue Sapphire, and Satin Platinum) */
html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#5E420E\\],
  .text-\\[\\#6B5010\\],
  .text-\\[\\#6B5A28\\],
  .text-\\[\\#6E561C\\],
  .text-\\[\\#785A14\\],
  .text-\\[\\#7A5912\\],
  .text-\\[\\#7A5E18\\],
  .text-\\[\\#7C5E10\\],
  .text-\\[\\#7C601A\\],
  .text-\\[\\#7D4F12\\],
  .text-\\[\\#7D4F19\\],
  .text-\\[\\#8A4B08\\],
  .text-\\[\\#8A500A\\],
  .text-\\[\\#8B620D\\],
  .text-\\[\\#8B7656\\],
  .text-\\[\\#8C6414\\],
  .text-\\[\\#8C660D\\],
  .text-\\[\\#8C6D1F\\],
  .text-\\[\\#8E6A14\\],
  .text-\\[\\#996B0F\\],
  .text-\\[\\#9A5B0A\\],
  .text-\\[\\#9A6F12\\],
  .text-\\[\\#9A7418\\],
  .text-\\[\\#9A741B\\],
  .text-\\[\\#9B720C\\],
  .text-\\[\\#B0831A\\],
  .text-\\[\\#B47D1A\\],
  .text-\\[\\#B5891C\\],
  .text-\\[\\#B87D28\\],
  .text-\\[\\#C8AD7F\\],
  .text-\\[\\#C99B30\\],
  .text-\\[\\#D4AF37\\],
  .text-\\[\\#E2BC59\\],
  .text-\\[\\#E4BF62\\],
  .text-\\[\\#E8C563\\],
  .text-\\[\\#E8C568\\],
  .text-\\[\\#E8D59B\\],
  .text-\\[\\#F5E3A9\\],
  .dark\\:text-\\[\\#D4A938\\],
  .dark\\:text-\\[\\#D5BC6E\\],
  .dark\\:text-\\[\\#DFC18A\\],
  .dark\\:text-\\[\\#E2BC59\\],
  .dark\\:text-\\[\\#E5BD72\\],
  .dark\\:text-\\[\\#E5D3A3\\],
  .dark\\:text-\\[\\#E5D4A1\\],
  .dark\\:text-\\[\\#E7C25D\\],
  .dark\\:text-\\[\\#E8BC73\\],
  .dark\\:text-\\[\\#E8C563\\],
  .dark\\:text-\\[\\#E8C76A\\],
  .dark\\:text-\\[\\#E8C872\\],
  .dark\\:text-\\[\\#E8D59B\\],
  .dark\\:text-\\[\\#F0CA6C\\],
  .dark\\:text-\\[\\#F2D07B\\],
  .dark\\:text-\\[\\#F3C15F\\],
  .dark\\:text-\\[\\#F3D177\\],
  .dark\\:text-\\[\\#F4D98D\\],
  .dark\\:text-\\[\\#F5D27B\\],
  .dark\\:text-\\[\\#F5D782\\],
  .dark\\:text-\\[\\#F5E3A9\\],
  .dark\\:text-\\[\\#F6DC88\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not([data-founder-preserve-bg]) {
  color: var(--founder-metallic-text) !important;
}

/* Preserved & Contrast-Enhanced Semantic Transaction & Category Icon Colors */
html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#047857\\],
  .text-\\[\\#0E4A2E\\],
  .text-\\[\\#14532D\\],
  .text-\\[\\#164E27\\],
  .text-\\[\\#1A7431\\],
  .text-\\[\\#1D6B36\\],
  .text-\\[\\#1E5631\\],
  .text-\\[\\#2E6A40\\],
  .text-\\[\\#2F6344\\],
  .text-\\[\\#1F5E3B\\],
  .text-\\[\\#1F5A38\\],
  .text-\\[\\#166534\\],
  .text-\\[\\#15803D\\],
  .text-\\[\\#16A34A\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: #7BE09C !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#0F6B56\\],
  .text-\\[\\#1A6B5C\\],
  .text-\\[\\#2D4C3B\\],
  .text-\\[\\#3F6F79\\],
  .text-\\[\\#456771\\],
  .text-\\[\\#5E8B94\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: #78E0C8 !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#005DAA\\],
  .text-\\[\\#0B57D0\\],
  .text-\\[\\#14266B\\],
  .text-\\[\\#193A68\\],
  .text-\\[\\#1E3A8A\\],
  .text-\\[\\#27467B\\],
  .text-\\[\\#275478\\],
  .text-\\[\\#2B4C65\\],
  .text-\\[\\#2C4A6E\\],
  .text-\\[\\#3F637D\\],
  .text-\\[\\#557B97\\],
  .text-\\[\\#7699B4\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: #93C5FD !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#6B46C1\\],
  .text-\\[\\#7F6192\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: #C4B5FD !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#3A1E1B\\],
  .text-\\[\\#5E4A47\\],
  .text-\\[\\#9A3A31\\],
  .text-\\[\\#8B4F47\\],
  .text-\\[\\#8F1D14\\],
  .text-\\[\\#934237\\],
  .text-\\[\\#991B1B\\],
  .text-\\[\\#9D4A3F\\],
  .text-\\[\\#9D6159\\],
  .text-\\[\\#B45349\\],
  .text-\\[\\#B6483C\\],
  .text-\\[\\#C94A38\\],
  .text-\\[\\#DC2626\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: #F5ACA2 !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#92400E\\],
  .text-\\[\\#B45309\\],
  .text-\\[\\#D97706\\],
  .text-\\[\\#5A4B24\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: #F6D278 !important;
}

/* Chart track rings */
html[${FOUNDER_THEME_ATTR}] :is(
  .text-\\[\\#E0DACE\\],
  .text-\\[\\#EAE6DC\\],
  .dark\\:text-\\[\\#323630\\],
  .dark\\:text-\\[\\#2A2D28\\]
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *) {
  color: var(--founder-chart-track) !important;
}

/* Inputs, Selects, Textareas & Checkboxes in Founder Views */
html[${FOUNDER_THEME_ATTR}] :is(
  input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),
  textarea,
  select
):not([data-bank-card-artwork] *):not([data-founder-preserve-bg] *) {
  background-color: var(--founder-input-surface) !important;
  border-color: var(--founder-border-soft) !important;
  color: var(--founder-ivory) !important;
}

html[${FOUNDER_THEME_ATTR}] :is(
  input:not([type="checkbox"]):not([type="radio"]):not([type="range"]):not([type="color"]),
  textarea,
  select
):focus:not([data-bank-card-artwork] *):not([data-founder-preserve-bg] *) {
  border-color: var(--founder-metallic-text) !important;
  box-shadow: 0 0 0 2px var(--founder-focus-ring) !important;
  outline: none !important;
}

html[${FOUNDER_THEME_ATTR}] :is(input, textarea)::placeholder {
  color: var(--founder-placeholder) !important;
  opacity: 1 !important;
}

html[${FOUNDER_THEME_ATTR}] :is(input[type="checkbox"], input[type="radio"]) {
  accent-color: var(--founder-signature-gold);
}

/* Restrained Luxury Shadows (eliminates heavy bloated shadows & outer glows) */
html[${FOUNDER_THEME_ATTR}] :is(
  .shadow-xs,
  .shadow-sm,
  .shadow-md,
  .shadow-lg,
  .shadow-xl,
  .shadow-2xl
):not([data-bank-card-artwork]):not([data-bank-card-artwork] *):not(.founder-imperial-neraca):not(.founder-imperial-profile):not(.founder-nav-fab-ring) {
  box-shadow: 0 2px 6px rgba(3, 4, 6, 0.22) !important;
}

/* Subtle CLGMS Material Preview Swatch helper for Imperial Six Selector */
.founder-caste-card-preview {
  position: relative;
  overflow: hidden;
  isolation: isolate;
}
`;

function resolveActiveSuiteIdentity(caste: ImperialCasteSpec) {
  if (isConciergeExecutiveCaste(caste.id)) {
    return {
      suiteName: 'THE CONCIERGE — The Executive Suite',
      designPhilosophy: 'Executive Signature Luxury',
      tagline: 'Gateway to Executive Living',
      emblemTitle: CONCIERGE_EMBLEM_TITLE,
      emblemSymbolUrl: CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL || FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL,
      emblemFullUrl: CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL || FOUNDER_EMBLEM_FULL_TRANSPARENT_URL,
      emblemAvatarUrl: CONCIERGE_EMBLEM_AVATAR_URL || FOUNDER_EMBLEM_AVATAR_URL,
      badgeText: 'THE CONCIERGE',
    };
  }
  return {
    suiteName: 'THE FOUNDER — The Imperial Suite',
    designPhilosophy: 'Private Signature Luxury',
    tagline: 'Reserved for the Creator',
    emblemTitle: FOUNDER_EMBLEM_TITLE,
    emblemSymbolUrl: FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL,
    emblemFullUrl: FOUNDER_EMBLEM_FULL_TRANSPARENT_URL,
    emblemAvatarUrl: FOUNDER_EMBLEM_AVATAR_URL,
    badgeText: 'THE FOUNDER',
  };
}

function syncFoundationObject(): void {
  const identity = resolveActiveSuiteIdentity(currentCaste);
  FOUNDER_VISUAL_FOUNDATION.suiteName = identity.suiteName;
  FOUNDER_VISUAL_FOUNDATION.designPhilosophy = identity.designPhilosophy;
  FOUNDER_VISUAL_FOUNDATION.tagline = identity.tagline;
  FOUNDER_VISUAL_FOUNDATION.emblemTitle = identity.emblemTitle;
  FOUNDER_VISUAL_FOUNDATION.emblemSymbolUrl = identity.emblemSymbolUrl;
  FOUNDER_VISUAL_FOUNDATION.emblemFullUrl = identity.emblemFullUrl;
  FOUNDER_VISUAL_FOUNDATION.emblemAvatarUrl = identity.emblemAvatarUrl;
  FOUNDER_VISUAL_FOUNDATION.conciergeEmblemTitle = CONCIERGE_EMBLEM_TITLE;
  FOUNDER_VISUAL_FOUNDATION.conciergeEmblemSymbolUrl = CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL;
  FOUNDER_VISUAL_FOUNDATION.conciergeEmblemFullUrl = CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL;
  FOUNDER_VISUAL_FOUNDATION.conciergeEmblemAvatarUrl = CONCIERGE_EMBLEM_AVATAR_URL;
  FOUNDER_VISUAL_FOUNDATION.badgeText = identity.badgeText;
  FOUNDER_VISUAL_FOUNDATION.baseSurface = currentCaste.primary;
  FOUNDER_VISUAL_FOUNDATION.signatureGold = currentCaste.accent;
  FOUNDER_VISUAL_FOUNDATION.activeCasteId = currentCaste.id;
  FOUNDER_VISUAL_FOUNDATION.activeCasteName = currentCaste.fullTitle;
  FOUNDER_VISUAL_FOUNDATION.activeMaterialName = currentCaste.materialName;
  FOUNDER_VISUAL_FOUNDATION.metallicText = currentCaste.metallicText;
  FOUNDER_VISUAL_FOUNDATION.ivory = currentCaste.ivory;
  FOUNDER_VISUAL_FOUNDATION.ivoryMuted = currentCaste.ivoryMuted;
  FOUNDER_VISUAL_FOUNDATION.modalSurface = currentCaste.modalSurface;
  FOUNDER_VISUAL_FOUNDATION.borderSoft = currentCaste.borderSoft;
  FOUNDER_VISUAL_FOUNDATION.borderHairline = currentCaste.borderHairline;
  FOUNDER_VISUAL_FOUNDATION.chartTrack = currentCaste.chartTrack;
  FOUNDER_VISUAL_FOUNDATION.chartInflowColor = currentCaste.chartInflowColor;
  FOUNDER_VISUAL_FOUNDATION.chartOutflowColor = currentCaste.chartOutflowColor;
  FOUNDER_VISUAL_FOUNDATION.navGoldStops = currentCaste.navGoldStops;
  FOUNDER_VISUAL_FOUNDATION.navPalette = currentCaste.navPalette;
}

export function injectFounderPrivateStyles(): void {
  if (typeof document === 'undefined') return;

  document.documentElement.setAttribute(FOUNDER_THEME_ATTR, currentCaste.id);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', currentCaste.appCanvas);
  }

  if (!document.getElementById(FOUNDER_FONT_LINK_ID)) {
    const link = document.createElement('link');
    link.id = FOUNDER_FONT_LINK_ID;
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Cinzel:wght@600;700&display=swap';
    document.head.appendChild(link);
  }

  let style = document.getElementById(FOUNDER_STYLE_TAG_ID) as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = FOUNDER_STYLE_TAG_ID;
    document.head.appendChild(style);
  }
  style.textContent = `${buildCasteCssVariables(currentCaste)}\n${FOUNDER_CLGMS_BASE_CSS}`;
}

export function cleanupFounderPrivateStyles(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.removeAttribute(FOUNDER_THEME_ATTR);
  const style = document.getElementById(FOUNDER_STYLE_TAG_ID);
  if (style) style.remove();
  const link = document.getElementById(FOUNDER_FONT_LINK_ID);
  if (link) link.remove();
}

export function getActiveImperialCaste(): ImperialCasteSpec {
  return currentCaste;
}

export function setActiveImperialCaste(casteId: string): void {
  const next = getImperialCasteById(casteId);
  if (next.id === currentCaste.id) {
    syncFoundationObject();
    injectFounderPrivateStyles();
    return;
  }
  currentCaste = next;
  saveImperialCasteId(next.id as ImperialCasteId);
  syncFoundationObject();
  injectFounderPrivateStyles();

  for (const listener of casteListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(FOUNDER_THEME_EVENT, { detail: { casteId: next.id } }));
  }
}

export function subscribeImperialCasteChange(listener: () => void): () => void {
  casteListeners.add(listener);
  return () => {
    casteListeners.delete(listener);
  };
}

const initialIdentity = resolveActiveSuiteIdentity(currentCaste);

export const FOUNDER_VISUAL_FOUNDATION: FounderVisualFoundationSpec = {
  suiteName: initialIdentity.suiteName,
  designPhilosophy: initialIdentity.designPhilosophy,
  tagline: initialIdentity.tagline,
  baseSurface: currentCaste.primary,
  signatureGold: currentCaste.accent,
  membershipFont: 'Cinzel',
  uiFont: 'Plus Jakarta Sans',
  emblemTitle: initialIdentity.emblemTitle,
  emblemSymbolUrl: initialIdentity.emblemSymbolUrl,
  emblemFullUrl: initialIdentity.emblemFullUrl,
  emblemAvatarUrl: initialIdentity.emblemAvatarUrl,
  conciergeEmblemTitle: CONCIERGE_EMBLEM_TITLE,
  conciergeEmblemSymbolUrl: CONCIERGE_EMBLEM_SYMBOL_TRANSPARENT_URL,
  conciergeEmblemFullUrl: CONCIERGE_EMBLEM_FULL_TRANSPARENT_URL,
  conciergeEmblemAvatarUrl: CONCIERGE_EMBLEM_AVATAR_URL,
  activeCasteId: currentCaste.id,
  activeCasteName: currentCaste.fullTitle,
  activeMaterialName: currentCaste.materialName,
  metallicText: currentCaste.metallicText,
  ivory: currentCaste.ivory,
  ivoryMuted: currentCaste.ivoryMuted,
  modalSurface: currentCaste.modalSurface,
  borderSoft: currentCaste.borderSoft,
  borderHairline: currentCaste.borderHairline,
  chartTrack: currentCaste.chartTrack,
  chartInflowColor: currentCaste.chartInflowColor,
  chartOutflowColor: currentCaste.chartOutflowColor,
  heroCardClasses: 'founder-imperial-neraca',
  headerSurfaceClasses: 'founder-imperial-header',
  headerBellClasses: 'founder-header-bell',
  badgeClasses: 'founder-imperial-badge',
  badgeText: initialIdentity.badgeText,
  profileCardClasses: 'founder-imperial-profile',
  quickModalClasses: 'founder-imperial-profile',
  navActiveIndicatorClasses: 'founder-nav-active-indicator',
  navFabRingClasses: 'founder-nav-fab-ring',
  navGoldStops: currentCaste.navGoldStops,
  navPalette: currentCaste.navPalette,
  setActiveCaste: setActiveImperialCaste,
  injectStyles: injectFounderPrivateStyles,
  cleanupStyles: cleanupFounderPrivateStyles,
};

export {
  IMPERIAL_SIX_REGISTRY,
  CONCIERGE_EXECUTIVE_SILVER_SPEC,
  CONCIERGE_EXECUTIVE_TEAL_SPEC,
  CONCIERGE_EXECUTIVE_AMETHYST_SPEC,
  CONCIERGE_LOCKED_PALETTE,
  CONCIERGE_TEAL_PALETTE,
  CONCIERGE_AMETHYST_PALETTE,
  EXECUTIVE_TRIO_REGISTRY,
  EXECUTIVE_TRIO_PALETTES,
  isConciergeExecutiveCaste,
  CONCIERGE_ROLE_PROVISIONED,
  PRIVATE_SUITES_CASTES,
  CLGMS_FRAMEWORK_SPEC,
  FOUNDER_THEME_EVENT,
};
export type { ImperialCasteId, ImperialCasteSpec };
