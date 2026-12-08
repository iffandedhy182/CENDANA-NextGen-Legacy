import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Delete, ShieldCheck, X } from 'lucide-react';
import { PIN_LENGTH } from '../utils/pinLock';

interface PinSetupModalProps {
  onConfirmPin: (pin: string) => void;
  onClose: () => void;
}

const KEYPAD_ROWS: Array<Array<string>> = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['clear', '0', 'backspace'],
];

export const PinSetupModal: React.FC<PinSetupModalProps> = ({
  onConfirmPin,
  onClose,
}) => {
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [firstPin, setFirstPin] = useState('');
  const [digits, setDigits] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleDigitInput = useCallback(
    (digit: string) => {
      setErrorMsg(null);
      setDigits((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = `${prev}${digit}`;
        if (next.length === PIN_LENGTH) {
          if (step === 'create') {
            setFirstPin(next);
            setStep('confirm');
            return '';
          }
          if (next === firstPin) {
            onConfirmPin(next);
            return '';
          }
          setErrorMsg('Konfirmasi PIN tidak cocok. Silakan ulangi.');
          return '';
        }
        return next;
      });
    },
    [firstPin, onConfirmPin, step]
  );

  const handleBackspace = useCallback(() => {
    setErrorMsg(null);
    setDigits((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    setErrorMsg(null);
    setDigits('');
  }, []);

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
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleDigitInput, onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-setup-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#EAE6DC] dark:border-[#2E312C] space-y-5 relative">
        {step === 'confirm' && (
          <button
            type="button"
            onClick={() => {
              setStep('create');
              setFirstPin('');
              setDigits('');
              setErrorMsg(null);
            }}
            aria-label="Kembali ke langkah buat PIN"
            className="absolute top-4 left-4 w-8 h-8 rounded-full bg-[#F4F1EA] dark:bg-[#262924] flex items-center justify-center text-[#7A7468] dark:text-[#A39E93] hover:text-[#1F1D18] dark:hover:text-white cursor-pointer transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup"
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F4F1EA] dark:bg-[#262924] flex items-center justify-center text-[#7A7468] dark:text-[#A39E93] hover:text-[#1F1D18] dark:hover:text-white cursor-pointer transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Top Header */}
        <div className="flex flex-col items-center text-center space-y-3 pt-2">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF6EC] dark:bg-[#2A261C] border border-[#E8DFA8] dark:border-[#52441D] flex items-center justify-center text-[#102A43] dark:text-[#E2BC59] shadow-inner">
            <ShieldCheck className="w-7 h-7" />
          </div>

          <div className="space-y-1">
            <h3
              id="pin-setup-modal-title"
              className="text-lg font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]"
            >
              {step === 'create' ? 'Buat PIN Akun Pribadi' : 'Konfirmasi PIN 6 Digit'}
            </h3>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93] max-w-[260px] leading-relaxed">
              {step === 'create'
                ? 'Masukkan 6 digit angka untuk login cepat dan melindungi akun barumu.'
                : 'Masukkan kembali 6 digit PIN yang sama untuk konfirmasi.'}
            </p>
          </div>
        </div>

        {/* 6 PIN Indicator Dots (KasBon emerald gradient + gold border) */}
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
            {errorMsg ? (
              <p className="text-xs font-bold text-[#9A3A31] dark:text-[#F5B0A8]">
                {errorMsg}
              </p>
            ) : (
              <p className="text-[11px] font-semibold text-[#8C867A] dark:text-[#8E897E]">
                {step === 'create' ? 'Langkah 1 dari 2' : 'Langkah 2 dari 2'}
              </p>
            )}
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
                  disabled={digits.length === 0}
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
                  disabled={digits.length === 0}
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
                onClick={() => handleDigitInput(key)}
                className="h-12 rounded-2xl bg-[#FAF8F3] dark:bg-[#222521] border border-[#E5DFD2] dark:border-[#323630] hover:border-[#102A43] dark:hover:border-[#C8AD7F] active:scale-95 text-lg font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs flex items-center justify-center transition-all cursor-pointer"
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
