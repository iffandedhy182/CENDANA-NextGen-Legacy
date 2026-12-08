/**
 * CENDANA Global Master Design System (GMDS) — Pattern & Graphic Elements Registry
 * Spec: IMP-02.2D
 *
 * Official Patterns:
 * - CD-P01: Heritage Botanical (Organic heritage motif)
 * - CD-P02: Nexus Geometric (Precision architectural connectivity)
 * - CD-SGE01: Signature Graphic Elements V1.0 (Luxury framing & emblem accents)
 *
 * Policy:
 * - Founder Pattern Opacity Cap: Strictly 12% (0.12)
 * - Concierge Pattern Opacity Cap: Strictly 8% (0.08)
 * - Lifetime Pro Opacity Cap: 5% (0.05)
 * - Pro Opacity Cap: 4% (0.04)
 * - Starter (Free) Opacity Cap: 0% (0.00)
 * - Inactive state enforced: If master assets are missing, effective opacity is 0.
 *   No synthetic / imitation patterns may be generated.
 */

export type CendanaPatternId = 'CD-P01' | 'CD-P02' | 'CD-SGE01';
export type CendanaPatternCategory = 'botanical' | 'geometric' | 'signature_accent';
export type CendanaRoleKey = 'founder' | 'concierge' | 'lifetime' | 'pro' | 'starter';

export interface CendanaPatternSpec {
  id: CendanaPatternId;
  code: string;
  name: string;
  title: string;
  category: CendanaPatternCategory;
  description: string;
  designPhilosophy: string;
  masterAssetFilename: string;
  masterAssetPath: string | null;
  masterAssetAvailable: boolean;
  isVerified: boolean;
  isActive: boolean;
  maxOpacityCap: number;
  supportedRoles: CendanaRoleKey[];
}

export interface ResolvedRolePattern {
  role: CendanaRoleKey;
  roleTitle: string;
  primaryPatternId: CendanaPatternId | null;
  patternName: string;
  maxOpacityCap: number;
  effectiveOpacity: number;
  isActive: boolean;
  masterAssetAvailable: boolean;
  cssVariableMap: Record<string, string>;
}

export const GMDS_PATTERN_POLICY = {
  founderMaxOpacityCap: 0.12,   // Strictly 12% Max for THE FOUNDER
  conciergeMaxOpacityCap: 0.08, // Strictly 8% Max for THE CONCIERGE
  lifetimeMaxOpacityCap: 0.05,  // 5% Max for LIFETIME PRO
  proMaxOpacityCap: 0.04,       // 4% Max for CENDANA PRO
  starterMaxOpacityCap: 0.0,    // 0% for STARTER (Clean Flat)
  activeAssetsVerified: false,  // Strict enforcement: false until official assets provided
} as const;

export const CENDANA_PATTERN_REGISTRY: Record<CendanaPatternId, CendanaPatternSpec> = {
  'CD-P01': {
    id: 'CD-P01',
    code: 'CD-P01',
    name: 'Heritage Botanical CD-P01',
    title: 'CENDANA Heritage Botanical',
    category: 'botanical',
    description:
      'Motif botanikal warisan Nusantara bernuansa organik mewah untuk merepresentasikan ketahanan dan pertumbuhan aset finansial.',
    designPhilosophy: 'Timeless Luxury Botanical Organic',
    masterAssetFilename: 'cendana_heritage_botanical_cd_p01.svg',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxOpacityCap: GMDS_PATTERN_POLICY.founderMaxOpacityCap,
    supportedRoles: ['founder', 'lifetime'],
  },
  'CD-P02': {
    id: 'CD-P02',
    code: 'CD-P02',
    name: 'Nexus Geometric CD-P02',
    title: 'CENDANA Nexus Geometric',
    category: 'geometric',
    description:
      'Struktur geometris arsitektural berpresisi tinggi yang merefleksikan centralisasi dana, interkoneksi sistem, dan tata kelola modern.',
    designPhilosophy: 'Architectural Precision & Interconnectivity',
    masterAssetFilename: 'cendana_nexus_geometric_cd_p02.svg',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxOpacityCap: GMDS_PATTERN_POLICY.conciergeMaxOpacityCap,
    supportedRoles: ['founder', 'concierge', 'pro'],
  },
  'CD-SGE01': {
    id: 'CD-SGE01',
    code: 'CD-SGE01',
    name: 'Signature Graphic Elements V1.0',
    title: 'CENDANA Signature Graphic Elements',
    category: 'signature_accent',
    description:
      'Elemen grafis framing eksklusif, aksen sudut hairline arsitektural, dan watermark lencana mewah untuk Founder & Concierge.',
    designPhilosophy: 'Exclusive Executive & Imperial Framing',
    masterAssetFilename: 'cendana_signature_graphic_elements_v1.svg',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxOpacityCap: GMDS_PATTERN_POLICY.founderMaxOpacityCap,
    supportedRoles: ['founder', 'concierge'],
  },
};

/**
 * Resolves the pattern specification and enforced opacity for any given role.
 * In accordance with GMDS guidelines:
 * - If master assets are not verified/available, effectiveOpacity is strictly 0.
 * - Founder opacity is capped at 12% (0.12).
 * - Concierge opacity is capped at 8% (0.08).
 * - No synthetic imitation pattern is ever rendered.
 */
export function resolveRolePatternSpec(roleInfo: {
  isSuperuser?: boolean;
  isFounder?: boolean;
  isConcierge?: boolean;
  isLifetime?: boolean;
  isPro?: boolean;
}): ResolvedRolePattern {
  const isFounder = Boolean(roleInfo.isFounder || (roleInfo.isSuperuser && !roleInfo.isConcierge));
  const isConcierge = Boolean(roleInfo.isConcierge);
  const isLifetime = Boolean(!isFounder && !isConcierge && roleInfo.isLifetime);
  const isPro = Boolean(!isFounder && !isConcierge && !isLifetime && roleInfo.isPro);

  let role: CendanaRoleKey = 'starter';
  let roleTitle = 'STARTER (Free)';
  let primaryPatternId: CendanaPatternId | null = null;
  let patternName = 'None';
  let maxOpacityCap: number = GMDS_PATTERN_POLICY.starterMaxOpacityCap;

  if (isFounder) {
    role = 'founder';
    roleTitle = 'THE FOUNDER (Imperial Suite)';
    primaryPatternId = 'CD-P01';
    patternName = CENDANA_PATTERN_REGISTRY['CD-P01'].name;
    maxOpacityCap = GMDS_PATTERN_POLICY.founderMaxOpacityCap;
  } else if (isConcierge) {
    role = 'concierge';
    roleTitle = 'THE CONCIERGE (Executive Suite)';
    primaryPatternId = 'CD-P02';
    patternName = CENDANA_PATTERN_REGISTRY['CD-P02'].name;
    maxOpacityCap = GMDS_PATTERN_POLICY.conciergeMaxOpacityCap;
  } else if (isLifetime) {
    role = 'lifetime';
    roleTitle = 'LIFETIME PRO';
    primaryPatternId = 'CD-P01';
    patternName = CENDANA_PATTERN_REGISTRY['CD-P01'].name;
    maxOpacityCap = GMDS_PATTERN_POLICY.lifetimeMaxOpacityCap;
  } else if (isPro) {
    role = 'pro';
    roleTitle = 'CENDANA PRO';
    primaryPatternId = 'CD-P02';
    patternName = CENDANA_PATTERN_REGISTRY['CD-P02'].name;
    maxOpacityCap = GMDS_PATTERN_POLICY.proMaxOpacityCap;
  }

  const spec = primaryPatternId ? CENDANA_PATTERN_REGISTRY[primaryPatternId] : null;
  const masterAssetAvailable = Boolean(spec?.masterAssetAvailable && spec?.masterAssetPath);
  // Strictly enforce 0 opacity if master assets are not verified/available
  const effectiveOpacity = masterAssetAvailable ? Math.min(maxOpacityCap, spec?.maxOpacityCap ?? 0) : 0;
  const isActive = Boolean(masterAssetAvailable && effectiveOpacity > 0);

  const cssVariableMap: Record<string, string> = {
    '--gmds-pattern-id': primaryPatternId ?? 'none',
    '--gmds-pattern-name': primaryPatternId ? `"${patternName}"` : 'none',
    '--gmds-pattern-url': masterAssetAvailable && spec?.masterAssetPath ? `url("${spec.masterAssetPath}")` : 'none',
    '--gmds-pattern-opacity-cap': String(maxOpacityCap),
    '--gmds-pattern-effective-opacity': String(effectiveOpacity),
    '--gmds-pattern-active': isActive ? 'true' : 'false',
  };

  return {
    role,
    roleTitle,
    primaryPatternId,
    patternName,
    maxOpacityCap,
    effectiveOpacity,
    isActive,
    masterAssetAvailable,
    cssVariableMap,
  };
}

/**
 * Returns an audit of patterns with missing master assets for release compliance.
 */
export function getMissingPatternAssetsAudit(): Array<{
  id: CendanaPatternId;
  name: string;
  expectedFile: string;
  category: CendanaPatternCategory;
  enforcedCap: string;
  status: 'MISSING (DEACTIVATED)';
}> {
  return Object.values(CENDANA_PATTERN_REGISTRY).map((pattern) => ({
    id: pattern.id,
    name: pattern.name,
    expectedFile: pattern.masterAssetFilename,
    category: pattern.category,
    enforcedCap: `${Math.round(pattern.maxOpacityCap * 100)}%`,
    status: 'MISSING (DEACTIVATED)',
  }));
}
