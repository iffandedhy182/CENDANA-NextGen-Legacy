import React, { useId } from 'react';
import { CreditCard, Wallet as WalletIcon } from 'lucide-react';
import { ALL_BANK_CATALOG, type BankCatalogItem } from '../data/seedData';

interface BankLogoBadgeProps {
  bankType?: string;
  walletName?: string;
  bankItem?: BankCatalogItem;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const CREDIT_CARD_REGEX = /(?:kartu kredit|\bcc\b|credit card|credit)/i;

export function resolveBankCatalogItem(
  bankType?: string,
  walletName?: string
): BankCatalogItem | undefined {
  const candidates = [bankType, walletName]
    .filter((v): v is string => Boolean(v && v.trim()))
    .map((v) => v.trim().toLowerCase());

  if (candidates.length === 0) return undefined;

  for (const cand of candidates) {
    const exact = ALL_BANK_CATALOG.find(
      (b) => b.id === cand || b.name.toLowerCase() === cand
    );
    if (exact) return exact;
  }

  if (candidates.some((c) => c.includes('spaylater') || c.includes('shopee paylater') || c.includes('spay later'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'spaylater');
  }
  if (candidates.some((c) => c.includes('gopaylater') || c.includes('go paylater') || c.includes('gopay later'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'gopaylater');
  }
  if (candidates.some((c) => c.includes('kredivo'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'kredivo');
  }
  if (candidates.some((c) => c.includes('akulaku'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'akulaku');
  }
  if (candidates.some((c) => c.includes('indodana'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'indodana');
  }

  const isCreditCandidate = candidates.some((c) => CREDIT_CARD_REGEX.test(c));
  if (isCreditCandidate) {
    const presetCcBanks = [
      { key: 'bca', id: 'kartu-kredit-bca' },
      { key: 'mandiri', id: 'kartu-kredit-mandiri' },
      { key: 'bri', id: 'kartu-kredit-bri' },
      { key: 'bni', id: 'kartu-kredit-bni' },
      { key: 'cimb', id: 'kartu-kredit-cimb' },
    ];
    for (const preset of presetCcBanks) {
      if (candidates.some((c) => c.includes(preset.key))) {
        return ALL_BANK_CATALOG.find((b) => b.id === preset.id);
      }
    }

    const matchedBankForCc = ALL_BANK_CATALOG.find(
      (b) =>
        b.category === 'bank' &&
        candidates.some(
          (c) =>
            c.includes(b.name.toLowerCase()) ||
            c.includes(b.shortLabel.toLowerCase()) ||
            c.includes(b.id)
        )
    );
    if (matchedBankForCc) {
      return {
        ...matchedBankForCc,
        id: `kartu-kredit-${matchedBankForCc.id}`,
        name: `Kartu Kredit ${matchedBankForCc.name}`,
        shortLabel: `CC ${matchedBankForCc.shortLabel}`,
        category: 'credit_paylater',
      };
    }

    return {
      id: 'kartu-kredit-lainnya',
      name: 'Kartu Kredit / Paylater',
      shortLabel: 'CC',
      bgColor: '#243B53',
      textColor: '#FFFFFF',
      colorTheme: 'slate',
      category: 'credit_paylater',
    };
  }

  if (candidates.some((c) => c.includes('tunai') || c.includes('cash'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'tunai');
  }

  if (candidates.some((c) => c.includes('blu by bca') || c.includes('bca digital') || /\bblu\b/.test(c))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'blu');
  }
  if (candidates.some((c) => c.includes('neo commerce') || c.includes('neobank') || /\bbnc\b/.test(c))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'neobank');
  }
  if (candidates.some((c) => c.includes('cimb'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'cimb');
  }
  if (candidates.some((c) => c.includes('permata'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'permata');
  }
  if (candidates.some((c) => c.includes('danamon'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'danamon');
  }
  if (candidates.some((c) => /\bbtn\b/.test(c))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'btn');
  }
  if (candidates.some((c) => c.includes('ocbc'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'ocbc');
  }
  if (candidates.some((c) => c.includes('jenius') || c.includes('btpn'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'jenius');
  }
  if (candidates.some((c) => c.includes('maybank'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'maybank');
  }
  if (candidates.some((c) => c.includes('mega'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'mega');
  }
  if (candidates.some((c) => c.includes('panin'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'panin');
  }
  if (candidates.some((c) => c.includes('muamalat'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'muamalat');
  }
  if (candidates.some((c) => c.includes('allo'))) {
    return ALL_BANK_CATALOG.find((b) => b.id === 'allo');
  }

  for (const cand of candidates) {
    const partial = ALL_BANK_CATALOG.find(
      (b) =>
        b.id !== 'tunai' &&
        b.category !== 'credit_paylater' &&
        (cand.includes(b.name.toLowerCase()) ||
          cand.includes(b.shortLabel.toLowerCase()) ||
          cand.includes(b.id))
    );
    if (partial) return partial;
  }

  return undefined;
}

const SIZE_CLASSES: Record<'xs' | 'sm' | 'md' | 'lg', { box: string; pad: string; icon: string; cashIcon: string; text: string }> = {
  xs: { box: 'w-6 h-6 rounded-lg', pad: 'p-0.5', icon: 'w-3.5 h-3.5', cashIcon: 'w-4 h-4', text: 'text-[6px]' },
  sm: { box: 'w-10 h-10 rounded-xl', pad: 'p-1', icon: 'w-4 h-4', cashIcon: 'w-7 h-7', text: 'text-[7px]' },
  md: { box: 'w-12 h-11 rounded-2xl', pad: 'p-1.5', icon: 'w-4 h-4', cashIcon: 'w-8 h-8', text: 'text-[8px]' },
  lg: { box: 'w-14 h-12 rounded-2xl', pad: 'p-1.5', icon: 'w-5 h-5', cashIcon: 'w-9 h-9', text: 'text-[9px]' },
};

export const BankLogoBadge: React.FC<BankLogoBadgeProps> = ({
  bankType,
  walletName,
  bankItem,
  size = 'md',
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const matched = bankItem ?? resolveBankCatalogItem(bankType, walletName);
  const dims = SIZE_CLASSES[size];

  if (matched?.logoUrl) {
    const isCreditCardBank =
      matched.category === 'credit_paylater' && matched.id.startsWith('kartu-kredit-');
    return (
      <span
        className={`relative ${dims.box} ${dims.pad} bg-white border border-[#E4DFD3] dark:border-[#343832] flex items-center justify-center shrink-0 overflow-hidden shadow-2xs ${className}`}
      >
        <img
          src={matched.logoUrl}
          alt={`Logo ${matched.name}`}
          className="w-full h-full object-contain select-none pointer-events-none"
          draggable={false}
          loading="lazy"
        />
        {isCreditCardBank && size !== 'xs' && (
          <span
            aria-hidden="true"
            className="absolute bottom-0.5 right-0.5 px-1 py-[1px] rounded-[4px] bg-[#1F1D18]/85 text-white text-[6.5px] font-black leading-none tracking-wider shadow-2xs"
          >
            CC
          </span>
        )}
      </span>
    );
  }

  if (matched?.id === 'tunai') {
    return (
      <span
        className={`${dims.box} bg-gradient-to-br from-[#FCF7E8] via-[#F7EBCA] to-[#ECD596] border border-[#DFC072]/70 flex items-center justify-center shrink-0 overflow-hidden shadow-2xs ${className}`}
      >
        <svg
          viewBox="0 0 40 40"
          className={dims.cashIcon}
          fill="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`cashNote-${uid}`} x1="6" y1="11" x2="33" y2="29" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2F6B43" />
              <stop offset="100%" stopColor="#1D442B" />
            </linearGradient>
            <linearGradient id={`cashCoin-${uid}`} x1="22" y1="20" x2="36" y2="34" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5D376" />
              <stop offset="100%" stopColor="#C18D1B" />
            </linearGradient>
          </defs>
          {/* Back banknote sheet */}
          <rect
            x="6"
            y="8"
            width="24"
            height="15"
            rx="3.5"
            transform="rotate(-8 6 8)"
            fill="#568C67"
            fillOpacity="0.45"
          />
          {/* Front crisp emerald banknote */}
          <rect
            x="6"
            y="12"
            width="25"
            height="16.5"
            rx="4"
            fill={`url(#cashNote-${uid})`}
          />
          <rect
            x="8.5"
            y="14.5"
            width="20"
            height="11.5"
            rx="2.2"
            stroke="#9FD2AD"
            strokeOpacity="0.45"
            strokeWidth="1.2"
          />
          {/* Center diamond/ornament */}
          <circle cx="18.5" cy="20.25" r="3.4" fill="#F2D27A" fillOpacity="0.24" />
          <circle cx="18.5" cy="20.25" r="1.5" fill="#F7E3A3" />
          {/* Gleaming Gold Rp Coin badge */}
          <circle
            cx="28.5"
            cy="26.5"
            r="7.5"
            fill={`url(#cashCoin-${uid})`}
            stroke="#FFF7DE"
            strokeWidth="1.5"
          />
          <text
            x="28.5"
            y="29.3"
            textAnchor="middle"
            fontFamily="'Plus Jakarta Sans', Arial, sans-serif"
            fontSize="7.4"
            fontWeight="900"
            fill="#4F3505"
          >
            Rp
          </text>
        </svg>
      </span>
    );
  }

  if (matched?.category === 'credit_paylater') {
    if (size === 'xs') {
      return (
        <span
          style={{ backgroundColor: matched.bgColor }}
          className={`${dims.box} text-white flex items-center justify-center shrink-0 overflow-hidden shadow-2xs ${className}`}
        >
          <CreditCard className="w-3.5 h-3.5 shrink-0" />
        </span>
      );
    }
    return (
      <span
        style={{ backgroundColor: matched.bgColor }}
        className={`${dims.box} ${dims.pad} text-white flex flex-col items-center justify-center shrink-0 overflow-hidden shadow-2xs ${className}`}
      >
        <CreditCard className={`${dims.icon} shrink-0`} />
        <span className={`${dims.text} font-black uppercase tracking-tight truncate max-w-full leading-none mt-0.5`}>
          {matched.shortLabel}
        </span>
      </span>
    );
  }

  return (
    <span
      className={`${dims.box} bg-[#102A43] text-white flex items-center justify-center shrink-0 shadow-2xs ${className}`}
    >
      <WalletIcon className={dims.icon} />
    </span>
  );
};
