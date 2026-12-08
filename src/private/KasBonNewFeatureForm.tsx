import React, { useState } from 'react';
import {
  Sparkles,
  Plus,
  Check,
  X,
  Layers,
  SlidersHorizontal,
  LayoutGrid,
  Wallet as WalletIcon,
  ReceiptText,
  FileText,
  Bookmark,
  Bell,
  Calendar,
  Shield,
  Heart,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';

interface KasBonNewFeatureModalProps {
  onNotify: (msg: string) => void;
  onClose?: () => void;
}

const AVAILABLE_ICONS = [
  { id: 'sparkles', label: 'Bintang / Fitur Baru', icon: Sparkles },
  { id: 'wallet', label: 'Keuangan / Uang', icon: WalletIcon },
  { id: 'calendar', label: 'Kalender / Jadwal', icon: Calendar },
  { id: 'shield', label: 'Perawatan / Pengaturan', icon: Shield },
  { id: 'grid', label: 'Obrolan / Komunikasi', icon: LayoutGrid },
  { id: 'receipt', label: 'Catatan / Jurnal', icon: ReceiptText },
  { id: 'layers', label: 'Arsip / Tautan', icon: Layers },
  { id: 'trending', label: 'Laporan / Grafik', icon: TrendingUp },
  { id: 'help', label: 'Privasi / PIN', icon: HelpCircle },
  { id: 'heart', label: 'Tabungan / Tumbuh', icon: Heart },
  { id: 'bell', label: 'Cuaca / Harian', icon: Bell },
  { id: 'bookmark', label: 'Keamanan', icon: Bookmark },
  { id: 'file', label: 'Hadiah / Promo', icon: FileText },
  { id: 'sliders', label: 'Eksplorasi / Lainnya', icon: SlidersHorizontal },
];

const COLOR_THEMES = [
  { id: 'teal', label: 'Teal Cendana', bg: 'bg-[#102A43] text-white' },
  { id: 'gold', label: 'Emas Kayu', bg: 'bg-[#C8AD7F] text-white' },
  { id: 'forest', label: 'Hijau Daun', bg: 'bg-[#52835B] text-white' },
  { id: 'terracotta', label: 'Terakota', bg: 'bg-[#9D6159] text-white' },
  { id: 'rose', label: 'Rose Hangat', bg: 'bg-[#DDA7A2] text-[#3A1E1B]' },
  { id: 'plum', label: 'Plum Lembut', bg: 'bg-[#7F6192] text-white' },
];

export const KasBonNewFeatureForm: React.FC<KasBonNewFeatureModalProps> = ({
  onNotify,
  onClose,
}) => {
  const [featureName, setFeatureName] = useState('');
  const [badgeLabel, setBadgeLabel] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Custom');
  const [status, setStatus] = useState('Aktif');
  const [selectedIconId, setSelectedIconId] = useState('sparkles');
  const [sortOrder, setSortOrder] = useState('14');
  const [customCategoryName, setCustomCategoryName] = useState('');
  const [colorTheme, setColorTheme] = useState('teal');
  const [actionType, setActionType] = useState('Buka Modul Aplikasi');
  const [targetModule, setTargetModule] = useState('Keuangan — Catatan Transaksi');
  const [showInHome, setShowInHome] = useState(true);
  const [showInMore, setShowInMore] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!featureName.trim()) {
      onNotify('Nama Fitur wajib diisi.');
      return;
    }
    setSubmitting(true);
    window.setTimeout(() => {
      setSubmitting(false);
      onNotify(`Berhasil menambahkan fitur "${featureName.trim()}" ke CENDANA!`);
      setFeatureName('');
      setBadgeLabel('');
      setDescription('');
      setCustomCategoryName('');
      if (onClose) onClose();
    }, 600);
  };

  return (
    <div className="rounded-[28px] bg-white dark:bg-[#1B1D1A] border border-[#D4AF37]/45 shadow-xl p-5 sm:p-6 space-y-5 max-w-2xl mx-auto">
      <div className="flex items-center justify-between pb-3 border-b border-[#EAE6DC] dark:border-[#2E312C]">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-[#C8AD7F]/15 text-[#C8AD7F] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Input Fitur Baru ke Aplikasi
            </h2>
            <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
              CENDANA New Feature Creator &bull; Sinkronisasi Cloud Otomatis
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-bold text-[#6B665B] hover:text-[#1F1D18] dark:text-[#A39E93] dark:hover:text-white cursor-pointer"
          >
            Batal
          </button>
        )}
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Nama Fitur */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
            Nama Fitur <span className="text-[#C8AD7F]">*</span>
          </label>
          <input
            type="text"
            required
            value={featureName}
            onChange={(e) => setFeatureName(e.target.value)}
            placeholder="Mis. Asuransi Keluarga / Jadwal Sekolah"
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-xs placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/40"
          />
        </div>

        {/* Label Badge */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
            Label Badge (Opsi)
          </label>
          <input
            type="text"
            value={badgeLabel}
            onChange={(e) => setBadgeLabel(e.target.value)}
            placeholder="Mis. Baru, Beta, Prioritas"
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-xs placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/40"
          />
        </div>

        {/* Deskripsi Singkat */}
        <div className="space-y-1.5">
          <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
            Deskripsi Singkat
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Jelaskan fungsi fitur ini untuk pengguna..."
            className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-xs placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/40 resize-none"
          />
        </div>

        {/* Kategori & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
              Kategori
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
            >
              <option value="Custom">Custom</option>
              <option value="Keuangan">Keuangan</option>
              <option value="Produktivitas">Produktivitas</option>
              <option value="AI Advisor">AI Advisor</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
            >
              <option value="Aktif">Aktif</option>
              <option value="Segera Hadir">Segera Hadir (Coming Soon)</option>
              <option value="Maintenance">Maintenance</option>
            </select>
          </div>
        </div>

        {/* Ikon & Urutan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
              Ikon
            </label>
            <select
              value={selectedIconId}
              onChange={(e) => setSelectedIconId(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
            >
              {AVAILABLE_ICONS.map((ic) => (
                <option key={ic.id} value={ic.id}>
                  {ic.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
              Urutan
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/40"
            />
          </div>
        </div>

        {/* Nama Kategori Custom */}
        <div className="space-y-1.5 p-3.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832]">
          <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
            Nama Kategori Custom <span className="text-[#C8AD7F]">*</span>
          </label>
          <input
            type="text"
            value={customCategoryName}
            onChange={(e) => setCustomCategoryName(e.target.value)}
            placeholder="Contoh: Pendidikan, Kesehatan, Ibadah, Properti"
            className="w-full px-3.5 py-2 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#E4DFD3] dark:border-[#343832] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-xs placeholder:text-[#8C867A] focus:outline-none"
          />
        </div>

        {/* Warna Ikon & Kartu */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
            Warna Ikon & Kartu
          </label>
          <div className="flex flex-wrap gap-2">
            {COLOR_THEMES.map((th) => (
              <button
                key={th.id}
                type="button"
                onClick={() => setColorTheme(th.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer border transition-all ${
                  colorTheme === th.id
                    ? `${th.bg} border-transparent ring-2 ring-[#C8AD7F]/50 shadow-xs`
                    : 'bg-[#FAF8F4] dark:bg-[#222521] border-[#E4DFD3] dark:border-[#343832] text-[#5E594F] dark:text-[#C8C3B8]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{th.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Aksi Saat Diklik & Modul Tujuan */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
              Aksi Saat Diklik
            </label>
            <select
              value={actionType}
              onChange={(e) => setActionType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
            >
              <option value="Buka Modul Aplikasi">Buka Modul Aplikasi</option>
              <option value="Buka Tautan Eksternal">Buka Tautan Eksternal</option>
              <option value="Tampilkan Modal Info">Tampilkan Modal Info</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8]">
              Modul Tujuan
            </label>
            <select
              value={targetModule}
              onChange={(e) => setTargetModule(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FAF8F4] dark:bg-[#222521] border border-[#E4DFD3] dark:border-[#343832] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
            >
              <option value="Keuangan — Catatan Transaksi">Keuangan — Catatan Transaksi</option>
              <option value="Anggaran & Budgeting">Anggaran & Budgeting</option>
              <option value="NabungYuk!! Goals">NabungYuk!! Goals</option>
              <option value="Soraya AI Advisor">Soraya AI Advisor</option>
            </select>
          </div>
        </div>

        {/* Checkboxes */}
        <div className="space-y-2 pt-1">
          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer">
            <input
              type="checkbox"
              checked={showInHome}
              onChange={(e) => setShowInHome(e.target.checked)}
              className="w-4 h-4 rounded text-[#C8AD7F] focus:ring-[#C8AD7F]"
            />
            <span>Tampilkan di Menu Beranda</span>
          </label>

          <label className="flex items-center gap-2.5 text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer">
            <input
              type="checkbox"
              checked={showInMore}
              onChange={(e) => setShowInMore(e.target.checked)}
              className="w-4 h-4 rounded text-[#C8AD7F] focus:ring-[#C8AD7F]"
            />
            <span>Tampilkan di Menu Lainnya (Akun)</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full min-h-[48px] rounded-2xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer shadow-md transition-colors disabled:opacity-60"
        >
          {submitting ? (
            <span>Menambahkan Fitur...</span>
          ) : (
            <>
              <Plus className="w-4 h-4" />
              <span>Tambahkan ke Aplikasi</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};
