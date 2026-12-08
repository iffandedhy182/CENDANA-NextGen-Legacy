// Virtual private asset declarations resolved strictly at private-bundle build time
// via scripts/build-private-bundle.mjs (cendana-imperial-materials plugin).
// Never imported by public dist/.

export type ImperialCasteKey =
  | 'imperial'
  | 'obsidian'
  | 'sapphire'
  | 'sovereign'
  | 'heritage'
  | 'platinum'
  | 'executive_silver'
  | 'executive_teal'
  | 'executive_amethyst';

export const IMPERIAL_PAPER_TEXTURES: Record<ImperialCasteKey, string> = {
  imperial: '',
  obsidian: '',
  sapphire: '',
  sovereign: '',
  heritage: '',
  platinum: '',
  executive_silver: '',
  executive_teal: '',
  executive_amethyst: '',
};

export const IMPERIAL_HERITAGE_PATTERNS: Record<ImperialCasteKey, string> = {
  imperial: '',
  obsidian: '',
  sapphire: '',
  sovereign: '',
  heritage: '',
  platinum: '',
  executive_silver: '',
  executive_teal: '',
  executive_amethyst: '',
};
