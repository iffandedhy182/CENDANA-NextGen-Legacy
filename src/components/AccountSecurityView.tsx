import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import type { UserProfile } from '../types/kasbon';
import type { EffectiveSubscriptionState } from '../utils/subscription';
import { PlanBadge } from './PlanBadge';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';
import {
  isPinEnabledForUser,
  isValidSixDigitPin,
  removePinLock,
  saveSixDigitPin,
  verifySixDigitPin,
} from '../utils/pinLock';

interface AccountSecurityViewProps {
  profile: UserProfile;
  subscription: EffectiveSubscriptionState;
  activeAvatarSrc: string;
  activeAvatarLabel: string;
  isDemoMode: boolean;
  hasPasswordProvider: boolean;
  onBack: () => void;
  onOpenAvatarPicker: () => void;
  onUpdateDisplayName: (newName: string) => Promise<void>;
  onSaveAccountCredentials?: (payload: {
    displayName: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
  onLockAppNow: () => void;
  onPinStatusChanged: () => void;
  onNotify: (msg: string) => void;
}

type PinPanelMode = 'idle' | 'setup' | 'change' | 'disable';

export const AccountSecurityView: React.FC<AccountSecurityViewProps> = ({
  profile,
  subscription,
  activeAvatarSrc,
  activeAvatarLabel,
  isDemoMode,
  hasPasswordProvider,
  onBack,
  onOpenAvatarPicker,
  onUpdateDisplayName,
  onSaveAccountCredentials,
  onLogout,
  onLockAppNow,
  onPinStatusChanged,
  onNotify,
}) => {
  const vf = useFounderVisualFoundation(Boolean(subscription.isSuperuser && !isDemoMode));
  // Username & Password form state
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [savingCreds, setSavingCreds] = useState(false);
  const [credsError, setCredsError] = useState<string | null>(null);

  // 6-digit PIN state
  const [pinEnabled, setPinEnabled] = useState<boolean>(() =>
    isPinEnabledForUser(profile.uid)
  );
  const [pinMode, setPinMode] = useState<PinPanelMode>('idle');
  const [currentPin, setCurrentPin] = useState('');
  const [nextPin, setNextPin] = useState('');
  const [confirmNextPin, setConfirmNextPin] = useState('');
  const [showPinDigits, setShowPinDigits] = useState(false);
  const [savingPin, setSavingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const resetPinForm = () => {
    setPinMode('idle');
    setCurrentPin('');
    setNextPin('');
    setConfirmNextPin('');
    setShowPinDigits(false);
    setPinError(null);
  };

  const sanitizePinInput = (val: string) => val.replace(/\D/g, '').slice(0, 6);

  const handleSaveCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed) {
      setCredsError('Username / nama pengguna tidak boleh kosong.');
      return;
    }
    setSavingCreds(true);
    setCredsError(null);
    try {
      if (onSaveAccountCredentials) {
        await onSaveAccountCredentials({
          displayName: trimmed,
          newPassword,
          confirmPassword,
        });
      } else {
        await onUpdateDisplayName(trimmed);
      }
      setNewPassword('');
      setConfirmPassword('');
      setShowPassword(false);
    } catch (err) {
      setCredsError(
        err instanceof Error ? err.message : 'Gagal menyimpan perubahan akun.'
      );
    } finally {
      setSavingCreds(false);
    }
  };

  const handleSubmitPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    setSavingPin(true);
    try {
      if (pinMode === 'setup') {
        if (!isValidSixDigitPin(nextPin)) {
          setPinError('PIN baru harus terdiri dari tepat 6 digit angka.');
          return;
        }
        if (nextPin !== confirmNextPin) {
          setPinError('Konfirmasi PIN 6 digit tidak cocok.');
          return;
        }
        await saveSixDigitPin(profile.uid, nextPin);
        setPinEnabled(true);
        onPinStatusChanged();
        resetPinForm();
        onNotify('PIN 6 digit berhasil diaktifkan untuk perangkat ini.');
        return;
      }

      if (pinMode === 'change') {
        const currentOk = await verifySixDigitPin(profile.uid, currentPin);
        if (!currentOk) {
          setPinError('PIN saat ini tidak sesuai.');
          return;
        }
        if (!isValidSixDigitPin(nextPin)) {
          setPinError('PIN baru harus terdiri dari tepat 6 digit angka.');
          return;
        }
        if (nextPin !== confirmNextPin) {
          setPinError('Konfirmasi PIN baru tidak cocok.');
          return;
        }
        await saveSixDigitPin(profile.uid, nextPin);
        setPinEnabled(true);
        onPinStatusChanged();
        resetPinForm();
        onNotify('PIN 6 digit berhasil diperbarui.');
        return;
      }

      if (pinMode === 'disable') {
        const currentOk = await verifySixDigitPin(profile.uid, currentPin);
        if (!currentOk) {
          setPinError('Masukkan PIN 6 digit saat ini dengan benar untuk menonaktifkan.');
          return;
        }
        removePinLock(profile.uid);
        setPinEnabled(false);
        onPinStatusChanged();
        resetPinForm();
        onNotify('Kunci PIN 6 digit berhasil dinonaktifkan.');
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Gagal memproses PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  return (
    <div className="space-y-5" data-testid="account-security-view">
      {/* Back Header */}
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#102A43] dark:hover:text-[#E2BC59] cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Akun</span>
      </button>

      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
          CENDANA Account
        </h1>
        <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-1">
          Kelola foto profil, username, password login, dan kunci cepat PIN 6 digit.
        </p>
      </div>

      {/* 1. Foto Profil & Identitas */}
      <section
        className={`rounded-3xl border p-5 space-y-4 ${
          subscription.isSuperuser && vf
            ? vf.profileCardClasses
            : 'bg-white dark:bg-[#1B1D1A] border-[#EAE6DC] dark:border-[#2E312C]'
        }`}
      >
        {subscription.isSuperuser && vf?.emblemFullUrl && (
          <div
            data-testid="founder-account-full-emblem"
            className="founder-emblem-showcase rounded-2xl px-4 py-4 flex flex-col items-center justify-center text-center gap-2"
          >
            <img
              src={vf.emblemFullUrl}
              alt={vf.emblemTitle || 'FOUNDER'}
              className="w-40 sm:w-44 h-auto object-contain select-none"
            />
            <p className="founder-tagline-typography text-[9.5px] leading-snug">
              {vf.tagline}
            </p>
          </div>
        )}

        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onOpenAvatarPicker}
            data-testid="security-avatar-btn"
            aria-label="Ubah foto profil"
            className={`relative shrink-0 w-16 h-16 rounded-full p-0.5 hover:scale-105 active:scale-95 transition-transform cursor-pointer ${
              subscription.isSuperuser && vf
                ? 'founder-avatar-ring'
                : 'bg-gradient-to-br from-[#E8D59B] to-[#C8AD7F] shadow-sm'
            }`}
          >
            <img
              src={activeAvatarSrc}
              alt={activeAvatarLabel}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover bg-[#FAF6EC]"
            />
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                subscription.isSuperuser && vf
                  ? 'founder-camera-badge'
                  : 'bg-[#102A43] text-[#E8D59B] border-white dark:border-[#1B1D1A]'
              }`}
            >
              <Camera className="w-3 h-3" />
            </span>
          </button>

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h2
                className={`text-base font-extrabold truncate ${
                  subscription.isSuperuser && vf
                    ? 'text-[#F7F4ED]'
                    : 'text-[#1F1D18] dark:text-[#F3F1EB]'
                }`}
              >
                {profile.displayName}
              </h2>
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
            <p
              className={`text-xs break-all ${
                subscription.isSuperuser && vf
                  ? 'text-[#D8D0C0]'
                  : 'text-[#6B665B] dark:text-[#A39E93]'
              }`}
            >
              {profile.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenAvatarPicker}
          data-testid="security-change-photo-btn"
          className={`w-full h-11 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            subscription.isSuperuser && vf
              ? 'founder-console-btn'
              : 'bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E5DFD2] dark:border-[#343832] text-[#102A43] dark:text-[#E2BC59]'
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Ganti Foto Profil &amp; Avatar</span>
        </button>
      </section>

      {/* 2. Username & Password */}
      <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <span className="w-10 h-10 rounded-full bg-[#EDF3F7] dark:bg-[#1A252E] border border-[#CBD8E4] dark:border-[#2C3E4D] text-[#2B4C65] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
            <UserIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Username &amp; Password
            </h2>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5">
              Ubah nama tampilan akun atau atur kata sandi untuk login email/username.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveCredentials} className="space-y-3.5">
          <div>
            <label
              htmlFor="security-username-input"
              className="block text-[11px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1.5"
            >
              Username / Nama Pengguna
            </label>
            <input
              id="security-username-input"
              type="text"
              maxLength={40}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Contoh: Kai Studio"
              className="w-full h-11 px-3.5 rounded-2xl bg-[#FAF8F3] dark:bg-[#141613] border border-[#E5DFD2] dark:border-[#30342E] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
            />
          </div>

          {!isDemoMode && (
            <div className="space-y-3 pt-1 border-t border-[#F1EDE4] dark:border-[#262924]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#6B665B] dark:text-[#A39E93]">
                  {hasPasswordProvider ? 'Ubah Password (Opsional)' : 'Buat Password Login (Opsional)'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-[11px] font-bold text-[#102A43] dark:text-[#E2BC59] inline-flex items-center gap-1 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{showPassword ? 'Sembunyikan' : 'Tampilkan'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Password baru (min. 6 karakter)"
                  className="w-full h-11 px-3.5 rounded-2xl bg-[#FAF8F3] dark:bg-[#141613] border border-[#E5DFD2] dark:border-[#30342E] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru"
                  className="w-full h-11 px-3.5 rounded-2xl bg-[#FAF8F3] dark:bg-[#141613] border border-[#E5DFD2] dark:border-[#30342E] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                />
              </div>
              <p className="text-[11px] text-[#8C867A] dark:text-[#8E897E]">
                Kosongkan kolom password jika hanya ingin mengubah username.
              </p>
            </div>
          )}

          {credsError && (
            <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] border border-[#EAD4D1] dark:border-[#5C2B27] rounded-xl px-3 py-2">
              {credsError}
            </p>
          )}

          <button
            type="submit"
            disabled={savingCreds}
            data-testid="security-save-creds-btn"
            className="w-full h-11 rounded-2xl bg-[#102A43] hover:bg-[#203D27] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-55"
          >
            <Check className="w-4 h-4" />
            <span>{savingCreds ? 'Menyimpan...' : 'Simpan Perubahan Akun'}</span>
          </button>
        </form>
      </section>

      {/* 3. Opsi PIN 6 Digit */}
      <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <span className="w-10 h-10 rounded-full bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] text-[#9A7418] dark:text-[#E8C563] flex items-center justify-center shrink-0">
              <KeyRound className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                  Kunci PIN 6 Digit
                </h2>
                <span
                  data-testid="security-pin-status"
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                    pinEnabled
                      ? 'bg-[#EAF3EC] dark:bg-[#1C3222] text-[#102A43] dark:text-[#86EFAC] border-[#C5DEC9] dark:border-[#2C4B35]'
                      : 'bg-[#F4F1EA] dark:bg-[#252823] text-[#6B665B] dark:text-[#A39E93] border-[#E5DFD2] dark:border-[#343832]'
                  }`}
                >
                  {pinEnabled ? 'Aktif' : 'Nonaktif'}
                </span>
              </div>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-relaxed">
                Opsi buka cepat dengan 6 digit angka di perangkat ini — lebih praktis daripada mengetik password setiap kali membuka aplikasi.
              </p>
            </div>
          </div>
        </div>

        {pinMode === 'idle' ? (
          pinEnabled ? (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onLockAppNow}
                data-testid="security-lock-now-btn"
                className="h-10 px-3 rounded-xl bg-[#102A43] hover:bg-[#203D27] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Kunci Sekarang</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetPinForm();
                  setPinMode('change');
                }}
                data-testid="security-change-pin-btn"
                className="h-10 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E5DFD2] dark:border-[#343832] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Ubah PIN</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  resetPinForm();
                  setPinMode('disable');
                }}
                data-testid="security-disable-pin-btn"
                className="h-10 px-3 rounded-xl bg-[#FDF2F2] dark:bg-[#321D1C] hover:bg-[#FCE4E4] dark:hover:bg-[#3E2422] border border-[#F1D2D0] dark:border-[#532B28] text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <span>Nonaktifkan PIN</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetPinForm();
                setPinMode('setup');
              }}
              data-testid="security-enable-pin-btn"
              className="w-full h-11 rounded-2xl bg-[#FAF3DF] dark:bg-[#2F2715] hover:bg-[#F3E6C3] dark:hover:bg-[#3A301A] border border-[#E6D39A] dark:border-[#55441D] text-xs font-extrabold text-[#8C6D1F] dark:text-[#E8C563] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Aktifkan PIN 6 Digit</span>
            </button>
          )
        ) : (
          <form
            onSubmit={handleSubmitPin}
            className="rounded-2xl bg-[#FAF8F3] dark:bg-[#141613] border border-[#EAE6DC] dark:border-[#2E312C] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                {pinMode === 'setup'
                  ? 'Buat PIN 6 Digit Baru'
                  : pinMode === 'change'
                    ? 'Ubah PIN 6 Digit'
                    : 'Verifikasi untuk Menonaktifkan PIN'}
              </p>
              <button
                type="button"
                onClick={() => setShowPinDigits((p) => !p)}
                className="text-[11px] font-bold text-[#102A43] dark:text-[#E2BC59] inline-flex items-center gap-1 cursor-pointer"
              >
                {showPinDigits ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showPinDigits ? 'Sembunyikan' : 'Lihat'}</span>
              </button>
            </div>

            {(pinMode === 'change' || pinMode === 'disable') && (
              <div>
                <label className="block text-[11px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                  PIN Saat Ini (6 Digit)
                </label>
                <input
                  type={showPinDigits ? 'text' : 'password'}
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={currentPin}
                  onChange={(e) => setCurrentPin(sanitizePinInput(e.target.value))}
                  placeholder="••••••"
                  data-testid="security-pin-current-input"
                  className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E5DFD2] dark:border-[#323630] text-center tracking-[0.45em] text-base font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                />
              </div>
            )}

            {(pinMode === 'setup' || pinMode === 'change') && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                    PIN Baru (6 Digit)
                  </label>
                  <input
                    type={showPinDigits ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={nextPin}
                    onChange={(e) => setNextPin(sanitizePinInput(e.target.value))}
                    placeholder="••••••"
                    data-testid="security-pin-new-input"
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E5DFD2] dark:border-[#323630] text-center tracking-[0.45em] text-base font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-[#6B665B] dark:text-[#A39E93] mb-1">
                    Konfirmasi PIN (6 Digit)
                  </label>
                  <input
                    type={showPinDigits ? 'text' : 'password'}
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={6}
                    value={confirmNextPin}
                    onChange={(e) => setConfirmNextPin(sanitizePinInput(e.target.value))}
                    placeholder="••••••"
                    data-testid="security-pin-confirm-input"
                    className="w-full h-11 px-3.5 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E5DFD2] dark:border-[#323630] text-center tracking-[0.45em] text-base font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:border-[#102A43] dark:focus:border-[#C8AD7F]"
                  />
                </div>
              </div>
            )}

            {pinError && (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] border border-[#EAD4D1] dark:border-[#5C2B27] rounded-xl px-3 py-2">
                {pinError}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={savingPin}
                onClick={resetPinForm}
                className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#242823] border border-[#E5DFD2] dark:border-[#343832] text-xs font-bold text-[#5C584E] dark:text-[#CFCAC0] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingPin}
                data-testid="security-pin-submit-btn"
                className={`h-9 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-55 ${
                  pinMode === 'disable'
                    ? 'bg-[#C94A38] hover:bg-[#AE3B2B] text-white'
                    : 'bg-[#102A43] hover:bg-[#203D27] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F]'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                <span>
                  {savingPin
                    ? 'Memproses...'
                    : pinMode === 'disable'
                      ? 'Nonaktifkan PIN'
                      : 'Simpan PIN 6 Digit'}
                </span>
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 4. Sesi Akun */}
      <section className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] overflow-hidden">
        <button
          type="button"
          onClick={() => void onLogout()}
          className="w-full text-left px-5 py-4 flex items-center gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] transition-colors cursor-pointer"
        >
          <span className="w-10 h-10 rounded-full bg-[#F4F1EA] dark:bg-[#252823] border border-[#E5DFD2] dark:border-[#343832] text-[#4A463E] dark:text-[#D5D1C8] flex items-center justify-center shrink-0">
            <LogOut className="w-4 h-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Keluar dari Akun
            </p>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
              Akhiri sesi akun Anda pada perangkat ini
            </p>
          </div>
        </button>
      </section>
    </div>
  );
};
