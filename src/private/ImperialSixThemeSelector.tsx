import React, { useEffect, useState } from 'react';
import { Check } from 'lucide-react';
import {
  CLGMS_FRAMEWORK_SPEC,
  IMPERIAL_SIX_REGISTRY,
  getActiveImperialCaste,
  setActiveImperialCaste,
  subscribeImperialCasteChange,
  type ImperialCasteSpec,
} from './founderVisualFoundation';
import {
  FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL,
  FOUNDER_EMBLEM_TITLE,
} from './founderEmblemAssets';

interface ImperialSixThemeSelectorProps {
  compact?: boolean;
  onSelectCaste?: (casteName: string, materialName: string) => void;
}

export const ImperialSixThemeSelector: React.FC<ImperialSixThemeSelectorProps> = ({
  compact = false,
  onSelectCaste,
}) => {
  const [activeCaste, setActiveCaste] = useState<ImperialCasteSpec>(() =>
    getActiveImperialCaste()
  );

  useEffect(() => {
    const sync = () => setActiveCaste(getActiveImperialCaste());
    sync();
    return subscribeImperialCasteChange(sync);
  }, []);

  const handleSelect = (caste: ImperialCasteSpec) => {
    setActiveImperialCaste(caste.id);
    setActiveCaste(caste);
    onSelectCaste?.(caste.fullTitle, caste.materialName);
  };

  return (
    <section
      data-testid="imperial-six-theme-selector"
      aria-label="The Imperial Six"
      className={`rounded-3xl founder-imperial-profile ${
        compact ? 'p-4 sm:p-5 space-y-4' : 'p-5 space-y-5'
      }`}
    >
      {/* Header Row for THE IMPERIAL SIX (Founder Suite) */}
      <div className="flex items-start justify-between gap-3 pt-1">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl founder-emblem-showcase flex items-center justify-center shrink-0 p-1.5">
            {FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL ? (
              <img
                src={FOUNDER_EMBLEM_SYMBOL_TRANSPARENT_URL}
                alt={FOUNDER_EMBLEM_TITLE}
                className="w-full h-full object-contain select-none"
              />
            ) : null}
          </div>
          <div className="min-w-0 space-y-0.5">
            <h2 className="founder-membership-typography text-sm sm:text-base text-[var(--founder-ivory)] leading-snug">
              THE IMPERIAL SIX
            </h2>
            <p className="text-[11px] sm:text-xs text-[var(--founder-ivory-muted)] leading-relaxed">
              THE FOUNDER — The Imperial Suite · {activeCaste.fullTitle} · {activeCaste.materialName} · {CLGMS_FRAMEWORK_SPEC.version}
            </p>
          </div>
        </div>
      </div>

      {/* 6 Locked Castes Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {IMPERIAL_SIX_REGISTRY.map((caste) => {
          const isSelected = activeCaste.id === caste.id;
          const swatches = [
            caste.primary,
            caste.secondary,
            caste.accent,
            caste.midnight,
            caste.ivory,
          ];

          return (
            <button
              key={caste.id}
              type="button"
              onClick={() => handleSelect(caste)}
              data-testid={`imperial-caste-${caste.id}`}
              aria-pressed={isSelected}
              className="founder-caste-card-preview group text-left rounded-2xl p-3.5 min-h-[112px] flex flex-col justify-between gap-3 transition-all duration-150 hover:brightness-110 active:scale-[0.98] cursor-pointer focus-visible:outline-none"
              style={{
                backgroundColor: caste.primary,
                backgroundImage: `radial-gradient(ellipse 75% 60% at 15% 0%, ${caste.ambientGlowPrimary} 0%, transparent 66%), ${caste.heroGradient}`,
                border: isSelected
                  ? `1.5px solid ${caste.metallicText}`
                  : `1px solid ${caste.borderSoft}`,
                boxShadow: isSelected
                  ? `inset 0 1px 0 ${caste.specularTop}`
                  : 'none',
                color: caste.ivory,
              }}
            >
              {/* CLGMS Layer 2: Luxury Paper Texture (active only when officially verified) */}
              {caste.officialTextureVerified && caste.paperTextureUrl && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0"
                  style={{
                    backgroundImage: `url("${caste.paperTextureUrl}")`,
                    backgroundRepeat: 'repeat',
                    backgroundSize: '160px 160px',
                    opacity: CLGMS_FRAMEWORK_SPEC.textureIntensity,
                    mixBlendMode: 'overlay',
                  }}
                />
              )}

              {/* CLGMS Layer 3: Heritage Pattern (active only when officially verified) */}
              {caste.officialPatternVerified && caste.heritagePatternUrl && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-0"
                  style={{
                    backgroundImage: `url("${caste.heritagePatternUrl}")`,
                    backgroundRepeat: 'repeat',
                    backgroundSize: '144px 144px',
                    opacity: CLGMS_FRAMEWORK_SPEC.heritagePatternOpacity,
                  }}
                />
              )}

              {/* Top Row: Caste Title + Active Check */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p
                    className="founder-membership-typography text-xs leading-snug truncate"
                    style={{ color: caste.metallicText }}
                  >
                    {caste.fullTitle}
                  </p>
                  <p
                    className="text-[11px] font-semibold mt-0.5 truncate"
                    style={{ color: caste.ivory }}
                  >
                    {caste.materialName}
                  </p>
                </div>

                {isSelected && (
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: caste.selectedSurface,
                      border: `1px solid ${caste.metallicText}`,
                      color: caste.metallicText,
                    }}
                  >
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>

              {/* Bottom Row: Material Description + Locked Swatch Bar */}
              <div className="relative z-10 space-y-2">
                <p
                  className="text-[10.5px] leading-snug line-clamp-2"
                  style={{ color: caste.ivoryMuted }}
                >
                  {caste.description}
                </p>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1">
                    {swatches.map((hex, idx) => (
                      <span
                        key={`${caste.id}-sw-${idx}`}
                        title={hex}
                        className="w-3.5 h-3.5 rounded-full shrink-0"
                        style={{
                          backgroundColor: hex,
                          border: `1px solid ${caste.borderHairline}`,
                        }}
                      />
                    ))}
                  </div>
                  <span
                    className="text-[9.5px] font-mono tabular-nums tracking-tight"
                    style={{ color: caste.ivoryMuted }}
                  >
                    {caste.primary}
                  </span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Subtle CLGMS V1.2 Spec Line */}
      <p className="text-[10.5px] text-[var(--founder-ivory-muted)] leading-relaxed">
        Tema aktif: <span className="font-semibold text-[var(--founder-ivory)]">{activeCaste.fullTitle}</span> ({activeCaste.materialName}) · Base Color · Ambient Lighting · Metallic Accent · Flat financial data surfaces
      </p>
    </section>
  );
};
