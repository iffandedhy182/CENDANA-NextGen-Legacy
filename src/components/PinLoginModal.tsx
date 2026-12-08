import React, { useCallback, useEffect, useState } from 'react';
import { Delete, ShieldCheck, X } from 'lucide-react';
import {
  PIN_COOLDOWN_SECONDS,
  PIN_LENGTH,
  PIN_MAX_ATTEMPTS,
  verifySixDigitPin,
} from '../utils/pinLock';

interface PinLoginModalProps {
  user: {
    uid: string;
    displayName: string;
    email: string;
    avatarSrc: string;
  };
  onSuccess: (uid: string) => void;
  onClose: () => void;
}

const KEYPAD_ROWS: Array<Array<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'backspace'],
];

export const PinLoginModal: React.FC<PinLoginModalProps> = ({
  user,
  onSuccess,
  onClose,
}) => {
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [failedCount, setFailedCount] = useState(0);
  const [cooldownSec, setCooldownSec] = useState(0);
  const [verifying, setVerifying] = useState(false);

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
        const ok = await verifySixDigitPin(user.uid, candidate);
        if (ok) {
          setDigits('');
          setErrorMsg(null);
          setFailedCount(0);
          onSuccess(user.uid);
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
    [cooldownSec, failedCount, onSuccess, user.uid, verifying]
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-login-modal-title"
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#EAE6DC] dark:border-[#2E312C] space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F4F1EA] dark:bg-[#262924] flex items-center justify-center text-[#7A7468] dark:text-[#A39E93] hover:text-[#1F1D18] dark:hover:text-white cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Header & User Avatar */}
        <div className="flex flex-col items-center text-center space-y-3 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF6EC] dark:bg-[#2A261C] border border-[#E8DFA8] dark:border-[#52441D] flex items-center justify-center text-[#C8AD7F] shadow-inner">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h3 id="pin-login-modal-title" className="text-lg font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
              Masuk Cepat dengan PIN
            </h3>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93] max-w-[260px] leading-relaxed">
              Masukkan 6 digit PIN perangkat untuk masuk ke akun <strong className="text-[#1F1D18] dark:text-[#F3F1EB]">{user.displayName}</strong>.
            </p>
          </div>
        </div>

        {/* 6 PIN Indicator Dots */}
        <div className="space-y-2">
          <div
            aria-label={`PIN terisi ${digits.length} dari ${PIN_LENGTH} digit`}
            className="flex items-center justify-center gap-3.5 py-1"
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

          <div className="min-h-[22px] flex items-center justify-center text-center">
            {cooldownSec > 0 ? (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8]">
                Terkunci sementara · {cooldownSec} detik
              </p>
            ) : errorMsg ? (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8]">
                {errorMsg}
              </p>
            ) : null}
          </div>
        </div>

        {/* Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {KEYPAD_ROWS.flat().map((key) => {
            if (key === 'clear') {
              return (
                <button
                  key={key}
                  type="button"
                  disabled={verifying || cooldownSec > 0 || digits.length === 0}
                  onClick={handleClear}
                  className="h-12 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE4D7] text-xs font-bold text-[#6B665B] dark:text-[#A39E93] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35"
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
                  className="h-12 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE4D7] text-[#4A463E] dark:text-[#D5D1C8] flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35"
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
                className="h-12 rounded-2xl bg-[#FAF8F3] dark:bg-[#222521] border border-[#E5DFD2] dark:border-[#323630] hover:border-[#102A43] dark:hover:border-[#C8AD7F] active:scale-95 text-lg font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs flex items-center justify-center transition-all cursor-pointer disabled:opacity-40"
              >
                {key}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
