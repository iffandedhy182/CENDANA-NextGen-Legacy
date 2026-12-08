import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { APP_INFO } from '../config/appInfo';
import type { LegalDocTab } from '../types/kasbon';
import { DEFAULT_LEGAL_DOCS } from '../config/legalDocs';
import { isPinEnabledForUser } from '../utils/pinLock';
import { PinLoginModal } from './PinLoginModal';
import { PinSetupModal } from './PinSetupModal';

interface LoginScreenProps {
  onEmailLogin: (email: string, password: string) => Promise<void>;
  onEmailRegister: (
    email: string,
    password: string,
    displayName: string,
    initialPin?: string
  ) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onDemoLogin: () => void;
  onOpenPrivacy: () => void;
  onOpenLegal?: (tab: LegalDocTab) => void;
  authError: string | null;
  isSigningIn: boolean;
  needsFounderClaim?: boolean;
  onClaimFounderPassword?: (password: string) => Promise<void>;
  onPinLogin?: (uid: string) => void;
}

const DashboardPreviewHero: React.FC<{ compact?: boolean }> = () => {
  return (
    <div className="relative mx-auto flex items-center justify-center select-none py-2" aria-hidden="true">
      <div className="relative w-[200px] max-w-full h-[178px] overflow-hidden select-none pointer-events-none">
        <img
          src={APP_INFO.primaryLogoPath || '/assets/aistudio/CENDANA_Primary_Logo_Transparent_4a777e05.png'}
          alt="Logo Resmi CENDANA"
          draggable={false}
          className="absolute w-[251px] max-w-none h-[251px] -top-[34px] -left-[27px] object-contain select-none pointer-events-none drop-shadow-xl"
        />
      </div>
    </div>
  );
};

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onEmailLogin,
  onEmailRegister,
  onGoogleLogin,
  onDemoLogin,
  onOpenPrivacy,
  onOpenLegal,
  authError,
  isSigningIn,
  needsFounderClaim = false,
  onClaimFounderPassword,
  onPinLogin,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [activeLegalModal, setActiveLegalModal] = useState<LegalDocTab | null>(null);
  const [savedDeviceUser] = useState<{
    uid: string;
    displayName: string;
    email: string;
    avatarSrc: string;
  } | null>(() => {
    try {
      const raw = localStorage.getItem('kasbon_last_device_user_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.uid && isPinEnabledForUser(parsed.uid)) {
          return parsed;
        }
      }
    } catch {}
    return null;
  });
  const [showPinLoginModal, setShowPinLoginModal] = useState(false);
  const [registerPin, setRegisterPin] = useState<string>('');
  const [showPinSetupModal, setShowPinSetupModal] = useState(false);

  const handleBackToLogin = () => {
    setMode('login');
    setLocalError(null);
    setRegisterPin('');
    setShowPinSetupModal(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    const cleanIdentifier = email.trim();
    if (mode === 'register') {
      if (!cleanIdentifier || !cleanIdentifier.includes('@')) {
        setLocalError('Masukkan alamat email yang valid.');
        return;
      }
    } else if (!cleanIdentifier) {
      setLocalError('Masukkan email atau username akun Anda.');
      return;
    }
    if (password.length < 6) {
      setLocalError('Kata sandi minimal terdiri dari 6 karakter.');
      return;
    }

    try {
      if (mode === 'register') {
        await onEmailRegister(cleanIdentifier, password, fullName.trim(), registerPin || undefined);
      } else {
        await onEmailLogin(cleanIdentifier, password);
      }
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk. Silakan coba lagi atau masuk dengan Google.'
      );
    }
  };

  const handleGoogle = async () => {
    setLocalError(null);
    try {
      await onGoogleLogin();
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Silakan coba lagi atau gunakan Mode Demo.'
      );
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-[100dvh] bg-[#FAF8F3] dark:bg-[#121311] text-[#1D1C18] dark:text-[#F3F1EB] flex flex-col md:flex-row">
      {/* LEFT COLUMN (Web/Tablet/iPad) & PRECISION SINGLE-SCREEN PORTRAIT (Mobile Smartphone) */}
      <div className="flex-1 md:flex-none md:w-[46%] lg:w-[43%] bg-[#FAF8F3] md:bg-[#FFFDFA] dark:bg-[#121311] md:dark:bg-[#151714] flex flex-col justify-between px-5 sm:px-8 md:px-10 lg:px-14 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] md:py-6 overflow-y-auto">
        {/* Center Main Block — Precisely proportioned to fit 1 mobile viewport without scrolling */}
        <div className="w-full max-w-[390px] mx-auto my-auto py-1 md:py-3 space-y-2 sm:space-y-2.5 md:space-y-3.5">
          {/* Unified Primary Brand Logo: 200px Visual Width via CSS Padding Compensation */}
          <div className="flex flex-col items-center justify-center select-none pt-0">
            <div className="relative w-[200px] max-w-full h-[178px] overflow-hidden select-none pointer-events-none">
              <img
                src={APP_INFO.primaryLogoPath || '/assets/aistudio/CENDANA_Primary_Logo_Transparent_4a777e05.png'}
                alt="Logo Resmi CENDANA - Centralisasi Dana & Aset"
                draggable={false}
                className="absolute w-[251px] max-w-none h-[251px] -top-[34px] -left-[27px] object-contain select-none pointer-events-none drop-shadow-sm"
              />
            </div>
          </div>

          {/* Thin Champagne Divider: Exactly 16px from logo */}
          <div
            className="w-full max-w-[140px] sm:max-w-[180px] mx-auto h-px bg-gradient-to-r from-transparent via-[#C8AD7F]/45 to-transparent !mt-[16px] mb-2 sm:mb-2.5"
            aria-hidden="true"
          />

          {/* Back to Login Button when in Register Mode */}
          {mode === 'register' && (
            <div className="flex justify-center pt-0.5">
              <button
                type="button"
                onClick={handleBackToLogin}
                data-testid="register-back-to-login-btn"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#102A43] dark:text-[#E2BC59] hover:opacity-80 transition-opacity cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Kembali ke Halaman Login</span>
              </button>
            </div>
          )}

          {/* Greeting / Welcome Headline & Founder Message: Exactly 24px gap before form */}
          <div className="space-y-1 sm:space-y-1.5 text-center pt-0.5 !mb-[24px]">
            <h2 className="text-[24px] sm:text-[30px] font-bold tracking-tight text-[#102A43] dark:text-[#F3F1EB] leading-tight">
              {mode === 'register' ? 'Daftar Akun Baru' : 'Selamat Datang'}
            </h2>
            <p className="text-[14px] italic font-medium text-[#8B7656] dark:text-[#C8AD7F] leading-snug">
              {mode === 'register' ? (
                'Mulai catat transaksi dan kendalikan Budget bulananmu.'
              ) : (
                <>
                  Berakar pada pengalaman.
                  <br />
                  Bertumbuh menuju masa depan.
                </>
              )}
            </p>
          </div>

          {/* Quick PIN Login Card */}
          {savedDeviceUser && mode === 'login' && (
            <div className="rounded-2xl bg-[#FAF6EC] dark:bg-[#232018] border border-[#E8DFA8] dark:border-[#52441D] p-3.5 flex items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={savedDeviceUser.avatarSrc}
                  alt={savedDeviceUser.displayName}
                  className="w-10 h-10 rounded-full object-cover bg-white shrink-0 border border-[#DCD3A3]"
                />
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                    {savedDeviceUser.displayName}
                  </p>
                  <p className="text-[11px] text-[#7A7468] dark:text-[#A39E93] leading-tight">
                    PIN 6 Digit Aktif di Perangkat Ini
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowPinLoginModal(true)}
                className="h-9 px-3.5 rounded-xl bg-[#102A43] hover:bg-[#1B3A57] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-xs font-extrabold shrink-0 cursor-pointer transition-colors shadow-xs"
              >
                Masuk Cepat PIN
              </button>
            </div>
          )}

          {displayError && (
            <div
              role="alert"
              className="p-2.5 md:p-3.5 rounded-xl md:rounded-2xl bg-[#F6E9E7] dark:bg-[#3A2220] text-[#8B4F47] dark:text-[#F2B5AD] text-[11px] md:text-xs font-medium leading-snug space-y-2"
            >
              <p>{displayError}</p>
              {needsFounderClaim && onClaimFounderPassword && mode === 'login' && (
                <button
                  type="button"
                  disabled={isSigningIn || password.length < 6}
                  onClick={() => {
                    setLocalError(null);
                    void onClaimFounderPassword(password).catch((err) => {
                      setLocalError(
                        err instanceof Error
                          ? err.message
                          : 'Gagal mengaktifkan akun Founder.'
                      );
                    });
                  }}
                  data-testid="claim-founder-btn"
                  className="w-full py-2 px-3 rounded-xl bg-[#102A43] hover:bg-[#1B3A57] text-white font-bold text-[11px] md:text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSigningIn ? 'Mengaktifkan Founder...' : 'Aktifkan Akun Founder & Masuk'}
                </button>
              )}
            </div>
          )}

          {/* Email & Password Form */}
          <form onSubmit={handleSubmit} className="space-y-2 md:space-y-3" noValidate>
            {mode === 'register' && (
              <div className="relative">
                <User className="w-4 h-4 md:w-[18px] md:h-[18px] text-[#102A43] dark:text-[#E5C78E] absolute left-3.5 md:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  autoComplete="name"
                  maxLength={80}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama Lengkap"
                  aria-label="Nama Lengkap"
                  className="w-full h-[42px] md:h-[50px] pl-10 md:pl-11 pr-4 rounded-xl md:rounded-2xl bg-[#EFEBE3] dark:bg-[#222521] border border-[#E5DED2] dark:border-[#343832] text-[13px] md:text-sm font-medium text-[#1D1C18] dark:text-[#F3F1EB] placeholder:text-[#7E7A71] dark:placeholder:text-[#8E897E] focus:outline-none focus:border-[#C8AD7F] focus:ring-2 focus:ring-[#C8AD7F]/30 dark:focus:border-[#C8AD7F] dark:focus:ring-[#C8AD7F]/40 transition-all"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 md:w-[18px] md:h-[18px] text-[#102A43] dark:text-[#E5C78E] absolute left-3.5 md:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={mode === 'register' ? 'email' : 'text'}
                autoComplete={mode === 'register' ? 'email' : 'username'}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={mode === 'register' ? 'nama@email.com' : 'Email atau Username'}
                aria-label={mode === 'register' ? 'Alamat Email' : 'Email atau Username'}
                data-testid="login-identifier-input"
                className="w-full h-[42px] md:h-[50px] pl-10 md:pl-11 pr-4 rounded-xl md:rounded-2xl bg-[#EFEBE3] dark:bg-[#222521] border border-[#E5DED2] dark:border-[#343832] text-[13px] md:text-sm font-medium text-[#1D1C18] dark:text-[#F3F1EB] placeholder:text-[#7E7A71] dark:placeholder:text-[#8E897E] focus:outline-none focus:border-[#C8AD7F] focus:ring-2 focus:ring-[#C8AD7F]/30 dark:focus:border-[#C8AD7F] dark:focus:ring-[#C8AD7F]/40 transition-all"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 md:w-[18px] md:h-[18px] text-[#102A43] dark:text-[#E5C78E] absolute left-3.5 md:left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Kata Sandi"
                aria-label="Kata Sandi"
                className="w-full h-[42px] md:h-[50px] pl-10 md:pl-11 pr-11 rounded-xl md:rounded-2xl bg-[#EFEBE3] dark:bg-[#222521] border border-[#E5DED2] dark:border-[#343832] text-[13px] md:text-sm font-medium text-[#1D1C18] dark:text-[#F3F1EB] placeholder:text-[#7E7A71] dark:placeholder:text-[#8E897E] focus:outline-none focus:border-[#C8AD7F] focus:ring-2 focus:ring-[#C8AD7F]/30 dark:focus:border-[#C8AD7F] dark:focus:ring-[#C8AD7F]/40 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                className="w-9 h-9 md:w-10 md:h-10 absolute right-1 top-1/2 -translate-y-1/2 rounded-xl text-[#102A43]/70 hover:text-[#102A43] dark:text-[#E5C78E]/75 dark:hover:text-[#F5E8D0] flex items-center justify-center cursor-pointer transition-colors"
              >
                {showPassword ? (
                  <Eye className="w-4 h-4 md:w-[18px] md:h-[18px]" />
                ) : (
                  <EyeOff className="w-4 h-4 md:w-[18px] md:h-[18px]" />
                )}
              </button>
            </div>

            {mode === 'register' && (
              <div className="rounded-xl md:rounded-2xl bg-[#FAF6EC] dark:bg-[#222018] border border-[#E8DFA8] dark:border-[#4A3F20] px-3.5 py-2.5 flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      registerPin
                        ? 'bg-[#102A43] text-[#F3D88B]'
                        : 'bg-[#F3E9CE] dark:bg-[#332B18] text-[#9A7418] dark:text-[#E8C563]'
                    }`}
                  >
                    {registerPin ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-tight">
                      {registerPin ? 'PIN 6 Digit Siap Diaktifkan' : 'Atur PIN Baru (Opsional)'}
                    </p>
                    <p className="text-[11px] text-[#7A7468] dark:text-[#A39E93] leading-tight mt-0.5">
                      {registerPin
                        ? 'Aktif otomatis untuk login cepat di perangkat ini'
                        : 'Masuk lebih cepat pakai 6 digit angka'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setShowPinSetupModal(true)}
                    data-testid="register-setup-pin-btn"
                    className="h-8 px-3 rounded-xl bg-[#102A43] hover:bg-[#1B3A57] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-[11px] font-extrabold cursor-pointer transition-colors"
                  >
                    {registerPin ? 'Ubah' : 'Atur PIN'}
                  </button>
                  {registerPin && (
                    <button
                      type="button"
                      onClick={() => setRegisterPin('')}
                      aria-label="Hapus PIN"
                      className="w-8 h-8 rounded-xl bg-white/80 dark:bg-[#2B2E28] hover:bg-[#FDECEB] text-[#7A7468] hover:text-[#9A3A31] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isSigningIn}
              className="relative w-full h-[44px] md:h-[50px] px-5 rounded-xl md:rounded-2xl bg-[#102A43] hover:bg-[#1B3A57] active:scale-[0.99] text-white font-semibold text-[13px] md:text-sm flex items-center justify-center transition-all disabled:opacity-60 cursor-pointer shadow-sm group"
            >
              <span>
                {isSigningIn
                  ? 'Memproses...'
                  : mode === 'register'
                    ? 'Daftar ke CENDANA'
                    : 'Masuk ke CENDANA'}
              </span>
              <ChevronRight className="w-4 h-4 absolute right-4 text-[#C8AD7F] opacity-100 transition-transform group-hover:translate-x-0.5" />
            </button>
          </form>

          {/* Divider */}
          <div className="relative py-0 flex items-center justify-center">
            <div className="absolute inset-x-0 h-px bg-[#E5DED2] dark:bg-[#2C2F2B]" />
            <span className="relative bg-[#FAF8F3] md:bg-[#FFFDFA] dark:bg-[#121311] md:dark:bg-[#151714] px-3 text-[11px] md:text-xs font-medium text-[#5A574F] dark:text-[#9A9589]">
              atau lanjutkan dengan
            </span>
          </div>

          {/* Google Sign-In Button */}
          <button
            type="button"
            onClick={handleGoogle}
            disabled={isSigningIn}
            className="w-full h-[44px] md:h-[52px] px-5 rounded-xl md:rounded-2xl bg-white dark:bg-[#1C1F1B] hover:bg-[#F7F6F2] dark:hover:bg-[#242823] active:scale-[0.99] border border-[#E5DED2] dark:border-[#343832] text-[#1D1C18] dark:text-[#F3F1EB] font-semibold text-[13px] md:text-sm flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 cursor-pointer"
          >
            <svg
              className="w-[18px] h-[18px] md:w-[19px] md:h-[19px] shrink-0"
              viewBox="1 1 21.56 22"
              aria-hidden="true"
            >
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span className="leading-[1.2] whitespace-nowrap">
              {isSigningIn ? 'Menghubungkan...' : 'Masuk dengan Google'}
            </span>
          </button>

          {/* Toggle Login / Register + Interactive Demo Link */}
          <div className="text-center space-y-1 md:space-y-2 pt-0">
            <p className="text-[11px] md:text-[13px] text-[#081B2C] dark:text-[#8BE0A2] font-semibold leading-tight">
              {mode === 'login' ? (
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setLocalError(null);
                  }}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Belum punya akun? Daftar gratis
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="hover:underline underline-offset-4 cursor-pointer"
                >
                  Sudah punya akun? Masuk di sini
                </button>
              )}
            </p>

            <div>
              <button
                type="button"
                onClick={onDemoLogin}
                data-testid="demo-login-btn"
                className="text-[11px] md:text-xs font-medium text-[#7A7468] dark:text-[#A39E93] hover:text-[#1D1C18] dark:hover:text-[#F3F1EB] underline underline-offset-4 cursor-pointer transition-colors"
              >
                Coba Mode Demo Interaktif
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Footer: Developer Credit, Copyright, & Legal Links with Thin Champagne Divider */}
        <footer className="w-full max-w-[390px] mx-auto flex flex-col items-center justify-center text-center pt-2 sm:pt-3 pb-0.5 space-y-1.5 text-[10px] sm:text-[11px]">
          {/* Thin Champagne Divider */}
          <div
            className="w-full max-w-[240px] sm:max-w-[300px] h-px bg-gradient-to-r from-transparent via-[#C8AD7F]/45 to-transparent mb-0.5"
            aria-hidden="true"
          />

          {/* Designed & Developed by Kai Studio Project */}
          <p className="text-[#6B675E] dark:text-[#9A9589] leading-tight">
            Designed &amp; Developed by{' '}
            <span className="font-semibold text-[#102A43] dark:text-[#F3F1EB]">
              Kai Studio Project
            </span>
          </p>

          {/* Copyright */}
          <p className="text-[#7A7468] dark:text-[#8E897E] leading-tight">
            {APP_INFO.copyright}
          </p>

          {/* Legal Links (Terms, Privacy, Refund) */}
          <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-0.5">
            <button
              type="button"
              onClick={() => setActiveLegalModal('terms')}
              className="font-semibold text-[#102A43] dark:text-[#C8AD7F] hover:underline underline-offset-4 cursor-pointer"
            >
              Syarat &amp; Ketentuan
            </button>
            <span className="text-[#C8AD7F]/60 select-none">•</span>
            <button
              type="button"
              onClick={() => setActiveLegalModal('privacy')}
              className="font-semibold text-[#102A43] dark:text-[#C8AD7F] hover:underline underline-offset-4 cursor-pointer"
            >
              Kebijakan Privasi
            </button>
            <span className="text-[#C8AD7F]/60 select-none">•</span>
            <button
              type="button"
              onClick={() => setActiveLegalModal('refund')}
              className="font-semibold text-[#102A43] dark:text-[#C8AD7F] hover:underline underline-offset-4 cursor-pointer"
            >
              Refund
            </button>
          </div>
        </footer>
      </div>

      {/* RIGHT SHOWCASE PANEL (Web / Tablet / iPad Landscape >= md) */}
      <div className="hidden md:flex md:flex-1 bg-gradient-to-br from-[#102A43] via-[#1B3A57] to-[#081B2C] text-white p-10 lg:p-14 flex-col items-center justify-between relative overflow-hidden">
        {/* Subtle ambient gold background glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[22%] right-[12%] w-72 h-72 rounded-full bg-[#C8AD7F]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[10%] left-[8%] w-64 h-64 rounded-full bg-[#365A7C]/25 blur-3xl"
        />

        {/* Top Sync Badge */}
        <div className="relative z-10 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/[0.07] border border-white/15 backdrop-blur-md text-xs font-medium text-white/90">
          <ShieldCheck className="w-4 h-4 text-[#E5C78E] shrink-0" />
          <span>Data tersinkronisasi aman &amp; real-time</span>
        </div>

        {/* Center Floating Balance & Emergency Fund Visual */}
        <div className="relative z-10 w-full flex flex-col items-center justify-center my-auto py-6">
          <DashboardPreviewHero />
        </div>

        {/* Bottom Value Proposition */}
        <div className="relative z-10 max-w-[460px] text-center space-y-3">
          <h2 className="text-2xl lg:text-[32px] font-extrabold tracking-tight leading-[1.2] text-white [text-wrap:balance]">
            Kendali penuh atas Budget dan arus kasmu.
          </h2>
          <p className="text-xs lg:text-sm text-white/70 leading-relaxed">
            Pantau pemasukan, pengeluaran, catatan kasbon, hingga progres tabungan dalam satu
            dasbor yang bersih dan mudah dipahami.
          </p>
        </div>
      </div>

      {/* LEGAL POPUP MODAL (Terms, Privacy, Refund) */}
      {activeLegalModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl border border-[#E5DED2] dark:border-[#2E312C] space-y-4 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-[#E5DED2] dark:border-[#2E312C] pb-3 shrink-0">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                {activeLegalModal === 'terms'
                  ? 'Syarat & Ketentuan'
                  : activeLegalModal === 'privacy'
                  ? 'Kebijakan Privasi'
                  : 'Kebijakan Refund'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="w-8 h-8 rounded-full bg-[#F4F1EA] dark:bg-[#262924] flex items-center justify-center text-[#7A7468] dark:text-[#A39E93] hover:text-[#1F1D18] dark:hover:text-white cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto space-y-4 pr-1 flex-1 text-left">
              {(DEFAULT_LEGAL_DOCS[activeLegalModal] || []).map((section, idx) => (
                <div key={section.id || idx} className="space-y-1.5">
                  <h4 className="text-xs sm:text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    {section.title}
                  </h4>
                  <div className="space-y-1.5 pl-1">
                    {section.body.map((p, pIdx) => (
                      <p
                        key={pIdx}
                        className="text-xs text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed"
                      >
                        {p}
                      </p>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-3 border-t border-[#E5DED2] dark:border-[#2E312C] shrink-0">
              <button
                type="button"
                onClick={() => setActiveLegalModal(null)}
                className="w-full py-3 rounded-xl bg-[#102A43] hover:bg-[#1B3A57] text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer shadow-sm"
              >
                Mengerti
              </button>
            </div>
          </div>
        </div>
      )}

      {showPinLoginModal && savedDeviceUser && onPinLogin && (
        <PinLoginModal
          user={savedDeviceUser}
          onSuccess={(uid) => {
            setShowPinLoginModal(false);
            onPinLogin(uid);
          }}
          onClose={() => setShowPinLoginModal(false)}
        />
      )}

      {showPinSetupModal && (
        <PinSetupModal
          onConfirmPin={(pin) => {
            setRegisterPin(pin);
            setShowPinSetupModal(false);
          }}
          onClose={() => setShowPinSetupModal(false)}
        />
      )}
    </div>
  );
};
