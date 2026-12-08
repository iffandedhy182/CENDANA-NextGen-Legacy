import React, { useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'card' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  // Never render when already running as an installed standalone PWA
  if (isInstalled) return null;

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuideModal(true);
  };

  const buttonLabel = isIOS ? 'Pasang di iPhone / iPad' : 'Pasang Aplikasi CENDANA';
  const buttonDesc = isIOS
    ? 'Tambahkan ke Layar Utama Safari agar tampil layar penuh layaknya aplikasi native iOS'
    : 'Instal CENDANA di layar utama perangkat agar akses lebih cepat, presisi, dan tetap siap offline';

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleClick}
          data-testid="pwa-install-compact-btn"
          className="w-full py-2.5 px-3.5 rounded-xl bg-[#EAF3EC] dark:bg-[#1E3324] hover:bg-[#DCECE0] dark:hover:bg-[#26412D] text-xs font-bold text-[#081B2C] dark:text-[#8BE0A2] flex items-center justify-between cursor-pointer transition-colors"
        >
          <span className="flex items-center gap-2">
            <Download className="w-4 h-4 shrink-0" />
            <span>{buttonLabel}</span>
          </span>
          <span className="text-[11px] opacity-75">PWA ›</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          data-testid="pwa-install-card-btn"
          className="text-left bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#C8AD7F] dark:hover:border-[#4A4E44] rounded-3xl p-5 flex items-start gap-4 transition-all cursor-pointer"
        >
          <span className="w-12 h-12 rounded-2xl bg-[#102A43] text-white flex items-center justify-center shrink-0">
            <Smartphone className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                {buttonLabel}
              </h2>
              <span className="text-[11px] font-extrabold text-[#081B2C] dark:text-[#8BE0A2]">
                PWA
              </span>
            </div>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-relaxed">
              {buttonDesc}
            </p>
          </div>
        </button>
      )}

      {/* Guided iOS / Browser Install Instructions Modal */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuideModal(false);
          }}
        >
          <div className="bg-white dark:bg-[#1B1D1A] border border-transparent dark:border-[#2E312C] w-full sm:max-w-[420px] rounded-t-3xl sm:rounded-3xl p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#102A43] text-white flex items-center justify-center shrink-0">
                  <Smartphone className="w-4 h-4" />
                </span>
                <div>
                  <h3
                    id="pwa-guide-title"
                    className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
                  >
                    Pasang CENDANA di Layar Utama
                  </h3>
                  <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                    Tampilan layar penuh presisi layaknya aplikasi native
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Tutup panduan pasang aplikasi"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs sm:text-sm text-[#4A463E] dark:text-[#C8C3B8]">
              <div className="rounded-2xl bg-[#F7F5F0] dark:bg-[#232622] p-4 space-y-3">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#081B2C] dark:text-[#8BE0A2]">
                  iPhone / iPad (Safari iOS)
                </p>
                <ol className="space-y-2.5 text-xs leading-relaxed">
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#102A43] text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <span>
                      Buka CENDANA di browser <strong>Safari</strong>, lalu ketuk ikon{' '}
                      <Share className="w-3.5 h-3.5 inline-block mx-0.5 text-[#081B2C] dark:text-[#8BE0A2]" />{' '}
                      <strong>Bagikan (Share)</strong> di bar bawah layar.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#102A43] text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <span>
                      Gulir ke bawah dan pilih{' '}
                      <PlusSquare className="w-3.5 h-3.5 inline-block mx-0.5 text-[#081B2C] dark:text-[#8BE0A2]" />{' '}
                      <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <span className="w-5 h-5 rounded-full bg-[#102A43] text-white font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <span>
                      Ketuk <strong>Tambah (Add)</strong> di pojok kanan atas untuk menjalankan
                      CENDANA dalam mode layar penuh tanpa bar browser.
                    </span>
                  </li>
                </ol>
              </div>

              {!isIOS && (
                <div className="rounded-2xl bg-[#FAF8F2] dark:bg-[#22251F] border border-[#EAE6DC] dark:border-[#323630] p-4 space-y-1.5">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#8C6D1F] dark:text-[#E2BC59]">
                    Android / Desktop (Chrome &amp; Edge)
                  </p>
                  <p className="text-xs leading-relaxed">
                    Ketuk ikon <strong>Install</strong> di bilah alamat browser atau buka menu{' '}
                    <strong>⋮ → Tambahkan ke layar utama / Install app</strong>.
                  </p>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-3.5 rounded-2xl bg-[#102A43] hover:bg-[#23402A] text-white text-sm font-bold cursor-pointer transition-colors"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </>
  );
};
