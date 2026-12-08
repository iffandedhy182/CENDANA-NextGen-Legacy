import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Cloud,
  Database,
  Edit3,
  FileText,
  Lock,
  Mail,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { LegalDocsContent, LegalDocTab, LegalSection } from '../types/kasbon';
import { DEFAULT_LEGAL_DOCS } from '../config/legalDocs';
import {
  getLocalAboutAppConfig,
  getLocalLegalDocs,
  resetLegalDocs,
  saveLegalDocs,
  subscribeAboutAppConfig,
  subscribeLegalDocs,
} from '../services/kasbonStore';
import { getActiveAppVersion, type AboutAppConfig } from '../utils/changelogConfig';
import { APP_BRAND_CREDIT } from '../utils/subscription';
import { KasBonLogo } from './KasBonLogo';

interface PrivacyPolicyViewProps {
  standalone?: boolean;
  initialTab?: LegalDocTab;
  onBack: () => void;
  backLabel?: string;
  isDeveloper?: boolean;
  developerEmail?: string;
  pendingPublishCount?: number;
  onOpenApprovalGate?: () => void;
  onNotify?: (msg: string) => void;
}

export const PrivacyPolicyView: React.FC<PrivacyPolicyViewProps> = ({
  standalone = false,
  initialTab = 'privacy',
  onBack,
  backLabel = 'Kembali',
  isDeveloper = false,
  developerEmail = '',
  pendingPublishCount = 0,
  onOpenApprovalGate,
  onNotify,
}) => {
  const [activeDoc, setActiveDoc] = useState<LegalDocTab>(initialTab);
  const [docs, setDocs] = useState<LegalDocsContent>(() => getLocalLegalDocs());
  const [aboutConfig, setAboutConfig] = useState<AboutAppConfig>(() =>
    getLocalAboutAppConfig()
  );
  const liveVersion = getActiveAppVersion(aboutConfig);
  const latestRelease = aboutConfig.releases[0] || null;
  const [devEditMode, setDevEditMode] = useState(false);
  const [saving, setSaving] = useState(false);

  // Modal / Form state for Add or Edit section
  const [editingSection, setEditingSection] = useState<{
    docKey: LegalDocTab;
    section: LegalSection;
    isNew: boolean;
  } | null>(null);

  // Section title & body drafts
  const [sectionTitleDraft, setSectionTitleDraft] = useState('');
  const [sectionBodyDraft, setSectionBodyDraft] = useState('');

  // Confirmation popup for delete
  const [confirmDeleteSection, setConfirmDeleteSection] = useState<{
    docKey: LegalDocTab;
    section: LegalSection;
  } | null>(null);

  // Confirmation popup for reset
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setActiveDoc(initialTab);
  }, [initialTab]);

  useEffect(() => {
    const unsubLegal = subscribeLegalDocs((updated) => {
      setDocs(updated);
    });
    const unsubAbout = subscribeAboutAppConfig((cfg) => {
      setAboutConfig(cfg);
    });
    return () => {
      unsubLegal();
      unsubAbout();
    };
  }, []);

  const getDocName = (tab: LegalDocTab) => {
    if (tab === 'privacy') return 'Kebijakan Privasi';
    if (tab === 'terms') return 'Syarat & Ketentuan';
    return 'Kebijakan Refund';
  };

  const getSectionIcon = (index: number, title: string) => {
    const lower = title.toLowerCase();
    if (lower.includes('kumpul') || lower.includes('akun') || lower.includes('informasi')) {
      return <UserCheck className="w-4 h-4" />;
    }
    if (lower.includes('penggunaan') || lower.includes('database')) {
      return <Database className="w-4 h-4" />;
    }
    if (lower.includes('simpan') || lower.includes('cloud') || lower.includes('keamanan')) {
      return <Cloud className="w-4 h-4" />;
    }
    if (lower.includes('pihak') || lower.includes('keamanan') || lower.includes('enkripsi')) {
      return <Lock className="w-4 h-4" />;
    }
    if (lower.includes('hak') || lower.includes('hapus') || lower.includes('tanggung')) {
      return <Trash2 className="w-4 h-4" />;
    }
    if (lower.includes('kontak') || lower.includes('pengembang') || lower.includes('klaim')) {
      return <Mail className="w-4 h-4" />;
    }
    if (lower.includes('garansi') || lower.includes('refund') || lower.includes('kembali')) {
      return <RotateCcw className="w-4 h-4" />;
    }
    if (lower.includes('syarat') || lower.includes('layanan')) {
      return <ScrollText className="w-4 h-4" />;
    }
    return <FileText className="w-4 h-4" />;
  };

  const activeSections: LegalSection[] = docs[activeDoc] || [];

  const docMeta =
    activeDoc === 'terms'
      ? {
          eyebrow: 'SYARAT & KETENTUAN · TERMS OF SERVICE',
          title: 'Syarat & Ketentuan Layanan CENDANA',
          lead: `Ketentuan penggunaan aplikasi pencatatan keuangan pribadi & langganan CENDANA Pro · ${APP_BRAND_CREDIT}.`,
        }
      : activeDoc === 'refund'
        ? {
            eyebrow: 'KEBIJAKAN PENGEMBALIAN DANA · REFUND POLICY',
            title: 'Kebijakan Pembatalan & Pengembalian Dana',
            lead: `Transparansi garansi kepuasan 7 hari dan prosedur refund resmi untuk transaksi langganan CENDANA Pro · ${APP_BRAND_CREDIT}.`,
          }
        : {
            eyebrow: 'KEBIJAKAN PRIVASI · PRIVACY POLICY',
            title: 'Privasi & Keamanan Data CENDANA',
            lead: 'CENDANA · Centralisasi Dana & Aset berkomitmen melindungi privasi akun dan seluruh catatan keuangan pribadi Anda sesuai standar keamanan industri.',
          };

  // Open edit modal
  const handleOpenEdit = (section: LegalSection) => {
    setEditingSection({
      docKey: activeDoc,
      section,
      isNew: false,
    });
    setSectionTitleDraft(section.title);
    setSectionBodyDraft(section.body.join('\n\n'));
  };

  // Open add new section modal
  const handleOpenAddNew = () => {
    const newId = `${activeDoc}-${Date.now()}`;
    const nextNumber = activeSections.length + 1;
    const defaultTitle = `${nextNumber}. Bagian Baru`;
    const newSection: LegalSection = {
      id: newId,
      title: defaultTitle,
      body: ['Tuliskan penjelasan atau isi pasal di sini.'],
    };
    setEditingSection({
      docKey: activeDoc,
      section: newSection,
      isNew: true,
    });
    setSectionTitleDraft(defaultTitle);
    setSectionBodyDraft('Tuliskan penjelasan atau isi pasal di sini.');
  };

  // Save current section edit into docs state & cloud
  const handleSaveSectionDraft = async () => {
    if (!editingSection) return;
    const cleanTitle = sectionTitleDraft.trim();
    if (!cleanTitle) {
      onNotify?.('Judul pasal/bagian tidak boleh kosong.');
      return;
    }
    const paragraphs = sectionBodyDraft
      .split('\n')
      .map((p) => p.trim())
      .filter((p) => p.length > 0);

    if (paragraphs.length === 0) {
      onNotify?.('Isi pasal/bagian tidak boleh kosong.');
      return;
    }

    const updatedSection: LegalSection = {
      id: editingSection.section.id,
      title: cleanTitle,
      body: paragraphs,
    };

    const currentDocList = [...(docs[editingSection.docKey] || [])];
    let newDocList: LegalSection[];
    if (editingSection.isNew) {
      newDocList = [...currentDocList, updatedSection];
    } else {
      newDocList = currentDocList.map((s) =>
        s.id === updatedSection.id ? updatedSection : s
      );
    }

    const updatedDocs: LegalDocsContent = {
      ...docs,
      [editingSection.docKey]: newDocList,
      updatedAt: new Date().toISOString(),
      updatedBy: developerEmail || 'developer',
    };

    setDocs(updatedDocs);
    setEditingSection(null);

    // Auto-save to cloud
    setSaving(true);
    try {
      await saveLegalDocs(updatedDocs, developerEmail);
      onNotify?.(`Pasal berhasil disimpan ke ${getDocName(editingSection.docKey)} secara real-time!`);
    } catch {
      onNotify?.('Tersimpan di cache lokal. Sinkronisasi cloud akan dilanjutkan.');
    } finally {
      setSaving(false);
    }
  };

  // Confirm delete section
  const handleExecuteDelete = async () => {
    if (!confirmDeleteSection) return;
    const { docKey, section } = confirmDeleteSection;
    const currentDocList = docs[docKey] || [];
    const newDocList = currentDocList.filter((s) => s.id !== section.id);

    const updatedDocs: LegalDocsContent = {
      ...docs,
      [docKey]: newDocList,
      updatedAt: new Date().toISOString(),
      updatedBy: developerEmail || 'developer',
    };

    setDocs(updatedDocs);
    setConfirmDeleteSection(null);

    setSaving(true);
    try {
      await saveLegalDocs(updatedDocs, developerEmail);
      onNotify?.(`Pasal "${section.title}" berhasil dihapus.`);
    } catch {
      onNotify?.('Tersimpan di cache lokal.');
    } finally {
      setSaving(false);
    }
  };

  // Reset to default
  const handleResetToDefault = async () => {
    setConfirmReset(false);
    setSaving(true);
    try {
      await resetLegalDocs(developerEmail);
      setDocs(DEFAULT_LEGAL_DOCS);
      onNotify?.(`Seluruh pasal disinkronkan ke standar terbaru versi ${liveVersion}.`);
    } catch {
      onNotify?.('Gagal mereset ke standar.');
    } finally {
      setSaving(false);
    }
  };

  const content = (
    <div className="space-y-5 allow-select">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-2 -ml-2 rounded-xl text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:bg-[#F4F1EA] dark:hover:bg-[#242722] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{backLabel}</span>
        </button>
        {standalone && (
          <div className="flex items-center gap-2">
            <KasBonLogo size="sm" />
            <span className="text-sm font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              CENDANA
            </span>
          </div>
        )}
      </div>

      {/* GOD MODE Approval Gate Notice */}
      {isDeveloper && pendingPublishCount > 0 && (
        <div className="rounded-2xl bg-[#FAF5E6] dark:bg-[#242117] border border-[#E5D4A1] dark:border-[#493E21] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <ShieldCheck className="w-4 h-4 text-[#9B720C] dark:text-[#E2BC59] shrink-0 mt-0.5" />
            <p className="text-xs text-[#5A4B24] dark:text-[#E5D4A1] leading-relaxed">
              Terdapat <strong>{pendingPublishCount} pembaruan rilis baru</strong> yang menunggu
              persetujuan <strong>FOUNDER</strong> sebelum dokumen Privasi, Syarat &amp; Refund disinkronkan ke user.
            </p>
          </div>
          {onOpenApprovalGate && (
            <button
              type="button"
              onClick={onOpenApprovalGate}
              className="h-8 px-3 rounded-xl bg-[#102A43] hover:bg-[#203D27] text-white text-[11px] font-extrabold shrink-0 cursor-pointer"
            >
              Verifikasi Rilis Baru
            </button>
          )}
        </div>
      )}

      {/* Developer Action Ribbon */}
      {isDeveloper && (
        <div className="bg-[#FAF6EE] dark:bg-[#232018] border border-[#E9DCB8] dark:border-[#423A25] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-lg bg-[#C8AD7F] text-white flex items-center justify-center text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                Akses Developer: Kelola Isi Kebijakan Real-Time
              </p>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
                {devEditMode
                  ? 'Mode edit aktif: Anda dapat menambah, mengubah, atau menghapus pasal.'
                  : 'Aktifkan mode edit untuk menyesuaikan isi pasal langsung ke Cloud.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDevEditMode((p) => !p)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                devEditMode
                  ? 'bg-[#102A43] text-white'
                  : 'bg-white dark:bg-[#1E201D] border border-[#D8CDAF] text-[#1F1D18] dark:text-[#F3F1EB]'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5" />
              <span>{devEditMode ? 'Tutup Editor' : 'Aktifkan Editor'}</span>
            </button>

            {devEditMode && (
              <>
                <button
                  type="button"
                  onClick={handleOpenAddNew}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#C8AD7F] hover:bg-[#B28922] text-white text-xs font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Pasal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/70 dark:bg-[#252823] hover:bg-[#FDECEB] hover:text-[#9A3A31] text-xs font-semibold text-[#7A7468] dark:text-[#9A9589] border border-[#EAE6DC] dark:border-[#333] cursor-pointer"
                  title="Kembalikan semua ke default"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Legal Doc Switcher Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-2xl bg-[#F4F1EA] dark:bg-[#1E201D] border border-[#E7E2D5] dark:border-[#2E312C]">
        {[
          { id: 'privacy' as LegalDocTab, label: 'Kebijakan Privasi' },
          { id: 'terms' as LegalDocTab, label: 'Syarat & Ketentuan' },
          { id: 'refund' as LegalDocTab, label: 'Kebijakan Refund' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setActiveDoc(item.id)}
            className={`flex-1 min-w-[96px] px-2.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer text-center leading-tight ${
              activeDoc === item.id
                ? 'bg-white dark:bg-[#2A2D28] text-[#1F1D18] dark:text-white shadow-xs'
                : 'text-[#6B665B] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-white'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* Hero Header Card */}
      <div className="bg-[#102A43] dark:bg-[#102A43] text-white rounded-3xl p-5 sm:p-6 space-y-3 border border-transparent dark:border-[#102A43]">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/12 text-[11px] font-bold tracking-wider max-w-full">
          <ShieldCheck className="w-3.5 h-3.5 text-[#E8D59B] shrink-0" />
          <span className="leading-snug">{docMeta.eyebrow}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight leading-snug">{docMeta.title}</h1>
        <p className="text-xs sm:text-sm text-white/85 leading-relaxed">{docMeta.lead}</p>
        <p className="text-[11px] text-white/75 pt-1 leading-relaxed">
          Berlaku untuk Versi Aktif {liveVersion} · Diperbarui:{' '}
          {docs.updatedAt ? docs.updatedAt.slice(0, 10) : latestRelease?.date || 'November 2026'} ·{' '}
          {APP_BRAND_CREDIT}
        </p>
      </div>

      {/* Live Release Context synced with GOD MODE Riwayat Pembaruan Versi */}
      {latestRelease && (
        <div className="bg-[#FAF8F2] dark:bg-[#1E201D] border border-[#E5DEC9] dark:border-[#323630] rounded-3xl p-4 sm:p-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-[#102A43] dark:text-[#E2BC59] font-num">
              SINKRON RIWAYAT VERSI AKTIF · {latestRelease.version} ({latestRelease.date})
            </span>
            {latestRelease.type && (
              <span className="text-[10px] font-bold text-[#7A7468] dark:text-[#A39E93]">
                {latestRelease.type}
              </span>
            )}
          </div>
          <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
            {latestRelease.summary}
          </p>
          <ul className="space-y-1 pl-4 list-disc text-[11px] sm:text-xs text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed">
            {latestRelease.highlights.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Sections List */}
      <div className="space-y-3.5">
        {activeSections.length === 0 ? (
          <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-8 text-center space-y-3">
            <FileText className="w-8 h-8 text-[#A39E93] mx-auto" />
            <p className="text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
              Belum ada pasal dalam {getDocName(activeDoc)}
            </p>
            {isDeveloper && (
              <button
                type="button"
                onClick={handleOpenAddNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#102A43] text-white text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tambah Pasal Pertama</span>
              </button>
            )}
          </div>
        ) : (
          activeSections.map((section, idx) => (
            <section
              key={section.id || idx}
              className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 space-y-3 relative group"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span className="w-8 h-8 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] text-[#102A43] dark:text-[#E2BC59] flex items-center justify-center shrink-0 mt-0.5">
                    {getSectionIcon(idx, section.title)}
                  </span>
                  <h2 className="text-sm sm:text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                    {section.title}
                  </h2>
                </div>

                {isDeveloper && devEditMode && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(section)}
                      aria-label={`Edit ${section.title}`}
                      className="p-1.5 rounded-lg bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5D9] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold cursor-pointer"
                      title="Edit pasal ini"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmDeleteSection({ docKey: activeDoc, section })
                      }
                      aria-label={`Hapus ${section.title}`}
                      className="p-1.5 rounded-lg bg-[#FDECEB] dark:bg-[#3A201E] hover:bg-[#F9D7D4] text-[#9A3A31] dark:text-[#F5B0A8] text-xs font-bold cursor-pointer"
                      title="Hapus pasal ini"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <ul className="space-y-2 pl-1">
                {section.body.map((paragraph, pIdx) => (
                  <li
                    key={pIdx}
                    className="text-xs sm:text-sm text-[#5E594F] dark:text-[#B5B0A4] leading-relaxed"
                  >
                    {paragraph}
                  </li>
                ))}
              </ul>
            </section>
          ))
        )}

        {/* Add section bottom shortcut in dev mode */}
        {isDeveloper && devEditMode && (
          <button
            type="button"
            onClick={handleOpenAddNew}
            className="w-full py-3 rounded-2xl border-2 border-dashed border-[#C8AD7F]/40 hover:border-[#C8AD7F] bg-[#FAF8F2] dark:bg-[#232118] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Pasal / Bagian Baru ke {getDocName(activeDoc)}</span>
          </button>
        )}
      </div>

      {/* Footer Branding Card */}
      <div className="bg-[#F4F1EA] dark:bg-[#1E201D] rounded-2xl p-4 text-center space-y-1">
        <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
          CENDANA · Centralisasi Dana &amp; Aset · {APP_BRAND_CREDIT}
        </p>
        <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589]">
          Kontak resmi layanan &amp; penagihan: kstudioproject182@gmail.com
        </p>
      </div>

      {/* MODAL: Input / Edit Section */}
      {editingSection && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl border border-[#EAE6DC] dark:border-[#2E312C] space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 border-b border-[#EAE6DC] dark:border-[#2E312C] pb-3">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                {editingSection.isNew ? 'Tambah Pasal Baru' : 'Edit Isi Pasal'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="w-8 h-8 rounded-full bg-[#F4F1EA] dark:bg-[#262924] flex items-center justify-center text-[#7A7468] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] mb-1">
                  Judul Pasal / Bagian
                </label>
                <input
                  type="text"
                  value={sectionTitleDraft}
                  onChange={(e) => setSectionTitleDraft(e.target.value)}
                  placeholder="Misal: 1. Informasi yang Kami Kumpulkan"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCD5C5] dark:border-[#383C35] bg-[#FAF8F2] dark:bg-[#232622] text-xs font-medium text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#102A43]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] mb-1">
                  Isi Paragraf / Poin-Poin
                </label>
                <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] mb-1.5">
                  Pisahkan setiap paragraf atau poin penjelasan dengan baris baru (Enter).
                </p>
                <textarea
                  rows={8}
                  value={sectionBodyDraft}
                  onChange={(e) => setSectionBodyDraft(e.target.value)}
                  placeholder="Tuliskan isi pasal secara lengkap..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#DCD5C5] dark:border-[#383C35] bg-[#FAF8F2] dark:bg-[#232622] text-xs font-normal text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#102A43] leading-relaxed"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE6DC] dark:border-[#2E312C]">
              <button
                type="button"
                onClick={() => setEditingSection(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-[#7A7468] dark:text-[#9A9589] hover:bg-[#F4F1EA] dark:hover:bg-[#262924] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={saving || !sectionTitleDraft.trim()}
                onClick={handleSaveSectionDraft}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#102A43] hover:bg-[#23402A] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Menyimpan...' : 'Simpan ke Cloud'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation Delete */}
      {confirmDeleteSection && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#EAE6DC] dark:border-[#2E312C] space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Hapus Pasal Ini?
              </h3>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                Anda akan menghapus &quot;{confirmDeleteSection.section.title}&quot; dari{' '}
                {getDocName(confirmDeleteSection.docKey)}. Tindakan ini akan langsung tersinkron ke semua pengguna.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleExecuteDelete}
                className="w-full py-2.5 px-4 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Menghapus...' : 'Ya, Hapus Pasal Ini'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteSection(null)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Confirmation Reset to Default */}
      {confirmReset && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#EAE6DC] dark:border-[#2E312C] space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                Kembalikan ke Standar Default?
              </h3>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                Semua isi Kebijakan Privasi, Syarat &amp; Ketentuan, dan Kebijakan Refund akan disinkronkan ke draf resmi terbaru versi {liveVersion}.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleResetToDefault}
                className="w-full py-2.5 px-4 rounded-xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving ? 'Mereset...' : 'Ya, Kembalikan ke Standar'}
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  if (standalone) {
    return (
      <div className="min-h-[100dvh] bg-[#FAF8F3] dark:bg-[#121311] text-[#1F1D18] dark:text-[#F3F1EB] px-4 sm:px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="max-w-[760px] mx-auto pb-10">{content}</div>
      </div>
    );
  }

  return content;
};
