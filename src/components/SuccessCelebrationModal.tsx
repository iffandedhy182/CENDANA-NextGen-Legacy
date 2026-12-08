import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Sparkles, Trophy } from 'lucide-react';

interface SuccessCelebrationModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  type?: 'transaction' | 'goal' | 'success';
  onClose: () => void;
}

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  delay: number;
  color: string;
  shape: 'dot' | 'pill' | 'diamond';
}

const CONFETTI_PIECES: ConfettiPiece[] = [
  { id: 0, x: -112, y: -88, rotate: -145, scale: 1, delay: 0.04, color: '#F5D67B', shape: 'pill' },
  { id: 1, x: -78, y: -116, rotate: 95, scale: 0.9, delay: 0.06, color: '#6EE7B7', shape: 'dot' },
  { id: 2, x: -34, y: -124, rotate: -60, scale: 1.05, delay: 0.02, color: '#FDE68A', shape: 'diamond' },
  { id: 3, x: 18, y: -128, rotate: 120, scale: 0.95, delay: 0.05, color: '#34D399', shape: 'pill' },
  { id: 4, x: 68, y: -112, rotate: -110, scale: 1, delay: 0.03, color: '#FBBF24', shape: 'dot' },
  { id: 5, x: 108, y: -82, rotate: 155, scale: 0.95, delay: 0.07, color: '#A7F3D0', shape: 'pill' },
  { id: 6, x: 126, y: -34, rotate: 75, scale: 0.85, delay: 0.08, color: '#E6C76B', shape: 'diamond' },
  { id: 7, x: 118, y: 26, rotate: -135, scale: 0.9, delay: 0.09, color: '#4ADE80', shape: 'dot' },
  { id: 8, x: 92, y: 74, rotate: 110, scale: 0.85, delay: 0.1, color: '#FEF08A', shape: 'pill' },
  { id: 9, x: -122, y: -32, rotate: 140, scale: 0.9, delay: 0.06, color: '#86EFAC', shape: 'diamond' },
  { id: 10, x: -116, y: 28, rotate: -85, scale: 0.95, delay: 0.08, color: '#F59E0B', shape: 'pill' },
  { id: 11, x: -88, y: 78, rotate: 125, scale: 0.85, delay: 0.11, color: '#FDE68A', shape: 'dot' },
  { id: 12, x: -48, y: -74, rotate: 45, scale: 0.75, delay: 0.05, color: '#FFFFFF', shape: 'dot' },
  { id: 13, x: 52, y: -68, rotate: -45, scale: 0.8, delay: 0.07, color: '#FFFFFF', shape: 'diamond' },
  { id: 14, x: -64, y: 42, rotate: 65, scale: 0.75, delay: 0.12, color: '#34D399', shape: 'dot' },
  { id: 15, x: 64, y: 44, rotate: -70, scale: 0.8, delay: 0.12, color: '#F5D67B', shape: 'dot' },
];

const AUTO_CLOSE_MS = 2800;

export const SuccessCelebrationModal: React.FC<SuccessCelebrationModalProps> = ({
  isOpen,
  title,
  message,
  type = 'transaction',
  onClose,
}) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!isOpen) return;
    const timer = window.setTimeout(() => {
      onClose();
    }, AUTO_CLOSE_MS);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const isGoal = type === 'goal';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="success-celebration-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="success-celebration-title"
          data-testid="success-celebration-modal"
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/45 backdrop-blur-[3px]"
        >
          <motion.div
            key="success-celebration-card"
            initial={
              prefersReducedMotion
                ? { opacity: 0, scale: 0.96 }
                : { opacity: 0, scale: 0.74, y: 26 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              prefersReducedMotion
                ? { opacity: 0, scale: 0.96 }
                : { opacity: 0, scale: 0.88, y: 12 }
            }
            transition={{ type: 'spring', damping: 20, stiffness: 320, mass: 0.85 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[356px] rounded-[28px] bg-gradient-to-b from-[#1D3F29] via-[#173322] to-[#12281A] dark:from-[#183423] dark:via-[#13291B] dark:to-[#0E2015] border-2 border-[#E6C76B]/90 p-6 pb-5 text-center shadow-[0_24px_60px_rgba(0,0,0,0.55)] overflow-hidden"
          >
            {/* Ambient radial glow */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: 1, scale: 1.1 }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 w-48 h-48 rounded-full bg-[#E6C76B]/22 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -right-12 w-36 h-36 rounded-full bg-[#4ADE80]/18 blur-2xl"
            />

            {/* Glossy sheen sweep across the celebration card */}
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ x: '-140%', opacity: 0 }}
                animate={{ x: '180%', opacity: [0, 0.32, 0] }}
                transition={{ duration: 0.9, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="pointer-events-none absolute inset-y-0 w-24 -skew-x-18 bg-gradient-to-r from-transparent via-[#FFF6D6]/50 to-transparent"
              />
            )}

            <div className="relative z-10 flex flex-col items-center">
              {/* Medallion + Confetti Burst + Concentric Ripple Rings */}
              <div className="relative flex items-center justify-center w-24 h-24 mb-2">
                {!prefersReducedMotion && (
                  <>
                    {/* Outer expanding ripple ring 1 */}
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.55, opacity: 0.75 }}
                      animate={{ scale: 1.75, opacity: 0 }}
                      transition={{ duration: 0.85, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute w-16 h-16 rounded-full border-2 border-[#E6C76B]/80"
                    />
                    {/* Outer expanding ripple ring 2 */}
                    <motion.span
                      aria-hidden="true"
                      initial={{ scale: 0.6, opacity: 0.55 }}
                      animate={{ scale: 2.05, opacity: 0 }}
                      transition={{ duration: 1.05, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="pointer-events-none absolute w-16 h-16 rounded-full border border-[#6EE7B7]/65"
                    />

                    {/* Radial confetti burst particles */}
                    {CONFETTI_PIECES.map((piece) => (
                      <motion.span
                        key={piece.id}
                        aria-hidden="true"
                        initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                        animate={{
                          x: piece.x,
                          y: piece.y,
                          scale: [0, piece.scale * 1.15, piece.scale * 0.85, 0],
                          opacity: [0, 1, 1, 0],
                          rotate: piece.rotate,
                        }}
                        transition={{
                          duration: 0.95,
                          delay: piece.delay,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        style={{ backgroundColor: piece.color }}
                        className={`pointer-events-none absolute ${
                          piece.shape === 'pill'
                            ? 'w-2.5 h-1 rounded-full'
                            : piece.shape === 'diamond'
                              ? 'w-2 h-2 rotate-45 rounded-[2px]'
                              : 'w-2 h-2 rounded-full'
                        }`}
                      />
                    ))}
                  </>
                )}

                {/* Golden Center Emblem */}
                <motion.div
                  initial={prefersReducedMotion ? { scale: 0.9, opacity: 0 } : { scale: 0, rotate: -24 }}
                  animate={
                    prefersReducedMotion
                      ? { scale: 1, opacity: 1 }
                      : { scale: [0, 1.14, 0.96, 1], rotate: [-24, 6, -2, 0] }
                  }
                  transition={{
                    duration: 0.52,
                    delay: 0.04,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="relative w-16 h-16 rounded-full bg-gradient-to-b from-[#FFF5CC] via-[#E6C76B] to-[#B89034] flex items-center justify-center shadow-[0_10px_28px_rgba(230,199,107,0.5),inset_0_2px_2px_rgba(255,255,255,0.65)]"
                >
                  {isGoal ? (
                    <motion.div
                      initial={prefersReducedMotion ? {} : { scale: 0.4, rotate: -18 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', damping: 12, stiffness: 260, delay: 0.16 }}
                    >
                      <Trophy className="w-8 h-8 text-[#16311F] stroke-[2.4]" />
                    </motion.div>
                  ) : prefersReducedMotion ? (
                    <Check className="w-8 h-8 text-[#16311F] stroke-[3]" />
                  ) : (
                    <svg
                      viewBox="0 0 36 36"
                      className="w-9 h-9"
                      fill="none"
                      aria-hidden="true"
                    >
                      <motion.path
                        d="M9.5 18.8L15.2 24.4L26.8 12.2"
                        stroke="#16311F"
                        strokeWidth="3.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        initial={{ pathLength: 0, opacity: 0.4 }}
                        animate={{ pathLength: 1, opacity: 1 }}
                        transition={{
                          duration: 0.42,
                          delay: 0.18,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                      />
                    </svg>
                  )}
                </motion.div>
              </div>

              {/* Copy block */}
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.14, duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-1.5"
              >
                <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-bold tracking-[0.06em] uppercase text-[#F5DE93]">
                  <Sparkles className="w-3.5 h-3.5 text-[#E6C76B]" />
                  <span>{isGoal ? 'Pencapaian Target' : 'Transaksi Tercatat'}</span>
                </p>
                <h3
                  id="success-celebration-title"
                  className="text-lg font-extrabold text-white tracking-tight text-balance leading-snug"
                >
                  {title}
                </h3>
                <p className="text-xs text-[#E2ECE5]/90 leading-relaxed max-w-[270px] mx-auto">
                  {message}
                </p>
              </motion.div>

              {/* CTA button */}
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.22, duration: 0.28 }}
                className="w-full mt-5 pt-3.5 border-t border-white/10 flex justify-center"
              >
                <motion.button
                  type="button"
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.03 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.96 }}
                  onClick={onClose}
                  className="min-h-[40px] px-6 py-2 rounded-xl bg-gradient-to-r from-[#F1D57C] via-[#E6C76B] to-[#CFA342] text-[#142B1D] text-xs font-extrabold shadow-[0_6px_18px_rgba(230,199,107,0.32)] hover:brightness-105 transition-all cursor-pointer"
                >
                  OK, Mantap!
                </motion.button>
              </motion.div>
            </div>

            {/* Smooth auto-close timer bar */}
            {!prefersReducedMotion && (
              <motion.div
                aria-hidden="true"
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: AUTO_CLOSE_MS / 1000, ease: 'linear' }}
                style={{ transformOrigin: 'left center' }}
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-gradient-to-r from-[#6EE7B7] via-[#E6C76B] to-[#F5D67B]"
              />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
