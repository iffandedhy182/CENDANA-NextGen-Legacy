import React from 'react';
import type { BankCardTierOption, CardChipStyle, CardNetworkBrand, CardPatternStyle } from '../utils/walletCardDesigns';
import { BankLogoBadge } from './BankLogoBadge';

/**
 * Small crisp BCA 3-petal floral emblem SVG used on BCA Prioritas, Solitaire, and Black Titanium cards.
 */
const BcaFlowerGlyph: React.FC<{ className?: string; color?: string }> = ({
  className = 'w-3.5 h-3.5',
  color = 'currentColor',
}) => (
  <svg viewBox="0 0 24 24" className={className} fill={color} aria-hidden="true">
    <path d="M12 2.5C9.8 2.5 8.5 4.4 8.9 7.1C9.2 9.2 10.6 11.1 12 12.2C13.4 11.1 14.8 9.2 15.1 7.1C15.5 4.4 14.2 2.5 12 2.5Z" />
    <path d="M4.2 9.4C2.9 10.9 3.3 13.4 5.4 14.8C7.1 16 9.5 16.3 11.4 15.8C10.9 14.1 9.6 12.1 7.8 10.7C6.4 9.6 5.1 8.4 4.2 9.4Z" />
    <path d="M19.8 9.4C18.9 8.4 17.6 9.6 16.2 10.7C14.4 12.1 13.1 14.1 12.6 15.8C14.5 16.3 16.9 16 18.6 14.8C20.7 13.4 21.1 10.9 19.8 9.4Z" />
    <path d="M7.6 18.5C9.1 17.4 10.7 16.9 12 16.9C13.3 16.9 14.9 17.4 16.4 18.5C15.4 20.1 13.8 21 12 21C10.2 21 8.6 20.1 7.6 18.5Z" />
  </svg>
);

/**
 * Generates deterministic concentric starburst dots for Mandiri Prioritas World Debit artwork.
 */
const MANDIRI_DOT_RINGS = (() => {
  const dots: Array<{ cx: number; cy: number; r: number; opacity: number }> = [];
  const centerX = 192;
  const centerY = 104;
  const ringConfigs = [
    { radius: 14, count: 14, dotR: 1.55, opacity: 0.78 },
    { radius: 24, count: 22, dotR: 1.45, opacity: 0.72 },
    { radius: 35, count: 28, dotR: 1.35, opacity: 0.65 },
    { radius: 47, count: 34, dotR: 1.25, opacity: 0.56 },
    { radius: 60, count: 40, dotR: 1.15, opacity: 0.46 },
    { radius: 74, count: 46, dotR: 1.05, opacity: 0.36 },
    { radius: 89, count: 52, dotR: 0.95, opacity: 0.25 },
    { radius: 105, count: 58, dotR: 0.85, opacity: 0.16 },
  ];
  for (let rIdx = 0; rIdx < ringConfigs.length; rIdx++) {
    const cfg = ringConfigs[rIdx];
    const phase = (rIdx % 2) * (Math.PI / cfg.count);
    for (let i = 0; i < cfg.count; i++) {
      const angle = (i / cfg.count) * Math.PI * 2 + phase;
      dots.push({
        cx: Math.round((centerX + Math.cos(angle) * cfg.radius) * 10) / 10,
        cy: Math.round((centerY + Math.sin(angle) * cfg.radius) * 10) / 10,
        r: cfg.dotR,
        opacity: cfg.opacity,
      });
    }
  }
  return dots;
})();

/**
 * Authentic card face background artwork matching official Indonesian bank card designs:
 * - BCA Prioritas: Matte charcoal bezel + giant calligraphic cursive 'P'
 * - Mandiri Prioritas: Jet black + concentric radial halftone starburst mandala
 * - BCA Black Titanium: Glossy jet black + 3D metallic silver 3-petal BCA flower sculpture
 * - BCA Solitaire: Royal sapphire blue + holographic silver outer frame + micro-petal lattice
 * - BRI Prioritas: Charcoal black + iridescent golden-bronze & royal-blue Peacock artwork
 * - BNI Emerald: Deep emerald green + diagonal sweeping golden Batik Parang band
 * - BSI Prioritas: Jet black + signature gold diagonal top-left corner triangle + curved carbon dots
 * - Tahapan Xpresi BCA: Matte charcoal + electric blue graffiti swirls & neon pink upward arrow
 */
export const CardPatternOverlay: React.FC<{
  pattern: CardPatternStyle;
  accentColor: string;
  textTone: 'light' | 'dark';
  bankKey?: string;
  tierId?: string;
  compact?: boolean;
}> = ({ pattern, accentColor, textTone, bankKey, tierId = '', compact = false }) => {
  const isDarkText = textTone === 'dark';

  // 1. BCA PRIORITAS (Platinum Debit charcoal matte + metallic frame + calligraphic cursive 'P')
  if (tierId === 'bca_prioritas') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 22% 24%, rgba(255,255,255,0.08) 0%, transparent 55%), linear-gradient(155deg, rgba(255,255,255,0.06) 0%, transparent 45%, rgba(0,0,0,0.28) 100%)',
          }}
        />
        {/* Metallic charcoal outer bezel frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[3px] rounded-[15px] border border-white/18"
        />
        {!compact && (
          <svg
            aria-hidden="true"
            viewBox="0 0 380 220"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 w-full h-full select-none"
          >
            {/* Large sweeping satin silver calligraphic cursive 'P' */}
            <path
              d="M42 152 C 18 115, 38 52, 118 38 C 198 24, 258 58, 254 106 C 250 148, 200 174, 134 176 C 84 178, 52 162, 56 142 C 60 126, 86 122, 102 134"
              fill="none"
              stroke="rgba(255,255,255,0.16)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M208 42 C 180 94, 152 152, 128 214"
              fill="none"
              stroke="rgba(255,255,255,0.19)"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M158 104 C 168 88, 186 78, 202 82"
              fill="none"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          </svg>
        )}
      </>
    );
  }

  // 2. BCA BLACK TITANIUM (Glossy jet black + 3D metallic sculpted silver 3-petal BCA flower)
  if (tierId === 'bca_black_titanium' || tierId === 'cc_bca_black' || tierId === 'cc_bca_black_mc') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 65% 42%, rgba(255,255,255,0.08) 0%, transparent 56%), linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 40%, rgba(0,0,0,0.45) 100%)',
          }}
        />
        {!compact && (
          <svg
            aria-hidden="true"
            viewBox="0 0 380 220"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 w-full h-full select-none"
          >
            <defs>
              <linearGradient id="bcaTitaniumPetalMain" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
                <stop offset="48%" stopColor="#CBD5E1" stopOpacity="0.86" />
                <stop offset="100%" stopColor="#475569" stopOpacity="0.72" />
              </linearGradient>
              <linearGradient id="bcaTitaniumPetalSide" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.85" />
                <stop offset="55%" stopColor="#94A3B8" stopOpacity="0.78" />
                <stop offset="100%" stopColor="#334155" stopOpacity="0.65" />
              </linearGradient>
            </defs>
            {/* 3D sculpted 3-petal metallic silver BCA flower positioned center-right */}
            <g transform="translate(178, 36) scale(0.95)" opacity="0.88">
              {/* Top-center tall petal */}
              <path
                d="M72 98 C 46 66, 36 30, 56 12 C 74 -2, 102 10, 106 38 C 109 62, 92 84, 72 98 Z"
                fill="url(#bcaTitaniumPetalMain)"
              />
              {/* Right arching petal */}
              <path
                d="M76 102 C 98 70, 128 50, 152 60 C 172 68, 174 96, 152 112 C 130 128, 98 118, 76 102 Z"
                fill="url(#bcaTitaniumPetalSide)"
              />
              {/* Far right lower leaf accent */}
              <path
                d="M90 112 C 118 102, 150 98, 168 110 C 178 117, 172 132, 154 134 C 132 136, 108 124, 90 112 Z"
                fill="url(#bcaTitaniumPetalSide)"
                opacity="0.72"
              />
              {/* Left curved petal */}
              <path
                d="M68 102 C 36 88, 6 92, 0 110 C -6 128, 14 146, 40 144 C 58 142, 68 124, 68 102 Z"
                fill="url(#bcaTitaniumPetalSide)"
              />
              {/* Lower sculpted stem curl */}
              <path
                d="M52 138 C 68 124, 86 120, 100 130 C 90 144, 68 150, 52 138 Z"
                fill="#E2E8F0"
                opacity="0.78"
              />
            </g>
          </svg>
        )}
      </>
    );
  }

  // 3. BCA SOLITAIRE (Royal sapphire blue + iridescent silver-pearl outer border + micro-petal lattice)
  if (tierId === 'bca_solitaire') {
    return (
      <>
        {/* Micro-petal diamond monogram lattice */}
        <svg
          aria-hidden="true"
          viewBox="0 0 380 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-25 select-none"
        >
          <defs>
            <pattern id="bcaSolitaireLattice" width="18" height="18" patternUnits="userSpaceOnUse">
              <path d="M9 2 L12 9 L9 16 L6 9 Z" fill="#93C5FD" fillOpacity="0.48" />
              <circle cx="9" cy="9" r="1.4" fill="#FFFFFF" fillOpacity="0.55" />
            </pattern>
          </defs>
          <rect width="380" height="220" fill="url(#bcaSolitaireLattice)" />
        </svg>
        {/* Subtle royal sapphire radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 45%, rgba(147,197,253,0.22) 0%, transparent 62%), linear-gradient(125deg, rgba(255,255,255,0.16) 0%, transparent 45%, rgba(6,16,46,0.32) 100%)',
          }}
        />
        {/* Iconic holographic pearlescent silver-white outer border frame */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-[inherit] ${
            compact ? 'border-[2.5px]' : 'border-[4px]'
          }`}
          style={{
            borderColor: '#E8EEF5',
            boxShadow:
              'inset 0 0 0 1px rgba(148,184,235,0.65), inset 0 1px 6px rgba(255,255,255,0.55)',
          }}
        />
      </>
    );
  }

  // 4. MANDIRI PRIORITAS (Jet black + concentric radial halftone starburst mandala)
  if (tierId === 'mandiri_prioritas' || tierId === 'cc_mandiri_prioritas') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.09) 0%, rgba(18,22,30,0.1) 36%, transparent 72%)',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 380 220"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full select-none"
        >
          {MANDIRI_DOT_RINGS.map((dot, index) => (
            <circle
              key={index}
              cx={dot.cx}
              cy={dot.cy}
              r={dot.r}
              fill="#E2E8F0"
              fillOpacity={compact ? dot.opacity * 0.48 : dot.opacity * 0.62}
            />
          ))}
        </svg>
      </>
    );
  }

  // 5. BRI PRIORITAS (Charcoal black + golden-bronze & electric-blue Peacock illustration)
  if (tierId === 'bri_prioritas' || tierId === 'cc_bri_infinite') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 72% 48%, rgba(217,168,66,0.28) 0%, rgba(30,64,175,0.14) 38%, transparent 72%)',
          }}
        />
        {!compact ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 380 220"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 w-full h-full select-none"
          >
            <defs>
              <radialGradient id="peacockGlow" cx="68%" cy="46%" r="52%">
                <stop offset="0%" stopColor="#F5D06A" stopOpacity="0.45" />
                <stop offset="55%" stopColor="#B88428" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="peacockNeck" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38BDF8" />
                <stop offset="35%" stopColor="#1D4ED8" />
                <stop offset="100%" stopColor="#0F172A" />
              </linearGradient>
            </defs>
            <rect width="380" height="220" fill="url(#peacockGlow)" />
            {/* Radiating golden-bronze peacock tail plumes */}
            <g stroke="#E5BE5C" strokeLinecap="round" opacity="0.58">
              <path d="M268 185 Q 230 110 154 24" fill="none" strokeWidth="1.6" />
              <path d="M268 185 Q 242 104 188 12" fill="none" strokeWidth="1.8" />
              <path d="M268 185 Q 254 96 226 6" fill="none" strokeWidth="2" />
              <path d="M268 185 Q 268 92 266 4" fill="none" strokeWidth="2" />
              <path d="M268 185 Q 282 96 306 10" fill="none" strokeWidth="1.8" />
              <path d="M268 185 Q 298 106 344 26" fill="none" strokeWidth="1.7" />
              <path d="M268 185 Q 312 122 368 58" fill="none" strokeWidth="1.5" />
              <path d="M268 185 Q 212 126 122 62" fill="none" strokeWidth="1.4" />
              <path d="M268 185 Q 198 144 106 110" fill="none" strokeWidth="1.2" />
            </g>
            {/* Iridescent peacock feather eye-spots */}
            {[
              { x: 186, y: 42 },
              { x: 222, y: 28 },
              { x: 298, y: 34 },
              { x: 332, y: 58 },
              { x: 158, y: 76 },
              { x: 318, y: 98 },
              { x: 204, y: 84 },
            ].map((eye, idx) => (
              <g key={idx} transform={`translate(${eye.x}, ${eye.y})`} opacity="0.72">
                <ellipse rx="10" ry="6.5" fill="#B78328" fillOpacity="0.65" />
                <ellipse rx="6.5" ry="4" fill="#10B981" fillOpacity="0.75" />
                <ellipse rx="3.2" ry="2.2" fill="#1E3A8A" />
              </g>
            ))}
            {/* Regal royal-blue peacock neck, head, beak & crest */}
            <path
              d="M242 220 C 238 175, 250 132, 260 98 C 266 76, 266 64, 254 58 C 242 54, 236 66, 240 76 C 244 86, 256 84, 258 98 C 262 122, 282 152, 286 220 Z"
              fill="url(#peacockNeck)"
              opacity="0.9"
            />
            {/* Golden-white face accent & beak */}
            <circle cx="249" cy="65" r="2.2" fill="#FEF08A" />
            <path d="M239 67 L 231 70 L 239 73 Z" fill="#FDE68A" />
            {/* Peacock feather crown crest */}
            <g stroke="#93C5FD" strokeWidth="1.2" fill="#60A5FA">
              <line x1="254" y1="56" x2="257" y2="44" />
              <circle cx="257" cy="43" r="1.8" />
              <line x1="258" y1="58" x2="265" y2="47" />
              <circle cx="265" cy="46" r="1.8" />
              <line x1="251" y1="56" x2="249" y2="45" />
              <circle cx="249" cy="44" r="1.6" />
            </g>
          </svg>
        ) : (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 inset-y-0 w-32 opacity-35"
            style={{
              background:
                'radial-gradient(circle at 75% 40%, #F5D06A 0%, #1D4ED8 48%, transparent 80%)',
            }}
          />
        )}
      </>
    );
  }

  // 6. BNI EMERALD (Deep emerald forest green + sweeping diagonal golden Batik Parang band)
  if (tierId === 'bni_emerald' || tierId === 'cc_bni_emerald') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 46% 45%, rgba(234,193,78,0.22) 0%, transparent 56%), linear-gradient(135deg, rgba(16,185,129,0.14) 0%, transparent 52%, rgba(0,0,0,0.34) 100%)',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 380 220"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 w-full h-full select-none"
        >
          <defs>
            <linearGradient id="bniBatikGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.88" />
              <stop offset="50%" stopColor="#E5B13A" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#9A6712" stopOpacity="0.7" />
            </linearGradient>
            <pattern
              id="bniParangPattern"
              width="34"
              height="34"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(34)"
            >
              <path
                d="M4 26 C 10 12, 22 6, 30 10 C 24 22, 14 28, 4 26 Z"
                fill="url(#bniBatikGold)"
                fillOpacity="0.58"
              />
              <path
                d="M7 22 C 13 13, 21 9, 27 12"
                fill="none"
                stroke="#422805"
                strokeWidth="1.5"
                strokeOpacity="0.55"
              />
              <circle cx="17" cy="30" r="2.2" fill="#FDE68A" fillOpacity="0.6" />
              <circle cx="2" cy="14" r="1.8" fill="#FDE68A" fillOpacity="0.45" />
            </pattern>
          </defs>
          {/* Sweeping diagonal golden Batik Parang sash across emerald card */}
          <path
            d="M74 -15 L 182 -15 L 308 235 L 194 235 Z"
            fill="url(#bniParangPattern)"
            opacity={compact ? 0.42 : 0.78}
          />
          <path
            d="M74 -15 L 194 235"
            stroke="#F5D374"
            strokeWidth="1.5"
            strokeOpacity="0.4"
          />
          <path
            d="M182 -15 L 308 235"
            stroke="#F5D374"
            strokeWidth="1.5"
            strokeOpacity="0.4"
          />
        </svg>
      </>
    );
  }

  // 7. BSI PRIORITAS (Jet black + signature golden top-left diagonal corner wedge + curved carbon dots)
  if (tierId === 'bsi_prioritas') {
    return (
      <>
        {/* Fine curved carbon dotted texture */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-24"
          style={{
            backgroundImage: 'radial-gradient(rgba(255,255,255,0.42) 0.9px, transparent 0.9px)',
            backgroundSize: '8px 8px',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 380 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full select-none"
        >
          <defs>
            <linearGradient id="bsiGoldCorner" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFE169" />
              <stop offset="52%" stopColor="#DFA521" />
              <stop offset="100%" stopColor="#9E6C0A" />
            </linearGradient>
            <linearGradient id="bsiDarkCurve" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1B1E24" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#040506" stopOpacity="0.96" />
            </linearGradient>
          </defs>
          {/* Curved matte-black satin sweep on right half */}
          <path
            d="M230 220 C 295 168, 336 105, 380 42 L 380 220 Z"
            fill="url(#bsiDarkCurve)"
          />
          {/* Signature diagonal gold corner triangle at top-left */}
          <path
            d="M0 0 L 74 0 C 48 16, 22 42, 0 68 Z"
            fill="url(#bsiGoldCorner)"
          />
        </svg>
      </>
    );
  }

  // 8. TAHAPAN XPRESI BCA (Matte charcoal black + electric blue graffiti swirls & neon magenta up-arrow)
  if (tierId === 'bca_xpresi') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 52% 48%, rgba(59,130,246,0.16) 0%, rgba(236,72,153,0.09) 42%, transparent 70%)',
          }}
        />
        {!compact && (
          <svg
            aria-hidden="true"
            viewBox="0 0 380 220"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none absolute inset-0 w-full h-full select-none"
          >
            <g opacity="0.82">
              {/* Twin electric cobalt-blue swirling calligraphic 'SS' graffiti motifs */}
              <path
                d="M158 58 C 132 54, 124 76, 146 92 C 166 108, 162 138, 134 142 C 118 144, 114 130, 124 120"
                fill="none"
                stroke="#3B82F6"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M158 58 C 132 54, 124 76, 146 92 C 166 108, 162 138, 134 142 C 118 144, 114 130, 124 120"
                fill="none"
                stroke="#93C5FD"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              <path
                d="M214 58 C 188 54, 180 76, 202 92 C 222 108, 218 138, 190 142 C 174 144, 170 130, 180 120"
                fill="none"
                stroke="#2563EB"
                strokeWidth="9"
                strokeLinecap="round"
              />
              <path
                d="M214 58 C 188 54, 180 76, 202 92 C 222 108, 218 138, 190 142 C 174 144, 170 130, 180 120"
                fill="none"
                stroke="#BFDBFE"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
              {/* Neon magenta-pink upward arrow outline */}
              <path
                d="M254 56 L 284 88 L 269 88 L 269 138 L 239 138 L 239 88 L 224 88 Z"
                fill="rgba(236,72,153,0.14)"
                stroke="#F43F9E"
                strokeWidth="4.5"
                strokeLinejoin="round"
              />
            </g>
          </svg>
        )}
      </>
    );
  }

  // Other priority/black cards (CIMB Preferred, BTN Prioritas, OCBC Premier, etc.)
  const isOtherPriority =
    tierId.includes('prioritas') ||
    tierId.includes('priority') ||
    tierId.includes('preferred') ||
    tierId.includes('premier') ||
    tierId.includes('privilege') ||
    tierId.includes('first') ||
    tierId.includes('infinite') ||
    tierId.includes('world');

  if (isOtherPriority || pattern === 'prioritas') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-24"
          style={{
            backgroundImage: `radial-gradient(circle at 78% 28%, ${accentColor}99 0%, transparent 62%), repeating-linear-gradient(135deg, transparent, transparent 10px, rgba(255,255,255,0.05) 10px, rgba(255,255,255,0.05) 11px)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
          style={{
            background: `linear-gradient(90deg, transparent 5%, ${accentColor}B0 50%, transparent 95%)`,
          }}
        />
      </>
    );
  }

  if (pattern === 'waves') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 40%, rgba(255,255,255,0.32) 0%, transparent 45%), radial-gradient(circle at 80% 70%, rgba(255,255,255,0.22) 0%, transparent 50%)',
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 360 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-25"
        >
          <path
            d="M-20 145 C 80 85, 175 195, 280 110 C 320 78, 350 88, 385 52 L 385 240 L -20 240 Z"
            fill={isDarkText ? '#000000' : '#FFFFFF'}
            fillOpacity="0.14"
          />
          <path
            d="M-20 175 C 90 120, 190 205, 310 130 C 345 110, 365 114, 385 98"
            fill="none"
            stroke={accentColor}
            strokeWidth="2.5"
            strokeOpacity="0.6"
          />
        </svg>
      </>
    );
  }

  if (pattern === 'diagonal') {
    return (
      <>
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: isDarkText
              ? 'linear-gradient(125deg, rgba(255,255,255,0.38) 0%, rgba(255,255,255,0.08) 45%, rgba(0,0,0,0.06) 100%)'
              : 'linear-gradient(125deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.03) 48%, rgba(0,0,0,0.22) 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-8 top-0 w-44 h-full skew-x-[-24deg] opacity-12"
          style={{ background: '#FFFFFF' }}
        />
      </>
    );
  }

  if (pattern === 'dots') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-18"
        style={{
          backgroundImage: `radial-gradient(${isDarkText ? '#1F1A0B' : '#FFFFFF'} 1px, transparent 1px)`,
          backgroundSize: '14px 14px',
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -right-10 -top-10 w-36 h-36 rounded-full"
      style={{ background: isDarkText ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.09)' }}
    />
  );
};

export const EmvChipAndContactless: React.FC<{
  chipStyle: CardChipStyle;
  textTone: 'light' | 'dark';
  compact?: boolean;
  showContactless?: boolean;
}> = ({ chipStyle, textTone, compact = false, showContactless = false }) => {
  if (chipStyle === 'none') return null;

  const isDarkText = textTone === 'dark';
  const chipClasses =
    chipStyle === 'obsidian-gold'
      ? 'from-[#F6DC8C] via-[#DFB755] to-[#A67C23] border-[#FFF3CA]/80'
      : chipStyle === 'silver'
        ? 'from-[#F8FAFC] via-[#CBD5E1] to-[#94A3B8] border-white/85'
        : 'from-[#F4D98C] via-[#DFB75B] to-[#BC8E2F] border-[#FFF2C9]/75';

  const lineTone =
    chipStyle === 'silver' ? 'bg-[#475569]/45 border-[#475569]/40' : 'bg-[#7A5612]/45 border-[#7A5612]/40';

  return (
    <div className="flex items-center gap-1.5 shrink-0 select-none" aria-hidden="true">
      <div
        className={`${compact ? 'w-7 h-5' : 'w-9 h-6.5'} rounded-[6px] bg-gradient-to-br ${chipClasses} border shadow-inner relative overflow-hidden`}
      >
        <div className={`absolute inset-x-0.5 top-1/2 -translate-y-1/2 h-[1px] ${lineTone.split(' ')[0]}`} />
        <div className={`absolute inset-y-0.5 left-1/3 w-[1px] ${lineTone.split(' ')[0]}`} />
        <div className={`absolute inset-y-0.5 right-1/3 w-[1px] ${lineTone.split(' ')[0]}`} />
        <div className={`absolute inset-1 rounded-[2px] border ${lineTone.split(' ')[1]}`} />
      </div>
      {showContactless && (
        <svg
          width={compact ? 11 : 14}
          height={compact ? 13 : 16}
          viewBox="0 0 20 22"
          fill="none"
          className={isDarkText ? 'text-[#1E1707]/65' : 'text-white/75'}
        >
          <path d="M5.5 7.5C7.2 9.4 7.2 12.6 5.5 14.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9.2 5.2C12 8.4 12 13.6 9.2 16.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M12.9 3C16.8 7.5 16.8 14.5 12.9 19" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
    </div>
  );
};

export const CardNetworkMark: React.FC<{
  network: CardNetworkBrand;
  textTone: 'light' | 'dark';
  tierId?: string;
  showWordmark?: boolean;
}> = ({ network, textTone, tierId = '', showWordmark = false }) => {
  const isDarkText = textTone === 'dark';

  if (network === 'MASTERCARD') {
    return (
      <span className="inline-flex flex-col items-center select-none" aria-label="Mastercard">
        <span className="inline-flex items-center">
          <span className={`${showWordmark ? 'w-5 h-5' : 'w-4 h-4'} rounded-full bg-[#EB001B]/95 inline-block`} />
          <span className={`${showWordmark ? 'w-5 h-5 -ml-2' : 'w-4 h-4 -ml-1.5'} rounded-full bg-[#F79E1B]/90 inline-block`} />
        </span>
        {showWordmark && (
          <span
            className={`text-[7.5px] font-semibold tracking-tight leading-none mt-0.5 ${
              isDarkText ? 'text-[#1B1406]/85' : 'text-white/90'
            }`}
          >
            mastercard
          </span>
        )}
      </span>
    );
  }

  if (network === 'VISA') {
    const isVisaPlatinum = tierId === 'bsi_prioritas' || tierId.includes('platinum');
    return (
      <span className="inline-flex flex-col items-end leading-none select-none" aria-label="Visa">
        <span
          className={`${showWordmark ? 'text-[16px]' : 'text-[13px]'} font-black italic tracking-tighter ${
            isDarkText ? 'text-[#14266B]' : 'text-white'
          }`}
        >
          VISA
        </span>
        {showWordmark && isVisaPlatinum && (
          <span
            className={`text-[7.5px] font-semibold tracking-wide mt-0.5 ${
              isDarkText ? 'text-[#14266B]/80' : 'text-white/80'
            }`}
          >
            Platinum
          </span>
        )}
      </span>
    );
  }

  if (network === 'GPN') {
    return (
      <span
        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider border select-none ${
          isDarkText
            ? 'bg-[#1D1506]/10 border-[#1D1506]/25 text-[#1D1506]'
            : 'bg-white/18 border-white/35 text-white'
        }`}
      >
        GPN
      </span>
    );
  }

  if (network === 'QRIS') {
    return (
      <span
        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-black tracking-wider border select-none ${
          isDarkText
            ? 'bg-[#1D1506]/10 border-[#1D1506]/25 text-[#1D1506]'
            : 'bg-white/18 border-white/35 text-white'
        }`}
      >
        QRIS
      </span>
    );
  }

  if (network === 'PAYLATER') {
    return (
      <span
        className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold tracking-wider border select-none ${
          isDarkText
            ? 'bg-[#1D1506]/10 border-[#1D1506]/25 text-[#1D1506]'
            : 'bg-white/18 border-white/35 text-white'
        }`}
      >
        LIMIT
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] font-extrabold tracking-wider border select-none ${
        isDarkText
          ? 'bg-[#1D1506]/10 border-[#1D1506]/25 text-[#1D1506]'
          : 'bg-white/18 border-white/35 text-white'
      }`}
    >
      CASH
    </span>
  );
};

/**
 * Renders official bank-specific priority / tier emblems faithfully matching the cardskins reference:
 * Rendered in normal flex flow (NO absolute overlap over balance text!).
 */
export const AuthenticBankPriorityBadge: React.FC<{
  tierId: string;
  bankKey?: string;
  compact?: boolean;
}> = ({ tierId, bankKey, compact = false }) => {
  // 1. BCA Prioritas: Signature yellow-gold-to-lime oval with blue BCA logo & PRIORITAS
  if (tierId === 'bca_prioritas') {
    return (
      <div
        aria-hidden="true"
        className={`${
          compact ? 'px-2 py-0.5' : 'px-3 py-1'
        } rounded-full shadow-[0_2px_8px_rgba(0,0,0,0.38)] border border-[#F7F19A]/85 flex flex-col items-center justify-center shrink-0 select-none`}
        style={{
          background: 'linear-gradient(125deg, #F7E248 0%, #DFD542 52%, #8BC540 100%)',
        }}
      >
        <div className="flex items-center gap-0.5 leading-none">
          <BcaFlowerGlyph
            className={compact ? 'w-2.5 h-2.5' : 'w-3 h-3'}
            color="#005DAA"
          />
          <span
            className={`${
              compact ? 'text-[9px]' : 'text-[11px]'
            } font-black tracking-tight text-[#005DAA] leading-none`}
          >
            BCA
          </span>
        </div>
        <div className="w-full h-[0.75px] bg-[#1D4273]/30 my-[1.5px]" />
        <span
          className={`${
            compact ? 'text-[5.5px] tracking-[0.18em]' : 'text-[6.5px] tracking-[0.24em]'
          } font-extrabold uppercase text-[#193A68] leading-none`}
        >
          PRIORITAS
        </span>
      </div>
    );
  }

  // 2. BCA Black Titanium: Crisp right-aligned BLACK / titanium
  if (tierId === 'bca_black_titanium' || tierId === 'cc_bca_black' || tierId === 'cc_bca_black_mc') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span
          className={`${
            compact ? 'text-[9.5px]' : 'text-[11.5px]'
          } font-black tracking-[0.14em] uppercase text-white`}
        >
          BLACK
        </span>
        <span
          className={`${
            compact ? 'text-[7.5px]' : 'text-[9px]'
          } font-medium tracking-[0.06em] text-slate-300 mt-0.5`}
        >
          titanium
        </span>
      </div>
    );
  }

  // 3. BCA Solitaire: Elegant italic serif Solitaire + world debit
  if (tierId === 'bca_solitaire') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span
          className={`${
            compact ? 'text-[12px]' : 'text-[16px]'
          } font-serif italic font-semibold tracking-normal text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.4)]`}
        >
          Solitaire
        </span>
        {!compact && (
          <span className="text-[8.5px] font-medium tracking-[0.04em] text-blue-100/90 mt-1">
            world debit
          </span>
        )}
      </div>
    );
  }

  // 4. Tahapan Xpresi BCA
  if (tierId === 'bca_xpresi') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[7px]' : 'text-[8px]'} font-medium text-white/80`}>
          Tahapan
        </span>
        <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-extrabold text-white tracking-tight mt-0.5`}>
          Xpresi BCA
        </span>
      </div>
    );
  }

  // 5. Mandiri Prioritas: Official white mandiri + gold/blue wave ribbon + prioritas
  if (tierId === 'mandiri_prioritas' || tierId === 'cc_mandiri_prioritas') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <div className="relative flex flex-col items-start">
          {/* Iconic Mandiri gold-and-blue ribbon wave above 'ri' */}
          <svg
            viewBox="0 0 64 16"
            className={compact ? 'w-7 h-2 self-end -mb-0.5' : 'w-10 h-2.5 self-end -mb-0.5'}
            fill="none"
          >
            <path
              d="M4 11 C 14 2, 24 2, 32 9 C 40 15, 48 4, 60 6"
              stroke="#F7C948"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M28 8 C 36 14, 46 4, 60 6"
              stroke="#60A5FA"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </svg>
          <span
            className={`${
              compact ? 'text-[11px]' : 'text-[15px]'
            } font-extrabold tracking-tight text-white leading-none`}
          >
            mandiri
          </span>
          <span
            className={`${
              compact ? 'text-[7.5px]' : 'text-[9.5px]'
            } font-normal tracking-[0.04em] text-slate-300 mt-0.5`}
          >
            prioritas
          </span>
        </div>
      </div>
    );
  }

  // 6. BRI Prioritas: Clean white bold BRI + light prioritas
  if (tierId === 'bri_prioritas' || tierId === 'cc_bri_infinite') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span className="inline-flex items-baseline text-white">
          <span className={`${compact ? 'text-[10.5px]' : 'text-[13px]'} font-black tracking-tight`}>
            BRI
          </span>
          <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-light tracking-tight text-slate-200`}>
            prioritas
          </span>
        </span>
      </div>
    );
  }

  // 7. BNI Emerald: Official white geometric BNI emblem + BNI / EMERALD
  if (tierId === 'bni_emerald' || tierId === 'cc_bni_emerald') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <div className="flex items-center gap-1">
          <svg
            viewBox="0 0 20 20"
            className={compact ? 'w-2.5 h-2.5' : 'w-3.5 h-3.5'}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="1.8"
          >
            <rect x="2" y="2" width="16" height="16" rx="2.5" />
            <path d="M5 13 C 8 9, 12 9, 15 6" />
            <path d="M5 8 C 8 11, 12 11, 15 14" />
          </svg>
          <span className={`${compact ? 'text-[10.5px]' : 'text-[13px]'} font-black tracking-wide text-white`}>
            BNI
          </span>
        </div>
        <span
          className={`${
            compact ? 'text-[6.5px] tracking-[0.18em]' : 'text-[8px] tracking-[0.22em]'
          } font-semibold uppercase text-emerald-100/95 mt-0.5`}
        >
          EMERALD
        </span>
      </div>
    );
  }

  // 8. BSI Prioritas: Gold BSI with 4-point star + gold PRIORITAS
  if (tierId === 'bsi_prioritas') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <div className="inline-flex items-start gap-0.5">
          <span
            className={`${
              compact ? 'text-[11px]' : 'text-[14px]'
            } font-black tracking-tight text-[#F0C042] leading-none`}
          >
            BSI
          </span>
          <svg
            viewBox="0 0 12 12"
            className={compact ? 'w-2 h-2 -mt-0.5' : 'w-2.5 h-2.5 -mt-0.5'}
            fill="#F6D05C"
          >
            <path d="M6 0 L7.4 4.6 L12 6 L7.4 7.4 L6 12 L4.6 7.4 L0 6 L4.6 4.6 Z" />
          </svg>
        </div>
        <span
          className={`${
            compact ? 'text-[6px] tracking-[0.16em]' : 'text-[7.5px] tracking-[0.18em]'
          } font-bold uppercase text-[#C99B30] mt-0.5`}
        >
          PRIORITAS
        </span>
      </div>
    );
  }

  // 9. Other bank priority tiers — strictly bank-specific, NEVER generic or mismatched
  if (tierId === 'cimb_preferred' || tierId === 'cc_cimb_world') {
    return (
      <div aria-hidden="true" className="inline-flex items-baseline gap-1 leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-black text-white`}>CIMB</span>
        <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-serif italic text-[#E5BF64]`}>preferred</span>
      </div>
    );
  }
  if (tierId === 'btn_prioritas') {
    return (
      <div aria-hidden="true" className="inline-flex items-baseline gap-0.5 leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-black text-white`}>BTN</span>
        <span className={`${compact ? 'text-[8.5px]' : 'text-[10px]'} font-semibold text-[#E5BF60]`}>Prioritas</span>
      </div>
    );
  }
  if (tierId === 'ocbc_premier') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[8.5px]' : 'text-[10.5px]'} font-black text-[#E5BE62] tracking-wide`}>OCBC</span>
        <span className={`${compact ? 'text-[6.5px]' : 'text-[7.5px]'} font-bold uppercase tracking-[0.16em] text-white/85 mt-0.5`}>
          PREMIER
        </span>
      </div>
    );
  }
  if (tierId === 'maybank_premier') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[8.5px]' : 'text-[10px]'} font-bold text-[#FFC600]`}>Maybank</span>
        <span className={`${compact ? 'text-[6.5px]' : 'text-[7.5px]'} font-extrabold uppercase tracking-[0.15em] text-white/85 mt-0.5`}>
          PREMIER
        </span>
      </div>
    );
  }
  if (tierId === 'permata_priority') {
    return (
      <div aria-hidden="true" className="inline-flex items-baseline gap-0.5 leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[8.5px]' : 'text-[10px]'} font-bold text-white`}>Permata</span>
        <span className={`${compact ? 'text-[8px]' : 'text-[9.5px]'} font-semibold text-[#E4BF62]`}>Priority</span>
      </div>
    );
  }
  if (tierId === 'danamon_privilege') {
    return (
      <div aria-hidden="true" className="flex flex-col items-end leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[8.5px]' : 'text-[10px]'} font-bold text-[#F0B645]`}>Danamon</span>
        <span className={`${compact ? 'text-[6.5px]' : 'text-[7.5px]'} font-bold uppercase tracking-[0.14em] text-white/85 mt-0.5`}>
          PRIVILEGE
        </span>
      </div>
    );
  }
  if (tierId === 'mega_first') {
    return (
      <div aria-hidden="true" className="inline-flex items-baseline leading-none shrink-0 select-none">
        <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-black text-[#E7C15D]`}>Mega</span>
        <span className={`${compact ? 'text-[9px]' : 'text-[11px]'} font-light text-white`}>First</span>
      </div>
    );
  }

  // Only show generic priority label when explicitly generic_black
  if (tierId === 'generic_black' && (!bankKey || bankKey === 'generic')) {
    return (
      <span
        aria-hidden="true"
        className={`${
          compact ? 'text-[7.5px]' : 'text-[9px]'
        } font-extrabold uppercase tracking-[0.16em] text-[#E4C16B] shrink-0 select-none`}
      >
        PRIORITAS
      </span>
    );
  }

  return null;
};

interface MiniCardPreviewProps {
  design: BankCardTierOption;
  bankType?: string;
  walletName: string;
  balanceLabel?: string;
}

export const MiniBankCardPreview: React.FC<MiniCardPreviewProps> = ({
  design,
  bankType,
  walletName,
  balanceLabel,
}) => {
  const isDarkText = design.textTone === 'dark';

  return (
    <div
      className="relative overflow-hidden rounded-2xl p-3.5 shadow-md select-none"
      style={{
        background: design.bgGradient,
        border: `1px solid ${design.borderColor}`,
      }}
    >
      <CardPatternOverlay
        pattern={design.pattern}
        accentColor={design.accentColor}
        textTone={design.textTone}
        bankKey={design.bankKey}
        tierId={design.id}
      />

      <div className="relative z-10 flex flex-col justify-between gap-3">
        {/* Top Row: Bank identity on left, official bank priority mark on right (zero overlap) */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <BankLogoBadge
              bankType={bankType}
              walletName={walletName}
              size="xs"
              className="w-7.5 h-7.5 rounded-lg ring-1 ring-white/40 shrink-0 shadow-xs bg-white/95"
            />
            <div className="min-w-0">
              <p
                className={`text-xs font-extrabold truncate leading-tight ${
                  isDarkText ? 'text-[#1D1506]' : 'text-white'
                }`}
              >
                {walletName || bankType || 'Kartu Baru'}
              </p>
              <p
                className="text-[9px] font-bold tracking-[0.1em] truncate mt-0.5"
                style={{ color: isDarkText ? 'rgba(29,21,6,0.72)' : design.accentColor }}
              >
                {design.cardCategoryLabel}
              </p>
            </div>
          </div>

          <AuthenticBankPriorityBadge tierId={design.id} bankKey={design.bankKey} compact />
        </div>

        {/* Middle Row: Authentic EMV Chip on left + Balance on right */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <EmvChipAndContactless chipStyle={design.chipStyle} textTone={design.textTone} compact />

          <div className="text-right min-w-0">
            <p
              className={`text-[8.5px] font-bold uppercase tracking-[0.08em] ${
                isDarkText ? 'text-[#1D1506]/65' : 'text-white/75'
              }`}
            >
              Desain Kartu Asli
            </p>
            <p
              className={`text-sm font-extrabold font-num tabular-nums truncate ${
                isDarkText ? 'text-[#1D1506]' : 'text-white'
              }`}
            >
              {balanceLabel ?? design.label}
            </p>
          </div>
        </div>

        {/* Bottom Row: Card number preview + Network mark */}
        <div className="flex items-end justify-between gap-2">
          <span
            className={`text-[10px] font-mono tracking-[0.16em] ${
              isDarkText ? 'text-[#1D1506]/75' : 'text-white/80'
            }`}
          >
            •••• •••• •••• 1000
          </span>
          <CardNetworkMark
            network={design.network}
            textTone={design.textTone}
            tierId={design.id}
            showWordmark
          />
        </div>
      </div>
    </div>
  );
};
