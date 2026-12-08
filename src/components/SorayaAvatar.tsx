import React, { useState } from 'react';
import sorayaBundledFallbackImg from '../assets/images/avatar_soraya_ai_elegant_2d_1796222007511.jpg';

export const SORAYA_MASCOT_IMAGE_URL =
  '/assets/aistudio/Soraya_Showcases_KasBon_Finance_App_fb872e4d.webp';

const SORAYA_PNG_FALLBACK_URL =
  '/assets/aistudio/2._Soraya_Showcases_KasBon_Finance_App-removebg-preview_3968da40.png';

const SORAYA_OFFICIAL_SOURCES = [
  SORAYA_MASCOT_IMAGE_URL,
  SORAYA_PNG_FALLBACK_URL,
  sorayaBundledFallbackImg,
];

// Preload official Soraya mascot asset in browser memory cache so bottom navigation switches never flicker or fail
if (typeof window !== 'undefined' && typeof Image !== 'undefined') {
  try {
    const preloadPrimary = new Image();
    preloadPrimary.src = SORAYA_MASCOT_IMAGE_URL;
  } catch {
    // ignore preload errors in restricted environments
  }
}

interface SorayaAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  variant?: 'portrait' | 'mascot';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SorayaAvatarProps['size']>, string> = {
  xs: 'w-5 h-5',
  sm: 'w-8 h-8',
  md: 'w-9 h-9',
  lg: 'w-12 h-12',
};

/**
 * Official Soraya AI mascot avatar for CENDANA, rendered from the official anime mascot artwork.
 * - `portrait` zooms smoothly onto Soraya's face & blazer collar for crisp clarity in icons/chat avatars.
 * - `mascot` shows the full mascot illustration poster for showcase cards.
 */
export const SorayaAvatar: React.FC<SorayaAvatarProps> = ({
  size = 'md',
  variant = 'portrait',
  className = '',
}) => {
  const [sourceIndex, setSourceIndex] = useState<number>(0);
  const currentSrc =
    SORAYA_OFFICIAL_SOURCES[Math.min(sourceIndex, SORAYA_OFFICIAL_SOURCES.length - 1)];

  const handleImageError = () => {
    setSourceIndex((prev) =>
      prev < SORAYA_OFFICIAL_SOURCES.length - 1 ? prev + 1 : prev
    );
  };

  if (variant === 'mascot') {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-2xl overflow-hidden shrink-0 bg-[#1B3A26] border border-[#E6C76B]/55 ${className}`}
      >
        <img
          src={currentSrc}
          alt="Maskot Soraya AI Financial Assistant"
          loading="eager"
          decoding="async"
          onError={handleImageError}
          className="w-full h-full object-cover object-top select-none"
          draggable={false}
        />
      </span>
    );
  }

  const isBundledPortraitFallback = currentSrc === sorayaBundledFallbackImg;

  return (
    <span
      className={`inline-flex items-center justify-center relative rounded-full overflow-hidden shrink-0 bg-[#1B3A26] ring-1 ring-[#E6C76B]/70 ${SIZE_CLASSES[size]} ${className}`}
      aria-hidden="true"
    >
      <img
        src={currentSrc}
        alt="Soraya AI Advisor"
        loading="eager"
        decoding="async"
        onError={handleImageError}
        className={
          isBundledPortraitFallback
            ? 'w-full h-full object-cover object-center select-none'
            : 'w-full h-full object-cover object-[48%_18%] scale-[2.15] origin-[48%_20%] select-none'
        }
        draggable={false}
      />
    </span>
  );
};
