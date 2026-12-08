import type { Wallet, WalletColorTheme } from '../types/kasbon';

export type CardNetworkBrand = 'GPN' | 'MASTERCARD' | 'VISA' | 'QRIS' | 'CASH' | 'PAYLATER';
export type CardChipStyle = 'gold' | 'silver' | 'obsidian-gold' | 'none';
export type CardPatternStyle = 'waves' | 'diagonal' | 'prioritas' | 'dots' | 'clean';

export interface BankCardTierOption {
  id: string;
  bankKey: string;
  label: string;
  shortBadge: string;
  network: CardNetworkBrand;
  bgGradient: string;
  accentColor: string;
  borderColor: string;
  textTone: 'light' | 'dark';
  chipStyle: CardChipStyle;
  pattern: CardPatternStyle;
  logoSurface: 'white-pill' | 'frost-pill' | 'dark-pill';
  /** Subtle card holder subtitle on full card preview, e.g. 'DEBIT PRIORITAS' */
  cardCategoryLabel: string;
}

export const BANK_CARD_TIERS: Record<string, BankCardTierOption[]> = {
  bca: [
    {
      id: 'bca_blue',
      bankKey: 'bca',
      label: 'Paspor BCA Blue',
      shortBadge: 'PASPOR BLUE',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #0066B3 0%, #004A8F 52%, #002E63 100%)',
      accentColor: '#60C5FF',
      borderColor: 'rgba(125, 211, 252, 0.38)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'PASPOR DEBIT BLUE',
    },
    {
      id: 'bca_gold',
      bankKey: 'bca',
      label: 'Paspor BCA Gold',
      shortBadge: 'PASPOR GOLD',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #E8C973 0%, #CFA23B 50%, #9E741B 100%)',
      accentColor: '#3E2A06',
      borderColor: 'rgba(255, 241, 194, 0.65)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'PASPOR DEBIT GOLD',
    },
    {
      id: 'bca_platinum',
      bankKey: 'bca',
      label: 'Paspor BCA Platinum',
      shortBadge: 'PLATINUM',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #525E70 0%, #313B4A 52%, #19202B 100%)',
      accentColor: '#DCE4F0',
      borderColor: 'rgba(226, 232, 240, 0.36)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'PASPOR DEBIT PLATINUM',
    },
    {
      id: 'bca_prioritas',
      bankKey: 'bca',
      label: 'BCA Prioritas (Platinum Debit)',
      shortBadge: 'PRIORITAS',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #323338 0%, #242529 52%, #17181B 100%)',
      accentColor: '#E5DA5A',
      borderColor: '#696C75',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'platinum debit',
    },
    {
      id: 'bca_black_titanium',
      bankKey: 'bca',
      label: 'BCA Black Titanium',
      shortBadge: 'BLACK TITANIUM',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #121317 0%, #070709 55%, #020203 100%)',
      accentColor: '#E2E8F0',
      borderColor: 'rgba(203, 213, 225, 0.34)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BLACK titanium',
    },
    {
      id: 'bca_solitaire',
      bankKey: 'bca',
      label: 'BCA Solitaire (World Debit)',
      shortBadge: 'SOLITAIRE',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #1E4BA8 0%, #173C8B 50%, #0E255D 100%)',
      accentColor: '#E5EEF9',
      borderColor: '#DCE4EE',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'Solitaire · world debit',
    },
    {
      id: 'bca_xpresi',
      bankKey: 'bca',
      label: 'Tahapan Xpresi BCA',
      shortBadge: 'XPRESI',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #1F2026 0%, #121317 55%, #0A0B0E 100%)',
      accentColor: '#60A5FA',
      borderColor: 'rgba(148, 163, 184, 0.34)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'Tahapan Xpresi BCA',
    },
  ],

  'kartu-kredit-bca': [
    {
      id: 'cc_bca_everyday',
      bankKey: 'kartu-kredit-bca',
      label: 'BCA Everyday Card',
      shortBadge: 'EVERYDAY',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #005EA8 0%, #003F7D 58%, #025E5B 100%)',
      accentColor: '#7DD3FC',
      borderColor: 'rgba(125, 211, 252, 0.4)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'KARTU KREDIT EVERYDAY',
    },
    {
      id: 'cc_bca_black',
      bankKey: 'kartu-kredit-bca',
      label: 'BCA Visa Black Titanium',
      shortBadge: 'BLACK TITANIUM',
      network: 'VISA',
      bgGradient: 'linear-gradient(145deg, #121317 0%, #070709 55%, #020203 100%)',
      accentColor: '#E2E8F0',
      borderColor: 'rgba(203, 213, 225, 0.36)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BLACK titanium',
    },
    {
      id: 'cc_bca_black_mc',
      bankKey: 'kartu-kredit-bca',
      label: 'BCA Mastercard Black Titanium',
      shortBadge: 'BLACK TITANIUM',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #121317 0%, #070709 55%, #020203 100%)',
      accentColor: '#E2E8F0',
      borderColor: 'rgba(203, 213, 225, 0.36)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BLACK titanium',
    },
    {
      id: 'cc_bca_krisflyer',
      bankKey: 'kartu-kredit-bca',
      label: 'BCA KrisFlyer Signature',
      shortBadge: 'KRISFLYER',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #1B2A4A 0%, #0F1A33 58%, #091022 100%)',
      accentColor: '#E7C15D',
      borderColor: 'rgba(231, 193, 93, 0.45)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'KRISFLYER SIGNATURE',
    },
  ],

  mandiri: [
    {
      id: 'mandiri_silver',
      bankKey: 'mandiri',
      label: 'Mandiri Debit Regular (Navy)',
      shortBadge: 'REGULAR',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #00458A 0%, #002D5E 56%, #001B3B 100%)',
      accentColor: '#FFC107',
      borderColor: 'rgba(255, 193, 7, 0.42)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MANDIRI DEBIT',
    },
    {
      id: 'mandiri_gold',
      bankKey: 'mandiri',
      label: 'Mandiri Debit Gold',
      shortBadge: 'GOLD',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #EBC766 0%, #CC992B 52%, #9A6D12 100%)',
      accentColor: '#002855',
      borderColor: 'rgba(255, 240, 190, 0.65)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MANDIRI DEBIT GOLD',
    },
    {
      id: 'mandiri_platinum',
      bankKey: 'mandiri',
      label: 'Mandiri Debit Platinum',
      shortBadge: 'PLATINUM',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #435166 0%, #263142 54%, #131A26 100%)',
      accentColor: '#E2E8F0',
      borderColor: 'rgba(226, 232, 240, 0.36)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MANDIRI PLATINUM',
    },
    {
      id: 'mandiri_prioritas',
      bankKey: 'mandiri',
      label: 'Mandiri Prioritas (World Debit)',
      shortBadge: 'PRIORITAS',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #101216 0%, #07080A 55%, #020304 100%)',
      accentColor: '#D6DDE8',
      borderColor: 'rgba(203, 213, 225, 0.28)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'WORLD debit',
    },
  ],

  'kartu-kredit-mandiri': [
    {
      id: 'cc_mandiri_signature',
      bankKey: 'kartu-kredit-mandiri',
      label: 'Mandiri Signature',
      shortBadge: 'SIGNATURE',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #003B78 0%, #00234A 58%, #00142E 100%)',
      accentColor: '#F5C443',
      borderColor: 'rgba(245, 196, 67, 0.45)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MANDIRI SIGNATURE',
    },
    {
      id: 'cc_mandiri_prioritas',
      bankKey: 'kartu-kredit-mandiri',
      label: 'Mandiri World Elite (Black)',
      shortBadge: 'WORLD ELITE',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #1E2129 0%, #0E1015 58%, #050609 100%)',
      accentColor: '#E8C05A',
      borderColor: 'rgba(232, 192, 90, 0.5)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MANDIRI WORLD ELITE',
    },
  ],

  bri: [
    {
      id: 'bri_britama',
      bankKey: 'bri',
      label: 'BRI BritAma Classic (Blue)',
      shortBadge: 'BRITAMA',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #0066BE 0%, #00478D 55%, #002C5C 100%)',
      accentColor: '#FF8A3D',
      borderColor: 'rgba(147, 197, 253, 0.38)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BRI BRITAMA DEBIT',
    },
    {
      id: 'bri_simpedes',
      bankKey: 'bri',
      label: 'BRI Simpedes',
      shortBadge: 'SIMPEDES',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #0284C7 0%, #0369A1 55%, #0C4A6E 100%)',
      accentColor: '#BAE6FD',
      borderColor: 'rgba(186, 230, 253, 0.38)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BRI SIMPEDES',
    },
    {
      id: 'bri_gold',
      bankKey: 'bri',
      label: 'BRI BritAma Gold',
      shortBadge: 'GOLD',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #E8C567 0%, #C8972D 52%, #976C13 100%)',
      accentColor: '#1E1505',
      borderColor: 'rgba(255, 240, 195, 0.65)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BRI BRITAMA GOLD',
    },
    {
      id: 'bri_prioritas',
      bankKey: 'bri',
      label: 'BRI Prioritas (Peacock Black)',
      shortBadge: 'PRIORITAS',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #171614 0%, #0C0C0B 55%, #050505 100%)',
      accentColor: '#E8C567',
      borderColor: 'rgba(227, 188, 90, 0.42)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BRIprioritas · PREMIUM',
    },
  ],

  'kartu-kredit-bri': [
    {
      id: 'cc_bri_touch',
      bankKey: 'kartu-kredit-bri',
      label: 'BRI Touch / Easy Card',
      shortBadge: 'BRI CREDIT',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #005EB8 0%, #003D7A 58%, #00254D 100%)',
      accentColor: '#FB923C',
      borderColor: 'rgba(147, 197, 253, 0.38)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BRI CREDIT CARD',
    },
    {
      id: 'cc_bri_infinite',
      bankKey: 'kartu-kredit-bri',
      label: 'BRI Visa Infinite (Black)',
      shortBadge: 'INFINITE',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #1C2029 0%, #0D0F14 58%, #040508 100%)',
      accentColor: '#E4BD5B',
      borderColor: 'rgba(228, 189, 91, 0.5)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BRI VISA INFINITE',
    },
  ],

  bni: [
    {
      id: 'bni_silver',
      bankKey: 'bni',
      label: 'BNI Taplus Regular (Tosca)',
      shortBadge: 'TAPLUS',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #007A87 0%, #005863 56%, #003A42 100%)',
      accentColor: '#FF7A33',
      borderColor: 'rgba(94, 234, 212, 0.35)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BNI TAPLUS DEBIT',
    },
    {
      id: 'bni_gold',
      bankKey: 'bni',
      label: 'BNI Taplus Gold',
      shortBadge: 'GOLD',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #E8C461 0%, #C6952A 52%, #976B12 100%)',
      accentColor: '#1E1505',
      borderColor: 'rgba(255, 240, 190, 0.65)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BNI TAPLUS GOLD',
    },
    {
      id: 'bni_platinum',
      bankKey: 'bni',
      label: 'BNI Taplus Platinum',
      shortBadge: 'PLATINUM',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #4B596B 0%, #2C3644 55%, #171D26 100%)',
      accentColor: '#E2E8F0',
      borderColor: 'rgba(226, 232, 240, 0.36)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BNI PLATINUM',
    },
    {
      id: 'bni_emerald',
      bankKey: 'bni',
      label: 'BNI Emerald (Private Banking)',
      shortBadge: 'EMERALD',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #075933 0%, #043C22 54%, #022514 100%)',
      accentColor: '#F2D06B',
      borderColor: 'rgba(235, 200, 102, 0.48)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'Private Banking · world debit',
    },
  ],

  'kartu-kredit-bni': [
    {
      id: 'cc_bni_titanium',
      bankKey: 'kartu-kredit-bni',
      label: 'BNI Titanium / Platinum',
      shortBadge: 'PLATINUM',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #006673 0%, #00434C 58%, #00282E 100%)',
      accentColor: '#FF8442',
      borderColor: 'rgba(94, 234, 212, 0.35)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BNI CREDIT CARD',
    },
    {
      id: 'cc_bni_emerald',
      bankKey: 'kartu-kredit-bni',
      label: 'BNI Emerald World (Private Banking)',
      shortBadge: 'EMERALD',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(145deg, #075933 0%, #043C22 54%, #022514 100%)',
      accentColor: '#F2D06B',
      borderColor: 'rgba(235, 200, 102, 0.5)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'Private Banking · world',
    },
  ],

  bsi: [
    {
      id: 'bsi_classic',
      bankKey: 'bsi',
      label: 'BSI Easy Classic (Tosca)',
      shortBadge: 'SYARIAH',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #00A59E 0%, #007A74 55%, #00524E 100%)',
      accentColor: '#F7C95B',
      borderColor: 'rgba(153, 246, 228, 0.4)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BSI DEBIT SYARIAH',
    },
    {
      id: 'bsi_gold',
      bankKey: 'bsi',
      label: 'BSI Debit Gold',
      shortBadge: 'GOLD',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #E8C76A 0%, #C79A31 52%, #976F17 100%)',
      accentColor: '#0E2E2B',
      borderColor: 'rgba(255, 241, 194, 0.65)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BSI DEBIT GOLD',
    },
    {
      id: 'bsi_prioritas',
      bankKey: 'bsi',
      label: 'BSI Prioritas (Visa Platinum)',
      shortBadge: 'PRIORITAS',
      network: 'VISA',
      bgGradient: 'linear-gradient(145deg, #141619 0%, #090A0C 56%, #030405 100%)',
      accentColor: '#E9BE4A',
      borderColor: 'rgba(233, 190, 74, 0.45)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BSI PRIORITAS · VISA Platinum',
    },
  ],

  cimb: [
    {
      id: 'cimb_regular',
      bankKey: 'cimb',
      label: 'CIMB OCTO Savers (Crimson)',
      shortBadge: 'OCTO',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #A40C1A 0%, #79000A 55%, #4D0006 100%)',
      accentColor: '#FCA5A5',
      borderColor: 'rgba(252, 165, 165, 0.35)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'CIMB NIAGA DEBIT',
    },
    {
      id: 'cimb_preferred',
      bankKey: 'cimb',
      label: 'CIMB Preferred (Black Card)',
      shortBadge: 'PREFERRED',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #25191A 0%, #140D0E 58%, #080505 100%)',
      accentColor: '#E5BF64',
      borderColor: 'rgba(229, 191, 100, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'CIMB PREFERRED',
    },
  ],

  'kartu-kredit-cimb': [
    {
      id: 'cc_cimb_preferred',
      bankKey: 'kartu-kredit-cimb',
      label: 'CIMB Niaga Platinum / JCB',
      shortBadge: 'CRIMSON',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #980A17 0%, #680008 58%, #3F0005 100%)',
      accentColor: '#FDE68A',
      borderColor: 'rgba(253, 230, 138, 0.35)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'CIMB NIAGA CREDIT',
    },
    {
      id: 'cc_cimb_world',
      bankKey: 'kartu-kredit-cimb',
      label: 'CIMB Preferred Visa Infinite (Black)',
      shortBadge: 'INFINITE',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #211819 0%, #100B0C 58%, #060404 100%)',
      accentColor: '#E4BE62',
      borderColor: 'rgba(228, 190, 98, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'CIMB VISA INFINITE',
    },
  ],

  blu: [
    {
      id: 'blu_cyan',
      bankKey: 'blu',
      label: 'bluCard Digital (Cyan)',
      shortBadge: 'BLUCARD',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #00BCE8 0%, #008EC0 55%, #006494 100%)',
      accentColor: '#CFFAFE',
      borderColor: 'rgba(207, 250, 254, 0.45)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BLU BY BCA DIGITAL',
    },
    {
      id: 'blu_midnight',
      bankKey: 'blu',
      label: 'bluCard Royal Midnight',
      shortBadge: 'MIDNIGHT',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #0E4B82 0%, #082F59 58%, #041C38 100%)',
      accentColor: '#7DD3FC',
      borderColor: 'rgba(125, 211, 252, 0.4)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BLU ROYAL EDITION',
    },
  ],

  jago: [
    {
      id: 'jago_amber',
      bankKey: 'jago',
      label: 'Jago Visa Debit (Amber)',
      shortBadge: 'JAGO VISA',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #FFC424 0%, #F59E0B 55%, #D97706 100%)',
      accentColor: '#2B1800',
      borderColor: 'rgba(255, 243, 196, 0.65)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BANK JAGO DEBIT',
    },
    {
      id: 'jago_syariah',
      bankKey: 'jago',
      label: 'Jago Syariah (Purple)',
      shortBadge: 'SYARIAH',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #7C3AED 0%, #5B21B6 55%, #3B0764 100%)',
      accentColor: '#FDE68A',
      borderColor: 'rgba(216, 180, 254, 0.42)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'JAGO SYARIAH',
    },
  ],

  seabank: [
    {
      id: 'seabank_orange',
      bankKey: 'seabank',
      label: 'SeaBank Digital (Orange)',
      shortBadge: 'SEABANK',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #FF7417 0%, #EA540C 55%, #B93805 100%)',
      accentColor: '#FFEDD5',
      borderColor: 'rgba(255, 237, 213, 0.42)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'SEABANK DIGITAL',
    },
  ],

  jenius: [
    {
      id: 'jenius_mcard',
      bankKey: 'jenius',
      label: 'Jenius m-Card (Blue)',
      shortBadge: 'M-CARD',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #00B2F0 0%, #0082C0 55%, #005A8D 100%)',
      accentColor: '#E0F2FE',
      borderColor: 'rgba(224, 242, 254, 0.42)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'JENIUS M-CARD',
    },
    {
      id: 'jenius_ecard',
      bankKey: 'jenius',
      label: 'Jenius e-Card (Coral)',
      shortBadge: 'E-CARD',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #FF7052 0%, #E04A2B 55%, #B53118 100%)',
      accentColor: '#FFEDD5',
      borderColor: 'rgba(255, 237, 213, 0.42)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'JENIUS E-CARD',
    },
  ],

  maybank: [
    {
      id: 'maybank_classic',
      bankKey: 'maybank',
      label: 'Maybank Debit (Yellow)',
      shortBadge: 'MAYBANK',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #FFD21F 0%, #F7BC00 55%, #D99E00 100%)',
      accentColor: '#1B1707',
      borderColor: 'rgba(255, 246, 196, 0.7)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'clean',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MAYBANK DEBIT',
    },
    {
      id: 'maybank_premier',
      bankKey: 'maybank',
      label: 'Maybank Premier (Black)',
      shortBadge: 'PREMIER',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #211E16 0%, #110F0B 58%, #070604 100%)',
      accentColor: '#FFC600',
      borderColor: 'rgba(255, 198, 0, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MAYBANK PREMIER',
    },
  ],

  permata: [
    {
      id: 'permata_regular',
      bankKey: 'permata',
      label: 'PermataME / Debit Blue',
      shortBadge: 'PERMATAME',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #0073FF 0%, #004FD1 55%, #003594 100%)',
      accentColor: '#BFDBFE',
      borderColor: 'rgba(191, 219, 254, 0.4)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'PERMATABANK DEBIT',
    },
    {
      id: 'permata_priority',
      bankKey: 'permata',
      label: 'PermataPriority (Black)',
      shortBadge: 'PRIORITY',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #1E232B 0%, #0F1217 58%, #06070A 100%)',
      accentColor: '#E4BF62',
      borderColor: 'rgba(228, 191, 98, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'PERMATA PRIORITY',
    },
  ],

  danamon: [
    {
      id: 'danamon_regular',
      bankKey: 'danamon',
      label: 'Danamon Debit (Amber)',
      shortBadge: 'DANAMON',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #F5A623 0%, #D9820B 55%, #A65E04 100%)',
      accentColor: '#1E1405',
      borderColor: 'rgba(254, 240, 199, 0.6)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'DANAMON DEBIT',
    },
    {
      id: 'danamon_privilege',
      bankKey: 'danamon',
      label: 'Danamon Privilege (Black)',
      shortBadge: 'PRIVILEGE',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #221E19 0%, #120F0C 58%, #070605 100%)',
      accentColor: '#F0B645',
      borderColor: 'rgba(240, 182, 69, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'DANAMON PRIVILEGE',
    },
  ],

  btn: [
    {
      id: 'btn_batara',
      bankKey: 'btn',
      label: 'BTN Batara Debit',
      shortBadge: 'BATARA',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #1A6BFF 0%, #0E49BF 55%, #072E80 100%)',
      accentColor: '#FDE047',
      borderColor: 'rgba(191, 219, 254, 0.4)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BTN BATARA',
    },
    {
      id: 'btn_prioritas',
      bankKey: 'btn',
      label: 'BTN Prioritas (Black)',
      shortBadge: 'PRIORITAS',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #1B2130 0%, #0D101A 58%, #05070B 100%)',
      accentColor: '#E5BF60',
      borderColor: 'rgba(229, 191, 96, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BTN PRIORITAS',
    },
  ],

  ocbc: [
    {
      id: 'ocbc_nyala',
      bankKey: 'ocbc',
      label: 'OCBC Nyala (Red)',
      shortBadge: 'NYALA',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #EE2722 0%, #C21814 55%, #8A0E0B 100%)',
      accentColor: '#FECACA',
      borderColor: 'rgba(254, 202, 202, 0.4)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'OCBC NYALA DEBIT',
    },
    {
      id: 'ocbc_premier',
      bankKey: 'ocbc',
      label: 'OCBC Premier (Black)',
      shortBadge: 'PREMIER',
      network: 'MASTERCARD',
      bgGradient: 'linear-gradient(135deg, #211719 0%, #110B0C 58%, #060404 100%)',
      accentColor: '#E5BE62',
      borderColor: 'rgba(229, 190, 98, 0.48)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'OCBC PREMIER',
    },
  ],

  mega: [
    {
      id: 'mega_classic',
      bankKey: 'mega',
      label: 'Bank Mega Gold',
      shortBadge: 'MEGA GOLD',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #F5B53B 0%, #D98916 55%, #A15E07 100%)',
      accentColor: '#1F1504',
      borderColor: 'rgba(254, 240, 199, 0.62)',
      textTone: 'dark',
      chipStyle: 'gold',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BANK MEGA',
    },
    {
      id: 'mega_first',
      bankKey: 'mega',
      label: 'MegaFirst (Black Card)',
      shortBadge: 'MEGAFIRST',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #211D18 0%, #100E0B 58%, #060504 100%)',
      accentColor: '#E7C15D',
      borderColor: 'rgba(231, 193, 93, 0.5)',
      textTone: 'light',
      chipStyle: 'obsidian-gold',
      pattern: 'prioritas',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'MEGAFIRST PRIVATE',
    },
  ],

  panin: [
    {
      id: 'panin_classic',
      bankKey: 'panin',
      label: 'Panin Debit Blue',
      shortBadge: 'PANIN',
      network: 'GPN',
      bgGradient: 'linear-gradient(135deg, #0066CC 0%, #004691 55%, #002C5E 100%)',
      accentColor: '#BAE6FD',
      borderColor: 'rgba(186, 230, 253, 0.38)',
      textTone: 'light',
      chipStyle: 'silver',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'PANIN BANK DEBIT',
    },
  ],

  muamalat: [
    {
      id: 'muamalat_classic',
      bankKey: 'muamalat',
      label: 'Muamalat Shar-E (Purple)',
      shortBadge: 'SHAR-E',
      network: 'VISA',
      bgGradient: 'linear-gradient(135deg, #64359C 0%, #482275 55%, #2D134D 100%)',
      accentColor: '#E9D5FF',
      borderColor: 'rgba(233, 213, 255, 0.38)',
      textTone: 'light',
      chipStyle: 'gold',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BANK MUAMALAT',
    },
  ],

  allo: [
    {
      id: 'allo_prime',
      bankKey: 'allo',
      label: 'Allo Prime (Orange)',
      shortBadge: 'ALLO PRIME',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #FFB514 0%, #F08A00 55%, #C96500 100%)',
      accentColor: '#241400',
      borderColor: 'rgba(254, 240, 199, 0.65)',
      textTone: 'dark',
      chipStyle: 'none',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'ALLO BANK PRIME',
    },
  ],

  neobank: [
    {
      id: 'neobank_yellow',
      bankKey: 'neobank',
      label: 'Neobank BNC (Yellow)',
      shortBadge: 'NEOBANK',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #FFD824 0%, #F2BE00 55%, #CE9B00 100%)',
      accentColor: '#1F1904',
      borderColor: 'rgba(255, 247, 196, 0.68)',
      textTone: 'dark',
      chipStyle: 'none',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'BANK NEO COMMERCE',
    },
  ],

  gopay: [
    {
      id: 'gopay_classic',
      bankKey: 'gopay',
      label: 'GoPay (Cyan)',
      shortBadge: 'GOPAY QRIS',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #00B8E0 0%, #008EC0 55%, #006694 100%)',
      accentColor: '#CCFBF1',
      borderColor: 'rgba(165, 243, 252, 0.45)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'GOPAY E-WALLET',
    },
    {
      id: 'gopay_plus',
      bankKey: 'gopay',
      label: 'GoPay Plus (Deep Blue)',
      shortBadge: 'GOPAY PLUS',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #0074A8 0%, #00507A 58%, #003452 100%)',
      accentColor: '#7DD3FC',
      borderColor: 'rgba(125, 211, 252, 0.4)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'GOPAY PLUS',
    },
  ],

  ovo: [
    {
      id: 'ovo_premier',
      bankKey: 'ovo',
      label: 'OVO Premier (Purple)',
      shortBadge: 'OVO PREMIER',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #623EC2 0%, #442591 55%, #2B1563 100%)',
      accentColor: '#DDD6FE',
      borderColor: 'rgba(221, 214, 254, 0.4)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'OVO E-WALLET',
    },
  ],

  dana: [
    {
      id: 'dana_classic',
      bankKey: 'dana',
      label: 'DANA Premium (Sky Blue)',
      shortBadge: 'DANA QRIS',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #199BFF 0%, #0E76D6 55%, #0753A3 100%)',
      accentColor: '#DBEAFE',
      borderColor: 'rgba(219, 234, 254, 0.42)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'dots',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'DANA DOMPET DIGITAL',
    },
  ],

  shopeepay: [
    {
      id: 'shopeepay_classic',
      bankKey: 'shopeepay',
      label: 'ShopeePay (Coral)',
      shortBadge: 'SHOPEEPAY',
      network: 'QRIS',
      bgGradient: 'linear-gradient(135deg, #F55B38 0%, #DC3C1C 55%, #AD260C 100%)',
      accentColor: '#FFEDD5',
      borderColor: 'rgba(255, 237, 213, 0.42)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'SHOPEEPAY QRIS',
    },
  ],

  spaylater: [
    {
      id: 'spaylater_card',
      bankKey: 'spaylater',
      label: 'SPayLater Limit',
      shortBadge: 'PAYLATER',
      network: 'PAYLATER',
      bgGradient: 'linear-gradient(135deg, #EE4D2D 0%, #C23015 55%, #8C1C08 100%)',
      accentColor: '#FED7AA',
      borderColor: 'rgba(254, 215, 170, 0.4)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'SPAYLATER LIMIT',
    },
  ],

  gopaylater: [
    {
      id: 'gopaylater_card',
      bankKey: 'gopaylater',
      label: 'GoPayLater Limit',
      shortBadge: 'PAYLATER',
      network: 'PAYLATER',
      bgGradient: 'linear-gradient(135deg, #008CAE 0%, #00617D 55%, #003F52 100%)',
      accentColor: '#BAE6FD',
      borderColor: 'rgba(186, 230, 253, 0.4)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'GOPAYLATER LIMIT',
    },
  ],

  kredivo: [
    {
      id: 'kredivo_card',
      bankKey: 'kredivo',
      label: 'Kredivo PayLater',
      shortBadge: 'KREDIVO',
      network: 'PAYLATER',
      bgGradient: 'linear-gradient(135deg, #F57B29 0%, #D9570B 55%, #A63C03 100%)',
      accentColor: '#FEF3C7',
      borderColor: 'rgba(254, 243, 199, 0.42)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'KREDIVO LIMIT',
    },
  ],

  akulaku: [
    {
      id: 'akulaku_card',
      bankKey: 'akulaku',
      label: 'Akulaku PayLater',
      shortBadge: 'AKULAKU',
      network: 'PAYLATER',
      bgGradient: 'linear-gradient(135deg, #E5342E 0%, #B81D18 55%, #820E0B 100%)',
      accentColor: '#FEE2E2',
      borderColor: 'rgba(254, 226, 226, 0.4)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'AKULAKU LIMIT',
    },
  ],

  indodana: [
    {
      id: 'indodana_card',
      bankKey: 'indodana',
      label: 'Indodana PayLater',
      shortBadge: 'INDODANA',
      network: 'PAYLATER',
      bgGradient: 'linear-gradient(135deg, #0095FF 0%, #006AD1 55%, #004794 100%)',
      accentColor: '#DBEAFE',
      borderColor: 'rgba(219, 234, 254, 0.42)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'INDODANA PAYLATER',
    },
  ],

  tunai: [
    {
      id: 'cash_emerald',
      bankKey: 'tunai',
      label: 'Dompet Tunai Hijau (CENDANA)',
      shortBadge: 'TUNAI',
      network: 'CASH',
      bgGradient: 'linear-gradient(135deg, #1E6E3B 0%, #144D28 55%, #0B3319 100%)',
      accentColor: '#E5C66D',
      borderColor: 'rgba(134, 239, 172, 0.36)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'waves',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'DANA TUNAI / CASH',
    },
    {
      id: 'cash_gold',
      bankKey: 'tunai',
      label: 'Dompet Tunai Emas',
      shortBadge: 'TUNAI GOLD',
      network: 'CASH',
      bgGradient: 'linear-gradient(135deg, #DFBC5B 0%, #BE9128 55%, #8E6710 100%)',
      accentColor: '#1E1505',
      borderColor: 'rgba(255, 240, 190, 0.62)',
      textTone: 'dark',
      chipStyle: 'none',
      pattern: 'diagonal',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'KAS TUNAI EMAS',
    },
    {
      id: 'cash_leather',
      bankKey: 'tunai',
      label: 'Dompet Kulit Klasik',
      shortBadge: 'DOMPET',
      network: 'CASH',
      bgGradient: 'linear-gradient(135deg, #82583B 0%, #5F3D26 55%, #3E2617 100%)',
      accentColor: '#F2D6B3',
      borderColor: 'rgba(242, 214, 179, 0.38)',
      textTone: 'light',
      chipStyle: 'none',
      pattern: 'clean',
      logoSurface: 'white-pill',
      cardCategoryLabel: 'DOMPET TUNAI',
    },
  ],
};

export const GENERIC_CARD_TIERS: BankCardTierOption[] = [
  {
    id: 'generic_blue',
    bankKey: 'generic',
    label: 'Classic Blue',
    shortBadge: 'CLASSIC',
    network: 'GPN',
    bgGradient: 'linear-gradient(135deg, #0E63A8 0%, #084275 55%, #04294A 100%)',
    accentColor: '#93C5FD',
    borderColor: 'rgba(147, 197, 253, 0.38)',
    textTone: 'light',
    chipStyle: 'silver',
    pattern: 'waves',
    logoSurface: 'white-pill',
    cardCategoryLabel: 'KARTU DEBIT',
  },
  {
    id: 'generic_gold',
    bankKey: 'generic',
    label: 'Gold Edition',
    shortBadge: 'GOLD',
    network: 'VISA',
    bgGradient: 'linear-gradient(135deg, #E8C76A 0%, #C6982D 52%, #946A13 100%)',
    accentColor: '#1D1505',
    borderColor: 'rgba(255, 241, 194, 0.65)',
    textTone: 'dark',
    chipStyle: 'gold',
    pattern: 'diagonal',
    logoSurface: 'white-pill',
    cardCategoryLabel: 'GOLD EDITION',
  },
  {
    id: 'generic_platinum',
    bankKey: 'generic',
    label: 'Platinum Silver',
    shortBadge: 'PLATINUM',
    network: 'MASTERCARD',
    bgGradient: 'linear-gradient(135deg, #525F73 0%, #313B4A 55%, #19202B 100%)',
    accentColor: '#E2E8F0',
    borderColor: 'rgba(226, 232, 240, 0.38)',
    textTone: 'light',
    chipStyle: 'silver',
    pattern: 'diagonal',
    logoSurface: 'white-pill',
    cardCategoryLabel: 'PLATINUM CARD',
  },
  {
    id: 'generic_black',
    bankKey: 'generic',
    label: 'Prioritas Black Card',
    shortBadge: 'PRIORITAS',
    network: 'MASTERCARD',
    bgGradient: 'linear-gradient(135deg, #21242B 0%, #101216 58%, #050608 100%)',
    accentColor: '#E4C16B',
    borderColor: 'rgba(228, 193, 107, 0.5)',
    textTone: 'light',
    chipStyle: 'obsidian-gold',
    pattern: 'prioritas',
    logoSurface: 'white-pill',
    cardCategoryLabel: 'PRIORITAS BLACK',
  },
  {
    id: 'generic_forest',
    bankKey: 'generic',
    label: 'Emerald Green',
    shortBadge: 'EMERALD',
    network: 'GPN',
    bgGradient: 'linear-gradient(135deg, #1E6E3B 0%, #144D28 55%, #0B3319 100%)',
    accentColor: '#A7F3D0',
    borderColor: 'rgba(167, 243, 208, 0.36)',
    textTone: 'light',
    chipStyle: 'gold',
    pattern: 'waves',
    logoSurface: 'white-pill',
    cardCategoryLabel: 'EMERALD ACCOUNT',
  },
];

const ALL_TIER_MAP: Map<string, BankCardTierOption> = new Map(
  [...Object.values(BANK_CARD_TIERS).flat(), ...GENERIC_CARD_TIERS].map((t) => [t.id, t])
);

/**
 * Sanitize a cardTier string to match Firestore rules (`^[a-z0-9_-]*$`, max 40 chars).
 */
export function sanitizeCardTier(tier?: string): string {
  if (!tier || typeof tier !== 'string') return '';
  return tier
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 40);
}

const CREDIT_CARD_REGEX = /(?:kartu kredit|\bcc\b|credit card|credit)/i;

/**
 * Resolve normalized bank key matching BANK_CARD_TIERS without pulling UI/image modules.
 */
export function resolveBankCardKey(bankType?: string, walletName?: string): string {
  const candidates = [bankType, walletName]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().toLowerCase());

  if (candidates.length === 0) return 'generic';

  const has = (fn: (c: string) => boolean) => candidates.some(fn);

  // Paylater services first
  if (has((c) => c.includes('spaylater') || c.includes('shopee paylater') || c.includes('spay later'))) {
    return 'spaylater';
  }
  if (has((c) => c.includes('gopaylater') || c.includes('go paylater') || c.includes('gopay later'))) {
    return 'gopaylater';
  }
  if (has((c) => c.includes('kredivo'))) return 'kredivo';
  if (has((c) => c.includes('akulaku'))) return 'akulaku';
  if (has((c) => c.includes('indodana'))) return 'indodana';

  // Credit cards (CC BCA / Mandiri / BRI / BNI / CIMB)
  if (has((c) => CREDIT_CARD_REGEX.test(c))) {
    if (has((c) => c.includes('bca'))) return 'kartu-kredit-bca';
    if (has((c) => c.includes('mandiri'))) return 'kartu-kredit-mandiri';
    if (has((c) => c.includes('bri'))) return 'kartu-kredit-bri';
    if (has((c) => c.includes('bni'))) return 'kartu-kredit-bni';
    if (has((c) => c.includes('cimb'))) return 'kartu-kredit-cimb';
  }

  // Cash / Dana Tunai
  if (has((c) => c.includes('tunai') || /\bcash\b/.test(c))) return 'tunai';

  // Specific digital banks & aliases before broad substrings
  if (has((c) => c.includes('blu by bca') || c.includes('bca digital') || /\bblu\b/.test(c))) {
    return 'blu';
  }
  if (has((c) => c.includes('neo commerce') || c.includes('neobank') || /\bbnc\b/.test(c))) {
    return 'neobank';
  }
  if (has((c) => c.includes('shopeepay') || /\bspay\b/.test(c))) return 'shopeepay';
  if (has((c) => c.includes('gopay'))) return 'gopay';
  if (has((c) => /\bovo\b/.test(c) || c.includes('ovo '))) return 'ovo';
  if (has((c) => c === 'dana' || /\bdana\b/.test(c))) return 'dana';

  // Banks
  if (has((c) => c.includes('bca'))) return 'bca';
  if (has((c) => c.includes('mandiri'))) return 'mandiri';
  if (has((c) => c.includes('bri'))) return 'bri';
  if (has((c) => c.includes('bni'))) return 'bni';
  if (has((c) => c.includes('bsi') || c.includes('syariah indonesia'))) return 'bsi';
  if (has((c) => c.includes('cimb'))) return 'cimb';
  if (has((c) => c.includes('jago'))) return 'jago';
  if (has((c) => c.includes('seabank'))) return 'seabank';
  if (has((c) => c.includes('jenius') || c.includes('btpn'))) return 'jenius';
  if (has((c) => c.includes('maybank'))) return 'maybank';
  if (has((c) => c.includes('permata'))) return 'permata';
  if (has((c) => c.includes('danamon'))) return 'danamon';
  if (has((c) => /\bbtn\b/.test(c))) return 'btn';
  if (has((c) => c.includes('ocbc'))) return 'ocbc';
  if (has((c) => c.includes('mega'))) return 'mega';
  if (has((c) => c.includes('panin'))) return 'panin';
  if (has((c) => c.includes('muamalat'))) return 'muamalat';
  if (has((c) => c.includes('allo'))) return 'allo';

  return 'generic';
}

/**
 * Get all selectable authentic card tier designs for a given bankType / walletName.
 */
export function getCardTiersForBank(bankType?: string, walletName?: string): BankCardTierOption[] {
  const key = resolveBankCardKey(bankType, walletName);
  return BANK_CARD_TIERS[key] ?? GENERIC_CARD_TIERS;
}

/**
 * Infer a tier from wallet name keywords (e.g. "BCA Prioritas", "Mandiri Gold", "BNI Emerald")
 * when no explicit cardTier is saved yet.
 */
function inferTierFromText(
  tiers: BankCardTierOption[],
  walletName?: string,
  bankType?: string
): BankCardTierOption | undefined {
  const combined = `${walletName ?? ''} ${bankType ?? ''}`.toLowerCase();
  if (!combined.trim()) return undefined;

  const keywordMatchers: Array<{ regex: RegExp; matchTier: (t: BankCardTierOption) => boolean }> = [
    {
      regex: /\bsolitaire\b/,
      matchTier: (t) => t.id.includes('solitaire') || t.id.includes('prioritas'),
    },
    {
      regex: /\b(prioritas|priority|black\s*card|blackcard|black|private|world\s*elite|infinite|emerald|preferred|premier|privilege|megafirst)\b/,
      matchTier: (t) =>
        t.id.includes('prioritas') ||
        t.id.includes('priority') ||
        t.id.includes('black') ||
        t.id.includes('emerald') ||
        t.id.includes('preferred') ||
        t.id.includes('premier') ||
        t.id.includes('privilege') ||
        t.id.includes('infinite') ||
        t.id.includes('first'),
    },
    {
      regex: /\bplatinum\b/,
      matchTier: (t) => t.id.includes('platinum'),
    },
    {
      regex: /\bgold\b/,
      matchTier: (t) => t.id.includes('gold'),
    },
    {
      regex: /\bxpresi\b/,
      matchTier: (t) => t.id.includes('xpresi'),
    },
    {
      regex: /\bsimpedes\b/,
      matchTier: (t) => t.id.includes('simpedes'),
    },
    {
      regex: /\bsyariah\b/,
      matchTier: (t) => t.id.includes('syariah'),
    },
    {
      regex: /\bkrisflyer\b/,
      matchTier: (t) => t.id.includes('krisflyer'),
    },
  ];

  for (const matcher of keywordMatchers) {
    if (matcher.regex.test(combined)) {
      const found = tiers.find(matcher.matchTier);
      if (found) return found;
    }
  }
  return undefined;
}

/**
 * Fallback generic tier based on WalletColorTheme when bank is custom/unlisted.
 */
function fallbackByColorTheme(colorTheme?: WalletColorTheme): BankCardTierOption {
  switch (colorTheme) {
    case 'gold':
      return GENERIC_CARD_TIERS[1]; // Gold
    case 'slate':
      return GENERIC_CARD_TIERS[3]; // Black / Prioritas
    case 'forest':
      return GENERIC_CARD_TIERS[4]; // Emerald
    case 'tan':
    case 'terracotta':
      return GENERIC_CARD_TIERS[2]; // Platinum
    case 'teal':
    default:
      return GENERIC_CARD_TIERS[0]; // Classic Blue
  }
}

/**
 * Resolve the authentic visual card design for any Wallet.
 */
export function resolveWalletCardDesign(
  wallet: Pick<Wallet, 'bankType' | 'name' | 'colorTheme' | 'cardTier'>
): BankCardTierOption {
  const cleanTierId = sanitizeCardTier(wallet.cardTier);
  if (cleanTierId && ALL_TIER_MAP.has(cleanTierId)) {
    return ALL_TIER_MAP.get(cleanTierId)!;
  }

  const bankKey = resolveBankCardKey(wallet.bankType, wallet.name);
  const bankTiers = BANK_CARD_TIERS[bankKey];
  if (bankTiers && bankTiers.length > 0) {
    const inferred = inferTierFromText(bankTiers, wallet.name, wallet.bankType);
    if (inferred) return inferred;
    return bankTiers[0];
  }

  const inferredGeneric = inferTierFromText(GENERIC_CARD_TIERS, wallet.name, wallet.bankType);
  if (inferredGeneric) return inferredGeneric;

  return fallbackByColorTheme(wallet.colorTheme);
}

export function getCardTierById(tierId?: string): BankCardTierOption | undefined {
  const clean = sanitizeCardTier(tierId);
  return clean ? ALL_TIER_MAP.get(clean) : undefined;
}
