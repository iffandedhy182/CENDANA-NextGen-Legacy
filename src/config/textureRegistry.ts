/**
 * CENDANA Global Master Design System (GMDS) — Luxury Texture System Registry
 * Spec: IMP-02.2E
 *
 * Official Textures (CD-T01 to CD-T06):
 * - CD-T01: Pure Matte (Pure Warm Ivory #FEF7F3 subtle matte finish)
 * - CD-T02: Heritage Silk (Refined silk weave tactile surface for elevated cards)
 * - CD-T03: CD-T03 V1.1 Royal Satin (Official GMDS Royal Navy #01365D Subtle V1.1)
 * - CD-T04: Champagne Metal (Fine brushed metallic satin for Antique Champagne #DCAD6C)
 * - CD-T05: Heritage Emboss (Architectural embossed matte surface for THE CONCIERGE)
 * - CD-T06: CD-T06 V1.1 Imperial Midnight (Official GMDS Founder Midnight Subtle V1.1)
 *
 * Policy:
 * - Founder Texture Intensity Cap: Strictly 5% (0.05)
 * - Concierge Texture Intensity Cap: Strictly 4% (0.04)
 * - Lifetime Pro Intensity Cap: 3% (0.03)
 * - Pro Intensity Cap: 2% (0.02)
 * - Starter (Free) Intensity Cap: 0% (0.00)
 * - Inactive state enforced: If master assets are missing, effectiveIntensity and effectiveOpacity are strictly 0.
 *   No synthetic / noise textures may be generated.
 */

import type { CendanaRoleKey } from './patternRegistry';

export type CendanaTextureId =
  | 'CD-T01'
  | 'CD-T02'
  | 'CD-T03'
  | 'CD-T04'
  | 'CD-T05'
  | 'CD-T06';

export type CendanaTextureCategory =
  | 'paper_linen'
  | 'velvet_cotton'
  | 'royal_navy'
  | 'brushed_champagne'
  | 'slate_executive'
  | 'founder_midnight';

export interface CendanaTextureSpec {
  id: CendanaTextureId;
  code: string;
  name: string;
  version: string;
  title: string;
  category: CendanaTextureCategory;
  description: string;
  materialPairing: string;
  masterAssetFilename: string;
  masterAssetPath: string | null;
  masterAssetAvailable: boolean;
  isVerified: boolean;
  isActive: boolean;
  maxIntensityCap: number;
  supportedRoles: CendanaRoleKey[];
}

export interface ResolvedRoleTexture {
  role: CendanaRoleKey;
  roleTitle: string;
  primaryTextureId: CendanaTextureId | null;
  textureName: string;
  maxIntensityCap: number;
  effectiveIntensity: number;
  effectiveOpacity: number;
  isActive: boolean;
  masterAssetAvailable: boolean;
  cssVariableMap: Record<string, string>;
}

export const GMDS_TEXTURE_POLICY = {
  founderMaxIntensityCap: 0.05,   // Strictly 5% Max for THE FOUNDER (IMP-02.2E)
  conciergeMaxIntensityCap: 0.04, // Strictly 4% Max for THE CONCIERGE (IMP-02.2E)
  lifetimeMaxIntensityCap: 0.03,  // 3% Max for LIFETIME PRO
  proMaxIntensityCap: 0.02,       // 2% Max for CENDANA PRO
  starterMaxIntensityCap: 0.0,    // 0% for STARTER (Clean Flat)
  activeAssetsVerified: false,    // Strict enforcement: false until official master assets provided
} as const;

export const CENDANA_TEXTURE_REGISTRY: Record<CendanaTextureId, CendanaTextureSpec> = {
  'CD-T01': {
    id: 'CD-T01',
    code: 'CD-T01',
    name: 'Pure Matte',
    version: 'V1.0',
    title: 'CENDANA Pure Matte',
    category: 'paper_linen',
    description:
      'Tekstur matte murni berbutir ultra-halus untuk kanvas dasar Warm Ivory (#FEF7F3).',
    materialPairing: 'Warm Ivory Paper Foundation',
    masterAssetFilename: 'cendana_pure_matte_cd_t01.webp',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxIntensityCap: GMDS_TEXTURE_POLICY.founderMaxIntensityCap,
    supportedRoles: ['founder', 'lifetime', 'starter'],
  },
  'CD-T02': {
    id: 'CD-T02',
    code: 'CD-T02',
    name: 'Heritage Silk',
    version: 'V1.0',
    title: 'CENDANA Heritage Silk',
    category: 'velvet_cotton',
    description:
      'Tekstur tenunan sutra warisan lembut untuk permukaan kartu finansial dan modul elevasi.',
    materialPairing: 'Elevated Card Surfaces & Modal Canvas',
    masterAssetFilename: 'cendana_heritage_silk_cd_t02.webp',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxIntensityCap: GMDS_TEXTURE_POLICY.founderMaxIntensityCap,
    supportedRoles: ['founder', 'lifetime'],
  },
  'CD-T03': {
    id: 'CD-T03',
    code: 'CD-T03',
    name: 'Royal Satin (V1.1)',
    version: 'V1.1',
    title: 'CENDANA Royal Satin — Royal Navy Subtle (V1.1)',
    category: 'royal_navy',
    description:
      'Revisi V1.1 Royal Navy Subtle: tekstur satin mewah khusus Royal Navy (#01365D) untuk identitas visual CENDANA Pro & Master Suite.',
    materialPairing: 'Royal Navy #01365D Primary Surface & Hero Cards',
    masterAssetFilename: 'cendana_royal_satin_cd_t03_v1.1.webp',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxIntensityCap: GMDS_TEXTURE_POLICY.founderMaxIntensityCap,
    supportedRoles: ['founder', 'lifetime', 'pro'],
  },
  'CD-T04': {
    id: 'CD-T04',
    code: 'CD-T04',
    name: 'Champagne Metal',
    version: 'V1.0',
    title: 'CENDANA Champagne Metal',
    category: 'brushed_champagne',
    description:
      'Tekstur metalik halus bernuansa satin untuk aksen Antique Champagne (#DCAD6C) tanpa pantulan silau.',
    materialPairing: 'Antique Champagne #DCAD6C Metallic Rims & Dividers',
    masterAssetFilename: 'cendana_champagne_metal_cd_t04.webp',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxIntensityCap: GMDS_TEXTURE_POLICY.founderMaxIntensityCap,
    supportedRoles: ['founder', 'concierge', 'lifetime'],
  },
  'CD-T05': {
    id: 'CD-T05',
    code: 'CD-T05',
    name: 'Heritage Emboss',
    version: 'V1.0',
    title: 'CENDANA Heritage Emboss',
    category: 'slate_executive',
    description:
      'Tekstur emboss arsitektural halus bernuansa eksklusif untuk THE CONCIERGE & Executive Suite.',
    materialPairing: 'Executive Slate #222E3D & Concierge Gateway Surfaces',
    masterAssetFilename: 'cendana_heritage_emboss_cd_t05.webp',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxIntensityCap: GMDS_TEXTURE_POLICY.conciergeMaxIntensityCap,
    supportedRoles: ['concierge', 'founder'],
  },
  'CD-T06': {
    id: 'CD-T06',
    code: 'CD-T06',
    name: 'Imperial Midnight (V1.1)',
    version: 'V1.1',
    title: 'CENDANA Imperial Midnight — Founder Midnight Subtle (V1.1)',
    category: 'founder_midnight',
    description:
      'Revisi V1.1 Founder Midnight Subtle: tekstur obsidian midnight terdalam (#0E0C09 / #050A14) dengan partikel mikro emas hening eksklusif THE FOUNDER.',
    materialPairing: 'Founder Imperial Suite Deep Canvas & Diamond Showcase',
    masterAssetFilename: 'cendana_imperial_midnight_cd_t06_v1.1.webp',
    masterAssetPath: null,
    masterAssetAvailable: false,
    isVerified: false,
    isActive: false,
    maxIntensityCap: GMDS_TEXTURE_POLICY.founderMaxIntensityCap,
    supportedRoles: ['founder'],
  },
};

/**
 * Resolves the luxury texture specification and enforced intensity for any given role.
 * Policy strictly enforces:
 * - If master assets are not verified/available, effectiveIntensity is strictly 0.
 * - Founder intensity cap is strictly 5% (0.05).
 * - Concierge intensity cap is strictly 4% (0.04).
 * - No synthetic texture is ever generated.
 */
export function resolveRoleTextureSpec(roleInfo: {
  isSuperuser?: boolean;
  isFounder?: boolean;
  isConcierge?: boolean;
  isLifetime?: boolean;
  isPro?: boolean;
}): ResolvedRoleTexture {
  const isFounder = Boolean(roleInfo.isFounder || (roleInfo.isSuperuser && !roleInfo.isConcierge));
  const isConcierge = Boolean(roleInfo.isConcierge);
  const isLifetime = Boolean(!isFounder && !isConcierge && roleInfo.isLifetime);
  const isPro = Boolean(!isFounder && !isConcierge && !isLifetime && roleInfo.isPro);

  let role: CendanaRoleKey = 'starter';
  let roleTitle = 'STARTER (Free)';
  let primaryTextureId: CendanaTextureId | null = null;
  let textureName = 'None';
  let maxIntensityCap: number = GMDS_TEXTURE_POLICY.starterMaxIntensityCap;

  if (isFounder) {
    role = 'founder';
    roleTitle = 'THE FOUNDER (Imperial Suite)';
    primaryTextureId = 'CD-T06';
    textureName = CENDANA_TEXTURE_REGISTRY['CD-T06'].name;
    maxIntensityCap = GMDS_TEXTURE_POLICY.founderMaxIntensityCap;
  } else if (isConcierge) {
    role = 'concierge';
    roleTitle = 'THE CONCIERGE (Executive Suite)';
    primaryTextureId = 'CD-T05';
    textureName = CENDANA_TEXTURE_REGISTRY['CD-T05'].name;
    maxIntensityCap = GMDS_TEXTURE_POLICY.conciergeMaxIntensityCap;
  } else if (isLifetime) {
    role = 'lifetime';
    roleTitle = 'LIFETIME PRO';
    primaryTextureId = 'CD-T03';
    textureName = CENDANA_TEXTURE_REGISTRY['CD-T03'].name;
    maxIntensityCap = GMDS_TEXTURE_POLICY.lifetimeMaxIntensityCap;
  } else if (isPro) {
    role = 'pro';
    roleTitle = 'CENDANA PRO';
    primaryTextureId = 'CD-T03';
    textureName = CENDANA_TEXTURE_REGISTRY['CD-T03'].name;
    maxIntensityCap = GMDS_TEXTURE_POLICY.proMaxIntensityCap;
  }

  const spec = primaryTextureId ? CENDANA_TEXTURE_REGISTRY[primaryTextureId] : null;
  const masterAssetAvailable = Boolean(spec?.masterAssetAvailable && spec?.masterAssetPath);
  // Strictly enforce 0 intensity if master assets are not verified/available
  const effectiveIntensity = masterAssetAvailable ? Math.min(maxIntensityCap, spec?.maxIntensityCap ?? 0) : 0;
  const isActive = Boolean(masterAssetAvailable && effectiveIntensity > 0);

  const cssVariableMap: Record<string, string> = {
    '--gmds-texture-id': primaryTextureId ?? 'none',
    '--gmds-texture-name': primaryTextureId ? `"${textureName}"` : 'none',
    '--gmds-texture-url': masterAssetAvailable && spec?.masterAssetPath ? `url("${spec.masterAssetPath}")` : 'none',
    '--gmds-texture-intensity-cap': String(maxIntensityCap),
    '--gmds-texture-effective-intensity': String(effectiveIntensity),
    '--gmds-texture-effective-opacity': String(effectiveIntensity),
    '--gmds-texture-active': isActive ? 'true' : 'false',
  };

  return {
    role,
    roleTitle,
    primaryTextureId,
    textureName,
    maxIntensityCap,
    effectiveIntensity,
    effectiveOpacity: effectiveIntensity,
    isActive,
    masterAssetAvailable,
    cssVariableMap,
  };
}

/**
 * Returns an audit of textures with missing master assets for release compliance.
 */
export function getMissingTextureAssetsAudit(): Array<{
  id: CendanaTextureId;
  name: string;
  version: string;
  expectedFile: string;
  category: CendanaTextureCategory;
  enforcedCap: string;
  status: 'MISSING (DEACTIVATED)';
}> {
  return Object.values(CENDANA_TEXTURE_REGISTRY).map((texture) => ({
    id: texture.id,
    name: texture.name,
    version: texture.version,
    expectedFile: texture.masterAssetFilename,
    category: texture.category,
    enforcedCap: `${Math.round(texture.maxIntensityCap * 100)}%`,
    status: 'MISSING (DEACTIVATED)',
  }));
}
