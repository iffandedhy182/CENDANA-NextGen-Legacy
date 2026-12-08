import React from 'react';
import { APP_INFO } from '../config/appInfo';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

interface KasBonLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  isFounder?: boolean;
  isConcierge?: boolean;
  emblemUrl?: string;
}

export const KasBonLogo: React.FC<KasBonLogoProps> = ({
  size = 'md',
  className = '',
  isFounder = false,
  isConcierge = false,
  emblemUrl,
}) => {
  const vf = useFounderVisualFoundation(Boolean(isFounder || isConcierge));
  const activeEmblem =
    emblemUrl ||
    (isConcierge
      ? vf?.conciergeEmblemSymbolUrl || vf?.emblemSymbolUrl || null
      : isFounder
        ? vf?.emblemSymbolUrl || null
        : null);

  const boxClass =
    size === 'sm'
      ? 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl'
      : size === 'lg'
        ? 'w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl sm:rounded-3xl'
        : 'w-11 h-11 sm:w-12 sm:h-12 rounded-2xl';

  const isEmblemActive = Boolean((isFounder || isConcierge) && activeEmblem);

  const logoSrc = isEmblemActive
    ? activeEmblem!
    : APP_INFO.logoPath;

  const bgBorderClass =
    isFounder && isEmblemActive
      ? 'bg-[#0A1624] border border-[#C8AD7F]/70 shadow-xs'
      : isConcierge && isEmblemActive
        ? 'bg-[#0B1520] border border-[#A0AEC0]/70 shadow-xs'
        : 'bg-white border border-[#EAE6DC] dark:border-[#343832] shadow-xs';

  return (
    <div
      className={`${boxClass} ${bgBorderClass} flex items-center justify-center shrink-0 overflow-hidden select-none ${className}`}
    >
      <img
        src={logoSrc}
        alt={isFounder ? 'Logo CENDANA THE FOUNDER' : isConcierge ? 'Logo CENDANA THE CONCIERGE' : 'Logo CENDANA'}
        draggable={false}
        className={
          isEmblemActive
            ? 'w-[82%] h-[82%] object-contain pointer-events-none'
            : 'w-[122%] h-[122%] max-w-none object-contain pointer-events-none'
        }
      />
    </div>
  );
};
