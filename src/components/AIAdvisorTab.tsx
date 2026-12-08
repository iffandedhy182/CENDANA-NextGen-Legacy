import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Crown,
  ImagePlus,
  Lock,
  Mic,
  Pencil,
  RotateCcw,
  Send,
  Square,
  User,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { SorayaAvatar } from './SorayaAvatar';
import type {
  Category,
  RecurringBill,
  SavingsGoal,
  Transaction,
  Wallet,
} from '../types/kasbon';
import {
  computeMonthlyReport,
  formatRupiah,
  formatWalletLabel,
  getTodayIsoDate,
} from '../utils/finance';
import {
  fetchAiAdvisorQuota,
  requestAiAdvisor,
  type AiAdvisorDailyQuota,
  type AiAdvisorTxDraft,
} from '../services/billingApi';
import {
  getLocalFeatureStatusConfig,
  saveFeatureStatusConfig,
  subscribeFeatureStatusConfig,
} from '../services/kasbonStore';
import {
  DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE,
  type FeatureStatusConfig,
} from '../utils/featureStatus';
import { mapProfileSaveError } from '../utils/authHelpers';
import {
  formatRecordingDuration,
  MAX_VOICE_DURATION_SEC,
  normalizeAudioMimeType,
  pickSupportedRecordingMimeType,
} from '../utils/voiceInputHelper';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';

const AI_ADVISOR_DAILY_LIMIT = 10;
const MAX_SAVED_CHAT_MESSAGES = 60;

interface BrowserSpeechRecognitionEvent {
  results: ArrayLike<{
    isFinal?: boolean;
    0?: { transcript?: string };
  }>;
}

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getJakartaDateKey(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return getTodayIsoDate();
  }
}

function readLocalDailyQuota(storageKey: string): AiAdvisorDailyQuota {
  const todayKey = getJakartaDateKey();
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AiAdvisorDailyQuota>;
      if (parsed.dateKey === todayKey && typeof parsed.used === 'number') {
        const used = Math.min(AI_ADVISOR_DAILY_LIMIT, Math.max(0, Math.round(parsed.used)));
        return {
          dateKey: todayKey,
          used,
          limit: AI_ADVISOR_DAILY_LIMIT,
          remaining: Math.max(0, AI_ADVISOR_DAILY_LIMIT - used),
        };
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    dateKey: todayKey,
    used: 0,
    limit: AI_ADVISOR_DAILY_LIMIT,
    remaining: AI_ADVISOR_DAILY_LIMIT,
  };
}

interface AIAdvisorTabProps {
  isPro: boolean;
  isSuperuser?: boolean;
  developerEmail?: string;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  bills: RecurringBill[];
  savingsGoals: SavingsGoal[];
  ownerUid?: string;
  defaultPersonName: string;
  onBack: () => void;
  onOpenUpgrade: () => void;
  onSubmitTx: (payload: {
    type: 'expense' | 'income' | 'transfer';
    amount: number;
    adminFee: number;
    walletId: string;
    toWalletId: string;
    categoryId: string;
    categoryName: string;
    title: string;
    date: string;
    time: string;
    personName: string;
    place: string;
    needOrWant: 'need' | 'want' | 'none' | 'qris' | 'virtual_account' | 'transfer_bank';
    linkedLoanId: string;
    note: string;
  }) => Promise<void>;
  onNotify: (msg: string) => void;
  autoStartVoice?: boolean;
  onAutoStartVoiceConsumed?: () => void;
}

interface StagedImage {
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  fileName: string;
}

interface ChatMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  timestamp: string;
  imagePreviewUrl?: string;
  isVoiceMessage?: boolean;
  txDraft?: AiAdvisorTxDraft;
  status?: 'pending' | 'approved' | 'rejected';
  autoExecuted?: boolean;
  errorMsg?: string;
  isApiError?: boolean;
}

function createWelcomeMessage(defaultPersonName: string): ChatMessage {
  const firstName = (defaultPersonName || '').trim().split(/\s+/)[0] || 'Sobat';
  return {
    id: 'msg-welcome',
    sender: 'ai',
    text: `Hai ${firstName}! Kenalin, aku Soraya, temen keuanganmu di CENDANA.\nMau curhat soal saldo, kirim foto struk, atau pakai suara ("Abis jajan kopi 25 ribu pake GoPay") biar sat-set aku catetin, gas langsung disini ya!`,
    timestamp: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
  };
}

function readLocalChatHistory(storageKey: string, defaultPersonName: string): ChatMessage[] {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const valid = parsed.filter(
          (item): item is ChatMessage =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof item.id === 'string' &&
            (item.sender === 'ai' || item.sender === 'user') &&
            typeof item.text === 'string' &&
            typeof item.timestamp === 'string'
        );
        if (valid.length > 0) {
          return valid.slice(-MAX_SAVED_CHAT_MESSAGES).map((item) =>
            item.id === 'msg-welcome' && item.sender === 'ai'
              ? {
                  ...item,
                  text: item.text
                    .replace(/temen keuanganmu di KasBon/gi, 'temen keuanganmu di CENDANA')
                    .replace(/di aplikasi KasBon/gi, 'di aplikasi CENDANA'),
                }
              : item
          );
        }
      }
    }
  } catch {
    // Ignore storage read/parse error
  }
  return [createWelcomeMessage(defaultPersonName)];
}

function persistLocalChatHistory(storageKey: string, list: ChatMessage[]): void {
  const trimmed = list.slice(-MAX_SAVED_CHAT_MESSAGES);
  try {
    localStorage.setItem(storageKey, JSON.stringify(trimmed));
  } catch {
    // QuotaExceeded fallback: strip large base64 receipt previews starting from oldest
    try {
      const compact = trimmed.map((m, idx) =>
        idx < trimmed.length - 2 && m.imagePreviewUrl
          ? { ...m, imagePreviewUrl: undefined }
          : m
      );
      localStorage.setItem(storageKey, JSON.stringify(compact));
    } catch {
      try {
        const textOnly = trimmed.map((m) =>
          m.imagePreviewUrl ? { ...m, imagePreviewUrl: undefined } : m
        );
        localStorage.setItem(storageKey, JSON.stringify(textOnly));
      } catch {
        // Ignore unrecoverable storage quota error
      }
    }
  }
}

function readLocalAutoExecute(storageKey: string): boolean {
  try {
    return localStorage.getItem(storageKey) === 'true';
  } catch {
    return false;
  }
}

function readLocalPortfolio<T>(scopedKey: string, legacyKey: string): T[] {
  try {
    const raw = localStorage.getItem(scopedKey) || localStorage.getItem(legacyKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

async function compressReceiptImage(file: File): Promise<StagedImage> {
  if (!file.type.startsWith('image/')) {
    throw new Error('File harus berupa gambar (JPG, PNG, WebP, atau HEIC).');
  }
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });

  // Resize/compress via canvas for fast mobile uploads and accurate OCR
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Format gambar tidak dapat diproses di browser ini.'));
    el.src = dataUrl;
  });

  const maxSide = 2048;
  const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
  const targetW = Math.max(1, Math.round((img.width || 800) * scale));
  const targetH = Math.max(1, Math.round((img.height || 800) * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const commaIdx = dataUrl.indexOf(',');
    return {
      mimeType: file.type || 'image/jpeg',
      base64Data: commaIdx !== -1 ? dataUrl.slice(commaIdx + 1) : dataUrl,
      previewUrl: dataUrl,
      fileName: file.name,
    };
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, targetW, targetH);

  let compressedUrl = canvas.toDataURL('image/jpeg', 0.88);
  for (const fallbackQuality of [0.8, 0.7, 0.6]) {
    if (compressedUrl.length <= 2_400_000) break;
    compressedUrl = canvas.toDataURL('image/jpeg', fallbackQuality);
  }
  const commaIdx = compressedUrl.indexOf(',');
  return {
    mimeType: 'image/jpeg',
    base64Data: commaIdx !== -1 ? compressedUrl.slice(commaIdx + 1) : compressedUrl,
    previewUrl: compressedUrl,
    fileName: file.name,
  };
}

export const AIAdvisorTab: React.FC<AIAdvisorTabProps> = ({
  isPro,
  isSuperuser = false,
  developerEmail,
  wallets,
  categories,
  transactions,
  bills,
  savingsGoals,
  ownerUid,
  defaultPersonName,
  onBack,
  onOpenUpgrade,
  onSubmitTx,
  onNotify,
  autoStartVoice = false,
  onAutoStartVoiceConsumed,
}) => {
  const vf = useFounderVisualFoundation(Boolean(isSuperuser));
  const historyStorageKey = `kasbon_ai_advisor_history_v1_${ownerUid || 'demo'}`;
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    readLocalChatHistory(historyStorageKey, defaultPersonName)
  );
  const [inputVal, setInputVal] = useState('');
  const [stagedImage, setStagedImage] = useState<StagedImage | null>(null);
  const autoExecuteStorageKey = `kasbon_ai_advisor_auto_execute_v1_${ownerUid || 'demo'}`;
  const [autoExecute, setAutoExecute] = useState<boolean>(() =>
    readLocalAutoExecute(autoExecuteStorageKey)
  );
  const [loading, setLoading] = useState(false);
  const [loadingVoice, setLoadingVoice] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [submittingId, setSubmittingId] = useState<string | null>(null);
  const quotaStorageKey = `kasbon_ai_advisor_daily_v1_${ownerUid || 'demo'}`;
  const [dailyQuota, setDailyQuota] = useState<AiAdvisorDailyQuota>(() =>
    readLocalDailyQuota(quotaStorageKey)
  );
  const [featureStatus, setFeatureStatus] = useState<FeatureStatusConfig>(() =>
    getLocalFeatureStatusConfig()
  );
  const [statusModalOpen, setStatusModalOpen] = useState(false);
  const [draftMaintenance, setDraftMaintenance] = useState(false);
  const [draftMaintenanceNote, setDraftMaintenanceNote] = useState(
    DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE
  );
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const speechRecRef = useRef<BrowserSpeechRecognition | null>(null);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingCancelledRef = useRef(false);
  const liveTranscriptRef = useRef('');
  const sendVoiceRef = useRef<
    ((audioPayload: { mimeType: string; data: string } | null, liveText: string) => Promise<void>) | null
  >(null);

  useEffect(() => {
    const unsub = subscribeFeatureStatusConfig((cfg) => {
      setFeatureStatus(cfg);
    });
    return () => unsub();
  }, []);

  const isMaintenance = featureStatus.aiAdvisorMaintenance;
  const isLockedByMaintenance = isMaintenance;

  const openStatusEditor = () => {
    if (!isSuperuser) return;
    setDraftMaintenance(featureStatus.aiAdvisorMaintenance);
    setDraftMaintenanceNote(featureStatus.aiAdvisorNote || DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE);
    setStatusError(null);
    setStatusModalOpen(true);
  };

  const handleSaveFeatureStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSuperuser || savingStatus) return;
    setSavingStatus(true);
    setStatusError(null);
    try {
      const saved = await saveFeatureStatusConfig(
        {
          aiAdvisorMaintenance: draftMaintenance,
          aiAdvisorNote: draftMaintenanceNote.trim() || DEFAULT_AI_ADVISOR_MAINTENANCE_NOTE,
        },
        developerEmail || ''
      );
      setFeatureStatus(saved);
      setStatusModalOpen(false);
      onNotify(
        saved.aiAdvisorMaintenance
          ? 'Status Soraya AI Advisor diubah ke Sedang Maintenance.'
          : 'Status Soraya AI Advisor kembali Online.'
      );
    } catch (err) {
      setStatusError(mapProfileSaveError(err));
    } finally {
      setSavingStatus(false);
    }
  };

  const syncDailyQuota = (next: AiAdvisorDailyQuota) => {
    setDailyQuota(next);
    try {
      localStorage.setItem(quotaStorageKey, JSON.stringify(next));
    } catch {
      // Ignore storage write errors
    }
  };

  useEffect(() => {
    if (!isPro) return;
    setDailyQuota(readLocalDailyQuota(quotaStorageKey));
    let cancelled = false;
    void fetchAiAdvisorQuota().then((serverQuota) => {
      if (!cancelled && serverQuota) {
        syncDailyQuota(serverQuota);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [isPro, quotaStorageKey]);

  const loadedHistoryKeyRef = useRef(historyStorageKey);

  useEffect(() => {
    if (loadedHistoryKeyRef.current !== historyStorageKey) {
      loadedHistoryKeyRef.current = historyStorageKey;
      setMessages(readLocalChatHistory(historyStorageKey, defaultPersonName));
    }
  }, [historyStorageKey, defaultPersonName]);

  const loadedAutoExecuteKeyRef = useRef(autoExecuteStorageKey);

  useEffect(() => {
    if (loadedAutoExecuteKeyRef.current !== autoExecuteStorageKey) {
      loadedAutoExecuteKeyRef.current = autoExecuteStorageKey;
      setAutoExecute(readLocalAutoExecute(autoExecuteStorageKey));
    }
  }, [autoExecuteStorageKey]);

  const handleToggleAutoExecute = () => {
    setAutoExecute((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(autoExecuteStorageKey, next ? 'true' : 'false');
      } catch {
        // Ignore storage write errors
      }
      onNotify(
        next
          ? 'Auto Catat dinyalakan: transaksi langsung dicatat otomatis.'
          : 'Auto Catat dinonaktifkan: transaksi menunggu konfirmasimu sebelum dicatat.'
      );
      return next;
    });
  };

  useEffect(() => {
    persistLocalChatHistory(historyStorageKey, messages);
  }, [historyStorageKey, messages]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  const liveContext = useMemo(() => {
    const todayIso = getTodayIsoDate();
    const currentTime = new Date().toTimeString().slice(0, 5);
    const now = new Date();
    const report = computeMonthlyReport(
      transactions,
      categories,
      now.getFullYear(),
      now.getMonth(),
      [],
      'monthly',
      savingsGoals
    );
    const totalWalletBalance = wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0);
    const investments = readLocalPortfolio<Record<string, unknown>>(
      `kasbon_investments_v1_${ownerUid || 'demo'}`,
      'kasbon_investments_v1'
    );
    const debts = readLocalPortfolio<Record<string, unknown>>(
      `kasbon_debts_v1_${ownerUid || 'demo'}`,
      'kasbon_debts_v1'
    );

    const recentTransactions = [...transactions]
      .sort((a, b) => `${b.date} ${b.time}`.localeCompare(`${a.date} ${a.time}`))
      .slice(0, 40)
      .map((tx) => ({
        date: tx.date,
        time: tx.time,
        type: tx.type,
        title: tx.title,
        amount: tx.amount,
        adminFee: tx.adminFee,
        categoryName: tx.categoryName,
        walletName: wallets.find((w) => w.id === tx.walletId)?.name || tx.walletId,
        place: tx.place,
      }));

    return {
      todayIso,
      currentTime,
      displayName: defaultPersonName || 'Pengguna',
      wallets: wallets.map((w) => ({
        id: w.id,
        name: w.name,
        bankType: w.bankType,
        balance: w.balance,
        isPrimary: w.isPrimary,
      })),
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        monthlyBudget: c.monthlyBudget,
      })),
      summary: {
        periodeBulanIni: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
        totalSaldoSemuaWallet: totalWalletBalance,
        pemasukanBulanIni: report.totalInflow,
        pengeluaranBulanIni: report.totalOutflow,
        arusKasBersihBulanIni: report.netCashflow,
        rincianKategoriBulanIni: report.categoryBreakdown.map((c) => ({
          kategori: c.categoryName,
          tipe: c.type,
          terpakai: c.total,
          persenDariTotal: c.percentOfTotal,
        })),
        statusBudgetKategori: categories
          .filter((c) => c.type === 'expense' && (c.monthlyBudget || 0) > 0)
          .map((c) => {
            const spent =
              report.categoryBreakdown.find(
                (b) => b.type === 'expense' && b.categoryName.toLowerCase() === c.name.toLowerCase()
              )?.total || 0;
            return {
              kategori: c.name,
              budget: c.monthlyBudget,
              terpakai: spent,
              sisa: (c.monthlyBudget || 0) - spent,
            };
          }),
      },
      recentTransactions,
      bills: bills.map((b) => ({
        title: b.title,
        amount: b.amount,
        dueDay: b.dueDay,
        category: b.category,
        paidPeriods: b.paidPeriods,
        isActive: b.isActive,
      })),
      savingsGoals: savingsGoals.map((g) => ({
        title: g.title,
        currentAmount: g.currentAmount,
        targetAmount: g.targetAmount,
        status: g.status,
      })),
      investments: investments.slice(0, 20),
      debts: debts.slice(0, 20),
    };
  }, [wallets, categories, transactions, bills, savingsGoals, ownerUid, defaultPersonName]);

  const executeDraftTx = async (
    msgId: string,
    draft: AiAdvisorTxDraft,
    isAuto: boolean
  ): Promise<boolean> => {
    setSubmittingId(msgId);
    try {
      if (!draft.walletId) {
        throw new Error('Belum ada wallet aktif. Tambahkan minimal 1 wallet terlebih dahulu.');
      }
      await onSubmitTx({
        type: draft.type,
        amount: Math.max(1, Math.round(Number(draft.amount) || 0)),
        adminFee: 0,
        walletId: draft.walletId,
        toWalletId: draft.toWalletId || '',
        categoryId: draft.categoryId || '',
        categoryName: draft.categoryName || 'Pengeluaran Umum',
        title: draft.title.trim() || 'Transaksi AI Advisor',
        date: draft.date || getTodayIsoDate(),
        time: draft.time || new Date().toTimeString().slice(0, 5),
        personName: defaultPersonName,
        place: draft.place || 'AI Advisor',
        needOrWant: draft.needOrWant || 'need',
        linkedLoanId: '',
        note: draft.note || 'Dicatat via AI Advisor',
      });
      const approvedNext = readLocalChatHistory(historyStorageKey, defaultPersonName).map((m) =>
        m.id === msgId
          ? { ...m, status: 'approved' as const, autoExecuted: isAuto, errorMsg: undefined }
          : m
      );
      persistLocalChatHistory(historyStorageKey, approvedNext);
      setMessages(approvedNext);
      onNotify(
        isAuto
          ? `Sip! "${draft.title}" langsung masuk catatan CENDANA ya.`
          : `Mantap! "${draft.title}" udah kecatet rapi.`
      );
      return true;
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Yah, gagal nyatet transaksi nih.';
      const pendingErrNext = readLocalChatHistory(historyStorageKey, defaultPersonName).map((m) =>
        m.id === msgId
          ? { ...m, status: 'pending' as const, autoExecuted: false, errorMsg: errText }
          : m
      );
      persistLocalChatHistory(historyStorageKey, pendingErrNext);
      setMessages(pendingErrNext);
      onNotify(errText);
      return false;
    } finally {
      setSubmittingId(null);
    }
  };

  const isDailyLimitReached = dailyQuota.remaining <= 0;

  const handleResetChatHistory = () => {
    if (loading) return;
    const fresh = [createWelcomeMessage(defaultPersonName)];
    setMessages(fresh);
    persistLocalChatHistory(historyStorageKey, fresh);
    onNotify('Riwayat obrolan sama Soraya udah dibersihin, yuk mulai obrolan baru!');
  };

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    if (isLockedByMaintenance) {
      onNotify(featureStatus.aiAdvisorNote);
      return;
    }
    if (!file) return;
    if (isDailyLimitReached) {
      onNotify('Jatah 10 obrolan bareng Soraya hari ini udah habis nih. Besok lanjut lagi ya!');
      return;
    }
    try {
      const processed = await compressReceiptImage(file);
      setStagedImage(processed);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memproses foto struk.');
    }
  };

  const sendMessage = async (customPrompt?: string) => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    if (isLockedByMaintenance) {
      onNotify(featureStatus.aiAdvisorNote);
      return;
    }
    const promptText = (customPrompt ?? inputVal).trim();
    const activeImage = stagedImage;
    if ((!promptText && !activeImage) || loading) return;
    if (isDailyLimitReached) {
      onNotify('Jatah 10 obrolan bareng Soraya hari ini udah habis nih. Besok lanjut lagi ya!');
      return;
    }

    const timeNow = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: promptText || 'Soraya, tolong bacain & catet foto struk ini dong',
      timestamp: timeNow,
      imagePreviewUrl: activeImage?.previewUrl,
    };

    const historyForApi = messages
      .filter((m) => !m.isApiError)
      .slice(-8)
      .map((m) => ({
        role: m.sender,
        text: m.text,
      }));

    const afterUserList = [...messages, userMsg];
    persistLocalChatHistory(historyStorageKey, afterUserList);
    setMessages(afterUserList);
    if (!customPrompt) {
      setInputVal('');
      setStagedImage(null);
    }
    setLoading(true);

    try {
      const res = await requestAiAdvisor({
        prompt: promptText,
        image: activeImage
          ? { mimeType: activeImage.mimeType, data: activeImage.base64Data }
          : null,
        history: historyForApi,
        context: liveContext,
      });

      if (res.dailyQuota) {
        syncDailyQuota(res.dailyQuota);
      } else {
        const nextUsed = Math.min(AI_ADVISOR_DAILY_LIMIT, dailyQuota.used + 1);
        syncDailyQuota({
          dateKey: getJakartaDateKey(),
          used: nextUsed,
          limit: AI_ADVISOR_DAILY_LIMIT,
          remaining: Math.max(0, AI_ADVISOR_DAILY_LIMIT - nextUsed),
        });
      }

      const aiMsgId = `ai-${Date.now()}`;
      const replyTime = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const hasDraft = res.intent === 'create_transaction' && Boolean(res.txDraft);

      const newAiMsg: ChatMessage = {
        id: aiMsgId,
        sender: 'ai',
        text: res.reply,
        timestamp: replyTime,
        txDraft: res.txDraft,
        status: hasDraft ? 'pending' : undefined,
      };

      const afterAiList = [...afterUserList, newAiMsg];
      persistLocalChatHistory(historyStorageKey, afterAiList);
      setMessages(afterAiList);

      if (hasDraft && res.txDraft && autoExecute) {
        await executeDraftTx(aiMsgId, res.txDraft, true);
      }
    } catch (err) {
      const errWithQuota = err as Error & { dailyQuota?: AiAdvisorDailyQuota };
      if (errWithQuota?.dailyQuota) {
        syncDailyQuota(errWithQuota.dailyQuota);
      }
      const errMsg = err instanceof Error ? err.message : 'Waduh, koneksiku lagi agak ngadat nih.';
      const errChatMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: `Waduh, maaf banget belum bisa lanjutin barusan: ${errMsg}`,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        isApiError: true,
      };
      const afterErrList = [...afterUserList, errChatMsg];
      persistLocalChatHistory(historyStorageKey, afterErrList);
      setMessages(afterErrList);
      onNotify(errMsg);
    } finally {
      setLoading(false);
      setLoadingVoice(false);
    }
  };

  const sendVoiceMessage = async (
    audioPayload: { mimeType: string; data: string } | null,
    liveText: string
  ) => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    if (isLockedByMaintenance) {
      onNotify(featureStatus.aiAdvisorNote);
      return;
    }
    if ((!audioPayload && !liveText.trim()) || loading) return;
    if (isDailyLimitReached) {
      onNotify('Jatah 10 obrolan bareng Soraya hari ini udah habis nih. Besok lanjut lagi ya!');
      return;
    }

    const timeNow = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const userMsgId = `user-voice-${Date.now()}`;
    const initialUserText = liveText.trim() || 'Pesan suara sedang didengarkan Soraya...';
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: initialUserText,
      timestamp: timeNow,
      isVoiceMessage: true,
    };

    const historyForApi = messages
      .filter((m) => !m.isApiError)
      .slice(-8)
      .map((m) => ({
        role: m.sender,
        text: m.text,
      }));

    const afterUserList = [...messages, userMsg];
    persistLocalChatHistory(historyStorageKey, afterUserList);
    setMessages(afterUserList);
    setLoading(true);
    setLoadingVoice(true);

    try {
      const res = await requestAiAdvisor({
        prompt: liveText.trim(),
        audio: audioPayload,
        history: historyForApi,
        context: liveContext,
      });

      if (res.dailyQuota) {
        syncDailyQuota(res.dailyQuota);
      } else {
        const nextUsed = Math.min(AI_ADVISOR_DAILY_LIMIT, dailyQuota.used + 1);
        syncDailyQuota({
          dateKey: getJakartaDateKey(),
          used: nextUsed,
          limit: AI_ADVISOR_DAILY_LIMIT,
          remaining: Math.max(0, AI_ADVISOR_DAILY_LIMIT - nextUsed),
        });
      }

      const finalTranscript = (res.transcript || liveText).trim();
      const updatedUserList = afterUserList.map((m) =>
        m.id === userMsgId && finalTranscript ? { ...m, text: finalTranscript } : m
      );

      const aiMsgId = `ai-${Date.now()}`;
      const replyTime = new Date().toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      });
      const hasDraft = res.intent === 'create_transaction' && Boolean(res.txDraft);

      const newAiMsg: ChatMessage = {
        id: aiMsgId,
        sender: 'ai',
        text: res.reply,
        timestamp: replyTime,
        txDraft: res.txDraft,
        status: hasDraft ? 'pending' : undefined,
      };

      const afterAiList = [...updatedUserList, newAiMsg];
      persistLocalChatHistory(historyStorageKey, afterAiList);
      setMessages(afterAiList);

      if (hasDraft && res.txDraft && autoExecute) {
        await executeDraftTx(aiMsgId, res.txDraft, true);
      }
    } catch (err) {
      const errWithQuota = err as Error & { dailyQuota?: AiAdvisorDailyQuota };
      if (errWithQuota?.dailyQuota) {
        syncDailyQuota(errWithQuota.dailyQuota);
      }
      const errMsg =
        err instanceof Error ? err.message : 'Waduh, Soraya belum berhasil dengerin suaramu nih.';
      const errChatMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: `Waduh, maaf banget belum bisa lanjutin barusan: ${errMsg}`,
        timestamp: new Date().toLocaleTimeString('id-ID', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        isApiError: true,
      };
      const afterErrList = [...afterUserList, errChatMsg];
      persistLocalChatHistory(historyStorageKey, afterErrList);
      setMessages(afterErrList);
      onNotify(errMsg);
    } finally {
      setLoading(false);
      setLoadingVoice(false);
    }
  };

  sendVoiceRef.current = sendVoiceMessage;

  const cleanupRecordingResources = useCallback(() => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (speechRecRef.current) {
      try {
        speechRecRef.current.stop();
      } catch {
        // ignore stop errors
      }
      speechRecRef.current = null;
    }
    if (mediaStreamRef.current) {
      for (const track of mediaStreamRef.current.getTracks()) {
        try {
          track.stop();
        } catch {
          // ignore
        }
      }
      mediaStreamRef.current = null;
    }
    mediaRecorderRef.current = null;
    setIsRecording(false);
    setRecordingSec(0);
  }, []);

  const stopVoiceRecording = useCallback(
    (cancel = false) => {
      recordingCancelledRef.current = cancel;
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      if (speechRecRef.current) {
        try {
          speechRecRef.current.stop();
        } catch {
          // ignore
        }
        speechRecRef.current = null;
      }
      const recorder = mediaRecorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          cleanupRecordingResources();
        }
      } else {
        cleanupRecordingResources();
      }
      if (cancel) {
        setLiveTranscript('');
        liveTranscriptRef.current = '';
      }
    },
    [cleanupRecordingResources]
  );

  const startVoiceRecording = useCallback(async () => {
    if (!isPro) {
      onOpenUpgrade();
      return;
    }
    if (isLockedByMaintenance) {
      onNotify(featureStatus.aiAdvisorNote);
      return;
    }
    if (loading || isRecording) return;
    if (isDailyLimitReached) {
      onNotify('Jatah 10 obrolan bareng Soraya hari ini udah habis nih. Besok lanjut lagi ya!');
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function' ||
      typeof MediaRecorder === 'undefined'
    ) {
      onNotify('Browser ini belum mendukung rekaman mikrofon. Coba buka di Chrome atau Safari terbaru ya.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      recordingCancelledRef.current = false;
      liveTranscriptRef.current = '';
      setLiveTranscript('');
      setRecordingSec(0);

      const preferredMime = pickSupportedRecordingMimeType((m) =>
        MediaRecorder.isTypeSupported(m)
      );
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const wasCancelled = recordingCancelledRef.current;
        const capturedText = liveTranscriptRef.current.trim();
        const chunks = [...audioChunksRef.current];
        const mimeRaw = recorder.mimeType || preferredMime || 'audio/webm';
        audioChunksRef.current = [];
        cleanupRecordingResources();
        setLiveTranscript('');
        liveTranscriptRef.current = '';

        if (wasCancelled) return;

        const blob = new Blob(chunks, { type: mimeRaw });
        if (blob.size < 400 && !capturedText) {
          onNotify('Rekaman terlalu singkat. Tekan mic lalu cerita transaksinya ya!');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = () => {
          const result = typeof reader.result === 'string' ? reader.result : '';
          const commaIdx = result.indexOf(',');
          const base64Data = commaIdx !== -1 ? result.slice(commaIdx + 1) : '';
          const audioPayload =
            base64Data.length > 0
              ? {
                  mimeType: normalizeAudioMimeType(mimeRaw),
                  data: base64Data,
                }
              : null;
          if (sendVoiceRef.current) {
            void sendVoiceRef.current(audioPayload, capturedText);
          }
        };
        reader.readAsDataURL(blob);
      };

      // Optional live Indonesian speech preview alongside high-accuracy Gemini audio recording
      const SpeechRecCtor =
        (window as unknown as { SpeechRecognition?: new () => BrowserSpeechRecognition })
          .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: new () => BrowserSpeechRecognition })
          .webkitSpeechRecognition;
      if (SpeechRecCtor) {
        try {
          const rec = new SpeechRecCtor();
          rec.lang = 'id-ID';
          rec.continuous = true;
          rec.interimResults = true;
          rec.onresult = (ev) => {
            const parts: string[] = [];
            for (let i = 0; i < ev.results.length; i += 1) {
              const t = ev.results[i]?.[0]?.transcript;
              if (t) parts.push(t.trim());
            }
            const joined = parts.join(' ').trim();
            liveTranscriptRef.current = joined;
            setLiveTranscript(joined);
          };
          rec.onerror = () => {
            // Non-fatal: Gemini audio transcription still runs reliably
          };
          rec.onend = () => {
            // Non-fatal
          };
          rec.start();
          speechRecRef.current = rec;
        } catch {
          // Non-fatal
        }
      }

      recorder.start(250);
      setIsRecording(true);

      const startedAt = Date.now();
      recordingTimerRef.current = window.setInterval(() => {
        const elapsed = Math.floor((Date.now() - startedAt) / 1000);
        setRecordingSec(elapsed);
        if (elapsed >= MAX_VOICE_DURATION_SEC) {
          stopVoiceRecording(false);
        }
      }, 400);
    } catch (err) {
      cleanupRecordingResources();
      const errName = err instanceof Error ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        onNotify('Izin mikrofon ditolak. Izinkan akses mikrofon di browsermu untuk pakai fitur suara ya.');
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        onNotify('Mikrofon tidak ditemukan di perangkat ini.');
      } else {
        onNotify('Gagal memulai rekaman suara. Pastikan mikrofon tidak sedang dipakai aplikasi lain.');
      }
    }
  }, [
    isPro,
    isLockedByMaintenance,
    featureStatus.aiAdvisorNote,
    loading,
    isRecording,
    isDailyLimitReached,
    onOpenUpgrade,
    onNotify,
    cleanupRecordingResources,
    stopVoiceRecording,
  ]);

  useEffect(() => {
    return () => {
      recordingCancelledRef.current = true;
      cleanupRecordingResources();
    };
  }, [cleanupRecordingResources]);

  useEffect(() => {
    if (!autoStartVoice) return;
    onAutoStartVoiceConsumed?.();
    if (isPro && !isLockedByMaintenance && !isDailyLimitReached && !isRecording && !loading) {
      void startVoiceRecording();
    }
  }, [
    autoStartVoice,
    onAutoStartVoiceConsumed,
    isPro,
    isLockedByMaintenance,
    isDailyLimitReached,
    isRecording,
    loading,
    startVoiceRecording,
  ]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessage();
  };

  const updateDraftField = (
    msgId: string,
    patch: Partial<AiAdvisorTxDraft>
  ) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== msgId || !m.txDraft) return m;
        return {
          ...m,
          txDraft: { ...m.txDraft, ...patch },
          errorMsg: undefined,
        };
      })
    );
  };

  const handleRejectTx = (msgId: string) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, status: 'rejected' } : m))
    );
    onNotify('Draft transaksi dibatalkan.');
  };

  const statusBadgeClass = vf
    ? 'founder-flat-data-box text-[var(--founder-ivory)] hover:bg-[var(--founder-hover-surface)] hover:border-[var(--founder-border-hairline)]'
    : 'bg-black/10 dark:bg-black/30 border-black/15 dark:border-white/25 text-[#081B2C] dark:text-[#F3F1EB]';

  const statusBadgeContent = isMaintenance ? (
    <>
      <Wrench className="w-3 h-3 shrink-0" />
      <span className="sm:hidden">Maintenance</span>
      <span className="hidden sm:inline">Sedang Maintenance</span>
      {isSuperuser && <Pencil className="w-2.5 h-2.5 opacity-85 shrink-0" />}
    </>
  ) : (
    <>
      <Wifi className="w-3 h-3 shrink-0" />
      <span>Online</span>
      {isSuperuser && <Pencil className="w-2.5 h-2.5 opacity-85 shrink-0" />}
    </>
  );

  const renderStatusControl = () =>
    isSuperuser ? (
      <button
        type="button"
        onClick={openStatusEditor}
        data-testid="ai-advisor-status-badge"
        title="Klik untuk mengubah status fitur (Online / Sedang Maintenance)"
        aria-label={
          isMaintenance
            ? 'Status fitur: Sedang Maintenance. Klik untuk ubah status.'
            : 'Status fitur: Online. Klik untuk ubah status.'
        }
        className={`px-2 sm:px-2.5 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold tracking-tight border inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 active:scale-[0.98] transition-all ${statusBadgeClass}`}
      >
        {statusBadgeContent}
      </button>
    ) : (
      <span
        data-testid="ai-advisor-status-badge"
        className={`px-2 sm:px-2.5 py-0.5 rounded-lg text-[10.5px] sm:text-[11px] font-extrabold tracking-tight border inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${statusBadgeClass}`}
      >
        {statusBadgeContent}
      </span>
    );

  if (!isPro) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto space-y-4 sm:space-y-5 w-full pb-2">
        <FeatureHeroHeader
          onBack={onBack}
          eyebrow="ASISTEN KEUANGAN AI · PRO"
          title="Soraya · AI Advisor"
          subtitle="Bestie Ngobrol & Asisten Keuanganmu"
          leading={
            <SorayaAvatar
              size="md"
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl ring-2 ring-[#E8D59B]/45 shadow-sm"
            />
          }
          badgeNode={renderStatusControl()}
          stats={[
            {
              label: 'Status Paket',
              value: 'Starter Free',
            },
            {
              label: 'Akses Soraya AI',
              value: 'Khusus CENDANA Pro',
              valueTone: 'gold',
            },
          ]}
        />

        <div
          data-testid="ai-advisor-pro-gate"
          className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-5 sm:p-8 text-center space-y-4 shadow-xs"
        >
          <div className="relative w-24 aspect-[2/3] mx-auto">
            <SorayaAvatar
              variant="mascot"
              className="w-full h-full rounded-2xl shadow-md border-2 border-[#E6C76B]/70"
            />
            <span className="absolute -bottom-1.5 -right-1.5 w-7 h-7 rounded-full bg-[#C8AD7F] text-white flex items-center justify-center border-2 border-white dark:border-[#1B1D1A] shadow-xs">
              <Lock className="w-3.5 h-3.5" />
            </span>
          </div>
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FAF2DC] dark:bg-[#2D2513] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-extrabold tracking-wide">
              <Crown className="w-3.5 h-3.5" />
              <span>KHUSUS CENDANA PRO</span>
            </span>
            <h2 className="text-lg sm:text-xl font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
              Soraya AI Advisor Khusus Layanan Pro
            </h2>
            <p className="text-sm text-[#6B665B] dark:text-[#A39E93] max-w-md mx-auto leading-relaxed">
              Di paket Starter Free kamu belum bisa ngobrol sama Soraya ya. Upgrade ke CENDANA Pro biar bisa curhat soal keuangan real-time, catat transaksi pakai suara, &amp; scan foto struk belanjamu otomatis!
            </p>
          </div>
          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenUpgrade}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#102A43] dark:bg-[#C8AD7F] hover:bg-[#23402A] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Crown className="w-4 h-4" />
              <span>Upgrade ke CENDANA Pro</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-0 h-full w-full flex flex-col gap-2 sm:gap-2.5 overflow-hidden">
      {/* Proportional compact Hero Header tailored for spacious chat */}
      <section
        aria-label="Soraya · AI Advisor"
        className={
          vf
            ? 'founder-soraya-hero shrink-0 rounded-2xl sm:rounded-3xl px-3 py-2.5 sm:px-4 sm:py-3 space-y-1.5'
            : 'shrink-0 rounded-2xl sm:rounded-3xl bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#102A43] text-[#081B2C] dark:text-[#F3F1EB] px-3 py-2.5 sm:px-4 sm:py-3 shadow-xs space-y-1.5'
        }
      >
        <div className="flex items-center justify-between gap-2 flex-nowrap">
          <div className="inline-flex items-center gap-1.5 min-w-0">
            {vf?.emblemSymbolUrl && (
              <img
                src={vf.emblemSymbolUrl}
                alt={vf.emblemTitle || 'CENDANA THE FOUNDER'}
                className="w-3.5 h-3.5 object-contain shrink-0 select-none"
              />
            )}
            <p
              className={`text-[9.5px] sm:text-[10.5px] font-extrabold uppercase tracking-wider leading-tight truncate ${
                vf
                  ? 'text-[var(--founder-metallic-text)]'
                  : 'text-[#7C601A] dark:text-[#E8D59B]'
              }`}
            >
              {vf ? 'SORAYA PRIVATE INTELLIGENCE' : 'ASISTEN AI · PRO'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 justify-end">
            <span
              data-testid="ai-advisor-quota-badge"
              title="Batas harian 10x ngobrol bareng Soraya per hari"
              className={`px-2 py-0.5 rounded-lg text-[10px] sm:text-[10.5px] font-extrabold font-num border whitespace-nowrap ${
                isDailyLimitReached
                  ? 'bg-red-500/20 border-red-400/30 text-red-700 dark:text-red-200'
                  : dailyQuota.remaining <= 3
                    ? 'bg-[#E2BC59]/20 border-[#E2BC59]/30 text-[#8C6D1F] dark:text-[#F5D782]'
                    : vf
                      ? 'bg-[var(--founder-flat-data-surface)] border-[var(--founder-border-soft)] text-[var(--founder-metallic-text)]'
                      : 'bg-black/8 dark:bg-white/12 border-black/10 dark:border-white/15 text-[#081B2C] dark:text-[#E8D59B]'
              }`}
            >
              {isDailyLimitReached
                ? `Habis 0/${dailyQuota.limit}`
                : `Sisa ${dailyQuota.remaining}/${dailyQuota.limit}`}
            </span>

            {renderStatusControl()}

            {messages.length > 1 && (
              <button
                type="button"
                disabled={loading}
                onClick={handleResetChatHistory}
                title="Chat Baru (Mulai obrolan baru)"
                aria-label="Mulai obrolan baru"
                className={`h-6 w-6 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                  vf
                    ? 'bg-[var(--founder-flat-data-surface)] hover:bg-[var(--founder-hover-surface)] border-[var(--founder-border-soft)] hover:border-[var(--founder-border-hairline)] text-[var(--founder-ivory)]'
                    : 'bg-black/10 hover:bg-black/18 dark:bg-white/15 dark:hover:bg-white/25 border-black/15 dark:border-white/20 text-[#081B2C] dark:text-white shadow-xs'
                }`}
              >
                <RotateCcw className="w-3 h-3 shrink-0" />
              </button>
            )}

            <button
              type="button"
              data-testid="ai-advisor-auto-execute-toggle"
              onClick={handleToggleAutoExecute}
              aria-pressed={autoExecute}
              aria-label={
                autoExecute
                  ? 'Auto Catat aktif (klik untuk matikan)'
                  : 'Auto Catat nonaktif (klik untuk nyalakan)'
              }
              title={
                autoExecute
                  ? 'Auto Catat aktif: foto struk atau perintah transaksi langsung dicatat otomatis (klik untuk matikan)'
                  : 'Auto Catat nonaktif: transaksi menunggu konfirmasi sebelum dicatat (klik untuk nyalakan)'
              }
              className={`h-6 w-6 rounded-lg border inline-flex items-center justify-center shrink-0 transition-colors cursor-pointer shadow-xs ${
                autoExecute
                  ? 'bg-[#EAF3EC] dark:bg-[#1B3322] border-[#96CFA5] dark:border-[#2E6B3E] text-[#16A34A]'
                  : 'bg-[#FDECEB] dark:bg-[#3A201E] border-[#E7B4AF] dark:border-[#6B2D28] text-[#DC2626]'
              }`}
            >
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-full shrink-0 transition-colors ${
                  autoExecute
                    ? 'bg-[#16A34A] shadow-[0_0_6px_rgba(22,163,74,0.85)]'
                    : 'bg-[#DC2626] shadow-[0_0_6px_rgba(220,38,38,0.8)]'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2.5 min-w-0">
          <SorayaAvatar
            size="sm"
            className="!w-8 !h-8 sm:!w-9 sm:!h-9 !rounded-xl ring-1 ring-[#C8AD7F]/45 shadow-xs"
          />
          <div className="min-w-0 flex-1">
            <h1
              className={`text-[14px] sm:text-[16px] font-extrabold tracking-tight leading-tight truncate ${
                vf ? 'text-[var(--founder-ivory)]' : 'text-[#081B2C] dark:text-[#F3F1EB]'
              }`}
            >
              Soraya · AI Advisor
            </h1>
            <p
              className={`text-[10.5px] sm:text-[11.5px] leading-snug truncate ${
                vf ? 'text-[var(--founder-ivory-muted)]' : 'text-[#5E594F] dark:text-[#A39E93]'
              }`}
            >
              Bestie Ngobrol &amp; Asisten Keuanganmu
            </p>
          </div>
        </div>
      </section>

      {/* Real-Time Maintenance Notice Banner */}
      {isMaintenance && (
        <div
          data-testid="ai-advisor-maintenance-banner"
          className="shrink-0 rounded-2xl bg-[#FAF3DF] dark:bg-[#2E2614] border border-[#E6D49A] dark:border-[#53421B] px-3.5 py-3 flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-[#F2E2B1] dark:bg-[#46381A] text-[#8C6D1F] dark:text-[#FCD34D] flex items-center justify-center shrink-0 mt-0.5">
              <Wrench className="w-4 h-4" />
            </span>
            <div className="min-w-0 space-y-0.5">
              <p className="text-xs sm:text-[13px] font-extrabold text-[#7A5E18] dark:text-[#FCD34D] leading-snug">
                Soraya AI Advisor Sedang Maintenance
              </p>
              <p className="text-xs text-[#6E561C] dark:text-[#E5D3A3] leading-relaxed break-words">
                {featureStatus.aiAdvisorNote}
              </p>
            </div>
          </div>
          {isSuperuser && (
            <button
              type="button"
              onClick={openStatusEditor}
              className="shrink-0 min-h-[36px] px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-xs font-extrabold whitespace-nowrap cursor-pointer hover:opacity-90"
            >
              Ubah Status
            </button>
          )}
        </div>
      )}

      {/* Chat Messages Container (Internal Scroll Only) */}
      <div
        ref={chatScrollRef}
        className="flex-1 min-h-0 space-y-3 sm:space-y-3.5 overflow-y-auto px-0.5 sm:px-1 py-1.5"
      >
        {messages.map((msg) => {
          const isAi = msg.sender === 'ai';
          const isBusy = submittingId === msg.id;
          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2 sm:gap-2.5 ${isAi ? '' : 'flex-row-reverse'}`}
            >
              {isAi ? (
                <SorayaAvatar size="sm" className="!w-7 !h-7 sm:!w-8 sm:!h-8 !rounded-xl shadow-xs" />
              ) : (
                <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-[#1A2F23] dark:bg-[#102A43] flex items-center justify-center text-[#E8D59B] shrink-0">
                  <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </span>
              )}

              <div
                className={`max-w-[88%] sm:max-w-[78%] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 space-y-2.5 ${
                  msg.isApiError
                    ? 'bg-[#FDECEB] dark:bg-[#3A201E] border border-[#EAD4D1] dark:border-[#5C2B27] text-[#9A3A31] dark:text-[#F5B0A8]'
                    : isAi
                      ? 'bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] text-[#1F1D18] dark:text-[#F3F1EB] shadow-2xs'
                      : 'bg-[#1A2F23] dark:bg-[#24422C] text-white shadow-2xs'
                }`}
              >
                {msg.isVoiceMessage && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-[11px] font-bold text-[#E8D59B]">
                    <Mic className="w-3 h-3 shrink-0" />
                    <span>Pakai Suara</span>
                  </div>
                )}

                {msg.imagePreviewUrl && (
                  <div className="rounded-2xl overflow-hidden border border-white/20 max-w-[240px]">
                    <img
                      src={msg.imagePreviewUrl}
                      alt="Foto struk atau nota transaksi"
                      className="w-full max-h-56 object-cover"
                    />
                  </div>
                )}

                <p className="text-[13.5px] sm:text-sm leading-[1.55] whitespace-pre-wrap break-words">
                  {msg.text}
                </p>

                {/* Interactive Transaction Draft / Executed Card */}
                {msg.txDraft && (
                  <div className="rounded-2xl bg-[#F9F6EE] dark:bg-[#232118] border border-[#E6DCBF] dark:border-[#3D3724] p-3.5 space-y-3 text-left">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE4CC] dark:border-[#332D1C] pb-2">
                      <span className="text-xs font-extrabold text-[#8C6D1F] dark:text-[#E2BC59]">
                        {msg.status === 'approved'
                          ? msg.autoExecuted
                            ? '⚡ Tercatat Otomatis'
                            : '✅ Transaksi Tercatat'
                          : '🧾 Detail Transaksi'}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                          msg.status === 'approved'
                            ? 'bg-[#EAF4EE] dark:bg-[#1C3222] text-[#1F5E3B] dark:text-[#86EFAC]'
                            : msg.status === 'rejected'
                              ? 'bg-[#F9E7E5] dark:bg-[#3D2220] text-[#9A3A31] dark:text-[#F5B0A8]'
                              : 'bg-[#FAF3DF] dark:bg-[#382E17] text-[#8C6D1F] dark:text-[#FCD34D]'
                        }`}
                      >
                        {msg.status === 'approved'
                          ? 'Selesai'
                          : msg.status === 'rejected'
                            ? 'Dibatalkan'
                            : 'Menunggu Konfirmasi'}
                      </span>
                    </div>

                    {msg.errorMsg && (
                      <p className="text-[11px] font-semibold text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] rounded-xl px-3 py-2 leading-snug break-words">
                        {msg.errorMsg}
                      </p>
                    )}

                    {msg.status === 'pending' ? (
                      <div className="space-y-3 text-xs sm:text-[13px]">
                        <div>
                          <label className="block text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589] mb-1">
                            Judul / Merchant
                          </label>
                          <input
                            type="text"
                            value={msg.txDraft.title}
                            onChange={(e) => updateDraftField(msg.id, { title: e.target.value })}
                            className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#E4DEC9] dark:border-[#3A3524] text-[13px] sm:text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB]"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589] mb-1">
                              Nominal (Rp)
                            </label>
                            <input
                              type="number"
                              min={1}
                              value={msg.txDraft.amount}
                              onChange={(e) =>
                                updateDraftField(msg.id, {
                                  amount: Math.max(0, Math.round(Number(e.target.value) || 0)),
                                })
                              }
                              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#E4DEC9] dark:border-[#3A3524] text-[13px] sm:text-sm font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589] mb-1">
                              Tanggal
                            </label>
                            <input
                              type="date"
                              value={msg.txDraft.date}
                              onChange={(e) => updateDraftField(msg.id, { date: e.target.value })}
                              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#E4DEC9] dark:border-[#3A3524] text-[13px] sm:text-sm font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB]"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589] mb-1">
                              {msg.txDraft.type === 'transfer' ? 'Dari Wallet' : 'Wallet'}
                            </label>
                            <select
                              value={msg.txDraft.walletId}
                              onChange={(e) => {
                                const w = wallets.find((x) => x.id === e.target.value);
                                updateDraftField(msg.id, {
                                  walletId: e.target.value,
                                  walletName: w?.name || msg.txDraft?.walletName || 'Wallet',
                                });
                              }}
                              className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#E4DEC9] dark:border-[#3A3524] text-[13px] font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                            >
                              {wallets.map((w) => (
                                <option key={w.id} value={w.id}>
                                  {formatWalletLabel(w.name)} ({formatRupiah(w.balance)})
                                </option>
                              ))}
                            </select>
                          </div>

                          {msg.txDraft.type === 'transfer' ? (
                            <div>
                              <label className="block text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589] mb-1">
                                Ke Wallet
                              </label>
                              <select
                                value={msg.txDraft.toWalletId}
                                onChange={(e) => {
                                  const w = wallets.find((x) => x.id === e.target.value);
                                  updateDraftField(msg.id, {
                                    toWalletId: e.target.value,
                                    toWalletName: w?.name || '',
                                  });
                                }}
                                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#E4DEC9] dark:border-[#3A3524] text-[13px] font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                              >
                                {wallets
                                  .filter((w) => w.id !== msg.txDraft?.walletId)
                                  .map((w) => (
                                    <option key={w.id} value={w.id}>
                                      {formatWalletLabel(w.name)}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          ) : (
                            <div>
                              <label className="block text-[11px] font-bold text-[#7A7468] dark:text-[#9A9589] mb-1">
                                Kategori
                              </label>
                              <select
                                value={msg.txDraft.categoryId}
                                onChange={(e) => {
                                  const c = categories.find((x) => x.id === e.target.value);
                                  updateDraftField(msg.id, {
                                    categoryId: e.target.value,
                                    categoryName: c?.name || msg.txDraft?.categoryName || '',
                                  });
                                }}
                                className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-white dark:bg-[#181A17] border border-[#E4DEC9] dark:border-[#3A3524] text-[13px] font-semibold text-[#1F1D18] dark:text-[#F3F1EB]"
                              >
                                {categories
                                  .filter((c) => c.type === msg.txDraft?.type)
                                  .map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.name}
                                    </option>
                                  ))}
                              </select>
                            </div>
                          )}
                        </div>

                        {msg.txDraft.note && (
                          <p className="text-xs text-[#6B665B] dark:text-[#B5B0A4] leading-snug break-words">
                            Catatan: {msg.txDraft.note}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <p className="text-[14px] sm:text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                          {msg.txDraft.title}
                        </p>
                        <p className="text-lg sm:text-xl font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB]">
                          {formatRupiah(msg.txDraft.amount)}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6F6A5E] dark:text-[#A39E93] pt-0.5">
                          <span className="font-bold text-[#081B2C] dark:text-[#7BC48B]">
                            {msg.txDraft.type === 'transfer'
                              ? 'Transfer Wallet'
                              : msg.txDraft.type === 'income'
                                ? 'Pemasukan'
                                : 'Pengeluaran'}
                          </span>
                          <span>·</span>
                          <span>
                            {msg.txDraft.type === 'transfer'
                              ? `${formatWalletLabel(msg.txDraft.walletName)} → ${formatWalletLabel(msg.txDraft.toWalletName)}`
                              : formatWalletLabel(msg.txDraft.walletName)}
                          </span>
                          <span>·</span>
                          <span>{msg.txDraft.categoryName}</span>
                          <span>·</span>
                          <span className="font-num">{msg.txDraft.date}</span>
                        </div>
                        {msg.txDraft.note && (
                          <p className="text-xs text-[#6B665B] dark:text-[#A39E93] pt-0.5 leading-snug break-words">
                            {msg.txDraft.note}
                          </p>
                        )}
                      </div>
                    )}

                    {msg.status === 'pending' ? (
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          disabled={isBusy || isMaintenance}
                          onClick={() => void executeDraftTx(msg.id, msg.txDraft!, false)}
                          className="flex-1 min-h-[42px] py-2 px-3 rounded-xl bg-[#102A43] hover:bg-[#23402A] dark:bg-[#52835B] dark:hover:bg-[#436C4A] text-white text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <Check className="w-4 h-4 shrink-0" />
                          <span>{isBusy ? 'Menyimpan...' : 'Setujui & Catat'}</span>
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || isMaintenance}
                          onClick={() => handleRejectTx(msg.id)}
                          className="min-h-[42px] py-2 px-3.5 rounded-xl bg-[#E8D5D0] dark:bg-[#3D2624] hover:bg-[#D9C2BC] text-[#8B4F47] dark:text-[#F09A90] text-xs sm:text-[13px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors disabled:opacity-50"
                        >
                          <X className="w-4 h-4 shrink-0" />
                          <span>Buang</span>
                        </button>
                      </div>
                    ) : (
                      <p className="text-xs font-semibold text-[#6F6A5E] dark:text-[#A39E93] text-center">
                        {msg.status === 'approved'
                          ? '✓ Sudah masuk ke saldo Wallet & daftar Transaksi secara real-time'
                          : '✕ Draft transaksi dibatalkan'}
                      </p>
                    )}
                  </div>
                )}

                <p
                  className={`text-[11px] text-right font-num ${
                    isAi
                      ? 'text-[#7A7468] dark:text-[#9A9589]'
                      : 'text-white/75'
                  }`}
                >
                  {msg.timestamp}
                </p>
              </div>
            </div>
          );
        })}

        {loading && (
          <div className="flex items-start gap-2 sm:gap-2.5">
            <SorayaAvatar size="sm" className="!w-7 !h-7 sm:!w-8 sm:!h-8 !rounded-xl shadow-xs" />
            <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-2xl sm:rounded-3xl p-3.5 sm:p-4 text-[13px] sm:text-sm text-[#6B665B] dark:text-[#A39E93] animate-pulse">
              {loadingVoice
                ? 'Bentar ya, Soraya lagi dengerin suaramu & nyatetin transaksinya nih...'
                : 'Bentar ya, Soraya lagi ngecek & ngitungin datamu dulu nih...'}
            </div>
          </div>
        )}
      </div>

      {/* Staged Receipt Photo Preview */}
      {stagedImage && (
        <div className="shrink-0 bg-white dark:bg-[#1B1D1A] border border-[#C8AD7F]/50 rounded-2xl p-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={stagedImage.previewUrl}
              alt="Pratinjau foto struk"
              className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#EAE6DC] dark:border-[#2E312C]"
            />
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug break-words">
                Foto struk siap dibaca Soraya nih (HD)
              </p>
              <p className="text-[11px] text-[#7A7468] dark:text-[#9A9589] leading-snug break-all">
                {stagedImage.fileName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setStagedImage(null)}
            aria-label="Hapus foto struk"
            className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#8B4F47] dark:text-[#F09A90] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Live Voice Recording Strip */}
      {isRecording && (
        <div
          data-testid="ai-advisor-voice-recording-bar"
          className="shrink-0 bg-[#FFF5F4] dark:bg-[#2B1B1A] border border-[#E7B4AF] dark:border-[#6B2D28] rounded-2xl p-3 space-y-2 shadow-sm"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="relative flex h-3 w-3 shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#DC2626] opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-[#DC2626]" />
              </span>
              <span className="text-xs font-extrabold text-[#9A3A31] dark:text-[#F5B0A8] truncate">
                Mendengarkan suaramu...
              </span>
              <span className="text-[11px] font-bold font-num text-[#8B4F47] dark:text-[#F09A90] shrink-0">
                {formatRecordingDuration(recordingSec)} / {formatRecordingDuration(MAX_VOICE_DURATION_SEC)}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => stopVoiceRecording(true)}
                className="h-8 px-2.5 rounded-xl bg-white dark:bg-[#3A2422] border border-[#E7B4AF] dark:border-[#6B2D28] text-[11px] font-bold text-[#8B4F47] dark:text-[#F5B0A8] hover:opacity-90 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => stopVoiceRecording(false)}
                className="h-8 px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[11px] font-extrabold inline-flex items-center gap-1 hover:opacity-90 cursor-pointer"
              >
                <Square className="w-3 h-3 fill-current" />
                <span>Selesai &amp; Catat</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-[#5E4A47] dark:text-[#E5C9C5] leading-snug break-words">
            {liveTranscript ? (
              <span className="font-semibold not-italic">&ldquo;{liveTranscript}&rdquo;</span>
            ) : (
              <span className="italic opacity-85">
                Cerita aja santai, misal: &ldquo;Abis jajan kopi 25 ribu pake GoPay&rdquo;
              </span>
            )}
          </p>
        </div>
      )}

      {/* Input Chat Bar + Photo Upload + Voice Mic (Pushed down close to bottom nav bar) */}
      <form
        onSubmit={handleSend}
        className="shrink-0 bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-2xl p-2 flex items-center gap-1.5 sm:gap-2 shadow-md mb-1 sm:mb-2"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImagePick}
          className="hidden"
          aria-label="Unggah foto struk atau nota belanja"
        />
        <button
          type="button"
          disabled={loading || isRecording || isDailyLimitReached || isLockedByMaintenance}
          onClick={() => fileInputRef.current?.click()}
          title="Unggah foto struk / nota belanja"
          aria-label="Unggah foto struk atau nota belanja"
          className="w-10 sm:w-11 h-11 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#081B2C] dark:text-[#E2BC59] flex items-center justify-center shrink-0 cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {stagedImage ? <Camera className="w-4 h-4" /> : <ImagePlus className="w-4 h-4" />}
        </button>

        <button
          type="button"
          data-testid="ai-advisor-mic-btn"
          disabled={loading || isDailyLimitReached || isLockedByMaintenance}
          onClick={() => {
            if (isRecording) {
              stopVoiceRecording(false);
            } else {
              void startVoiceRecording();
            }
          }}
          title={
            isRecording
              ? 'Ketuk untuk berhenti & langsung catat transaksi'
              : 'Pakai Suara — tekan mic lalu cerita transaksi seperti ngobrol biasa'
          }
          aria-label={isRecording ? 'Berhenti merekam dan kirim suara' : 'Rekam suara transaksi'}
          aria-pressed={isRecording}
          className={`w-10 sm:w-11 h-11 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-all disabled:opacity-50 disabled:cursor-not-allowed ${
            isRecording
              ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white ring-2 ring-[#DC2626]/35 animate-pulse'
              : 'bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] text-[#081B2C] dark:text-[#E2BC59]'
          }`}
        >
          {isRecording ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={inputVal}
          disabled={isRecording || isDailyLimitReached || isLockedByMaintenance}
          onChange={(e) => setInputVal(e.target.value)}
          placeholder={
            isLockedByMaintenance
              ? 'Soraya sedang maintenance — cek lagi nanti ya'
              : isDailyLimitReached
                ? 'Kuota 10 obrolan hari ini habis — lanjut besok ya!'
                : isRecording
                  ? 'Sedang mendengarkan suaramu...'
                  : stagedImage
                    ? 'Tambah catatan / wallet, lalu kirim...'
                    : 'Ketik, pakai suara, atau kirim foto struk...'
          }
          className="flex-1 min-w-0 min-h-[44px] px-3 sm:px-3.5 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#7A7468] focus:outline-none focus:ring-2 focus:ring-[#081B2C]/35 dark:focus:ring-[#C8AD7F]/50 disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={
            (!inputVal.trim() && !stagedImage) ||
            loading ||
            isRecording ||
            isDailyLimitReached ||
            isLockedByMaintenance
          }
          aria-label="Kirim pesan ke Soraya"
          className="w-10 sm:w-11 h-11 rounded-xl bg-[#102A43] hover:bg-[#23402A] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white dark:text-[#16140F] flex items-center justify-center shrink-0 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer transition-colors"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

      {/* Developer Status Editor Modal (Online / Sedang Maintenance) */}
      {statusModalOpen && isSuperuser && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ai-status-editor-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingStatus) {
              setStatusModalOpen(false);
            }
          }}
        >
          <form
            data-testid="ai-advisor-status-modal"
            onSubmit={handleSaveFeatureStatus}
            className="w-full max-w-[400px] max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 shadow-2xl text-[#1F1D18] dark:text-[#F3F1EB] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3
                  id="ai-status-editor-title"
                  className="text-base font-extrabold leading-tight"
                >
                  Atur Status Soraya · AI Advisor
                </h3>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-snug">
                  Perubahan status langsung sinkron real-time ke seluruh pengguna CENDANA.
                </p>
              </div>
              <button
                type="button"
                disabled={savingStatus}
                onClick={() => setStatusModalOpen(false)}
                aria-label="Tutup pengaturan status Soraya"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] hover:bg-[#F4F1EA] text-[#4A463D] dark:text-[#D5D1C8] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                onClick={() => setDraftMaintenance(false)}
                data-testid="status-option-online"
                className={`w-full rounded-2xl p-3.5 border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  !draftMaintenance
                    ? 'bg-[#EAF3EC] dark:bg-[#1C3222] border-[#102A43] dark:border-[#4ADE80]'
                    : 'bg-white dark:bg-[#222520] border-[#E4DFD3] dark:border-[#31352E] hover:border-[#B6D5BE]'
                }`}
              >
                <span className="w-10 h-10 rounded-xl bg-[#102A43] text-white flex items-center justify-center shrink-0">
                  <Wifi className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-extrabold text-[#1A1916] dark:text-white">
                    Online
                  </p>
                  <p className="text-[11px] text-[#5E594F] dark:text-[#A39E93] leading-snug">
                    Fitur aktif, terhubung normal, dan siap dipakai semua pengguna.
                  </p>
                </div>
                {!draftMaintenance && (
                  <Check className="w-4 h-4 text-[#081B2C] dark:text-[#86EFAC] shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setDraftMaintenance(true)}
                data-testid="status-option-maintenance"
                className={`w-full rounded-2xl p-3.5 border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  draftMaintenance
                    ? 'bg-[#FAF3DF] dark:bg-[#382E17] border-[#C8AD7F] dark:border-[#E2BC59]'
                    : 'bg-white dark:bg-[#222520] border-[#E4DFD3] dark:border-[#31352E] hover:border-[#E6D49A]'
                }`}
              >
                <span className="w-10 h-10 rounded-xl bg-[#C8AD7F] text-white flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs sm:text-sm font-extrabold text-[#1A1916] dark:text-white">
                    Sedang Maintenance
                  </p>
                  <p className="text-[11px] text-[#5E594F] dark:text-[#A39E93] leading-snug">
                    Tampilkan label maintenance dan jeda sementara obrolan pengguna.
                  </p>
                </div>
                {draftMaintenance && (
                  <Check className="w-4 h-4 text-[#8C6D1F] dark:text-[#FCD34D] shrink-0" />
                )}
              </button>
            </div>

            {draftMaintenance && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="ai-maintenance-note-input"
                    className="text-xs font-bold text-[#4A463E] dark:text-[#CFCAC0]"
                  >
                    Pesan Info Maintenance
                  </label>
                  <span className="text-[11px] font-num text-[#7A7468] dark:text-[#9A9589]">
                    {draftMaintenanceNote.trim().length}/260
                  </span>
                </div>
                <textarea
                  id="ai-maintenance-note-input"
                  rows={3}
                  maxLength={260}
                  value={draftMaintenanceNote}
                  onChange={(e) => setDraftMaintenanceNote(e.target.value)}
                  placeholder="Tulis info singkat untuk pengguna saat maintenance..."
                  className="w-full p-3 rounded-2xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-xs font-medium text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50 resize-none"
                />
              </div>
            )}

            {statusError && (
              <p
                role="alert"
                className="text-xs font-medium text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] px-3 py-2 rounded-xl break-words [overflow-wrap:anywhere] leading-relaxed"
              >
                {statusError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={savingStatus}
                onClick={() => setStatusModalOpen(false)}
                className="h-11 px-4 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#2E322C] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingStatus}
                data-testid="save-ai-status-btn"
                className="h-11 px-4 rounded-2xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{savingStatus ? 'Menyimpan...' : 'Simpan Status'}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
