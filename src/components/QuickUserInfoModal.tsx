import React from 'react';
import { Cloud, LogOut, Sparkles, User, X } from 'lucide-react';
import type { UserProfile } from '../types/kasbon';
import type { EffectiveSubscriptionState } from '../utils/subscription';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';
import { PlanBadge } from './PlanBadge';

interface QuickUserInfoModalProps {
  profile: UserProfile;
  subscription: EffectiveSubscriptionState;
  activeAvatarSrc: string;
  activeAvatarLabel: string;
  isDemoMode: boolean;
  isQuickPin?: boolean;
  onLogout: () => Promise<void>;
  onGoogleLogin?: () => Promise<void>;
  onNavigateToAccount: () => void;
  onNavigateToImperialLiving?: () => void;
  onNavigateToSuperuser?: () => void;
  onClose: () => void;
}

export const QuickUserInfoModal: React.FC<QuickUserInfoModalProps> = ({
  profile,
  subscription,
  activeAvatarSrc,
  activeAvatarLabel,
  isDemoMode,
  isQuickPin = false,
  onLogout,
  onGoogleLogin,
  onNavigateToAccount,
  onNavigateToImperialLiving,
  onNavigateToSuperuser,
  onClose,
}) => {
  const isSuper = subscription.isSuperuser;
  const vf = useFounderVisualFoundation(Boolean(isSuper));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-user-info-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
    >
      <div
        className={`w-full max-w-[380px] rounded-3xl p-5 sm:p-6 relative overflow-hidden border transition-all space-y-4 ${
          isSuper
            ? vf
              ? vf.quickModalClasses
              : 'bg-gradient-to-br from-[#161410] via-[#221D15] to-[#110F0C] text-[#FAF6EC] border-[#D4AF37]/40 shadow-lg'
            : 'bg-gradient-to-br from-[#102A43] via-[#102A43] to-[#102A43] text-white border-white/15 shadow-[0_18px_40px_-12px_rgba(6,28,19,0.55)]'
        }`}
      >
        {/* Subtle background golden ambient glow */}
        {!vf && (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full blur-2xl ${
              isSuper ? 'bg-[#D4AF37]/16' : 'bg-[#D6A63A]/18'
            }`}
          />
        )}

        {/* Top Status Pill & Close Button */}
        <div className="flex items-center justify-between gap-2 relative z-10">
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[10px] font-bold tracking-wider border max-w-[calc(100%-44px)] ${
              isSuper
                ? vf
                  ? 'founder-status-pill'
                  : 'bg-[#D4AF37]/10 border-[#D4AF37]/30 text-[#E8D59B]'
                : 'bg-white/10 border-white/15 text-[#F3D88B]'
            }`}
          >
            <Cloud className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {isDemoMode
                ? 'MODE DEMO LOKAL'
                : isQuickPin
                  ? 'SESI PIN PERANGKAT AKTIF'
                  : 'FIREBASE CLOUD REAL-TIME AKTIF'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              isSuper
                ? vf
                  ? 'founder-icon-btn'
                  : 'bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 text-[#F3DDA0]'
                : 'bg-white/10 hover:bg-white/20 text-white/85 hover:text-white'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* User Profile Info */}
        <div className="flex items-center gap-4 relative z-10 pt-0.5">
          <div
            className={`relative shrink-0 w-16 h-16 rounded-full p-0.5 ${
              isSuper
                ? vf
                  ? 'founder-avatar-ring'
                  : 'bg-gradient-to-br from-[#F7E7B4] via-[#D4AF37] to-[#8C6D1F] shadow-xs'
                : 'bg-gradient-to-br from-[#F3D278] via-[#D8A63C] to-[#9E7018] shadow-lg'
            }`}
          >
            <img
              src={activeAvatarSrc}
              alt={activeAvatarLabel}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover bg-[#F7EBD2]"
            />
          </div>

          <div className="min-w-0 flex-1 space-y-1">
            <h3
              id="quick-user-info-title"
              className="text-base sm:text-lg font-extrabold text-white truncate leading-tight"
            >
              {profile.displayName}
            </h3>
            <div className="flex items-center gap-2 flex-wrap">
              <PlanBadge
                isPro={subscription.isPro}
                isSuperuser={subscription.isSuperuser}
                isFounder={subscription.isFounder}
                isConcierge={subscription.isConcierge}
                isLifetime={subscription.isPermanent}
                isTrial={subscription.isTrial}
                size="xs"
              />
            </div>
            {isSuper && vf && (
              <div
                data-testid="founder-modal-tagline"
                className="flex items-center gap-1.5 pt-0.5"
              >
                {vf.emblemSymbolUrl && (
                  <img
                    src={vf.emblemSymbolUrl}
                    alt={vf.emblemTitle || 'CENDANA THE FOUNDER'}
                    className="w-3.5 h-3.5 object-contain shrink-0 select-none"
                  />
                )}
                <p className="founder-tagline-typography text-[9.5px] leading-snug truncate">
                  {vf.tagline}
                </p>
              </div>
            )}
            <p
              className={`text-xs truncate font-num ${
                isSuper ? 'text-[#D8D0C0]' : 'text-white/75'
              }`}
            >
              {profile.email || 'Akun Pengguna CENDANA'}
            </p>
          </div>
        </div>

        {/* Dual Founder Access: Imperial Living & Imperial Console */}
        {isSuper && (onNavigateToImperialLiving || onNavigateToSuperuser) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 relative z-10">
            {onNavigateToImperialLiving && (
              <button
                type="button"
                data-testid="quick-modal-imperial-living-btn"
                onClick={() => {
                  onClose();
                  onNavigateToImperialLiving();
                }}
                className={`w-full py-2.5 px-3 rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2.5 ${
                  vf
                    ? 'founder-flat-data-box hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)]'
                    : 'bg-white/10 hover:bg-white/16 border border-white/15 text-[#FAF6EC]'
                }`}
              >
                {vf?.emblemSymbolUrl ? (
                  <img
                    src={vf.emblemSymbolUrl}
                    alt={vf.emblemTitle || 'Imperial Living'}
                    className="w-5 h-5 object-contain shrink-0 select-none"
                  />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0" />
                )}
                <span className="flex flex-col items-start text-left leading-tight min-w-0">
                  <span className="text-xs font-extrabold truncate">Imperial Living</span>
                  <span className="text-[10px] opacity-85 truncate">
                    {vf?.activeCasteName || 'Personal Suite'}
                  </span>
                </span>
              </button>
            )}
            {onNavigateToSuperuser && (
              <button
                type="button"
                data-testid="quick-modal-imperial-console-btn"
                onClick={() => {
                  onClose();
                  onNavigateToSuperuser();
                }}
                className={`w-full py-2.5 px-3 rounded-2xl transition-colors cursor-pointer flex items-center justify-center gap-2.5 ${
                  vf
                    ? 'founder-console-btn'
                    : 'bg-[#D4AF37]/20 hover:bg-[#D4AF37]/30 border border-[#D4AF37]/45 text-[#F3D88B]'
                }`}
              >
                {vf?.emblemSymbolUrl ? (
                  <img
                    src={vf.emblemSymbolUrl}
                    alt={vf.emblemTitle || 'Imperial Console'}
                    className="w-5 h-5 object-contain shrink-0 select-none"
                  />
                ) : (
                  <Sparkles className="w-4 h-4 shrink-0" />
                )}
                <span className="flex flex-col items-start text-left leading-tight min-w-0">
                  <span className="text-xs font-extrabold truncate">Imperial Console</span>
                  <span className="text-[10px] opacity-85 truncate">Founder Console</span>
                </span>
              </button>
            )}
          </div>
        )}

        {/* Demo Google Link Option */}
        {isDemoMode && onGoogleLogin && (
          <button
            type="button"
            onClick={() => {
              onClose();
              void onGoogleLogin();
            }}
            className="w-full py-2.5 px-4 rounded-2xl bg-[#C8AD7F] hover:bg-[#B28A20] text-white text-xs font-extrabold cursor-pointer transition-colors shadow-xs relative z-10"
          >
            Hubungkan Firebase Google
          </button>
        )}

        {/* Bottom Actions: CENDANA Account & Keluar */}
        <div
          className={`pt-3.5 border-t flex items-center justify-between gap-2.5 relative z-10 ${
            isSuper ? (vf ? 'founder-divider' : 'border-[#D4AF37]/20') : 'border-white/15'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateToAccount();
            }}
            className={`flex-1 py-2.5 px-3.5 rounded-2xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 ${
              isSuper
                ? vf
                  ? 'founder-console-btn'
                  : 'bg-white/10 hover:bg-white/16 border border-white/10 text-[#FAF6EC]'
                : 'bg-white/12 hover:bg-white/20 text-white'
            }`}
          >
            <User className="w-3.5 h-3.5 shrink-0" />
            <span>CENDANA Account</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              void onLogout();
            }}
            className={`py-2.5 px-4 rounded-2xl text-xs font-bold transition-colors cursor-pointer inline-flex items-center justify-center gap-1.5 shrink-0 ${
              isSuper
                ? vf
                  ? 'founder-icon-btn hover:bg-red-600 active:bg-red-700 hover:border-transparent hover:text-white'
                  : 'bg-[#D4AF37]/15 hover:bg-red-600 active:bg-red-700 border border-[#D4AF37]/30 hover:border-transparent text-[#FAF6EC]'
                : 'bg-white/12 hover:bg-red-600 active:bg-red-700 border border-white/20 hover:border-transparent text-white'
            }`}
          >
            <LogOut className="w-3.5 h-3.5 text-[#F3B0A8]" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );
};
