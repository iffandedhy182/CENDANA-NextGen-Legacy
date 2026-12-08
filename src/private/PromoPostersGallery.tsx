import React, { useState } from 'react';
import {
  Check,
  Download,
  Image as ImageIcon,
  Loader2,
  Maximize2,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import posterFiturLengkapImg from '../assets/images/poster_promo_fitur_v3_1795953545213.jpg';
import posterSorayaAiImg from '../assets/images/poster_promo_soraya_v3_1795953546853.jpg';
import posterKasbonProImg from '../assets/images/poster_promo_pro_v3_1795953549960.jpg';

export interface PromoPosterItem {
  id: string;
  title: string;
  badge: string;
  subtitle: string;
  fileName: string;
  src: string;
}

export const KASBON_PROMO_POSTERS: PromoPosterItem[] = [
  {
    id: 'fitur-lengkap',
    title: 'Poster 1 · Fitur Lengkap CENDANA',
    badge: 'Emerald & Gold · 9:16 JPG',
    subtitle:
      'Menampilkan Soraya AI bersama seluruh fitur unggulan: Soraya AI Advisor (Chat & Suara), Multi-Wallet Bank & E-Wallet, Budget & Laporan PDF, NabungYuk & Dana Aset, serta Pengingat Tagihan & Pinjaman.',
    fileName: 'kasbon-poster-fitur-lengkap-9x16.jpg',
    src: posterFiturLengkapImg,
  },
  {
    id: 'soraya-ai-smart',
    title: 'Poster 2 · Catat Cukup Ngobrol (Soraya AI)',
    badge: 'Ivory Story · 9:16 JPG',
    subtitle:
      'Desain terang khusus Instagram Story & WhatsApp Status dengan pose Soraya AI memegang aplikasi CENDANA, contoh catat suara otomatis, dan 6 kartu fitur unggulan.',
    fileName: 'kasbon-poster-soraya-ai-9x16.jpg',
    src: posterSorayaAiImg,
  },
  {
    id: 'upgrade-kasbon-pro',
    title: 'Poster 3 · Upgrade CENDANA Pro',
    badge: 'Luxury Pro · 9:16 JPG',
    subtitle:
      'Poster promosi premium bertema hijau zamrud & emas untuk kampanye CENDANA Pro, menyorot checklist 6 keunggulan utama termasuk Sinkronisasi Cloud & Avatar Eksklusif.',
    fileName: 'kasbon-poster-kasbon-pro-9x16.jpg',
    src: posterKasbonProImg,
  },
];

async function downloadImageAsJpg(src: string, fileName: string): Promise<void> {
  const safeName = fileName.toLowerCase().endsWith('.jpg') ? fileName : `${fileName}.jpg`;
  try {
    const res = await fetch(src);
    if (!res.ok) throw new Error('Gagal membaca berkas poster.');
    const blob = await res.blob();
    const jpgBlob =
      blob.type === 'image/jpeg'
        ? blob
        : await new Promise<Blob>((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            const tempUrl = URL.createObjectURL(blob);
            img.onload = () => {
              try {
                const canvas = document.createElement('canvas');
                canvas.width = img.naturalWidth || 1080;
                canvas.height = img.naturalHeight || 1920;
                const ctx = canvas.getContext('2d');
                if (!ctx) throw new Error('Canvas tidak tersedia.');
                ctx.fillStyle = '#1A2F23';
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0);
                canvas.toBlob(
                  (out) => {
                    URL.revokeObjectURL(tempUrl);
                    if (out) resolve(out);
                    else reject(new Error('Gagal mengonversi ke JPG.'));
                  },
                  'image/jpeg',
                  0.95
                );
              } catch (e) {
                URL.revokeObjectURL(tempUrl);
                reject(e);
              }
            };
            img.onerror = () => {
              URL.revokeObjectURL(tempUrl);
              reject(new Error('Gagal memuat gambar poster.'));
            };
            img.src = tempUrl;
          });

    const objectUrl = URL.createObjectURL(jpgBlob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = safeName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  } catch {
    const fallbackLink = document.createElement('a');
    fallbackLink.href = src;
    fallbackLink.download = safeName;
    document.body.appendChild(fallbackLink);
    fallbackLink.click();
    fallbackLink.remove();
  }
}

interface PromoPostersGalleryProps {
  onNotify: (msg: string) => void;
}

export const PromoPostersGallery: React.FC<PromoPostersGalleryProps> = ({ onNotify }) => {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [downloadedIds, setDownloadedIds] = useState<Record<string, boolean>>({});
  const [previewPoster, setPreviewPoster] = useState<PromoPosterItem | null>(null);

  const handleDownloadOne = async (poster: PromoPosterItem) => {
    setDownloadingId(poster.id);
    try {
      await downloadImageAsJpg(poster.src, poster.fileName);
      setDownloadedIds((prev) => ({ ...prev, [poster.id]: true }));
      onNotify(`Berhasil mengunduh ${poster.fileName}`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunduh poster JPG.');
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadAll = async () => {
    setDownloadingAll(true);
    try {
      for (let i = 0; i < KASBON_PROMO_POSTERS.length; i++) {
        const poster = KASBON_PROMO_POSTERS[i];
        await downloadImageAsJpg(poster.src, poster.fileName);
        setDownloadedIds((prev) => ({ ...prev, [poster.id]: true }));
        if (i < KASBON_PROMO_POSTERS.length - 1) {
          await new Promise((r) => window.setTimeout(r, 350));
        }
      }
      onNotify('Semua 3 poster promosi smartphone (.JPG) berhasil diunduh!');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal mengunduh semua poster.');
    } finally {
      setDownloadingAll(false);
    }
  };

  return (
    <section className="space-y-4" data-testid="promo-posters-gallery">
      {/* Header Banner */}
      <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#102A43] dark:text-[#E2BC59]">
            <Smartphone className="w-3.5 h-3.5" />
            <span>Format Smartphone 9:16 · Siap Posting Story / Reels / WA Status</span>
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] flex items-center gap-2">
            <ImageIcon className="w-4 h-4 text-[#C8AD7F]" />
            <span>Koleksi Poster Promosi CENDANA (JPG)</span>
          </h2>
          <p className="text-xs text-[#6B665B] dark:text-[#9A9589] max-w-2xl leading-relaxed">
            3 desain poster vertikal ukuran smartphone menampilkan maskot resmi <strong>Soraya AI</strong> dan seluruh fitur unggulan CENDANA. Klik gambar untuk melihat ukuran penuh atau langsung unduh dalam format <strong>.JPG</strong>.
          </p>
        </div>

        <button
          type="button"
          disabled={downloadingAll || Boolean(downloadingId)}
          onClick={() => void handleDownloadAll()}
          data-testid="download-all-posters-btn"
          className="h-10 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:opacity-95 text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:opacity-60 shadow-xs"
        >
          {downloadingAll ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Download className="w-4 h-4" />
          )}
          <span>{downloadingAll ? 'Mengunduh 3 JPG...' : 'Unduh Semua (3 JPG)'}</span>
        </button>
      </div>

      {/* 3-Column Smartphone Poster Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {KASBON_PROMO_POSTERS.map((poster) => {
          const isBusy = downloadingId === poster.id;
          const isDone = Boolean(downloadedIds[poster.id]);
          return (
            <article
              key={poster.id}
              data-testid={`promo-poster-card-${poster.id}`}
              className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] overflow-hidden flex flex-col shadow-xs"
            >
              {/* 9:16 Smartphone Preview */}
              <div className="p-3 pb-0">
                <button
                  type="button"
                  onClick={() => setPreviewPoster(poster)}
                  aria-label={`Perbesar ${poster.title}`}
                  className="group relative w-full aspect-[9/16] rounded-2xl overflow-hidden border border-[#E5E0D5] dark:border-[#32362F] bg-[#16271D] block cursor-pointer"
                >
                  <img
                    src={poster.src}
                    alt={poster.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg bg-black/65 backdrop-blur-xs text-[#F7E7B4] text-[10px] font-extrabold tracking-wide flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-[#E8C563]" />
                    {poster.badge}
                  </span>
                  <span className="absolute bottom-2.5 right-2.5 px-2.5 py-1.5 rounded-xl bg-black/70 backdrop-blur-xs text-white text-[11px] font-bold inline-flex items-center gap-1.5 opacity-95 group-hover:bg-[#102A43] transition-colors">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Perbesar</span>
                  </span>
                </button>
              </div>

              {/* Meta & Actions */}
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    {poster.title}
                  </h3>
                  <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589] leading-relaxed">
                    {poster.subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPreviewPoster(poster)}
                    className="h-9 px-3 rounded-xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E4DFD3] dark:border-[#343832] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Lihat</span>
                  </button>
                  <button
                    type="button"
                    disabled={isBusy || downloadingAll}
                    onClick={() => void handleDownloadOne(poster)}
                    data-testid={`download-poster-${poster.id}`}
                    className="h-9 px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:opacity-95 text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 transition-opacity"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isDone ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Download className="w-3.5 h-3.5" />
                    )}
                    <span>{isBusy ? 'Unduh...' : 'Unduh JPG'}</span>
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Full-Size Lightbox Preview Modal */}
      {previewPoster && (
        <div
          className="fixed inset-0 z-[70] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="poster-preview-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setPreviewPoster(null);
            }
          }}
        >
          <div className="w-full max-w-[400px] max-h-[92dvh] rounded-3xl bg-[#161917] border border-[#343B35] p-4 flex flex-col gap-3 shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3
                  id="poster-preview-title"
                  className="text-sm font-extrabold text-white truncate"
                >
                  {previewPoster.title}
                </h3>
                <p className="text-[11px] text-[#C8C0AF] truncate">{previewPoster.fileName}</p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPoster(null)}
                aria-label="Tutup pratinjau poster"
                className="w-8 h-8 rounded-xl bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-2xl bg-black/40">
              <img
                src={previewPoster.src}
                alt={previewPoster.title}
                referrerPolicy="no-referrer"
                className="max-h-[68dvh] w-auto object-contain rounded-xl"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setPreviewPoster(null)}
                className="h-10 rounded-xl bg-[var(--founder-flat-data-surface)] border border-[var(--founder-border-soft)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)] text-xs font-bold transition-colors cursor-pointer"
              >
                Tutup
              </button>
              <button
                type="button"
                disabled={downloadingId === previewPoster.id}
                onClick={() => void handleDownloadOne(previewPoster)}
                className="h-10 rounded-xl bg-[var(--founder-selected-surface)] border border-[var(--founder-border-hairline)] hover:bg-[var(--founder-hover-surface)] text-[var(--founder-metallic-text)] hover:text-[var(--founder-ivory)] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
              >
                {downloadingId === previewPoster.id ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>Unduh JPG</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
