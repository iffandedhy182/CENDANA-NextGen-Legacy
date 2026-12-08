import React, { useCallback, useEffect, useState } from 'react';
import { Delete, Lock, LogOut, ShieldCheck } from 'lucide-react';
import { KasBonLogo } from './KasBonLogo';
import {
  PIN_COOLDOWN_SECONDS,
  PIN_LENGTH,
  PIN_MAX_ATTEMPTS,
  verifySixDigitPin,
} from '../utils/pinLock';

interface PinLockOverlayProps {
  uid: string;
  displayName: string;
  email: string;
  avatarSrc: string;
  onUnlock: () => void;
  onForgotPinLogout: () => Promise<void>;
}

const KEYPAD_ROWS: Array<Array<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'backspace'],
];

export const PinLockOverlay: React.FC<PinLockOverlayProps> = ({
  uid,
  displayName,
  email,
  avatarSrc,
  onUnlock,
  onForgotPinLogout,
}) => {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedCount, setFailedCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    if (cooldownSec <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSec]);

  const submitPin = useCallback(
    async (candidate: string) => {
      if (verifying || cooldownSec > 0) return;
      setVerifying(true);
      try {
        const ok = await verifySixDigitPin(uid, candidate);
        if (ok) {
          setDigits('');
          setErrorMsg(null);
          setFailedCount(0);
          onUnlock();
          return;
        }
        const nextFails = failedCount + 1;
        setFailedCount(nextFails);
        setDigits('');
        if (nextFails >= PIN_MAX_ATTEMPTS) {
          setCooldownSec(PIN_COOLDOWN_SECONDS);
          setFailedCount(0);
          setErrorMsg(
            `Terlalu banyak percobaan salah. Coba lagi dalam ${PIN_COOLDOWN_SECONDS} detik.`
          );
        } else {
          setErrorMsg(
            `PIN salah. Sisa percobaan: ${PIN_MAX_ATTEMPTS - nextFails} kali.`
          );
        }
      } finally {
        setVerifying(false);
      }
    },
    [cooldownSec, failedCount, onUnlock, uid, verifying]
  );

  const handleDigitInput = useCallback(
    (digit: string) => {
      if (verifying || cooldownSec > 0) return;
      setErrorMsg(null);
      setDigits((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = `${prev}${digit}`;
        if (next.length === PIN_LENGTH) {
          void submitPin(next);
        }
        return next;
      });
    },
    [cooldownSec, submitPin, verifying]
  );

  const handleBackspace = useCallback(() => {
    if (verifying || cooldownSec > 0) return;
    setErrorMsg(null);
    setDigits((prev) => prev.slice(0, -1));
  }, [cooldownSec, verifying]);

  const handleClear = useCallback(() => {
    if (verifying || cooldownSec > 0) return;
    setErrorMsg(null);
    setDigits('');
  }, [cooldownSec, verifying]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^\d$/.test(e.key)) {
        e.preventDefault();
        handleDigitInput(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleClear, handleDigitInput]);

  return (
    <div
      data-testid="pin-lock-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-lock-title"
      className="fixed inset-0 z-[90] bg-[var(--kb-bg)] dark:bg-[#121311] text-[#1F1D18] dark:text-[#F3F1EB] flex flex-col items-center justify-center p-5 overflow-y-auto"
    >
      <div className="w-full max-w-[360px] mx-auto space-y-6">
        {/* Brand & User Identity */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex items-center gap-2">
            <KasBonLogo size="sm" />
            <span className="text-base font-extrabold tracking-tight">CENDANA</span>
          </div>

          <div className="relative w-16 h-16 rounded-full p-0.5 bg-gradient-to-br from-[#E8D59B] to-[#C8AD7F] shadow-md">
            <img
              src={avatarSrc}
              alt={displayName}
              referrerPolicy="no-referrer"
              className="w-full h-full rounded-full object-cover bg-[#FAF6EC]"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full bg-[#102A43] text-[#E8D59B] border-2 border-[var(--kb-bg)] dark:border-[#121311] flex items-center justify-center">
              <Lock className="w-3 h-3" />
            </span>
          </div>

          <div className="space-y-0.5">
            <h1 id="pin-lock-title" className="text-lg font-extrabold tracking-tight">
              Masukkan PIN 6 Digit
            </h1>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
              {displayName} · <span className="break-all">{email}</span>
            </p>
          </div>
        </div>

        {/* 6 PIN Dots */}
        <div className="space-y-2.5">
          <div
            aria-label={`PIN terisi ${digits.length} dari ${PIN_LENGTH} digit`}
            className="flex items-center justify-center gap-3.5 py-2"
          >
            {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
              const filled = idx < digits.length;
              return (
                <span
                  key={idx}
                  className={`rounded-full transition-all duration-150 ${
                    filled
                      ? 'w-4 h-4 bg-gradient-to-br from-[#102A43] via-[#102A43] to-[#102A43] border-[2.5px] border-[#DFC082] dark:border-[#E5C468] shadow-[0_2px_6px_rgba(196,154,43,0.32)] scale-110'
                      : 'w-3.5 h-3.5 bg-white dark:bg-[#1E211D] border-2 border-[#C7C0B2] dark:border-[#494E46]'
                  }`}
                />
              );
            })}
          </div>

          <div className="min-h-[24px] flex items-center justify-center text-center">
            {cooldownSec > 0 ? (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8]">
                Terkunci sementara · coba lagi dalam {cooldownSec} detik
              </p>
            ) : errorMsg ? (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8]">
                {errorMsg}
              </p>
            ) : (
              <p className="text-[11px] text-[#8C867A] dark:text-[#8E897E] inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-[#102A43] dark:text-[#7BC48B]" />
                <span>Akses cepat &amp; aman di perangkat ini</span>
              </p>
            )}
          </div>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-3">
          {KEYPAD_ROWS.flat().map((key) => {
            if (key === 'clear') {
              return (
                <button
                  key={key}
                  type="button"
                  disabled={verifying || cooldownSec > 0 || digits.length === 0}
                  onClick={handleClear}
                  className="h-14 rounded-2xl bg-transparent hover:bg-[#F4F1EA] dark:hover:bg-[#1E211D] text-xs font-bold text-[#6B665B] dark:text-[#A39E93] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35"
                >
                  Hapus
                </button>
              );
            }
            if (key === 'backspace') {
              return (
                <button
                  key={key}
                  type="button"
                  aria-label="Hapus satu angka"
                  disabled={verifying || cooldownSec > 0 || digits.length === 0}
                  onClick={handleBackspace}
                  className="h-14 rounded-2xl bg-transparent hover:bg-[#F4F1EA] dark:hover:bg-[#1E211D] text-[#4A463E] dark:text-[#D5D1C8] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35"
                >
                  <Delete className="w-5 h-5" />
                </button>
              );
            }
            return (
              <button
                key={key}
                type="button"
                disabled={verifying || cooldownSec > 0}
                onClick={() => handleDigitInput(key)}
                data-testid={`pin-key-${key}`}
                className="h-14 rounded-2xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#102A43] dark:hover:border-[#C8AD7F] active:scale-95 text-xl font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] shadow-[0_1px_2px_rgba(31,29,24,0.04)] flex items-center justify-center transition-all cursor-pointer disabled:opacity-40"
              >
                {key}
              </button>
            );
          })}
        </div>

        {/* Forgot PIN Fallback */}
        <div className="pt-1 text-center">
          <button
            type="button"
            disabled={loggingOut}
            onClick={async () => {
              setLoggingOut(true);
              try {
                await onForgotPinLogout();
              } finally {
                setLoggingOut(false);
              }
            }}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B665B] dark:text-[#A39E93] hover:text-[#9A3A31] dark:hover:text-[#F5B0A8] transition-colors cursor-pointer disabled:opacity-50"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{loggingOut ? 'Mengeluarkan akun...' : 'Lupa PIN? Keluar & Login Ulang'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
