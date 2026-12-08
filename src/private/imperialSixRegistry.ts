import type { NavigationThemePalette } from '../utils/displayPreferences';
import type { ImperialCasteKey } from './imperialMaterialsAssets';

export type ImperialCasteId = ImperialCasteKey;

export interface ImperialCasteSpec {
  id: ImperialCasteId;
  romanNumeral: string;
  name: string;
  fullTitle: string;
  materialName: string;
  description: string;
  // Locked Master Blueprint Color Registry
  primary: string;
  obsidian?: string;
  accent: string; // Signature Gold for Imperial, Accent for II-VI
  midnight: string;
  secondary: string;
  highlight: string;
  ivory: string;
  // Derived accessible optical & metallic tokens for CLGMS V1.2 & FRLP 70:25:5
  metallicText: string; // High-contrast metallic text/icon color (>= 4.5:1 on Midnight/Primary)
  ivoryMuted: string;
  placeholderColor: string;
  hoverSurface: string;
  activeSurface: string;
  selectedSurface: string;
  focusRing: string;
  chartTrack: string;
  chartInflowColor: string;
  chartOutflowColor: string;
  appCanvas: string;
  cardSurface: string;
  headerSurface: string;
  modalSurface: string;
  inputSurface: string;
  walletHolderSurface: string;
  walletPocketTop: string;
  walletPocketBottom: string;
  flatDataSurface: string;
  periodBarSurface: string;
  borderHairline: string;
  borderSoft: string;
  specularTop: string;
  ambientGlowPrimary: string;
  ambientGlowSecondary: string;
  metallicGradient: string;
  badgeGradient: string;
  heroGradient: string;
  profileGradient: string;
  showcaseGradient: string;
  navGoldStops: Array<{ offset: string; color: string }>;
  navPalette: NavigationThemePalette;
  officialTextureVerified: boolean;
  officialPatternVerified: boolean;
  paperTextureUrl: string;
  heritagePatternUrl: string;
}

export const IMPERIAL_CASTE_STORAGE_KEY = 'kasbon_founder_imperial_caste_v1';
export const DEFAULT_IMPERIAL_CASTE_ID: ImperialCasteId = 'imperial';

export const CLGMS_FRAMEWORK_SPEC = {
  version: 'CLGMS V1.2',
  officialTextureVerified: false,
  officialPatternVerified: false,
  textureIntensity: 0,
  heritagePatternOpacity: 0,
  founderPatternOpacityCap: 0.12,   // Strictly 12% Max for Founder (GMDS IMP-02.2D)
  conciergePatternOpacityCap: 0.08, // Strictly 8% Max for Concierge (GMDS IMP-02.2D)
  founderTextureIntensityCap: 0.05, // Strictly 5% Max for Founder (GMDS IMP-02.2E)
  conciergeTextureIntensityCap: 0.04, // Strictly 4% Max for Concierge (GMDS IMP-02.2E)
  layers: [
    'Base Color',
    'Ambient Lighting',
    'Metallic Accent',
    'Content & Typography',
  ],
} as const;

export const IMPERIAL_SIX_REGISTRY: ImperialCasteSpec[] = [
  {
    id: 'imperial',
    romanNumeral: 'I',
    name: 'IMPERIAL',
    fullTitle: 'I. IMPERIAL',
    materialName: 'Imperial Velvet Paper',
    description: 'Burgundy keraton beludru dengan aksen emas murni.',
    primary: '#4A1025',
    obsidian: '#08090D',
    accent: '#DCAD6C',
    midnight: '#210711',
    secondary: '#641D35',
    highlight: '#EAD0A8',
    ivory: '#F3E6D3',
    metallicText: '#DCAD6C',
    ivoryMuted: 'rgba(243, 230, 211, 0.86)',
    placeholderColor: 'rgba(243, 230, 211, 0.68)',
    hoverSurface: '#3A0D1D',
    activeSurface: '#4A1025',
    selectedSurface: '#641D35',
    focusRing: 'rgba(220, 173, 108, 0.68)',
    chartTrack: 'rgba(220, 173, 108, 0.20)',
    chartInflowColor: '#6EE7B7',
    chartOutflowColor: '#DCAD6C',
    appCanvas: '#14040A',
    cardSurface: '#270813',
    headerSurface: '#19050C',
    modalSurface: '#210711',
    inputSurface: '#16050B',
    walletHolderSurface: '#1B060D',
    walletPocketTop: '#4A1025',
    walletPocketBottom: '#210711',
    flatDataSurface: '#18050C',
    periodBarSurface: '#15040A',
    borderHairline: 'rgba(220, 173, 108, 0.50)',
    borderSoft: 'rgba(220, 173, 108, 0.25)',
    specularTop: 'rgba(243, 230, 211, 0.20)',
    ambientGlowPrimary: 'rgba(220, 173, 108, 0.08)',
    ambientGlowSecondary: 'rgba(100, 29, 53, 0.24)',
    metallicGradient: 'linear-gradient(135deg, #F3E6D3 0%, #DCAD6C 52%, #9E743B 100%)',
    badgeGradient: 'linear-gradient(135deg, #4A1025 0%, #210711 58%, #08090D 100%)',
    heroGradient: 'linear-gradient(145deg, #4A1025 0%, #310A19 52%, #210711 84%, #08090D 100%)',
    profileGradient: 'linear-gradient(145deg, #4A1025 0%, #2D0917 55%, #16050B 88%, #08090D 100%)',
    showcaseGradient: 'linear-gradient(145deg, #210711 0%, #3A0D1D 55%, #08090D 100%)',
    navGoldStops: [
      { offset: '0%', color: '#9E743B' },
      { offset: '22%', color: '#DCAD6C' },
      { offset: '50%', color: '#F3E6D3' },
      { offset: '78%', color: '#DCAD6C' },
      { offset: '100%', color: '#8C632D' },
    ],
    navPalette: {
      surfaceStart: '#4A1025',
      surfaceMid: '#2B0916',
      surfaceEnd: '#08090D',
      bevelTop: '#DCAD6C',
      bevelBottom: '#210711',
      haloInner: 'rgba(220, 173, 108, 0.08)',
      haloOuter: 'rgba(220, 173, 108, 0.01)',
      fabLight: '#641D35',
      fabMid: '#3A0C1D',
      fabDark: '#210711',
      shadowColor: 'rgba(8, 9, 13, 0.22)',
    },
    officialTextureVerified: false,
    officialPatternVerified: false,
    paperTextureUrl: '',
    heritagePatternUrl: '',
  },
  {
    id: 'obsidian',
    romanNumeral: 'II',
    name: 'OBSIDIAN',
    fullTitle: 'II. OBSIDIAN',
    materialName: 'Imperial Onyx Paper',
    description: 'Batu oniks pekat minimalis dengan kilau emas sampanye.',
    primary: '#08090D',
    accent: '#C8AD7F',
    midnight: '#030406',
    secondary: '#15171D',
    highlight: '#292C33',
    ivory: '#F2E8D5',
    metallicText: '#C8AD7F',
    ivoryMuted: 'rgba(242, 232, 213, 0.86)',
    placeholderColor: 'rgba(242, 232, 213, 0.68)',
    hoverSurface: '#1D2028',
    activeSurface: '#292C33',
    selectedSurface: '#15171D',
    focusRing: 'rgba(200, 173, 127, 0.68)',
    chartTrack: 'rgba(200, 173, 127, 0.20)',
    chartInflowColor: '#6EE7B7',
    chartOutflowColor: '#C8AD7F',
    appCanvas: '#050608',
    cardSurface: '#0F1116',
    headerSurface: '#090B0F',
    modalSurface: '#111319',
    inputSurface: '#06070A',
    walletHolderSurface: '#0B0D12',
    walletPocketTop: '#15171D',
    walletPocketBottom: '#08090D',
    flatDataSurface: '#06070A',
    periodBarSurface: '#040507',
    borderHairline: 'rgba(200, 173, 127, 0.48)',
    borderSoft: 'rgba(200, 173, 127, 0.24)',
    specularTop: 'rgba(242, 232, 213, 0.18)',
    ambientGlowPrimary: 'rgba(200, 173, 127, 0.08)',
    ambientGlowSecondary: 'rgba(41, 44, 51, 0.26)',
    metallicGradient: 'linear-gradient(135deg, #F2E8D5 0%, #C8AD7F 52%, #8F754C 100%)',
    badgeGradient: 'linear-gradient(135deg, #15171D 0%, #08090D 56%, #030406 100%)',
    heroGradient: 'linear-gradient(145deg, #15171D 0%, #0B0C11 52%, #030406 100%)',
    profileGradient: 'linear-gradient(145deg, #15171D 0%, #0A0B0F 55%, #030406 100%)',
    showcaseGradient: 'linear-gradient(145deg, #0D0F14 0%, #15171D 52%, #030406 100%)',
    navGoldStops: [
      { offset: '0%', color: '#8F754C' },
      { offset: '22%', color: '#C8AD7F' },
      { offset: '50%', color: '#F2E8D5' },
      { offset: '78%', color: '#C8AD7F' },
      { offset: '100%', color: '#7D643E' },
    ],
    navPalette: {
      surfaceStart: '#15171D',
      surfaceMid: '#08090D',
      surfaceEnd: '#030406',
      bevelTop: '#C8AD7F',
      bevelBottom: '#030406',
      haloInner: 'rgba(200, 173, 127, 0.08)',
      haloOuter: 'rgba(200, 173, 127, 0.01)',
      fabLight: '#292C33',
      fabMid: '#15171D',
      fabDark: '#030406',
      shadowColor: 'rgba(3, 4, 6, 0.24)',
    },
    officialTextureVerified: false,
    officialPatternVerified: false,
    paperTextureUrl: '',
    heritagePatternUrl: '',
  },
  {
    id: 'sapphire',
    romanNumeral: 'III',
    name: 'SAPPHIRE',
    fullTitle: 'III. SAPPHIRE',
    materialName: 'Royal Silk Paper',
    description: 'Biru safir sutra kerajaan dengan kilau perak biru.',
    primary: '#081B35',
    accent: '#2457A7',
    midnight: '#030D1C',
    secondary: '#102A54',
    highlight: '#A7C4EA',
    ivory: '#E8EDF5',
    metallicText: '#A7C4EA',
    ivoryMuted: 'rgba(232, 237, 245, 0.86)',
    placeholderColor: 'rgba(232, 237, 245, 0.68)',
    hoverSurface: '#153463',
    activeSurface: '#2457A7',
    selectedSurface: '#102A54',
    focusRing: 'rgba(167, 196, 234, 0.70)',
    chartTrack: 'rgba(167, 196, 234, 0.20)',
    chartInflowColor: '#6EE7B7',
    chartOutflowColor: '#A7C4EA',
    appCanvas: '#040E1D',
    cardSurface: '#091E3B',
    headerSurface: '#051326',
    modalSurface: '#0B2040',
    inputSurface: '#041022',
    walletHolderSurface: '#07162C',
    walletPocketTop: '#102A54',
    walletPocketBottom: '#081B35',
    flatDataSurface: '#041022',
    periodBarSurface: '#030D1C',
    borderHairline: 'rgba(167, 196, 234, 0.48)',
    borderSoft: 'rgba(167, 196, 234, 0.24)',
    specularTop: 'rgba(232, 237, 245, 0.18)',
    ambientGlowPrimary: 'rgba(36, 87, 167, 0.20)',
    ambientGlowSecondary: 'rgba(167, 196, 234, 0.08)',
    metallicGradient: 'linear-gradient(135deg, #E8EDF5 0%, #A7C4EA 52%, #2457A7 100%)',
    badgeGradient: 'linear-gradient(135deg, #102A54 0%, #081B35 56%, #030D1C 100%)',
    heroGradient: 'linear-gradient(145deg, #0E264C 0%, #081B35 54%, #030D1C 100%)',
    profileGradient: 'linear-gradient(145deg, #102A54 0%, #081B35 55%, #030D1C 100%)',
    showcaseGradient: 'linear-gradient(145deg, #07172E 0%, #102A54 55%, #030D1C 100%)',
    navGoldStops: [
      { offset: '0%', color: '#2457A7' },
      { offset: '24%', color: '#A7C4EA' },
      { offset: '50%', color: '#E8EDF5' },
      { offset: '76%', color: '#A7C4EA' },
      { offset: '100%', color: '#2457A7' },
    ],
    navPalette: {
      surfaceStart: '#102A54',
      surfaceMid: '#081B35',
      surfaceEnd: '#030D1C',
      bevelTop: '#A7C4EA',
      bevelBottom: '#030D1C',
      haloInner: 'rgba(167, 196, 234, 0.08)',
      haloOuter: 'rgba(36, 87, 167, 0.01)',
      fabLight: '#2457A7',
      fabMid: '#102A54',
      fabDark: '#030D1C',
      shadowColor: 'rgba(3, 13, 28, 0.24)',
    },
    officialTextureVerified: false,
    officialPatternVerified: false,
    paperTextureUrl: '',
    heritagePatternUrl: '',
  },
  {
    id: 'sovereign',
    romanNumeral: 'IV',
    name: 'SOVEREIGN',
    fullTitle: 'IV. SOVEREIGN',
    materialName: 'Emerald Cotton Paper',
    description: 'Zamrud katun mulia dengan bingkai emas klasik.',
    primary: '#003D2B',
    accent: '#C8AD7F',
    midnight: '#001F16',
    secondary: '#00543D',
    highlight: '#176B50',
    ivory: '#F2E8D5',
    metallicText: '#C8AD7F',
    ivoryMuted: 'rgba(242, 232, 213, 0.86)',
    placeholderColor: 'rgba(242, 232, 213, 0.68)',
    hoverSurface: '#095A43',
    activeSurface: '#176B50',
    selectedSurface: '#00543D',
    focusRing: 'rgba(200, 173, 127, 0.68)',
    chartTrack: 'rgba(200, 173, 127, 0.20)',
    chartInflowColor: '#6EE7B7',
    chartOutflowColor: '#C8AD7F',
    appCanvas: '#001710',
    cardSurface: '#002E20',
    headerSurface: '#002218',
    modalSurface: '#003324',
    inputSurface: '#001B13',
    walletHolderSurface: '#00261B',
    walletPocketTop: '#00543D',
    walletPocketBottom: '#00281C',
    flatDataSurface: '#001F16',
    periodBarSurface: '#001A12',
    borderHairline: 'rgba(200, 173, 127, 0.48)',
    borderSoft: 'rgba(200, 173, 127, 0.24)',
    specularTop: 'rgba(242, 232, 213, 0.18)',
    ambientGlowPrimary: 'rgba(23, 107, 80, 0.20)',
    ambientGlowSecondary: 'rgba(200, 173, 127, 0.08)',
    metallicGradient: 'linear-gradient(135deg, #F2E8D5 0%, #C8AD7F 52%, #8F754C 100%)',
    badgeGradient: 'linear-gradient(135deg, #00543D 0%, #003D2B 56%, #001F16 100%)',
    heroGradient: 'linear-gradient(145deg, #004E38 0%, #003D2B 52%, #001F16 100%)',
    profileGradient: 'linear-gradient(145deg, #00543D 0%, #003D2B 55%, #001F16 100%)',
    showcaseGradient: 'linear-gradient(145deg, #00291D 0%, #004B36 55%, #001F16 100%)',
    navGoldStops: [
      { offset: '0%', color: '#8F754C' },
      { offset: '22%', color: '#C8AD7F' },
      { offset: '50%', color: '#F2E8D5' },
      { offset: '78%', color: '#C8AD7F' },
      { offset: '100%', color: '#7D643E' },
    ],
    navPalette: {
      surfaceStart: '#00543D',
      surfaceMid: '#003D2B',
      surfaceEnd: '#001F16',
      bevelTop: '#C8AD7F',
      bevelBottom: '#001F16',
      haloInner: 'rgba(200, 173, 127, 0.08)',
      haloOuter: 'rgba(23, 107, 80, 0.01)',
      fabLight: '#176B50',
      fabMid: '#004A35',
      fabDark: '#001F16',
      shadowColor: 'rgba(0, 31, 22, 0.24)',
    },
    officialTextureVerified: false,
    officialPatternVerified: false,
    paperTextureUrl: '',
    heritagePatternUrl: '',
  },
  {
    id: 'heritage',
    romanNumeral: 'V',
    name: 'HERITAGE',
    fullTitle: 'V. HERITAGE',
    materialName: 'Antique Heritage Paper',
    description: 'Cendana kayu tua hangat dengan patina perunggu antik.',
    primary: '#3D281C',
    accent: '#BFA17A',
    midnight: '#21150F',
    secondary: '#61452E',
    highlight: '#876344',
    ivory: '#EFE2CD',
    metallicText: '#D7BFA0',
    ivoryMuted: 'rgba(239, 226, 205, 0.86)',
    placeholderColor: 'rgba(239, 226, 205, 0.68)',
    hoverSurface: '#4E3524',
    activeSurface: '#61452E',
    selectedSurface: '#61452E',
    focusRing: 'rgba(215, 191, 160, 0.68)',
    chartTrack: 'rgba(191, 161, 122, 0.22)',
    chartInflowColor: '#6EE7B7',
    chartOutflowColor: '#D7BFA0',
    appCanvas: '#180F0B',
    cardSurface: '#2D1D14',
    headerSurface: '#21150F',
    modalSurface: '#342217',
    inputSurface: '#1B110C',
    walletHolderSurface: '#261810',
    walletPocketTop: '#4E3423',
    walletPocketBottom: '#2B1B12',
    flatDataSurface: '#1F140E',
    periodBarSurface: '#1B110C',
    borderHairline: 'rgba(191, 161, 122, 0.50)',
    borderSoft: 'rgba(191, 161, 122, 0.25)',
    specularTop: 'rgba(239, 226, 205, 0.18)',
    ambientGlowPrimary: 'rgba(135, 99, 68, 0.20)',
    ambientGlowSecondary: 'rgba(191, 161, 122, 0.08)',
    metallicGradient: 'linear-gradient(135deg, #EFE2CD 0%, #BFA17A 52%, #876344 100%)',
    badgeGradient: 'linear-gradient(135deg, #61452E 0%, #3D281C 56%, #21150F 100%)',
    heroGradient: 'linear-gradient(145deg, #563C28 0%, #3D281C 54%, #21150F 100%)',
    profileGradient: 'linear-gradient(145deg, #61452E 0%, #3D281C 55%, #21150F 100%)',
    showcaseGradient: 'linear-gradient(145deg, #2B1C13 0%, #523926 55%, #21150F 100%)',
    navGoldStops: [
      { offset: '0%', color: '#876344' },
      { offset: '22%', color: '#BFA17A' },
      { offset: '50%', color: '#EFE2CD' },
      { offset: '78%', color: '#BFA17A' },
      { offset: '100%', color: '#61452E' },
    ],
    navPalette: {
      surfaceStart: '#61452E',
      surfaceMid: '#3D281C',
      surfaceEnd: '#21150F',
      bevelTop: '#BFA17A',
      bevelBottom: '#21150F',
      haloInner: 'rgba(191, 161, 122, 0.08)',
      haloOuter: 'rgba(135, 99, 68, 0.01)',
      fabLight: '#876344',
      fabMid: '#513724',
      fabDark: '#21150F',
      shadowColor: 'rgba(33, 21, 15, 0.24)',
    },
    officialTextureVerified: false,
    officialPatternVerified: false,
    paperTextureUrl: '',
    heritagePatternUrl: '',
  },
  {
    id: 'platinum',
    romanNumeral: 'VI',
    name: 'PLATINUM',
    fullTitle: 'VI. PLATINUM',
    materialName: 'Platinum Metallic Paper',
    description: 'Grafit platinum satin dengan refleksi logam presisi.',
    primary: '#1C2028',
    accent: '#B6BDC9',
    midnight: '#0C0F14',
    secondary: '#343A45',
    highlight: '#646D7B',
    ivory: '#E8ECF2',
    metallicText: '#D2D8E2',
    ivoryMuted: 'rgba(232, 236, 242, 0.86)',
    placeholderColor: 'rgba(232, 236, 242, 0.68)',
    hoverSurface: '#2B313C',
    activeSurface: '#343A45',
    selectedSurface: '#343A45',
    focusRing: 'rgba(210, 216, 226, 0.70)',
    chartTrack: 'rgba(182, 189, 201, 0.22)',
    chartInflowColor: '#6EE7B7',
    chartOutflowColor: '#D2D8E2',
    appCanvas: '#0E1117',
    cardSurface: '#191D25',
    headerSurface: '#12151C',
    modalSurface: '#202530',
    inputSurface: '#0F131A',
    walletHolderSurface: '#151921',
    walletPocketTop: '#2E3440',
    walletPocketBottom: '#161A22',
    flatDataSurface: '#0E1218',
    periodBarSurface: '#0A0D12',
    borderHairline: 'rgba(182, 189, 201, 0.50)',
    borderSoft: 'rgba(182, 189, 201, 0.25)',
    specularTop: 'rgba(232, 236, 242, 0.20)',
    ambientGlowPrimary: 'rgba(182, 189, 201, 0.09)',
    ambientGlowSecondary: 'rgba(100, 109, 123, 0.16)',
    metallicGradient: 'linear-gradient(135deg, #E8ECF2 0%, #B6BDC9 52%, #646D7B 100%)',
    badgeGradient: 'linear-gradient(135deg, #343A45 0%, #1C2028 56%, #0C0F14 100%)',
    heroGradient: 'linear-gradient(145deg, #2C323D 0%, #1C2028 54%, #0C0F14 100%)',
    profileGradient: 'linear-gradient(145deg, #343A45 0%, #1C2028 55%, #0C0F14 100%)',
    showcaseGradient: 'linear-gradient(145deg, #14181F 0%, #2C323D 55%, #0C0F14 100%)',
    navGoldStops: [
      { offset: '0%', color: '#646D7B' },
      { offset: '22%', color: '#B6BDC9' },
      { offset: '50%', color: '#E8ECF2' },
      { offset: '78%', color: '#B6BDC9' },
      { offset: '100%', color: '#4B525E' },
    ],
    navPalette: {
      surfaceStart: '#343A45',
      surfaceMid: '#1C2028',
      surfaceEnd: '#0C0F14',
      bevelTop: '#B6BDC9',
      bevelBottom: '#0C0F14',
      haloInner: 'rgba(182, 189, 201, 0.08)',
      haloOuter: 'rgba(100, 109, 123, 0.01)',
      fabLight: '#646D7B',
      fabMid: '#2D333D',
      fabDark: '#0C0F14',
      shadowColor: 'rgba(12, 15, 20, 0.24)',
    },
    officialTextureVerified: false,
    officialPatternVerified: false,
    paperTextureUrl: '',
    heritagePatternUrl: '',
  },
];

export const CONCIERGE_EXECUTIVE_SILVER_SPEC: ImperialCasteSpec = {
  id: 'executive_silver',
  romanNumeral: 'I',
  name: 'EXECUTIVE SILVER',
  fullTitle: 'I. EXECUTIVE SILVER',
  materialName: 'Executive Silver Paper',
  description:
    'Perak baja arsitektural di atas kanvas biru malam eksekutif (#101C2B, #182638, #35465C, #B9C7D9, #E2E8F0).',
  primary: '#182638',
  obsidian: '#101C2B',
  accent: '#B9C7D9',
  midnight: '#101C2B',
  secondary: '#35465C',
  highlight: '#B9C7D9',
  ivory: '#E2E8F0',
  metallicText: '#B9C7D9',
  ivoryMuted: 'rgba(226, 232, 240, 0.86)',
  placeholderColor: 'rgba(226, 232, 240, 0.68)',
  hoverSurface: '#24354B',
  activeSurface: '#35465C',
  selectedSurface: '#35465C',
  focusRing: 'rgba(185, 199, 217, 0.72)',
  chartTrack: 'rgba(185, 199, 217, 0.22)',
  chartInflowColor: '#6EE7B7',
  chartOutflowColor: '#B9C7D9',
  appCanvas: '#101C2B',
  cardSurface: '#182638',
  headerSurface: '#101C2B',
  modalSurface: '#182638',
  inputSurface: '#101C2B',
  walletHolderSurface: '#142131',
  walletPocketTop: '#35465C',
  walletPocketBottom: '#182638',
  flatDataSurface: '#101C2B',
  periodBarSurface: '#101C2B',
  borderHairline: 'rgba(185, 199, 217, 0.52)',
  borderSoft: 'rgba(185, 199, 217, 0.26)',
  specularTop: 'rgba(226, 232, 240, 0.22)',
  ambientGlowPrimary: 'rgba(185, 199, 217, 0.12)',
  ambientGlowSecondary: 'rgba(53, 70, 92, 0.28)',
  metallicGradient: 'linear-gradient(135deg, #E2E8F0 0%, #B9C7D9 52%, #35465C 100%)',
  badgeGradient: 'linear-gradient(135deg, #35465C 0%, #182638 56%, #101C2B 100%)',
  heroGradient: 'linear-gradient(145deg, #35465C 0%, #182638 54%, #101C2B 100%)',
  profileGradient: 'linear-gradient(145deg, #35465C 0%, #182638 55%, #101C2B 100%)',
  showcaseGradient: 'linear-gradient(145deg, #101C2B 0%, #182638 55%, #35465C 100%)',
  navGoldStops: [
    { offset: '0%', color: '#35465C' },
    { offset: '22%', color: '#B9C7D9' },
    { offset: '50%', color: '#E2E8F0' },
    { offset: '78%', color: '#B9C7D9' },
    { offset: '100%', color: '#35465C' },
  ],
  navPalette: {
    surfaceStart: '#35465C',
    surfaceMid: '#182638',
    surfaceEnd: '#101C2B',
    bevelTop: '#B9C7D9',
    bevelBottom: '#101C2B',
    haloInner: 'rgba(185, 199, 217, 0.12)',
    haloOuter: 'rgba(53, 70, 92, 0.02)',
    fabLight: '#35465C',
    fabMid: '#182638',
    fabDark: '#101C2B',
    shadowColor: 'rgba(16, 28, 43, 0.28)',
  },
  officialTextureVerified: false,
  officialPatternVerified: false,
  paperTextureUrl: '',
  heritagePatternUrl: '',
};

export const CONCIERGE_EXECUTIVE_TEAL_SPEC: ImperialCasteSpec = {
  id: 'executive_teal',
  romanNumeral: 'II',
  name: 'EXECUTIVE TEAL',
  fullTitle: 'II. EXECUTIVE TEAL',
  materialName: 'Executive Teal Silk',
  description:
    'Toska samudra dalam dengan aksen perak-toska presisi (#0D2024, #142E34, #28525B, #A8CCC8, #E2F0EE).',
  primary: '#142E34',
  obsidian: '#0D2024',
  accent: '#A8CCC8',
  midnight: '#0D2024',
  secondary: '#28525B',
  highlight: '#A8CCC8',
  ivory: '#E2F0EE',
  metallicText: '#A8CCC8',
  ivoryMuted: 'rgba(226, 240, 238, 0.86)',
  placeholderColor: 'rgba(226, 240, 238, 0.68)',
  hoverSurface: '#1D3E46',
  activeSurface: '#28525B',
  selectedSurface: '#28525B',
  focusRing: 'rgba(168, 204, 200, 0.72)',
  chartTrack: 'rgba(168, 204, 200, 0.22)',
  chartInflowColor: '#6EE7B7',
  chartOutflowColor: '#A8CCC8',
  appCanvas: '#0D2024',
  cardSurface: '#142E34',
  headerSurface: '#0D2024',
  modalSurface: '#142E34',
  inputSurface: '#0D2024',
  walletHolderSurface: '#10262B',
  walletPocketTop: '#28525B',
  walletPocketBottom: '#142E34',
  flatDataSurface: '#0D2024',
  periodBarSurface: '#0D2024',
  borderHairline: 'rgba(168, 204, 200, 0.52)',
  borderSoft: 'rgba(168, 204, 200, 0.26)',
  specularTop: 'rgba(226, 240, 238, 0.22)',
  ambientGlowPrimary: 'rgba(168, 204, 200, 0.12)',
  ambientGlowSecondary: 'rgba(40, 82, 91, 0.28)',
  metallicGradient: 'linear-gradient(135deg, #E2F0EE 0%, #A8CCC8 52%, #28525B 100%)',
  badgeGradient: 'linear-gradient(135deg, #28525B 0%, #142E34 56%, #0D2024 100%)',
  heroGradient: 'linear-gradient(145deg, #28525B 0%, #142E34 54%, #0D2024 100%)',
  profileGradient: 'linear-gradient(145deg, #28525B 0%, #142E34 55%, #0D2024 100%)',
  showcaseGradient: 'linear-gradient(145deg, #0D2024 0%, #142E34 55%, #28525B 100%)',
  navGoldStops: [
    { offset: '0%', color: '#28525B' },
    { offset: '22%', color: '#A8CCC8' },
    { offset: '50%', color: '#E2F0EE' },
    { offset: '78%', color: '#A8CCC8' },
    { offset: '100%', color: '#28525B' },
  ],
  navPalette: {
    surfaceStart: '#28525B',
    surfaceMid: '#142E34',
    surfaceEnd: '#0D2024',
    bevelTop: '#A8CCC8',
    bevelBottom: '#0D2024',
    haloInner: 'rgba(168, 204, 200, 0.12)',
    haloOuter: 'rgba(40, 82, 91, 0.02)',
    fabLight: '#28525B',
    fabMid: '#142E34',
    fabDark: '#0D2024',
    shadowColor: 'rgba(13, 32, 36, 0.28)',
  },
  officialTextureVerified: false,
  officialPatternVerified: false,
  paperTextureUrl: '',
  heritagePatternUrl: '',
};

export const CONCIERGE_EXECUTIVE_AMETHYST_SPEC: ImperialCasteSpec = {
  id: 'executive_amethyst',
  romanNumeral: 'III',
  name: 'EXECUTIVE AMETHYST',
  fullTitle: 'III. EXECUTIVE AMETHYST',
  materialName: 'Executive Amethyst Velvet',
  description:
    'Kecubung malam eksklusif dengan kilau perak-ametis tenang (#171326, #221C38, #3D3461, #C3B8DB, #EBE6F5).',
  primary: '#221C38',
  obsidian: '#171326',
  accent: '#C3B8DB',
  midnight: '#171326',
  secondary: '#3D3461',
  highlight: '#C3B8DB',
  ivory: '#EBE6F5',
  metallicText: '#C3B8DB',
  ivoryMuted: 'rgba(235, 230, 245, 0.86)',
  placeholderColor: 'rgba(235, 230, 245, 0.68)',
  hoverSurface: '#2E264B',
  activeSurface: '#3D3461',
  selectedSurface: '#3D3461',
  focusRing: 'rgba(195, 184, 219, 0.72)',
  chartTrack: 'rgba(195, 184, 219, 0.22)',
  chartInflowColor: '#6EE7B7',
  chartOutflowColor: '#C3B8DB',
  appCanvas: '#171326',
  cardSurface: '#221C38',
  headerSurface: '#171326',
  modalSurface: '#221C38',
  inputSurface: '#171326',
  walletHolderSurface: '#1C172F',
  walletPocketTop: '#3D3461',
  walletPocketBottom: '#221C38',
  flatDataSurface: '#171326',
  periodBarSurface: '#171326',
  borderHairline: 'rgba(195, 184, 219, 0.52)',
  borderSoft: 'rgba(195, 184, 219, 0.26)',
  specularTop: 'rgba(235, 230, 245, 0.22)',
  ambientGlowPrimary: 'rgba(195, 184, 219, 0.12)',
  ambientGlowSecondary: 'rgba(61, 52, 97, 0.28)',
  metallicGradient: 'linear-gradient(135deg, #EBE6F5 0%, #C3B8DB 52%, #3D3461 100%)',
  badgeGradient: 'linear-gradient(135deg, #3D3461 0%, #221C38 56%, #171326 100%)',
  heroGradient: 'linear-gradient(145deg, #3D3461 0%, #221C38 54%, #171326 100%)',
  profileGradient: 'linear-gradient(145deg, #3D3461 0%, #221C38 55%, #171326 100%)',
  showcaseGradient: 'linear-gradient(145deg, #171326 0%, #221C38 55%, #3D3461 100%)',
  navGoldStops: [
    { offset: '0%', color: '#3D3461' },
    { offset: '22%', color: '#C3B8DB' },
    { offset: '50%', color: '#EBE6F5' },
    { offset: '78%', color: '#C3B8DB' },
    { offset: '100%', color: '#3D3461' },
  ],
  navPalette: {
    surfaceStart: '#3D3461',
    surfaceMid: '#221C38',
    surfaceEnd: '#171326',
    bevelTop: '#C3B8DB',
    bevelBottom: '#171326',
    haloInner: 'rgba(195, 184, 219, 0.12)',
    haloOuter: 'rgba(61, 52, 97, 0.02)',
    fabLight: '#3D3461',
    fabMid: '#221C38',
    fabDark: '#171326',
    shadowColor: 'rgba(23, 19, 38, 0.28)',
  },
  officialTextureVerified: false,
  officialPatternVerified: false,
  paperTextureUrl: '',
  heritagePatternUrl: '',
};

export const CONCIERGE_LOCKED_PALETTE = [
  '#101C2B',
  '#182638',
  '#35465C',
  '#B9C7D9',
  '#E2E8F0',
] as const;

export const CONCIERGE_TEAL_PALETTE = [
  '#0D2024',
  '#142E34',
  '#28525B',
  '#A8CCC8',
  '#E2F0EE',
] as const;

export const CONCIERGE_AMETHYST_PALETTE = [
  '#171326',
  '#221C38',
  '#3D3461',
  '#C3B8DB',
  '#EBE6F5',
] as const;

export const EXECUTIVE_TRIO_REGISTRY: ImperialCasteSpec[] = [
  CONCIERGE_EXECUTIVE_SILVER_SPEC,
  CONCIERGE_EXECUTIVE_TEAL_SPEC,
  CONCIERGE_EXECUTIVE_AMETHYST_SPEC,
];

export const EXECUTIVE_TRIO_PALETTES: Record<
  'executive_silver' | 'executive_teal' | 'executive_amethyst',
  readonly string[]
> = {
  executive_silver: CONCIERGE_LOCKED_PALETTE,
  executive_teal: CONCIERGE_TEAL_PALETTE,
  executive_amethyst: CONCIERGE_AMETHYST_PALETTE,
};

export function isConciergeExecutiveCaste(id?: string | null): boolean {
  return (
    id === 'executive_silver' ||
    id === 'executive_teal' ||
    id === 'executive_amethyst'
  );
}

// Guardrail status: Dedicated Concierge role is not yet provisioned in Auth/Firestore;
// execution halts creating any new user access and serves strictly as an authorized private preview.
export const CONCIERGE_ROLE_PROVISIONED = false;

export const PRIVATE_SUITES_CASTES: ImperialCasteSpec[] = [
  ...EXECUTIVE_TRIO_REGISTRY,
  ...IMPERIAL_SIX_REGISTRY,
];

export const IMPERIAL_CASTE_PREVIEW_STORAGE_KEY = 'kasbon_private_suite_caste_v2';

export function getImperialCasteById(id?: string | null): ImperialCasteSpec {
  const found = IMPERIAL_SIX_REGISTRY.find((c) => c.id === id);
  if (found) return found;
  const trioFound = EXECUTIVE_TRIO_REGISTRY.find((c) => c.id === id);
  if (trioFound) return trioFound;
  return IMPERIAL_SIX_REGISTRY[0];
}

export function loadSavedImperialCasteId(): ImperialCasteId {
  if (typeof window === 'undefined') return 'imperial';
  try {
    const raw = window.localStorage.getItem(IMPERIAL_CASTE_PREVIEW_STORAGE_KEY);
    if (raw && IMPERIAL_SIX_REGISTRY.some((c) => c.id === raw)) {
      return raw as ImperialCasteId;
    }
  } catch {
    // ignore storage errors
  }
  return 'imperial';
}

export function saveImperialCasteId(id: ImperialCasteId): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(IMPERIAL_CASTE_PREVIEW_STORAGE_KEY, id);
    window.localStorage.setItem(IMPERIAL_CASTE_STORAGE_KEY, id);
  } catch {
    // ignore storage errors
  }
}
