import React from 'react';
import {
  ArrowLeft,
  Clock,
  ExternalLink,
  Headset,
  Mail,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';

export const ADMIN_WHATSAPP_DISPLAY = '085711188945';
export const ADMIN_WHATSAPP_E164 = '6285711188945';
export const ADMIN_SUPPORT_EMAIL = 'kstudioproject182@gmail.com';

interface CustomerServiceViewProps {
  onBack: () => void;
  backLabel?: string;
  onOpenPrivacy?: () => void;
  onNotify?: (msg: string) => void;
}

export const CustomerServiceView: React.FC<CustomerServiceViewProps> = ({
  onBack,
  backLabel = 'Kembali',
  onOpenPrivacy,
}) => {
  const whatsappUrl = `https://wa.me/${ADMIN_WHATSAPP_E164}?text=${encodeURIComponent(
    'Halo Admin CENDANA, saya membutuhkan bantuan terkait aplikasi CENDANA.'
  )}`;
  const mailtoUrl = `mailto:${ADMIN_SUPPORT_EMAIL}?subject=${encodeURIComponent(
    'Bantuan Layanan CS CENDANA'
  )}`;

  return (
    <div className="space-y-5 max-w-[680px] mx-auto" data-testid="customer-service-view">
      {/* Top Navigation */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          data-testid="cs-back-btn"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#102A43] dark:hover:text-[#E2BC59] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>
      </div>

      {/* Hero Header Card */}
      <section className="rounded-[28px] bg-gradient-to-br from-[#081B2C] via-[#1C4D35] to-[#102A43] dark:from-[#122B1E] dark:via-[#193525] dark:to-[#223F2B] text-white p-6 sm:p-7 shadow-sm border border-[#102A43]/20 dark:border-[#102A43] space-y-4">
        <div className="space-y-3">
          <div className="flex items-center gap-3.5">
            <span className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-[#FAF3DF]/15 border border-[#E2BC59]/35 text-[#F3D177] flex items-center justify-center shrink-0">
              <Headset className="w-6 h-6" />
            </span>
            <div className="space-y-1 min-w-0">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-tight">
                Layanan CS CENDANA
              </h1>
              <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-[#C8AD7F] text-white">
                Customer Service
              </span>
            </div>
          </div>

          <p className="text-xs sm:text-sm text-white/85 leading-relaxed">
            Butuh bantuan terkait akun, langganan CENDANA Pro, pencatatan transaksi, atau laporan kendala? Hubungi langsung admin resmi aplikasi CENDANA melalui kontak di bawah ini.
          </p>
        </div>

        <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-white/90">
          <Clock className="w-4 h-4 text-[#F3D177] shrink-0" />
          <span>
            Tim Admin Kai Studio Project merespons pesan secepatnya pada jam operasional (Senin – Minggu).
          </span>
        </div>
      </section>

      {/* Contact Channels */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* WhatsApp Card */}
        <div
          data-testid="cs-whatsapp-card"
          className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#DCE8DF] dark:border-[#2C4231] p-5 flex flex-col justify-between gap-4 shadow-xs"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-11 h-11 rounded-2xl bg-[#E8F5EC] dark:bg-[#1C3825] text-[#1A7431] dark:text-[#7CE89A] flex items-center justify-center shrink-0">
                <MessageCircle className="w-5 h-5" />
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#E8F5EC] dark:bg-[#1C3825] text-[#1A7431] dark:text-[#7CE89A]">
                Respon Cepat
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                Nomor WhatsApp Admin
              </p>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="cs-whatsapp-number"
                className="text-lg sm:text-xl font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] tracking-tight hover:text-[#102A43] dark:hover:text-[#86EFAC] transition-colors inline-block"
              >
                {ADMIN_WHATSAPP_DISPLAY}
              </a>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                Konsultasi langsung via chat WhatsApp untuk kendala cepat, aktivasi Pro, &amp; pertanyaan fitur.
              </p>
            </div>
          </div>

          <div className="pt-1">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="cs-whatsapp-link"
              className="w-full h-11 px-4 rounded-xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#2E7D46] dark:hover:bg-[#256739] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Chat WhatsApp</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-85" />
            </a>
          </div>
        </div>

        {/* Email Card */}
        <div
          data-testid="cs-email-card"
          className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE0C8] dark:border-[#493E23] p-5 flex flex-col justify-between gap-4 shadow-xs"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-11 h-11 rounded-2xl bg-[#FAF3DF] dark:bg-[#362C14] text-[#9A6F12] dark:text-[#F3D177] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FAF3DF] dark:bg-[#362C14] text-[#8C6D1F] dark:text-[#F3D177]">
                Email Resmi
              </span>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-[#7A7468] dark:text-[#9A9589]">
                Alamat Email Admin
              </p>
              <a
                href={mailtoUrl}
                data-testid="cs-email-address"
                className="text-sm sm:text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] break-all leading-snug hover:text-[#C8AD7F] dark:hover:text-[#F3D177] underline underline-offset-2 transition-colors inline-block"
              >
                {ADMIN_SUPPORT_EMAIL}
              </a>
              <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                Kirim detail kendala, lampiran tangkapan layar, kritik, maupun pengajuan kerja sama.
              </p>
            </div>
          </div>

          <div className="pt-1">
            <a
              href={mailtoUrl}
              data-testid="cs-email-link"
              className="w-full h-11 px-4 rounded-xl bg-[#C8AD7F] hover:bg-[#AF8722] text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span>Kirim Email</span>
            </a>
          </div>
        </div>
      </section>

      {/* Help Tips Card */}
      <section className="rounded-3xl bg-[#FAF8F4] dark:bg-[#1B1D1A] border border-[#E6DFCE] dark:border-[#2E312C] p-5 space-y-3">
        <h2 className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
          Agar Penanganan Lebih Cepat
        </h2>
        <ul className="space-y-1.5 text-xs text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed list-disc pl-4">
          <li>Sertakan alamat email akun CENDANA yang Anda gunakan saat menghubungi admin.</li>
          <li>Lampirkan tangkapan layar (screenshot) apabila mengalami kendala tampilan atau transaksi.</li>
          <li>Untuk konfirmasi pembayaran CENDANA Pro, sertakan ID pesanan atau bukti transaksi QRIS/E-Wallet.</li>
        </ul>
        {onOpenPrivacy && (
          <div className="pt-1">
            <button
              type="button"
              onClick={onOpenPrivacy}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#102A43] dark:text-[#E2BC59] hover:underline underline-offset-4 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Lihat Kebijakan Privasi &amp; Syarat Layanan</span>
            </button>
          </div>
        )}
      </section>
    </div>
  );
};
