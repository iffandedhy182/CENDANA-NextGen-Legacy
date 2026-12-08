export type ThemeMode = 'light' | 'dark' | 'system';
export type PaperTone = 'linen' | 'ivory' | 'sage' | 'pure';
export type FontScaleOption = 14 | 16 | 18 | 20;
export type LayoutMode = 'mobile' | 'adaptive' | 'web';
export type HeaderCardTheme = 
  | 'role_default' 
  | 'royal_heritage'
  | 'royal_midnight'
  | 'champagne_gold'
  | 'emerald_forest' 
  | 'warm_ivory'
  | 'royal_legacy'
  | 'eternal_champagne'
  | 'prestige_titanium'
  | 'executive_silver'
  | 'executive_teal'
  | 'executive_amethyst'
  | 'burgundy_wine' 
  | 'teal_ocean' 
  | 'obsidian_black' 
  | 'gold_luxury' 
  | 'royal_indigo';
export type HeaderFontFamily = 'standard' | 'modern_bold' | 'classic_serif';

export const PRO_VISUAL_IDENTITY = {
  royalHeritage: '#102A43',
  royalHeritageMid: '#1B3A57',
  royalMidnight: '#081B2C',
  champagneGold: '#C8AD7F',
  champagneHighlight: '#E8D59B',
} as const;

export interface DisplayPreferences {
  themeMode: ThemeMode;
  paperTone: PaperTone;
  fontScale: FontScaleOption;
  layoutMode: LayoutMode;
  headerCardTheme: HeaderCardTheme;
  headerFontFamily: HeaderFontFamily;
}

export interface PaperToneMeta {
  id: PaperTone;
  label: string;
  shortLabel: string;
  description: string;
  bgHex: string;
  swatchHex: string;
  borderHex: string;
  outerBackdropHex: string;
}

export const DISPLAY_PREFS_STORAGE_KEY = 'kasbon_display_prefs_v1';
export const LEGACY_THEME_STORAGE_KEY = 'kasbon_theme';

export const DEFAULT_DISPLAY_PREFERENCES: DisplayPreferences = {
  themeMode: 'light',
  paperTone: 'linen',
  fontScale: 16,
  layoutMode: 'adaptive',
  headerCardTheme: 'role_default',
  headerFontFamily: 'standard',
};

export const PAPER_TONES: PaperToneMeta[] = [
  {
    id: 'linen',
    label: 'Kertas Linen',
    shortLabel: 'Linen',
    description: 'Hangat khas CENDANA',
    bgHex: '#FEF7F3',
    swatchHex: '#FEF7F3',
    borderHex: '#E5DFD2',
    outerBackdropHex: '#EFECE4',
  },
  {
    id: 'ivory',
    label: 'Gading Emas',
    shortLabel: 'Gading',
    description: 'Nuansa krem keemasan',
    bgHex: '#F6F1E4',
    swatchHex: '#F3EBD6',
    borderHex: '#DFD3B6',
    outerBackdropHex: '#EAE2CF',
  },
  {
    id: 'sage',
    label: 'Sage Teduh',
    shortLabel: 'Sage',
    description: 'Sentuhan hijau lembut',
    bgHex: '#F2F6F2',
    swatchHex: '#E7F0E8',
    borderHex: '#C9DBC9',
    outerBackdropHex: '#E4ECE5',
  },
  {
    id: 'pure',
    label: 'Putih Bersih',
    shortLabel: 'Putih',
    description: 'Kontras jernih & netral',
    bgHex: '#FFFFFF',
    swatchHex: '#FFFFFF',
    borderHex: '#E2E4E8',
    outerBackdropHex: '#F0F1F3',
  },
];

export const FONT_SCALE_OPTIONS: Array<{
  value: FontScaleOption;
  badge: string;
  subtitle: string;
  rootPx: number;
}> = [
  { value: 14, badge: 'Ringkas', subtitle: 'Lebih padat & muat banyak', rootPx: 14.5 },
  { value: 16, badge: 'Standar', subtitle: 'Standar CENDANA', rootPx: 16 },
  { value: 18, badge: 'Lega', subtitle: 'Mudah dipindai', rootPx: 17.5 },
  { value: 20, badge: 'Maksimal', subtitle: 'Paling jelas dibaca', rootPx: 19 },
];

export interface HeaderCardThemeMeta {
  id: HeaderCardTheme;
  label: string;
  subtitle: string;
  gradientClass: string;
}

export const HEADER_CARD_THEMES: HeaderCardThemeMeta[] = [
  {
    id: 'role_default',
    label: 'Otomatis Role (Default)',
    subtitle: 'Free / PRO / Lifetime / FOUNDER berbeda',
    gradientClass: '',
  },
  {
    id: 'royal_heritage',
    label: 'Royal Heritage (PRO)',
    subtitle: 'Biru pusaka keraton & aksen Champagne Gold',
    gradientClass: 'bg-gradient-to-br from-[#102A43] via-[#1B3A57] to-[#081B2C] text-white border border-[#C8AD7F]/55 shadow-md',
  },
  {
    id: 'royal_midnight',
    label: 'Royal Midnight (PRO)',
    subtitle: 'Biru malam pekat & rim Champagne Gold',
    gradientClass: 'bg-gradient-to-br from-[#081B2C] via-[#102A43] to-[#05111D] text-white border border-[#C8AD7F]/60 shadow-md',
  },
  {
    id: 'champagne_gold',
    label: 'Champagne Gold (PRO)',
    subtitle: 'Kemewahan emas sampanye & Royal Heritage',
    gradientClass: 'bg-gradient-to-br from-[#8B7656] via-[#C8AD7F] to-[#102A43] text-white border border-[#E8D59B]/65 shadow-md',
  },
  {
    id: 'emerald_forest',
    label: 'Royal Navy (Free)',
    subtitle: 'Nuansa biru profesional & elegan',
    gradientClass: 'bg-gradient-to-br from-[#01365D] via-[#044778] to-[#012440] text-white border border-[#DCAD6C]/40 shadow-md',
  },
  {
    id: 'warm_ivory',
    label: 'Warm Ivory (Free)',
    subtitle: 'Krem hangat & elegan natural',
    gradientClass: 'bg-gradient-to-br from-[#FAF8F3] via-[#F3EBD6] to-[#EAE2CF] text-[#1F1D18] border border-[#DFD3B6]/60 shadow-md',
  },
  {
    id: 'royal_legacy',
    label: 'Royal Legacy (Lifetime Pro)',
    subtitle: 'Pusaka keemasan aristokrat senior',
    gradientClass: 'bg-gradient-to-br from-[#1B3A57] via-[#244B70] to-[#0F2236] text-white border border-[#C8AD7F]/70 shadow-md',
  },
  {
    id: 'eternal_champagne',
    label: 'Eternal Champagne (Lifetime Pro)',
    subtitle: 'Kemewahan abadi sampanye berpadu emas',
    gradientClass: 'bg-gradient-to-br from-[#806B4B] via-[#C8AD7F] to-[#594A33] text-white border border-[#E8D59B]/75 shadow-md',
  },
  {
    id: 'prestige_titanium',
    label: 'Prestige Titanium (Lifetime Pro)',
    subtitle: 'Titanium metalik eksklusif & kontras tinggi',
    gradientClass: 'bg-gradient-to-br from-[#2C333D] via-[#4A5568] to-[#1A202C] text-white border border-[#E2E8F0]/40 shadow-md',
  },
  {
    id: 'executive_silver',
    label: 'Executive Silver (Concierge)',
    subtitle: 'Silver eksklusif The Executive Trio',
    gradientClass: 'bg-gradient-to-br from-[#121820] via-[#222E3D] to-[#0A0E14] text-white border border-[#A0AEC0]/50 shadow-md',
  },
  {
    id: 'executive_teal',
    label: 'Executive Teal (Concierge)',
    subtitle: 'Teal elegan The Executive Trio',
    gradientClass: 'bg-gradient-to-br from-[#0B2F34] via-[#15545C] to-[#082125] text-white border border-[#40AEB8]/50 shadow-md',
  },
  {
    id: 'executive_amethyst',
    label: 'Executive Amethyst (Concierge)',
    subtitle: 'Amethyst mewah The Executive Trio',
    gradientClass: 'bg-gradient-to-br from-[#24163B] via-[#3E2766] to-[#170E28] text-white border border-[#9370DB]/50 shadow-md',
  },
  {
    id: 'burgundy_wine',
    label: 'Burgundy Wine',
    subtitle: 'Merah anggur mewah & berkelas',
    gradientClass: 'bg-gradient-to-br from-[#4A1525] via-[#6B2035] to-[#360F1A] text-white border border-[#E8C563]/40 shadow-md',
  },
  {
    id: 'teal_ocean',
    label: 'Toska Elegan',
    subtitle: 'Nuansa samudra & toska segar',
    gradientClass: 'bg-gradient-to-br from-[#0F383D] via-[#16565E] to-[#0A262A] text-white border border-[#102A43]/40 shadow-md',
  },
  {
    id: 'obsidian_black',
    label: 'Obsidian Black',
    subtitle: 'Hitam pekat eksklusif & emas',
    gradientClass: 'bg-gradient-to-br from-[#1A1D1B] via-[#2D3330] to-[#111312] text-white border border-[#D4AF37]/50 shadow-md',
  },
  {
    id: 'gold_luxury',
    label: 'Gold Luxury',
    subtitle: 'Emas berkilau mewah',
    gradientClass: 'bg-gradient-to-br from-[#5C4815] via-[#8A6D22] to-[#3D300D] text-white border border-[#F5E3A9]/50 shadow-md',
  },
  {
    id: 'royal_indigo',
    label: 'Royal Indigo',
    subtitle: 'Ungu malam aristokrat',
    gradientClass: 'bg-gradient-to-br from-[#2B1B45] via-[#432A6D] to-[#1A102C] text-white border border-[#D8B4FE]/40 shadow-md',
  },
];

export const HEADER_FONT_OPTIONS: Array<{
  id: HeaderFontFamily;
  label: string;
  subtitle: string;
  fontClass: string;
}> = [
  {
    id: 'standard',
    label: 'Standar CENDANA',
    subtitle: 'Seimbang & natural',
    fontClass: '',
  },
  {
    id: 'modern_bold',
    label: 'Modern Bold',
    subtitle: 'Tebal & kontras tajam',
    fontClass: 'tracking-wide font-extrabold',
  },
  {
    id: 'classic_serif',
    label: 'Klasik Elegan (Serif)',
    subtitle: 'Nuansa premium & prestisius',
    fontClass: 'font-serif tracking-normal',
  },
];

export function resolveHeaderCardClasses(
  theme: HeaderCardTheme,
  roleInfo: { isSuperuser?: boolean; isFounder?: boolean; isConcierge?: boolean; isLifetime?: boolean; isPro?: boolean }
): string {
  if (theme !== 'role_default') {
    const found = HEADER_CARD_THEMES.find((item) => item.id === theme);
    if (found && found.gradientClass) return found.gradientClass;
  }
  // Role-based distinct default gradients
  if (roleInfo.isFounder || (roleInfo.isSuperuser && !roleInfo.isConcierge)) {
    const privateHeroClass =
      typeof window !== 'undefined'
        ? window.__CENDANA_PRIVATE_MODULES__?.visualFoundation?.heroCardClasses
        : undefined;
    if (privateHeroClass) {
      return privateHeroClass;
    }
    return 'bg-gradient-to-br from-[#14120F] via-[#262016] to-[#14120F] text-[#F5E3A9] border border-[#D4AF37]/50 shadow-sm'; // FOUNDER fallback before private bundle resolves
  }
  if (roleInfo.isConcierge) {
    return 'bg-gradient-to-br from-[#121820] via-[#222E3D] to-[#0A0E14] text-white border border-[#A0AEC0]/50 shadow-md'; // The Executive Trio (Silver)
  }
  if (roleInfo.isLifetime) {
    return 'bg-gradient-to-br from-[#102A43] via-[#1B3A57] to-[#081B2C] text-white border border-[#C8AD7F]/60 shadow-md'; // Lifetime PRO synchronized with PRO visual identity
  }
  if (roleInfo.isPro) {
    return 'bg-gradient-to-br from-[#102A43] via-[#1B3A57] to-[#081B2C] text-white border border-[#C8AD7F]/55 shadow-md'; // PRO: Royal Heritage, Royal Midnight & Champagne Gold
  }
  return 'bg-gradient-to-br from-[#01365D] via-[#044778] to-[#012440] text-white border border-[#DCAD6C]/40 shadow-md'; // Free
}

export interface NavigationThemePalette {
  surfaceStart: string;
  surfaceMid: string;
  surfaceEnd: string;
  bevelTop: string;
  bevelBottom: string;
  haloInner: string;
  haloOuter: string;
  fabLight: string;
  fabMid: string;
  fabDark: string;
  shadowColor: string;
}

const ACTIVE_ROLE_THEME_KEY = 'kasbon_active_role_theme_v1';

export function saveActiveRoleTheme(roleInfo: {
  isSuperuser?: boolean;
  isFounder?: boolean;
  isConcierge?: boolean;
  isLifetime?: boolean;
  isPro?: boolean;
}): void {
  try {
    const isFounder = Boolean(roleInfo.isFounder || (roleInfo.isSuperuser && !roleInfo.isConcierge));
    const isConcierge = Boolean(roleInfo.isConcierge);
    localStorage.setItem(
      ACTIVE_ROLE_THEME_KEY,
      JSON.stringify({
        isSuperuser: isFounder,
        isFounder,
        isConcierge,
        isLifetime: Boolean(roleInfo.isLifetime),
        isPro: Boolean(roleInfo.isPro),
      })
    );
    localStorage.setItem('kasbon_superuser_active', isFounder ? 'true' : 'false');
    if (isConcierge) {
      localStorage.setItem('kasbon_concierge_active', 'true');
    } else {
      localStorage.removeItem('kasbon_concierge_active');
    }
  } catch {
    // ignore storage errors
  }
}

export function loadActiveRoleTheme(): {
  isSuperuser: boolean;
  isFounder: boolean;
  isConcierge: boolean;
  isLifetime: boolean;
  isPro: boolean;
} {
  try {
    const raw = localStorage.getItem(ACTIVE_ROLE_THEME_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        isSuperuser?: boolean;
        isFounder?: boolean;
        isConcierge?: boolean;
        isLifetime?: boolean;
        isPro?: boolean;
      };
      const isConcierge = Boolean(parsed.isConcierge);
      const isFounder = Boolean(parsed.isFounder || (parsed.isSuperuser && !isConcierge));
      return {
        isSuperuser: isFounder,
        isFounder,
        isConcierge,
        isLifetime: Boolean(parsed.isLifetime),
        isPro: Boolean(parsed.isPro),
      };
    }
  } catch {
    // ignore storage errors
  }
  const isConcierge = localStorage.getItem('kasbon_concierge_active') === 'true';
  const isFounder = !isConcierge && localStorage.getItem('kasbon_superuser_active') === 'true';
  return {
    isSuperuser: isFounder,
    isFounder,
    isConcierge,
    isLifetime: false,
    isPro: false,
  };
}

export function resolveNavigationThemePalette(
  theme: HeaderCardTheme,
  roleInfo: { isSuperuser?: boolean; isFounder?: boolean; isConcierge?: boolean; isLifetime?: boolean; isPro?: boolean }
): NavigationThemePalette {
  const isFounderUser = Boolean(roleInfo.isFounder || (roleInfo.isSuperuser && !roleInfo.isConcierge));
  const isConciergeUser = Boolean(roleInfo.isConcierge);

  const effectiveTheme: HeaderCardTheme | 'founder_role' | 'concierge_role' | 'lifetime_role' | 'pro_role' =
    theme !== 'role_default'
      ? theme
      : isFounderUser
        ? 'founder_role'
        : isConciergeUser
          ? 'concierge_role'
          : roleInfo.isLifetime
            ? 'lifetime_role'
            : roleInfo.isPro
              ? 'pro_role'
              : 'emerald_forest';

  switch (effectiveTheme) {
    case 'concierge_role':
    case 'executive_silver':
      return {
        surfaceStart: '#121820',
        surfaceMid: '#222E3D',
        surfaceEnd: '#0A0E14',
        bevelTop: '#A0AEC0',
        bevelBottom: '#0A0E14',
        haloInner: 'rgba(160, 174, 192, 0.40)',
        haloOuter: 'rgba(160, 174, 192, 0.08)',
        fabLight: '#2D3B4E',
        fabMid: '#1A2430',
        fabDark: '#0B1017',
        shadowColor: 'rgba(10, 14, 20, 0.48)',
      };
    case 'executive_teal':
      return {
        surfaceStart: '#0B2F34',
        surfaceMid: '#15545C',
        surfaceEnd: '#082125',
        bevelTop: '#40AEB8',
        bevelBottom: '#082125',
        haloInner: 'rgba(64, 174, 184, 0.40)',
        haloOuter: 'rgba(64, 174, 184, 0.08)',
        fabLight: '#1C6973',
        fabMid: '#0F3C42',
        fabDark: '#071F22',
        shadowColor: 'rgba(8, 33, 37, 0.48)',
      };
    case 'executive_amethyst':
      return {
        surfaceStart: '#24163B',
        surfaceMid: '#3E2766',
        surfaceEnd: '#170E28',
        bevelTop: '#9370DB',
        bevelBottom: '#170E28',
        haloInner: 'rgba(147, 112, 219, 0.40)',
        haloOuter: 'rgba(147, 112, 219, 0.08)',
        fabLight: '#54368A',
        fabMid: '#301E52',
        fabDark: '#170E29',
        shadowColor: 'rgba(23, 14, 40, 0.48)',
      };
    case 'founder_role': {
      const privateNavPalette =
        typeof window !== 'undefined'
          ? window.__CENDANA_PRIVATE_MODULES__?.visualFoundation?.navPalette
          : undefined;
      if (privateNavPalette) {
        return privateNavPalette;
      }
      return {
        surfaceStart: '#12100C',
        surfaceMid: '#262016',
        surfaceEnd: '#0E0C09',
        bevelTop: '#4A3D28',
        bevelBottom: '#18140E',
        haloInner: 'rgba(212, 175, 55, 0.18)',
        haloOuter: 'rgba(212, 175, 55, 0.03)',
        fabLight: '#3E3321',
        fabMid: '#211B12',
        fabDark: '#0D0B08',
        shadowColor: 'rgba(14, 11, 7, 0.24)',
      };
    }
    case 'lifetime_role':
      return {
        surfaceStart: '#102A43',
        surfaceMid: '#1B3A57',
        surfaceEnd: '#081B2C',
        bevelTop: '#C8AD7F',
        bevelBottom: '#081B2C',
        haloInner: 'rgba(200, 173, 127, 0.40)',
        haloOuter: 'rgba(200, 173, 127, 0.08)',
        fabLight: '#1B3A57',
        fabMid: '#102A43',
        fabDark: '#081B2C',
        shadowColor: 'rgba(8, 27, 44, 0.44)',
      };
    case 'pro_role':
    case 'royal_heritage':
      return {
        surfaceStart: '#102A43',
        surfaceMid: '#1B3A57',
        surfaceEnd: '#081B2C',
        bevelTop: '#C8AD7F',
        bevelBottom: '#081B2C',
        haloInner: 'rgba(200, 173, 127, 0.38)',
        haloOuter: 'rgba(200, 173, 127, 0.08)',
        fabLight: '#1B3A57',
        fabMid: '#102A43',
        fabDark: '#081B2C',
        shadowColor: 'rgba(8, 27, 44, 0.44)',
      };
    case 'royal_midnight':
      return {
        surfaceStart: '#081B2C',
        surfaceMid: '#102A43',
        surfaceEnd: '#05111D',
        bevelTop: '#C8AD7F',
        bevelBottom: '#05111D',
        haloInner: 'rgba(200, 173, 127, 0.40)',
        haloOuter: 'rgba(200, 173, 127, 0.08)',
        fabLight: '#102A43',
        fabMid: '#081B2C',
        fabDark: '#05111D',
        shadowColor: 'rgba(5, 17, 29, 0.48)',
      };
    case 'champagne_gold':
      return {
        surfaceStart: '#5E4D35',
        surfaceMid: '#8B7656',
        surfaceEnd: '#102A43',
        bevelTop: '#E8D59B',
        bevelBottom: '#081B2C',
        haloInner: 'rgba(200, 173, 127, 0.42)',
        haloOuter: 'rgba(200, 173, 127, 0.10)',
        fabLight: '#C8AD7F',
        fabMid: '#8B7656',
        fabDark: '#102A43',
        shadowColor: 'rgba(8, 27, 44, 0.44)',
      };
    case 'burgundy_wine':
      return {
        surfaceStart: '#3D101E',
        surfaceMid: '#641D32',
        surfaceEnd: '#2B0B15',
        bevelTop: '#963451',
        bevelBottom: '#3E1120',
        haloInner: 'rgba(166, 62, 92, 0.36)',
        haloOuter: 'rgba(166, 62, 92, 0.08)',
        fabLight: '#802843',
        fabMid: '#4E1627',
        fabDark: '#290A14',
        shadowColor: 'rgba(43, 11, 21, 0.44)',
      };
    case 'teal_ocean':
      return {
        surfaceStart: '#0B2F34',
        surfaceMid: '#15545C',
        surfaceEnd: '#082125',
        bevelTop: '#29838E',
        bevelBottom: '#0C353A',
        haloInner: 'rgba(64, 174, 184, 0.36)',
        haloOuter: 'rgba(64, 174, 184, 0.08)',
        fabLight: '#1E6E78',
        fabMid: '#104148',
        fabDark: '#072024',
        shadowColor: 'rgba(8, 33, 37, 0.44)',
      };
    case 'obsidian_black':
      return {
        surfaceStart: '#151816',
        surfaceMid: '#292F2C',
        surfaceEnd: '#0E100F',
        bevelTop: '#4A524D',
        bevelBottom: '#171A18',
        haloInner: 'rgba(170, 160, 130, 0.28)',
        haloOuter: 'rgba(170, 160, 130, 0.06)',
        fabLight: '#3A413D',
        fabMid: '#1E2220',
        fabDark: '#0D0F0E',
        shadowColor: 'rgba(10, 12, 11, 0.5)',
      };
    case 'gold_luxury':
      return {
        surfaceStart: '#4E3C11',
        surfaceMid: '#7F641E',
        surfaceEnd: '#35280A',
        bevelTop: '#B59032',
        bevelBottom: '#524012',
        haloInner: 'rgba(226, 188, 89, 0.38)',
        haloOuter: 'rgba(226, 188, 89, 0.08)',
        fabLight: '#9C7B26',
        fabMid: '#634D15',
        fabDark: '#36290A',
        shadowColor: 'rgba(53, 40, 10, 0.44)',
      };
    case 'royal_indigo':
      return {
        surfaceStart: '#24163B',
        surfaceMid: '#3E2766',
        surfaceEnd: '#170E28',
        bevelTop: '#6A47A6',
        bevelBottom: '#26183F',
        haloInner: 'rgba(147, 112, 219, 0.35)',
        haloOuter: 'rgba(147, 112, 219, 0.08)',
        fabLight: '#54368A',
        fabMid: '#301E52',
        fabDark: '#170E29',
        shadowColor: 'rgba(23, 14, 40, 0.45)',
      };
    case 'emerald_forest':
    default:
      return {
        surfaceStart: '#01365D',
        surfaceMid: '#044778',
        surfaceEnd: '#012440',
        bevelTop: '#DCAD6C',
        bevelBottom: '#01365D',
        haloInner: 'rgba(220,173,108,0.38)',
        haloOuter: 'rgba(220,173,108,0.08)',
        fabLight: '#285980',
        fabMid: '#01365D',
        fabDark: '#012440',
        shadowColor: 'rgba(1,36,64,0.44)',
      };
  }
}

export function getPaperToneMeta(tone: PaperTone): PaperToneMeta {
  return PAPER_TONES.find((item) => item.id === tone) ?? PAPER_TONES[0];
}

export function getRootFontSizePx(scale: FontScaleOption): number {
  return FONT_SCALE_OPTIONS.find((item) => item.value === scale)?.rootPx ?? 16;
}

export function resolveEffectiveDark(themeMode: ThemeMode, systemPrefersDark: boolean): boolean {
  if (themeMode === 'dark') return true;
  if (themeMode === 'light') return false;
  return systemPrefersDark;
}

export function getDisplayPrefsStorageKey(uid?: string | null): string {
  const clean = (uid || '').trim();
  return clean ? `kasbon_display_prefs_v1_${clean}` : 'kasbon_display_prefs_v1_guest';
}

export function loadDisplayPreferences(
  uid?: string | null,
  roleInfo?: { isFounder?: boolean; isConcierge?: boolean; isSuperuser?: boolean }
): DisplayPreferences {
  try {
    const activeUid = uid || (typeof window !== 'undefined' ? localStorage.getItem('kasbon_active_uid') : null);
    const key = getDisplayPrefsStorageKey(activeUid);
    // CRITICAL: Do NOT fall back to global DISPLAY_PREFS_STORAGE_KEY when activeUid is present (prevents cross-role leakage)
    const raw = activeUid ? localStorage.getItem(key) : localStorage.getItem(DISPLAY_PREFS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DisplayPreferences>;
      const themeMode: ThemeMode =
        parsed.themeMode === 'light' ||
        parsed.themeMode === 'dark' ||
        parsed.themeMode === 'system'
          ? parsed.themeMode
          : DEFAULT_DISPLAY_PREFERENCES.themeMode;
      const paperTone: PaperTone =
        parsed.paperTone === 'linen' ||
        parsed.paperTone === 'ivory' ||
        parsed.paperTone === 'sage' ||
        parsed.paperTone === 'pure'
          ? parsed.paperTone
          : DEFAULT_DISPLAY_PREFERENCES.paperTone;
      const fontScale: FontScaleOption =
        parsed.fontScale === 14 ||
        parsed.fontScale === 16 ||
        parsed.fontScale === 18 ||
        parsed.fontScale === 20
          ? parsed.fontScale
          : DEFAULT_DISPLAY_PREFERENCES.fontScale;
      const layoutMode: LayoutMode =
        parsed.layoutMode === 'mobile' ||
        parsed.layoutMode === 'adaptive' ||
        parsed.layoutMode === 'web'
          ? parsed.layoutMode
          : DEFAULT_DISPLAY_PREFERENCES.layoutMode;
      let headerCardTheme: HeaderCardTheme =
        HEADER_CARD_THEMES.some((t) => t.id === parsed.headerCardTheme)
          ? (parsed.headerCardTheme as HeaderCardTheme)
          : DEFAULT_DISPLAY_PREFERENCES.headerCardTheme;
      const headerFontFamily: HeaderFontFamily =
        HEADER_FONT_OPTIONS.some((f) => f.id === parsed.headerFontFamily)
          ? (parsed.headerFontFamily as HeaderFontFamily)
          : DEFAULT_DISPLAY_PREFERENCES.headerFontFamily;

      const isFounderUser = Boolean(roleInfo?.isFounder || roleInfo?.isSuperuser);
      const isConciergeUser = Boolean(roleInfo?.isConcierge);

      if (isFounderUser && headerCardTheme !== 'role_default') {
        headerCardTheme = 'role_default'; // Imperial fallback for Founder
      } else if (isConciergeUser && !['executive_silver', 'executive_teal', 'executive_amethyst', 'role_default'].includes(headerCardTheme)) {
        headerCardTheme = 'executive_silver'; // Executive Silver fallback for Concierge
      }

      return { themeMode, paperTone, fontScale, layoutMode, headerCardTheme, headerFontFamily };
    }

    const legacyTheme = localStorage.getItem(LEGACY_THEME_STORAGE_KEY);
    if (legacyTheme === 'dark') {
      return { ...DEFAULT_DISPLAY_PREFERENCES, themeMode: 'dark' };
    }
  } catch {
    // ignore storage errors
  }

  const defaultHeaderTheme = roleInfo?.isConcierge ? 'executive_silver' : DEFAULT_DISPLAY_PREFERENCES.headerCardTheme;

  return { ...DEFAULT_DISPLAY_PREFERENCES, headerCardTheme: defaultHeaderTheme };
}

export function saveDisplayPreferences(prefs: DisplayPreferences, uid?: string | null): void {
  try {
    const activeUid = uid || (typeof window !== 'undefined' ? localStorage.getItem('kasbon_active_uid') : null);
    const key = getDisplayPrefsStorageKey(activeUid);
    localStorage.setItem(key, JSON.stringify(prefs));
    localStorage.setItem(DISPLAY_PREFS_STORAGE_KEY, JSON.stringify(prefs));
    if (prefs.themeMode === 'dark' || prefs.themeMode === 'light') {
      localStorage.setItem(LEGACY_THEME_STORAGE_KEY, prefs.themeMode);
    }
  } catch {
    // ignore storage errors
  }
}

export {
  resolveRolePatternSpec,
  CENDANA_PATTERN_REGISTRY,
  GMDS_PATTERN_POLICY,
  getMissingPatternAssetsAudit,
  type CendanaPatternId,
  type ResolvedRolePattern,
} from '../config/patternRegistry';

export {
  resolveRoleTextureSpec,
  CENDANA_TEXTURE_REGISTRY,
  GMDS_TEXTURE_POLICY,
  getMissingTextureAssetsAudit,
  type CendanaTextureId,
  type ResolvedRoleTexture,
} from '../config/textureRegistry';

export {
  CENDANA_ICON_REGISTRY,
  GMDS_ICON_SYSTEM_POLICY,
  resolveIconSpec,
  getIconStrokeClass,
  getIconSizeClass,
  getMissingMasterIconAssetsAudit,
  type CendanaIconDomain,
  type CendanaIconSemanticKey,
  type CendanaIconSizeToken,
  type CendanaIconSpec,
} from '../config/iconRegistry';
