import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  BellRing,
  BookOpen,
  Camera,
  Check,
  ChevronRight,
  Cloud,
  CreditCard,
  Crown,
  Eye,
  EyeOff,
  FolderArchive,
  Headset,
  ImagePlus,
  Info,
  LayoutDashboard,
  Lock,
  LogOut,
  Palette,
  Pencil,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Users,
  Wallet as WalletIcon,
  Wifi,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BillingInvoice,
  Category,
  MoreSubView,
  PaywallFeatureKey,
  ProPricingPromoConfig,
  RecurringBill,
  SavingsGoal,
  TabId,
  Transaction,
  UserProfile,
  Wallet,
  WalletColorTheme,
} from '../types/kasbon';
import { APP_INFO } from '../config/appInfo';
import {
  compressAvatarFileToDataUrl,
  getSelectableProfileAvatars,
  resolveProfileAvatarDisplay,
} from '../config/avatars';
import {
  computeBillCycleStatus,
  formatRupiah,
  formatWalletLabel,
  getWalletCategoryGroup,
  getWalletGroupLabel,
} from '../utils/finance';
import type { TransactionQuickPreset } from './modals/TransactionModal';
import {
  FREE_PLAN_LIMITS,
  isCustomCategory,
  type EffectiveSubscriptionState,
} from '../utils/subscription';
import type { CheckoutOrderResponse } from '../services/billingApi';
import {
  getLocalAboutAppConfig,
  getLocalFeatureStatusConfig,
  subscribeAboutAppConfig,
  subscribeFeatureStatusConfig,
} from '../services/kasbonStore';
import {
  formatVersionSignature,
  getActiveAppVersion,
  type AboutAppConfig,
} from '../utils/changelogConfig';
import type { FeatureStatusConfig } from '../utils/featureStatus';
import { AboutAppView } from './AboutAppView';
import { AIAdvisorTab } from './AIAdvisorTab';
import { BankLogoBadge } from './BankLogoBadge';
import { BillsReminderTab, type BillFormPayload } from './BillsReminderTab';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import { PlanBadge, ProFeatureBadge, QuotaMeterBar } from './PlanBadge';
import { PrivacyPolicyView } from './PrivacyPolicyView';
import { PWAInstallButton } from './PWAInstallButton';
import { SubscriptionTab } from './SubscriptionTab';
import { useFounderPrivateModules } from '../services/privateModuleBridge';
import { InvestmentsTab } from './InvestmentsTab';
import { DebtsTab } from './DebtsTab';
import { CustomerServiceView } from './CustomerServiceView';
import { RatingReviewsView } from './RatingReviewsView';
import type { DisplayPreferences } from '../utils/displayPreferences';
import { AccountSecurityView } from './AccountSecurityView';
import { DisplaySettingsView } from './DisplaySettingsView';
import { SorayaAvatar } from './SorayaAvatar';
import { UserGuideView } from './UserGuideView';
import { WalletBalancesPanel } from './WalletBalancesPanel';

interface MoreTabProps {
  subView: MoreSubView;
  onChangeSubView: (v: MoreSubView) => void;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  bills: RecurringBill[];
  savingsGoals: SavingsGoal[];
  invoices: BillingInvoice[];
  serverOrders: CheckoutOrderResponse[];
  subscription: EffectiveSubscriptionState;
  pricingConfig: ProPricingPromoConfig;
  todayIso: string;
  selectedYear: number;
  selectedMonth: number;
  profile: UserProfile;
  isDemoMode: boolean;
  masked: boolean;
  onChangeMonth: (delta: number) => void;
  onNavigateTab: (tab: TabId, moreSub?: MoreSubView) => void;
  onOpenUpgrade: (feature?: PaywallFeatureKey) => void;
  onNotify: (msg: string) => void;
  onOpenAddWallet: () => void;
  onOpenEditWallet: (wallet: Wallet) => void;
  onUpdateWallet?: (
    walletId: string,
    updates: { name: string; balance: number; note: string }
  ) => Promise<void>;
  onReorderWallets?: (nextWallets: Wallet[]) => Promise<void>;
  onTransferWalletSubmit?: (payload: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    adminFee: number;
    date: string;
    note: string;
  }) => Promise<void>;
  onToggleMasked?: () => void;
  onOpenTransferWallet: () => void;
  onOpenAddTransactionForWallet?: (walletId: string) => void;
  onOpenTransactionPreset?: (preset: TransactionQuickPreset) => void;
  onViewWalletMutasi: (walletId: string) => void;
  onViewTransferHistory: () => void;
  onDeleteWallet: (wallet: Wallet) => Promise<void>;
  onAddBill: (payload: BillFormPayload) => Promise<void>;
  onUpdateBill: (billId: string, payload: BillFormPayload) => Promise<void>;
  onDeleteBill: (bill: RecurringBill) => Promise<void>;
  onPayBill: (
    bill: RecurringBill,
    periodKey: string,
    payDate: string,
    walletId: string
  ) => Promise<void>;
  onUnmarkBillPaid: (bill: RecurringBill, periodKey: string) => Promise<void>;
  onUpdateDisplayName: (newName: string) => Promise<void>;
  hasPasswordProvider?: boolean;
  onSaveAccountCredentials?: (payload: {
    displayName: string;
    newPassword: string;
    confirmPassword: string;
  }) => Promise<void>;
  onUpdateAvatar: (updates: { avatarId?: string; avatarDataUrl?: string }) => Promise<void>;
  onGoogleLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  onDeleteAccount?: () => Promise<void>;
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
  onDeleteInvoice?: (orderId: string, invoiceDocId?: string) => Promise<void>;
  onBackToWallet?: () => void;
  autoStartVoice?: boolean;
  onAutoStartVoiceConsumed?: () => void;
  pendingPublishCount?: number;
  onOpenDevNotifications?: () => void;
  displayPrefs?: DisplayPreferences;
  effectiveDark?: boolean;
  onChangeDisplayPrefs?: (patch: Partial<DisplayPreferences>) => void;
  onLockAppNow?: () => void;
  onPinStatusChanged?: () => void;
  consoleResetTick?: number;
  onSelectConsoleWorkspaceSection?: (sectionId: string | null) => void;
}

const THEME_SURFACE: Record<WalletColorTheme, { cardBg: string; iconBg: string }> = {
  gold: {
    cardBg: 'bg-[#F8F5EC] dark:bg-[#232018] border border-transparent dark:border-[#363124]',
    iconBg: 'bg-[#C8AD7F]',
  },
  teal: {
    cardBg: 'bg-[#EEF4F6] dark:bg-[#192326] border border-transparent dark:border-[#27383D]',
    iconBg: 'bg-[#5E8B94]',
  },
  tan: {
    cardBg: 'bg-[#F7F3EB] dark:bg-[#231F19] border border-transparent dark:border-[#363026]',
    iconBg: 'bg-[#BC9250]',
  },
  forest: {
    cardBg: 'bg-[#ECF4ED] dark:bg-[#19241B] border border-transparent dark:border-[#263829]',
    iconBg: 'bg-[#52835B]',
  },
  terracotta: {
    cardBg: 'bg-[#F7ECEA] dark:bg-[#261B1A] border border-transparent dark:border-[#3B2927]',
    iconBg: 'bg-[#9D6159]',
  },
  slate: {
    cardBg: 'bg-[#F1F1F4] dark:bg-[#1F1F24] border border-transparent dark:border-[#303038]',
    iconBg: 'bg-[#6D6A7C]',
  },
};

export const MoreTab: React.FC<MoreTabProps> = ({
  subView,
  onChangeSubView,
  wallets,
  categories,
  transactions,
  bills,
  savingsGoals,
  invoices,
  serverOrders,
  subscription,
  pricingConfig,
  todayIso,
  selectedYear,
  selectedMonth,
  profile,
  isDemoMode,
  masked,
  onChangeMonth,
  onNavigateTab,
  onOpenUpgrade,
  onNotify,
  onOpenAddWallet,
  onOpenEditWallet,
  onUpdateWallet,
  onReorderWallets,
  onTransferWalletSubmit,
  onToggleMasked,
  onOpenTransferWallet,
  onOpenAddTransactionForWallet,
  onOpenTransactionPreset,
  onViewWalletMutasi,
  onViewTransferHistory,
  onDeleteWallet,
  onAddBill,
  onUpdateBill,
  onDeleteBill,
  onPayBill,
  onUnmarkBillPaid,
  onUpdateDisplayName,
  hasPasswordProvider = false,
  onSaveAccountCredentials,
  onUpdateAvatar,
  onGoogleLogin,
  onLogout,
  onDeleteAccount,
  onSubmitTx,
  onDeleteInvoice,
  onBackToWallet,
  autoStartVoice = false,
  onAutoStartVoiceConsumed,
  pendingPublishCount = 0,
  onOpenDevNotifications,
  displayPrefs,
  effectiveDark = false,
  onChangeDisplayPrefs,
  onLockAppNow,
  onPinStatusChanged,
  consoleResetTick,
  onSelectConsoleWorkspaceSection,
}) => {
  const { modules: privateModules } = useFounderPrivateModules(
    Boolean((subscription.isFounder || subscription.isConcierge) && !isDemoMode)
  );
  const [editWalletsMode, setEditWalletsMode] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [newPasswordDraft, setNewPasswordDraft] = useState('');
  const [confirmPasswordDraft, setConfirmPasswordDraft] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [savingAvatarId, setSavingAvatarId] = useState<string | null>(null);
  const [uploadingCustomAvatar, setUploadingCustomAvatar] = useState(false);
  const [pendingAvatar, setPendingAvatar] = useState<{
    kind: 'preset' | 'upload';
    id?: string;
    label: string;
    src: string;
    isProExclusive: boolean;
    isSpecialExclusive: boolean;
    isDeveloperExclusive: boolean;
    isLocked: boolean;
  } | null>(null);
  const avatarFileInputRef = useRef<HTMLInputElement>(null);
  const [showDeleteAccountConfirm, setShowDeleteAccountConfirm] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [featureStatus, setFeatureStatus] = useState<FeatureStatusConfig>(() =>
    getLocalFeatureStatusConfig()
  );
  const [aboutConfig, setAboutConfig] = useState<AboutAppConfig>(() =>
    getLocalAboutAppConfig()
  );

  useEffect(() => {
    const unsubStatus = subscribeFeatureStatusConfig((cfg) => {
      setFeatureStatus(cfg);
    });
    const unsubAbout = subscribeAboutAppConfig((cfg) => {
      setAboutConfig(cfg);
    });
    return () => {
      unsubStatus();
      unsubAbout();
    };
  }, []);

  const liveAppVersion = getActiveAppVersion(aboutConfig);
  const liveVersionSignature = formatVersionSignature(liveAppVersion);

  const resetEditProfileModal = () => {
    setEditingName(false);
    setNameError(null);
    setNewPasswordDraft('');
    setConfirmPasswordDraft('');
    setShowNewPassword(false);
  };

  const resolvedAvatar = resolveProfileAvatarDisplay({
    avatarId: profile.avatarId,
    avatarDataUrl: profile.avatarDataUrl,
    isSuperuser: subscription.isSuperuser,
    isPro: subscription.isPro,
    userEmail: profile.email,
  });
  const hasCustomAvatar = resolvedAvatar.isCustom;
  const activeAvatar = resolvedAvatar;
  const activeAvatarSrc = resolvedAvatar.src;
  const selectableAvatars = getSelectableProfileAvatars(
    subscription.isSuperuser,
    subscription.isPro,
    profile.email
  );

  const unpaidBillStats = useMemo(() => {
    const tParts = todayIso.split('-').map(Number);
    const y = tParts[0] || selectedYear;
    const m = (tParts[1] || selectedMonth + 1) - 1;
    let unpaidCount = 0;
    let overdueCount = 0;
    for (const b of bills) {
      const ev = computeBillCycleStatus(b, y, m, todayIso);
      if (!ev.isPaid) unpaidCount++;
      if (ev.status === 'overdue' || ev.status === 'due_today') overdueCount++;
    }
    return { unpaidCount, overdueCount };
  }, [bills, todayIso, selectedYear, selectedMonth]);

  const activeGoalsCount = useMemo(
    () =>
      savingsGoals.filter(
        (g) => (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 1)
      ).length,
    [savingsGoals]
  );

  const activeBillsCount = useMemo(
    () => bills.filter((b) => b.isActive !== false).length,
    [bills]
  );

  const customCategoriesCount = useMemo(
    () => categories.filter((c) => isCustomCategory(c)).length,
    [categories]
  );

  const isWalletLimitReached =
    !subscription.isPro && wallets.length >= FREE_PLAN_LIMITS.maxWallets;

  const totalWalletBalance = useMemo(
    () => wallets.reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
    [wallets]
  );

  // --- SUBVIEW: INVESTASI & ASET ---
  if (subView === 'investments') {
    return (
      <InvestmentsTab
        ownerUid={profile.uid}
        isDemoMode={isDemoMode}
        masked={masked}
        onBack={() => onNavigateTab('beranda')}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: UTANG & PIUTANG ---
  if (subView === 'debts') {
    return (
      <DebtsTab
        ownerUid={profile.uid}
        isDemoMode={isDemoMode}
        masked={masked}
        onBack={() => onNavigateTab('beranda')}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: AI ADVISOR ---
  if (subView === 'ai_advisor') {
    return (
      <AIAdvisorTab
        isPro={subscription.isPro}
        isSuperuser={subscription.isSuperuser}
        developerEmail={profile.email}
        wallets={wallets}
        categories={categories}
        transactions={transactions}
        bills={bills}
        savingsGoals={savingsGoals}
        ownerUid={profile.uid}
        defaultPersonName={profile.displayName}
        onBack={() => onNavigateTab('beranda')}
        onOpenUpgrade={() => onOpenUpgrade('ai_advisor')}
        onSubmitTx={onSubmitTx}
        onNotify={onNotify}
        autoStartVoice={autoStartVoice}
        onAutoStartVoiceConsumed={onAutoStartVoiceConsumed}
      />
    );
  }

  // --- SUBVIEW: LANGGANAN & RIWAYAT TAGIHAN ---
  if (subView === 'subscription') {
    return (
      <SubscriptionTab
        profile={profile}
        subscription={subscription}
        pricingConfig={pricingConfig}
        invoices={invoices}
        serverOrders={serverOrders}
        walletsCount={wallets.length}
        customCategoriesCount={customCategoriesCount}
        activeGoalsCount={activeGoalsCount}
        activeBillsCount={activeBillsCount}
        onBack={() => onNavigateTab('beranda')}
        onOpenUpgrade={onOpenUpgrade}
        onOpenSuperuserConsole={
          subscription.isSuperuser ? () => onChangeSubView('superuser') : undefined
        }
        onDeleteInvoice={onDeleteInvoice}
      />
    );
  }

  // --- SUBVIEW: KONSOL SUPERUSER / CONCIERGE ---
  if (subView === 'superuser' && (subscription.isSuperuser || subscription.isConcierge)) {
    const SuperuserConsole = privateModules?.SuperuserConsoleTab;
    if (SuperuserConsole) {
      return (
        <SuperuserConsole
          currentEmail={profile.email}
          currentUid={profile.uid}
          isDeveloperVerified={subscription.isSuperuser || subscription.isConcierge}
          pricingConfig={pricingConfig}
          onBack={() => onChangeSubView('menu')}
          onOpenImperialLiving={() => onNavigateTab('beranda')}
          onOpenSubView={onChangeSubView}
          consoleResetTick={consoleResetTick}
          onSelectWorkspaceSection={onSelectConsoleWorkspaceSection}
          onNotify={onNotify}
        />
      );
    }
    if (subscription.isConcierge) {
      return (
        <div data-testid="concierge-console-workspace" className="space-y-5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2.5 flex-wrap">
              <button
                type="button"
                onClick={() => onChangeSubView('menu')}
                data-testid="concierge-console-back-btn"
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1F1D18] dark:text-[#F3F1EB] hover:text-[#7C3AED] dark:hover:text-[#D8B4FE] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Akun</span>
              </button>
              <div
                data-testid="concierge-console-living-switcher"
                className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#EFEBE0] dark:bg-[#232620] border border-[#E2DCCE] dark:border-[#32362E]"
              >
                <button
                  type="button"
                  onClick={() => onNavigateTab('beranda')}
                  data-testid="concierge-back-to-living-btn"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold text-[#4A463E] dark:text-[#CFCAC0] hover:bg-white/80 dark:hover:bg-[#2E322B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 shrink-0" />
                  <span>Living</span>
                </button>
                <span
                  data-testid="concierge-console-active-pill"
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-extrabold bg-[#121820] text-[#D8B4FE] border border-[#A78BFA]/50 whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>Concierge Console</span>
                </span>
              </div>
            </div>
          </div>

          <section
            data-testid="concierge-console-banner"
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0F172A] via-[#1E1B4B] to-[#0F172A] border border-[#A78BFA]/40 p-4 sm:p-6 space-y-3.5 shadow-md"
          >
            <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold tracking-wide text-[#D8B4FE] min-w-0">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-[#C4B5FD]" />
                    <span className="truncate uppercase tracking-wider">Concierge Console · The Executive Suite</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#2E1065] text-[#D8B4FE] border border-[#7C3AED]/50 text-[10px] font-extrabold tracking-[0.06em] whitespace-nowrap shrink-0">
                    VERIFIED CONCIERGE
                  </span>
                </div>
                <div className="space-y-1">
                  <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight leading-snug text-[#F8FAFC]">
                    Pusat Operasional Concierge &amp; Layanan VIP
                  </h1>
                  <p className="text-[11px] sm:text-xs text-[#CBD5E1] leading-relaxed break-words">
                    Akun terverifikasi:{' '}
                    <span className="font-bold text-[#E9D5FF]">{profile.email}</span>
                  </p>
                </div>
              </div>
            </div>

            <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#1E293B]/70 border border-[#334155] p-3">
                <p className="text-[11px] text-[#94A3B8]">Status Role</p>
                <p className="text-sm sm:text-base font-extrabold text-[#D8B4FE]">The Concierge</p>
              </div>
              <div className="rounded-2xl bg-[#1E293B]/70 border border-[#334155] p-3">
                <p className="text-[11px] text-[#94A3B8]">Tema Visual</p>
                <p className="text-sm sm:text-base font-extrabold text-[#A7F3D0]">Executive Trio</p>
              </div>
              <div className="rounded-2xl bg-[#1E293B]/70 border border-[#334155] p-3 col-span-2 sm:col-span-1">
                <p className="text-[11px] text-[#94A3B8]">Total Wallet Aktif</p>
                <p className="text-sm sm:text-base font-extrabold font-num text-[#F8FAFC]">{wallets.length} Akun</p>
              </div>
            </div>
          </section>

          <div data-testid="concierge-console-card-grid" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1 pb-2">
            <button
              type="button"
              data-testid="concierge-menu-card-themes"
              onClick={() => onChangeSubView('display_settings')}
              className="group text-left rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#8B5CF6]/60 p-5 shadow-[0_2px_10px_-4px_rgba(31,29,24,0.06)] hover:shadow-[0_10px_24px_-12px_rgba(31,29,24,0.16)] transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-2xl border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#2E1065] text-[#7C3AED] dark:text-[#D8B4FE] flex items-center justify-center shrink-0">
                  <Palette className="w-5 h-5" />
                </span>
                <ChevronRight className="w-4 h-4 text-[#8C867A] group-hover:text-[#7C3AED] dark:group-hover:text-[#D8B4FE] transition-all shrink-0 mt-1" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#D8B4FE]">Executive Suite · Tema</p>
                <h3 className="text-base font-extrabold tracking-tight text-[#1F1D18] dark:text-[#FAF6EC] leading-snug">
                  Preferensi The Executive Trio
                </h3>
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                  Pilih tema eksklusif Concierge: Executive Silver, Executive Teal, dan Executive Amethyst.
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="concierge-menu-card-wallets"
              onClick={() => onChangeSubView('wallets')}
              className="group text-left rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#8B5CF6]/60 p-5 shadow-[0_2px_10px_-4px_rgba(31,29,24,0.06)] hover:shadow-[0_10px_24px_-12px_rgba(31,29,24,0.16)] transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-2xl border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#2E1065] text-[#7C3AED] dark:text-[#D8B4FE] flex items-center justify-center shrink-0">
                  <CreditCard className="w-5 h-5" />
                </span>
                <ChevronRight className="w-4 h-4 text-[#8C867A] group-hover:text-[#7C3AED] dark:group-hover:text-[#D8B4FE] transition-all shrink-0 mt-1" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#D8B4FE]">Portofolio · Keuangan</p>
                <h3 className="text-base font-extrabold tracking-tight text-[#1F1D18] dark:text-[#FAF6EC] leading-snug">
                  Pemantauan Multi-Wallet Eksekutif
                </h3>
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                  Kelola rekening bank, e-wallet, dan alokasi dana tunai dalam ekosistem portofolio VIP.
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="concierge-menu-card-guide"
              onClick={() => onChangeSubView('guide')}
              className="group text-left rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#8B5CF6]/60 p-5 shadow-[0_2px_10px_-4px_rgba(31,29,24,0.06)] hover:shadow-[0_10px_24px_-12px_rgba(31,29,24,0.16)] transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-2xl border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#2E1065] text-[#7C3AED] dark:text-[#D8B4FE] flex items-center justify-center shrink-0">
                  <BookOpen className="w-5 h-5" />
                </span>
                <ChevronRight className="w-4 h-4 text-[#8C867A] group-hover:text-[#7C3AED] dark:group-hover:text-[#D8B4FE] transition-all shrink-0 mt-1" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#D8B4FE]">Panduan · Operasional</p>
                <h3 className="text-base font-extrabold tracking-tight text-[#1F1D18] dark:text-[#FAF6EC] leading-snug">
                  CENDANA Executive Guide
                </h3>
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                  Panduan operasional dan fitur lengkap aplikasi untuk mendukung efisiensi layanan harian.
                </p>
              </div>
            </button>

            <button
              type="button"
              data-testid="concierge-menu-card-service"
              onClick={() => onChangeSubView('cs_service')}
              className="group text-left rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] hover:border-[#8B5CF6]/60 p-5 shadow-[0_2px_10px_-4px_rgba(31,29,24,0.06)] hover:shadow-[0_10px_24px_-12px_rgba(31,29,24,0.16)] transition-all cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="w-11 h-11 rounded-2xl border border-[#DDD6FE] dark:border-[#4C1D95] bg-[#F5F3FF] dark:bg-[#2E1065] text-[#7C3AED] dark:text-[#D8B4FE] flex items-center justify-center shrink-0">
                  <Headset className="w-5 h-5" />
                </span>
                <ChevronRight className="w-4 h-4 text-[#8C867A] group-hover:text-[#7C3AED] dark:group-hover:text-[#D8B4FE] transition-all shrink-0 mt-1" />
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-[#7C3AED] dark:text-[#D8B4FE]">Bantuan · Koordinasi VIP</p>
                <h3 className="text-base font-extrabold tracking-tight text-[#1F1D18] dark:text-[#FAF6EC] leading-snug">
                  Layanan Bantuan &amp; Konsultasi VIP
                </h3>
                <p className="text-xs text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                  Kanal koordinasi bantuan langsung via WhatsApp resmi untuk dukungan cepat dan personal.
                </p>
              </div>
            </button>
          </div>
        </div>
      );
    }
    return null;
  }

  // --- SUBVIEW: TRACKING PEMBAYARAN PRO ---
  if (subView === 'pro_tracker' && subscription.isSuperuser) {
    const ProSubscribersTracker = privateModules?.ProSubscribersTrackerTab;
    return ProSubscribersTracker ? (
      <ProSubscribersTracker
        todayIso={todayIso}
        pricingConfig={pricingConfig}
        onBack={() => onChangeSubView('superuser')}
        onNotify={onNotify}
      />
    ) : null;
  }

  // --- SUBVIEW: EXPORT HOSTING ZIP ---
  if (subView === 'hosting_export' && subscription.isSuperuser) {
    const HostingExport = privateModules?.HostingExportTab;
    return HostingExport ? (
      <HostingExport
        onBack={() => onChangeSubView('superuser')}
        onNotify={onNotify}
      />
    ) : null;
  }

  // --- SUBVIEW: ATUR HARGA PRO ---
  if (subView === 'promo_pricing' && subscription.isSuperuser) {
    const PromoPricing = privateModules?.PromoPricingTab;
    return PromoPricing ? (
      <PromoPricing
        currentEmail={profile.email}
        pricingConfig={pricingConfig}
        onBack={() => onChangeSubView('superuser')}
        onNotify={onNotify}
      />
    ) : null;
  }

  // --- SUBVIEW: PENGINGAT TAGIHAN ---
  if (subView === 'bills') {
    return (
      <BillsReminderTab
        bills={bills}
        wallets={wallets}
        todayIso={todayIso}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        masked={masked}
        isPro={subscription.isPro}
        onOpenUpgrade={onOpenUpgrade}
        onBack={() => onNavigateTab('beranda')}
        onChangeMonth={onChangeMonth}
        onAddBill={onAddBill}
        onUpdateBill={onUpdateBill}
        onDeleteBill={onDeleteBill}
        onPayBill={onPayBill}
        onUnmarkBillPaid={onUnmarkBillPaid}
      />
    );
  }

  // --- SUBVIEW: KEBIJAKAN ---
  if (subView === 'privacy' || subView === 'terms' || subView === 'refund') {
    return (
      <PrivacyPolicyView
        initialTab={subView}
        onBack={() => onNavigateTab('beranda')}
        backLabel="Beranda"
        isDeveloper={subscription.isSuperuser}
        developerEmail={profile.email}
        pendingPublishCount={subscription.isSuperuser ? pendingPublishCount : 0}
        onOpenApprovalGate={onOpenDevNotifications}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: TENTANG APLIKASI ---
  if (subView === 'about') {
    return (
      <AboutAppView
        aboutConfig={aboutConfig}
        isSuperuser={subscription.isSuperuser}
        developerEmail={profile.email}
        pendingPublishCount={subscription.isSuperuser ? pendingPublishCount : 0}
        onOpenApprovalGate={onOpenDevNotifications}
        onBack={() => onNavigateTab('beranda')}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: PANDUAN APLIKASI ---
  if (subView === 'guide') {
    return (
      <UserGuideView
        isDeveloper={subscription.isSuperuser}
        developerEmail={profile.email}
        pendingPublishCount={subscription.isSuperuser ? pendingPublishCount : 0}
        onOpenApprovalGate={onOpenDevNotifications}
        onBack={() => onNavigateTab('beranda')}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: RATING & REVIEWS (v2.5.5) ---
  if (subView === 'reviews') {
    return (
      <RatingReviewsView
        currentUid={profile.uid}
        currentDisplayName={profile.displayName}
        isDemoMode={isDemoMode}
        isSuperuser={subscription.isSuperuser}
        developerEmail={profile.email}
        onBack={() => onNavigateTab('beranda')}
        onOpenPrivacy={() => onChangeSubView('privacy')}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: LAYANAN CS ---
  if (subView === 'cs_service') {
    return (
      <CustomerServiceView
        onBack={() => onNavigateTab('beranda')}
        backLabel="Beranda"
        onOpenPrivacy={() => onChangeSubView('privacy')}
        onNotify={onNotify}
      />
    );
  }

  // --- SUBVIEW: KELOLA WALLET ---
  if (subView === 'wallets') {
    return (
      <WalletBalancesPanel
        wallets={wallets}
        transactions={transactions}
        savingsGoals={savingsGoals}
        totalBalance={totalWalletBalance}
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        masked={masked}
        isPro={subscription.isPro}
        onOpenUpgrade={onOpenUpgrade}
        onToggleMasked={onToggleMasked ?? (() => {})}
        onViewWalletMutasi={onViewWalletMutasi}
        onOpenAddWallet={onOpenAddWallet}
        onOpenEditWallet={onOpenEditWallet}
        onUpdateWallet={onUpdateWallet}
        onDeleteWallet={onDeleteWallet}
        onReorderWallets={onReorderWallets}
        onTransferWalletSubmit={onTransferWalletSubmit}
        onOpenTransferWallet={onOpenTransferWallet}
        onOpenAddTransactionForWallet={onOpenAddTransactionForWallet}
        onOpenTransactionPreset={onOpenTransactionPreset}
        onBackToBeranda={() => {
          if (onBackToWallet) {
            onBackToWallet();
          } else {
            onNavigateTab('beranda');
          }
        }}
      />
    );
  }

  // --- SUBVIEW: TAMPILAN & HALAMAN ---
  if (subView === 'display_settings' && displayPrefs && onChangeDisplayPrefs) {
    return (
      <DisplaySettingsView
        prefs={displayPrefs}
        effectiveDark={effectiveDark}
        isSuperuser={subscription.isSuperuser}
        isLifetime={subscription.isPermanent}
        isPro={subscription.isPro}
        isConcierge={subscription.isConcierge}
        isFounder={subscription.isFounder}
        onChangePrefs={onChangeDisplayPrefs}
        onNotify={onNotify}
        onBack={() => onNavigateTab('beranda')}
      />
    );
  }

  // --- MAIN AKUN MENU & AKUN & KEAMANAN (sharing Avatar & Delete modals) ---
  return (
    <div className="space-y-4 sm:space-y-5">
      {subView === 'account_security' ? (
        <AccountSecurityView
          profile={profile}
          subscription={subscription}
          activeAvatarSrc={activeAvatarSrc}
          activeAvatarLabel={hasCustomAvatar ? 'Foto profil pengguna' : activeAvatar.label}
          isDemoMode={isDemoMode}
          hasPasswordProvider={hasPasswordProvider}
          onBack={() => onNavigateTab('beranda')}
          onOpenAvatarPicker={() => setAvatarModalOpen(true)}
          onUpdateDisplayName={onUpdateDisplayName}
          onSaveAccountCredentials={onSaveAccountCredentials}
          onLogout={onLogout}
          onLockAppNow={onLockAppNow ?? (() => {})}
          onPinStatusChanged={onPinStatusChanged ?? (() => {})}
          onNotify={onNotify}
        />
      ) : (
        <>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB]">
            Akun
          </h1>

      {/* Compact Account & Firebase Cloud Sync Card with Top-Right Edit Trigger & Non-Truncated Identity */}
      <div
        data-testid="account-profile-bubble"
        className={`relative overflow-hidden rounded-3xl p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 border ${
          subscription.isSuperuser
            ? privateModules?.visualFoundation
              ? privateModules.visualFoundation.profileCardClasses
              : 'bg-gradient-to-br from-[#161410] via-[#221D15] to-[#110F0C] dark:from-[#100E0C] dark:via-[#1C1811] dark:to-[#0A0907] text-[#FAF6EC] border-[#D4AF37]/40 shadow-sm'
            : 'bg-[#102A43] dark:bg-[#102A43] text-white border-transparent dark:border-[#102A43]'
        }`}
      >
        {subscription.isSuperuser && !privateModules?.visualFoundation && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#D4AF37]/14 blur-2xl"
          />
        )}
        {/* Edit Profile & Password Trigger: cleanly pinned in top-right corner */}
        <button
          type="button"
          data-testid="edit-username-open-btn"
          onClick={() => {
            setNameDraft(profile.displayName);
            setNewPasswordDraft('');
            setConfirmPasswordDraft('');
            setShowNewPassword(false);
            setNameError(null);
            setEditingName(true);
          }}
          aria-label="Ubah username dan kata sandi akun"
          title="Ubah username & kata sandi"
          className={`absolute top-3 right-3 sm:top-3.5 sm:right-3.5 w-8 h-8 rounded-xl active:scale-95 flex items-center justify-center transition-all cursor-pointer z-10 ${
            subscription.isSuperuser
              ? privateModules?.visualFoundation
                ? 'founder-icon-btn'
                : 'bg-[#D4AF37]/15 hover:bg-[#D4AF37]/25 border border-[#D4AF37]/35 text-[#F3DDA0]'
              : 'bg-white/15 hover:bg-white/25 text-white'
          }`}
        >
          <Pencil className="w-3.5 h-3.5" />
        </button>

        <div className="relative flex items-start sm:items-center gap-3 sm:gap-3.5 min-w-0 flex-1 pr-9 sm:pr-0">
          <button
            type="button"
            onClick={() => setAvatarModalOpen(true)}
            aria-label="Ubah foto profil"
            title="Pilih foto profil animasi 2D"
            data-testid="profile-avatar-btn"
            className={`relative shrink-0 mt-0.5 sm:mt-0 w-[52px] h-[52px] sm:w-16 sm:h-16 rounded-full p-0.5 shadow-xs hover:scale-105 active:scale-95 transition-transform cursor-pointer group ${
              subscription.isSuperuser
                ? privateModules?.visualFoundation
                  ? 'founder-avatar-ring'
                  : 'bg-gradient-to-br from-[#F7E7B4] via-[#D4AF37] to-[#8C6D1F]'
                : 'bg-gradient-to-br from-[#E8D59B] to-[#C8AD7F]'
            }`}
          >
            <img
              src={activeAvatarSrc}
              alt={hasCustomAvatar ? 'Foto profil pengguna' : `Foto profil ${activeAvatar.label}`}
              referrerPolicy="no-referrer"
              className={`w-full h-full rounded-full object-cover ${
                resolvedAvatar.isDeveloperExclusive ? 'bg-[#F7EBD2]' : 'bg-[#FAF6EC]'
              }`}
            />
            <span
              className={`absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full flex items-center justify-center shadow-sm ${
                subscription.isSuperuser
                  ? privateModules?.visualFoundation
                    ? 'founder-camera-badge border-2'
                    : 'bg-[#181510] group-hover:bg-[#262118] border-2 border-[#D4AF37]/80 text-[#F3DDA0]'
                  : 'bg-[#C8AD7F] group-hover:bg-[#B28921] border-2 border-[#102A43] dark:border-[#102A43] text-white'
              }`}
            >
              <Camera className="w-2.5 h-2.5" />
            </span>
          </button>

          <div className="space-y-0.5 sm:space-y-1 min-w-0 flex-1">
            <div className="flex items-start gap-1.5 min-w-0">
              <Cloud
                className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                  subscription.isSuperuser
                    ? privateModules?.visualFoundation
                      ? 'founder-gold-text'
                      : 'text-[#E8C563]'
                    : 'text-[#E8D59B]'
                }`}
              />
              <span
                data-testid="account-sync-status"
                className={`text-[10px] sm:text-[11px] font-bold tracking-[0.02em] leading-tight whitespace-normal break-words ${
                  subscription.isSuperuser
                    ? privateModules?.visualFoundation
                      ? 'founder-gold-text'
                      : 'text-[#E8D59B]'
                    : 'text-white/85'
                }`}
              >
                {isDemoMode ? 'MODE DEMO LOKAL' : 'FIREBASE CLOUD REAL-TIME AKTIF'}
              </span>
            </div>

            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <p
                data-testid="account-display-name"
                className="text-[15px] sm:text-base font-extrabold leading-tight break-words"
              >
                {profile.displayName}
              </p>
              <PlanBadge
                isPro={subscription.isPro}
                isSuperuser={subscription.isSuperuser}
                isFounder={subscription.isFounder}
                isConcierge={subscription.isConcierge}
                isLifetime={subscription.isPermanent}
                isTrial={subscription.isTrial}
                size="xs"
                onClick={() => onChangeSubView('subscription')}
              />
            </div>

            {subscription.isSuperuser && privateModules?.visualFoundation && (
              <div
                data-testid="founder-profile-tagline"
                className="flex items-center gap-1.5 pt-0.5 min-w-0"
              >
                {privateModules.visualFoundation.emblemSymbolUrl && (
                  <img
                    src={privateModules.visualFoundation.emblemSymbolUrl}
                    alt={privateModules.visualFoundation.emblemTitle || 'CENDANA THE FOUNDER'}
                    data-testid="founder-profile-emblem"
                    className="w-3.5 h-3.5 object-contain shrink-0 select-none"
                  />
                )}
                <p className="founder-tagline-typography text-[9.5px] sm:text-[10px] leading-snug whitespace-normal break-words">
                  {privateModules.visualFoundation.tagline}
                </p>
              </div>
            )}

            <p
              className={`text-[11px] sm:text-xs leading-snug break-all ${
                subscription.isSuperuser ? 'text-[#D8D0C0]' : 'text-white/75'
              }`}
            >
              {profile.email}
            </p>
          </div>
        </div>

        <div
          className={`relative w-full sm:w-auto flex items-center gap-2 sm:ml-auto shrink-0 flex-wrap justify-end pt-2 sm:pt-0 sm:pr-10 border-t sm:border-t-0 ${
            subscription.isSuperuser
              ? privateModules?.visualFoundation
                ? 'founder-divider'
                : 'border-[#D4AF37]/20'
              : 'border-white/15'
          }`}
        >
          {isDemoMode ? (
            <button
              type="button"
              onClick={onGoogleLogin}
              className="px-3 py-1.5 rounded-xl bg-[#C8AD7F] hover:bg-[#B28A20] text-white text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Hubungkan Firebase Google
            </button>
          ) : null}
          <button
            type="button"
            onClick={onLogout}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer whitespace-nowrap transition-colors ${
              subscription.isSuperuser
                ? privateModules?.visualFoundation
                  ? 'founder-icon-btn hover:bg-red-600 active:bg-red-700 hover:border-transparent hover:text-white'
                  : 'bg-[#D4AF37]/15 hover:bg-red-600 active:bg-red-700 border border-[#D4AF37]/30 hover:border-transparent text-[#FAF6EC]'
                : 'bg-white/15 hover:bg-red-600 active:bg-red-700 text-white'
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
        </>
      )}

      {/* Pop-Up Modal for Editing Account Username & Login Password */}
      {editingName && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-username-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingName) {
              resetEditProfileModal();
            }
          }}
        >
          <form
            data-testid="edit-username-modal"
            onSubmit={async (e) => {
              e.preventDefault();
              const trimmed = nameDraft.trim();
              if (!trimmed) {
                setNameError('Nama pengguna tidak boleh kosong.');
                return;
              }
              setSavingName(true);
              setNameError(null);
              try {
                if (onSaveAccountCredentials) {
                  await onSaveAccountCredentials({
                    displayName: trimmed,
                    newPassword: newPasswordDraft,
                    confirmPassword: confirmPasswordDraft,
                  });
                } else {
                  await onUpdateDisplayName(trimmed);
                }
                resetEditProfileModal();
              } catch (err) {
                setNameError(
                  err instanceof Error ? err.message : 'Gagal memperbarui profil akun.'
                );
              } finally {
                setSavingName(false);
              }
            }}
            className="w-full max-w-[400px] max-h-[88dvh] overflow-y-auto overflow-x-hidden rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 shadow-2xl text-[#1F1D18] dark:text-[#F3F1EB] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3
                  id="edit-username-modal-title"
                  className="text-base font-extrabold leading-tight"
                >
                  Ubah Username &amp; Kata Sandi
                </h3>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-snug">
                  Perbarui nama pengguna dan atur kata sandi agar bisa masuk langsung tanpa Google.
                </p>
              </div>
              <button
                type="button"
                disabled={savingName}
                onClick={resetEditProfileModal}
                aria-label="Tutup pop-up ubah username dan kata sandi"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] hover:bg-[#F4F1EA] text-[#4A463D] dark:text-[#D5D1C8] flex items-center justify-center shrink-0 cursor-pointer transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 1: Username */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="edit-username-input"
                  className="text-xs font-bold text-[#4A463E] dark:text-[#CFCAC0]"
                >
                  Username / Nama Pengguna
                </label>
                <span className="text-[11px] font-num text-[#7A7468] dark:text-[#9A9589]">
                  {nameDraft.trim().length}/100
                </span>
              </div>
              <input
                id="edit-username-input"
                data-testid="edit-username-input"
                type="text"
                maxLength={100}
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  if (nameError) setNameError(null);
                }}
                placeholder="Masukkan username atau nama"
                autoFocus
                className="w-full h-11 px-3.5 rounded-2xl bg-white dark:bg-[#232622] border border-[#DCD5C5] dark:border-[#383C35] text-sm font-semibold text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/40 dark:focus:ring-[#C8AD7F]/50"
              />
            </div>

            {/* Section 2: Login Password Setup / Change */}
            <div
              data-testid="edit-password-section"
              className="rounded-2xl bg-[#F5F2EA] dark:bg-[#222520] border border-[#E6E0D2] dark:border-[#30342D] p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                  <span className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                    {hasPasswordProvider ? 'Ganti Kata Sandi Login' : 'Buat Kata Sandi Login'}
                  </span>
                </div>
                {!isDemoMode && (
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold whitespace-nowrap shrink-0 ${
                      hasPasswordProvider
                        ? 'bg-[#EAF3EC] dark:bg-[#1E3123] text-[#102A43] dark:text-[#86EFAC]'
                        : 'bg-[#FAF0D7] dark:bg-[#3A3018] text-[#8C6D1F] dark:text-[#E2BC59]'
                    }`}
                  >
                    {hasPasswordProvider ? 'Sandi Aktif' : 'Akun Google'}
                  </span>
                )}
              </div>

              {isDemoMode ? (
                <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                  Mode Demo Lokal belum terhubung ke Firebase Auth. Hubungkan akun Google Anda terlebih dahulu untuk membuat kata sandi login.
                </p>
              ) : (
                <>
                  <p className="text-[11px] text-[#6B665B] dark:text-[#A39E93] leading-relaxed">
                    {hasPasswordProvider ? (
                      <>
                        Langsung masukkan kata sandi baru (kosongkan jika hanya ubah username). Login memakai{' '}
                        <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB]">
                          {profile.email}
                        </span>{' '}
                        atau username ini.
                      </>
                    ) : (
                      <>
                        Langsung buat kata sandi baru agar lain kali bisa masuk dengan{' '}
                        <span className="font-semibold text-[#1F1D18] dark:text-[#F3F1EB]">
                          {profile.email}
                        </span>{' '}
                        atau username + sandi tanpa klik Google.
                      </>
                    )}
                  </p>

                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      data-testid="edit-new-password-input"
                      value={newPasswordDraft}
                      onChange={(e) => {
                        setNewPasswordDraft(e.target.value);
                        if (nameError) setNameError(null);
                      }}
                      placeholder="Kata sandi baru (min. 6 karakter)"
                      aria-label="Kata sandi baru"
                      className="w-full h-10 pl-3.5 pr-10 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#DCD5C5] dark:border-[#383C35] text-xs font-medium text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/40 dark:focus:ring-[#C8AD7F]/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((p) => !p)}
                      aria-label={
                        showNewPassword
                          ? 'Sembunyikan kata sandi baru'
                          : 'Tampilkan kata sandi baru'
                      }
                      className="w-8 h-8 absolute right-1 top-1/2 -translate-y-1/2 rounded-lg text-[#7A7468] hover:text-[#1F1D18] dark:hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      {showNewPassword ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>

                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    data-testid="edit-confirm-password-input"
                    value={confirmPasswordDraft}
                    onChange={(e) => {
                      setConfirmPasswordDraft(e.target.value);
                      if (nameError) setNameError(null);
                    }}
                    placeholder="Ulangi kata sandi baru"
                    aria-label="Konfirmasi kata sandi baru"
                    className="w-full h-10 px-3.5 rounded-xl bg-white dark:bg-[#1B1D1A] border border-[#DCD5C5] dark:border-[#383C35] text-xs font-medium text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A] focus:outline-none focus:ring-2 focus:ring-[#102A43]/40 dark:focus:ring-[#C8AD7F]/50"
                  />
                </>
              )}
            </div>

            {nameError && (
              <p
                role="alert"
                className="text-xs font-medium text-[#9A3A31] dark:text-[#F5B0A8] bg-[#FDECEB] dark:bg-[#3A201E] px-3 py-2 rounded-xl break-words [overflow-wrap:anywhere] leading-relaxed"
              >
                {nameError}
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                disabled={savingName}
                onClick={resetEditProfileModal}
                className="h-11 px-4 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#2E322C] text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] transition-colors cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={savingName || !nameDraft.trim()}
                data-testid="edit-username-save-btn"
                className="h-11 px-4 rounded-2xl bg-[#102A43] hover:bg-[#1F3B25] dark:bg-[#C8AD7F] dark:hover:bg-[#B28922] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Check className="w-4 h-4" />
                <span>{savingName ? 'Menyimpan...' : 'Simpan'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Avatar 2D Cartoon Picker Modal */}
      {avatarModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-picker-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingAvatarId && !uploadingCustomAvatar) {
              setAvatarModalOpen(false);
            }
          }}
        >
          <div
            data-testid="avatar-picker-modal"
            className="w-full max-w-[380px] max-h-[86dvh] overflow-y-auto rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-4 sm:p-5 shadow-2xl text-[#1F1D18] dark:text-[#F3F1EB] space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <h3 id="avatar-picker-title" className="text-base sm:text-lg font-extrabold leading-tight">
                  Pilih Foto Profil
                </h3>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-snug">
                  Pilih karakter animasi 2D atau upload foto dari perangkat Anda. Avatar berlabel PRO eksklusif untuk pengguna Pro ke atas.
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(savingAvatarId) || uploadingCustomAvatar}
                onClick={() => {
                  setPendingAvatar(null);
                  setAvatarModalOpen(false);
                }}
                aria-label="Tutup pilihan foto profil"
                className="w-9 h-9 rounded-xl bg-white dark:bg-[#242722] border border-[#E6E1D6] dark:border-[#323630] hover:bg-[#F4F1EA] text-[#4A463D] dark:text-[#D5D1C8] flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              {selectableAvatars.map((option) => {
                const isSelected = !hasCustomAvatar && activeAvatar.id === option.id;
                const isSavingThis = savingAvatarId === option.id;
                const isDevExclusiveOption = Boolean(option.isDeveloperExclusive);
                const isSpecialExclusiveOption = Boolean(option.isSpecialExclusive);
                const isProExclusiveOption = Boolean(option.isProExclusive);
                const isVipDarkCard = isDevExclusiveOption || isSpecialExclusiveOption;
                const isLocked = Boolean(option.isLocked);
                return (
                  <button
                    key={option.id}
                    type="button"
                    disabled={Boolean(savingAvatarId) || uploadingCustomAvatar}
                    aria-label={option.label}
                    onClick={() => {
                      setPendingAvatar({
                        kind: 'preset',
                        id: option.id,
                        label: option.label,
                        src: option.src,
                        isProExclusive: isProExclusiveOption,
                        isSpecialExclusive: isSpecialExclusiveOption,
                        isDeveloperExclusive: isDevExclusiveOption,
                        isLocked,
                      });
                    }}
                    data-testid={
                      isDevExclusiveOption
                        ? 'avatar-option-developer'
                        : `avatar-option-${option.id}`
                    }
                    className={`relative rounded-2xl p-2 border transition-all cursor-pointer disabled:opacity-60 ${
                      isVipDarkCard
                        ? isSelected
                          ? 'bg-gradient-to-br from-[#16130E] via-[#241E14] to-[#14120F] border-[#D4AF37] ring-2 ring-[#E8C563]/75 shadow-md'
                          : isLocked
                            ? 'bg-[#181510]/80 border-[#D4AF37]/30 hover:border-[#D4AF37]/50'
                            : 'bg-[#181510] border-[#D4AF37]/50 hover:border-[#E8C563]'
                        : isProExclusiveOption
                          ? isSelected
                            ? 'bg-[#EAF3EC] dark:bg-[#1C3222] border-[#C8AD7F] ring-2 ring-[#C8AD7F]/70 shadow-sm'
                            : 'bg-[#FBF8EF] dark:bg-[#23221A] border-[#C8AD7F]/50 dark:border-[#C8AD7F]/40 hover:border-[#C8AD7F]'
                          : isSelected
                            ? 'bg-[#EAF3EC] dark:bg-[#1C3222] border-[#102A43] dark:border-[#C8AD7F] ring-2 ring-[#C8AD7F]/60 shadow-sm'
                            : 'bg-white dark:bg-[#222520] border-[#EAE6DC] dark:border-[#30342E] hover:border-[#C8AD7F]'
                    }`}
                  >
                    <div
                      className={`relative aspect-square w-full rounded-full overflow-hidden border ${
                        isVipDarkCard
                          ? 'bg-[#F7EBD2] border-[#D4AF37]/70'
                          : isProExclusiveOption
                            ? 'bg-[#FAF6EC] border-[#C8AD7F]/60'
                            : 'bg-[#FAF6EC] border-[#EFECE4] dark:border-[#333730]'
                      }`}
                    >
                      <img
                        src={option.src}
                        alt={option.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {isLocked && (
                        <span className="absolute inset-0 bg-black/50 backdrop-blur-[1px] flex flex-col items-center justify-center text-white gap-0.5">
                          <Lock className="w-4 h-4 text-[#FCD34D]" />
                          <span className="text-[9px] font-extrabold text-[#FCD34D] tracking-wide">
                            {isProExclusiveOption ? 'PRO' : isSpecialExclusiveOption ? 'VIP' : 'TERKUNCI'}
                          </span>
                        </span>
                      )}
                      {isSavingThis && (
                        <span className="absolute inset-0 bg-black/45 flex items-center justify-center text-[10px] font-bold text-white">
                          ...
                        </span>
                      )}
                    </div>
                    {isProExclusiveOption && (
                      <span
                        title={
                          isLocked
                            ? 'Eksklusif Pengguna CENDANA Pro (Terkunci)'
                            : 'Eksklusif CENDANA Pro'
                        }
                        className="absolute bottom-1.5 left-1.5 px-1.5 h-5 rounded-full bg-[#102A43] text-[#F7E7B4] border border-[#C8AD7F]/80 flex items-center gap-0.5 shadow-sm"
                      >
                        <Crown className="w-2.5 h-2.5 text-[#E8C563]" />
                        <span className="text-[8px] font-extrabold tracking-wide leading-none">
                          PRO
                        </span>
                      </span>
                    )}
                    {isSpecialExclusiveOption && (
                      <span
                        title={
                          isLocked
                            ? 'Eksklusif Developer & Akun VIP Terdaftar (Terkunci)'
                            : 'Eksklusif Developer & Akun VIP'
                        }
                        className="absolute bottom-1.5 left-1.5 px-1.5 h-5 rounded-full bg-[#14120F] text-[#E8C563] border border-[#D4AF37]/80 flex items-center gap-0.5 shadow-sm"
                      >
                        {isLocked ? (
                          <Lock className="w-2.5 h-2.5 text-[#FCD34D]" />
                        ) : (
                          <Crown className="w-2.5 h-2.5 text-[#E8C563]" />
                        )}
                        <span className="text-[8px] font-extrabold tracking-wide leading-none">
                          VIP
                        </span>
                      </span>
                    )}
                    {isDevExclusiveOption && (
                      <span
                        title={isLocked ? 'Add-on Eksklusif Developer (Terkunci)' : 'Eksklusif Developer'}
                        className="absolute bottom-1.5 left-1.5 w-6 h-6 rounded-full bg-[#14120F] text-[#E8C563] border border-[#D4AF37]/80 flex items-center justify-center shadow-sm"
                      >
                        {isLocked ? <Lock className="w-3 h-3 text-[#FCD34D]" /> : <Crown className="w-3 h-3" />}
                      </span>
                    )}
                    {isSelected && !isLocked && (
                      <span
                        className={`absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center shadow-sm border-2 ${
                          isVipDarkCard
                            ? 'bg-gradient-to-br from-[#F7E7B4] to-[#D4AF37] text-[#14120F] border-[#16130E]'
                            : 'bg-[#102A43] dark:bg-[#C8AD7F] text-white border-[#FAF8F3] dark:border-[#1B1D1A]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="pt-2.5 border-t border-[#EFECE4] dark:border-[#2B2E29] space-y-2.5">
              <input
                ref={avatarFileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                aria-label="Upload foto profil dari perangkat"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  setUploadingCustomAvatar(true);
                  try {
                    const dataUrl = await compressAvatarFileToDataUrl(file);
                    setPendingAvatar({
                      kind: 'upload',
                      label: 'Foto dari Perangkat',
                      src: dataUrl,
                      isProExclusive: false,
                      isSpecialExclusive: false,
                      isDeveloperExclusive: false,
                      isLocked: false,
                    });
                  } catch (err) {
                    onNotify(
                      err instanceof Error ? err.message : 'Gagal mengunggah foto profil.'
                    );
                  } finally {
                    setUploadingCustomAvatar(false);
                  }
                }}
              />

              <button
                type="button"
                disabled={Boolean(savingAvatarId) || uploadingCustomAvatar}
                onClick={() => avatarFileInputRef.current?.click()}
                data-testid="upload-custom-avatar-btn"
                className="w-full h-11 px-4 rounded-2xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E4DFD3] dark:border-[#343832] text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {hasCustomAvatar ? (
                  <img
                    src={profile.avatarDataUrl}
                    alt="Foto profil saat ini"
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 rounded-full object-cover border border-[#C8AD7F] shrink-0"
                  />
                ) : (
                  <ImagePlus className="w-4 h-4 text-[#102A43] dark:text-[#E2BC59] shrink-0" />
                )}
                <span>
                  {uploadingCustomAvatar
                    ? 'Memproses Foto...'
                    : hasCustomAvatar
                      ? 'Ganti Foto dari Perangkat'
                      : 'Upload Foto dari Perangkat'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Zoom Preview & Confirmation Popup for Profile Avatar */}
      {pendingAvatar && (
        <div
          className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="avatar-confirm-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !savingAvatarId) {
              setPendingAvatar(null);
            }
          }}
        >
          <div
            data-testid="avatar-confirm-modal"
            className="w-full max-w-[360px] rounded-3xl bg-[#FAF8F3] dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] p-5 sm:p-6 shadow-2xl text-[#1F1D18] dark:text-[#F3F1EB] space-y-4"
          >
            <div className="flex flex-col items-center text-center space-y-3">
              <div
                className={`relative w-56 h-56 sm:w-64 sm:h-64 rounded-full overflow-hidden shadow-xl border-4 ${
                  pendingAvatar.isDeveloperExclusive || pendingAvatar.isSpecialExclusive
                    ? 'border-[#D4AF37] bg-[#F7EBD2]'
                    : pendingAvatar.isProExclusive
                      ? 'border-[#C8AD7F] bg-[#FAF6EC]'
                      : 'border-[#102A43]/30 dark:border-[#C8AD7F]/60 bg-[#FAF6EC]'
                }`}
              >
                <img
                  src={pendingAvatar.src}
                  alt={pendingAvatar.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-105"
                />
                {pendingAvatar.isLocked && (
                  <span className="absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/75 backdrop-blur-xs border border-[#FCD34D]/60 text-[#FCD34D] text-[10px] font-extrabold tracking-wide flex items-center gap-1.5 whitespace-nowrap shadow-md">
                    <Lock className="w-3 h-3" />
                    {pendingAvatar.isProExclusive
                      ? 'KHUSUS PRO'
                      : pendingAvatar.isSpecialExclusive
                        ? 'KHUSUS VIP / DEV'
                        : 'KHUSUS DEVELOPER'}
                  </span>
                )}
              </div>

              {(pendingAvatar.isProExclusive ||
                pendingAvatar.isSpecialExclusive ||
                pendingAvatar.isDeveloperExclusive) && (
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold ${
                    pendingAvatar.isDeveloperExclusive || pendingAvatar.isSpecialExclusive
                      ? 'bg-[#181510] text-[#E8C563] border border-[#D4AF37]/70'
                      : 'bg-[#102A43] text-[#F7E7B4] border border-[#C8AD7F]/70'
                  }`}
                >
                  <Crown className="w-3.5 h-3.5 text-[#E8C563]" />
                  {pendingAvatar.isDeveloperExclusive
                    ? 'Eksklusif Developer CENDANA'
                    : pendingAvatar.isSpecialExclusive
                      ? 'Eksklusif Developer & Akun VIP'
                      : 'Avatar Eksklusif CENDANA Pro'}
                </span>
              )}

              <div className="space-y-1">
                <h3 id="avatar-confirm-title" className="text-base sm:text-lg font-extrabold leading-tight">
                  {pendingAvatar.isLocked
                    ? pendingAvatar.isProExclusive
                      ? 'Terkunci untuk Akun Free'
                      : pendingAvatar.isSpecialExclusive
                        ? 'Avatar Khusus Akun Terpilih'
                        : 'Avatar Khusus Developer'
                    : 'Yakin ganti foto profil?'}
                </h3>
                <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                  {pendingAvatar.isLocked
                    ? pendingAvatar.isProExclusive
                      ? 'Avatar eksklusif ini hanya bisa digunakan oleh pengguna CENDANA Pro ke atas. Pengguna Free dapat memilih avatar default atau upload foto dari perangkat.'
                      : pendingAvatar.isSpecialExclusive
                        ? 'Avatar ini eksklusif hanya untuk akun Developer (FOUNDER) dan akun VIP terdaftar, tidak tersedia untuk role akun lainnya.'
                        : 'Foto profil ini eksklusif untuk akun Developer CENDANA dan tidak tersedia untuk akun reguler.'
                    : `Foto profil "${pendingAvatar.label}" akan dipakai sebagai foto profil akun CENDANA Anda.`}
                </p>
              </div>
            </div>

            {pendingAvatar.isLocked ? (
              pendingAvatar.isProExclusive ? (
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setPendingAvatar(null)}
                    className="h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E4DFD3] dark:border-[#343832] text-xs font-extrabold text-[#4A463D] dark:text-[#D5D1C8] transition-colors cursor-pointer"
                  >
                    Tutup
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingAvatar(null);
                      setAvatarModalOpen(false);
                      onOpenUpgrade('general');
                    }}
                    className="h-11 rounded-2xl bg-[#102A43] hover:bg-[#223F29] text-[#FAF8F3] text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
                  >
                    <Crown className="w-3.5 h-3.5 text-[#E8C563]" />
                    <span>Upgrade Pro</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setPendingAvatar(null)}
                  className="w-full h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E4DFD3] dark:border-[#343832] text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] transition-colors cursor-pointer"
                >
                  Tutup
                </button>
              )
            ) : (
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={Boolean(savingAvatarId)}
                  onClick={() => setPendingAvatar(null)}
                  data-testid="avatar-confirm-cancel"
                  className="h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242823] hover:bg-[#EAE4D7] dark:hover:bg-[#2D322B] border border-[#E4DFD3] dark:border-[#343832] text-xs font-extrabold text-[#4A463D] dark:text-[#D5D1C8] transition-colors cursor-pointer disabled:opacity-50"
                >
                  Tidak
                </button>
                <button
                  type="button"
                  disabled={Boolean(savingAvatarId)}
                  data-testid="avatar-confirm-submit"
                  onClick={async () => {
                    const targetKey = pendingAvatar.kind === 'upload' ? '__upload__' : (pendingAvatar.id || 'pria');
                    setSavingAvatarId(targetKey);
                    try {
                      if (pendingAvatar.kind === 'upload') {
                        await onUpdateAvatar({ avatarDataUrl: pendingAvatar.src });
                      } else {
                        await onUpdateAvatar({ avatarId: pendingAvatar.id, avatarDataUrl: '' });
                      }
                      setPendingAvatar(null);
                      setAvatarModalOpen(false);
                    } catch (err) {
                      onNotify(
                        err instanceof Error ? err.message : 'Gagal mengganti foto profil.'
                      );
                    } finally {
                      setSavingAvatarId(null);
                    }
                  }}
                  className="h-11 rounded-2xl bg-[#102A43] hover:bg-[#223F29] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{savingAvatarId ? 'Menyimpan...' : 'Ya, Ganti'}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Confirmation Popup for Delete Account */}
      {showDeleteAccountConfirm && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-sm w-full shadow-2xl border border-[#EAE6DC] dark:border-[#2E312C] space-y-4 text-[#1F1D18] dark:text-[#F3F1EB]">
            <div className="space-y-1.5">
              <h3 className="text-base font-extrabold text-red-600 dark:text-red-400">
                Hapus Akun &amp; Data Permanen?
              </h3>
              <p className="text-xs text-[#7A7468] dark:text-[#9A9589] leading-relaxed">
                Tindakan ini akan menghapus akun Anda beserta seluruh riwayat transaksi, wallet, Budget, dan target tabungan dari server secara permanen dan tidak dapat dipulihkan.
              </p>
            </div>
            <div className="space-y-2">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={async () => {
                  if (!onDeleteAccount) return;
                  setDeletingAccount(true);
                  try {
                    await onDeleteAccount();
                  } catch (err) {
                    onNotify(err instanceof Error ? err.message : 'Gagal menghapus akun.');
                    setDeletingAccount(false);
                    setShowDeleteAccountConfirm(false);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
              >
                {deletingAccount ? 'Menghapus Akun...' : 'Ya, Hapus Akun Saya'}
              </button>
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => setShowDeleteAccountConfirm(false)}
                className="w-full py-2.5 px-4 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold transition-colors cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Categorized Akun Menu Sections (Grouped List Cards) */}
      {subView !== 'account_security' && (
        <>
      <div className="space-y-4 sm:space-y-5" data-testid="more-categorized-menu">
        {/* 1. IMPERIAL ACCESS (Founder only) */}
        {subscription.isFounder && (
          <section className="space-y-2" aria-labelledby="akun-cat-founder">
            <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
              <h2
                id="akun-cat-founder"
                className="text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#6B665B] dark:text-[#9A9589]"
              >
                Imperial Access
              </h2>
              <div
                data-testid="akun-living-console-switcher"
                className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--kb-linen)] border border-[var(--kb-border)]"
              >
                <button
                  type="button"
                  data-testid="akun-switch-living-btn"
                  onClick={() => onNavigateTab('beranda')}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-[#4A463E] dark:text-[#CFCAC0] hover:bg-white/80 dark:hover:bg-[#2E322B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Living
                </button>
                <button
                  type="button"
                  data-testid="akun-switch-console-btn"
                  onClick={() => onChangeSubView('superuser')}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-[#161410] text-[#F5E3A9] border border-[#D4AF37]/50 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  Console
                </button>
              </div>
            </div>
            <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[var(--kb-border)] overflow-hidden shadow-[0_1px_3px_rgba(31,29,24,0.03)]">
              <button
                type="button"
                onClick={() => onChangeSubView('superuser')}
                data-testid="more-superuser-btn"
                className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
              >
                <span
                  className={`w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 ${
                    privateModules?.visualFoundation?.emblemSymbolUrl
                      ? 'founder-emblem-showcase'
                      : 'bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] text-[#9A7418] dark:text-[#E8C563]'
                  }`}
                >
                  {privateModules?.visualFoundation?.emblemSymbolUrl ? (
                    <img
                      src={privateModules.visualFoundation.emblemSymbolUrl}
                      alt={privateModules.visualFoundation.emblemTitle || 'Imperial Console'}
                      data-testid="more-imperial-console-emblem"
                      className="w-6 h-6 sm:w-7 sm:h-7 object-contain select-none"
                    />
                  ) : (
                    <Crown className="w-5 h-5" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                      Imperial Console
                    </h3>
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#FAF3DF] dark:bg-[#382E17] text-[#8C6D1F] dark:text-[#FCD34D] border border-[#E6D49A] dark:border-[#53421B]">
                      Founder Admin
                    </span>
                  </div>
                  <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                    Pusat administratif Founder: akun Pro, Billing &amp; Promo, Feature Development, Export ZIP &amp; panduan
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
              </button>
            </div>
          </section>
        )}

        {/* 1B. CONCIERGE ACCESS (Concierge only) */}
        {subscription.isConcierge && (
          <section className="space-y-2" aria-labelledby="akun-cat-concierge">
            <div className="flex items-center justify-between gap-2 px-1 flex-wrap">
              <h2
                id="akun-cat-concierge"
                className="text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#6B665B] dark:text-[#9A9589]"
              >
                Concierge Access
              </h2>
              <div
                data-testid="akun-concierge-switcher"
                className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[var(--kb-linen)] border border-[var(--kb-border)]"
              >
                <button
                  type="button"
                  data-testid="akun-switch-concierge-living-btn"
                  onClick={() => onNavigateTab('beranda')}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-bold text-[#4A463E] dark:text-[#CFCAC0] hover:bg-white/80 dark:hover:bg-[#2E322B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Living
                </button>
                <button
                  type="button"
                  data-testid="akun-switch-concierge-console-btn"
                  onClick={() => onChangeSubView('superuser')}
                  className="px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold bg-[#121820] text-[#D8B4FE] border border-[#A78BFA]/50 hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
                >
                  Console
                </button>
              </div>
            </div>
            <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[var(--kb-border)] overflow-hidden shadow-[0_1px_3px_rgba(31,29,24,0.03)]">
              <button
                type="button"
                onClick={() => onChangeSubView('superuser')}
                data-testid="more-concierge-console-btn"
                className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
              >
                <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center shrink-0 bg-[#0F2942] border border-[#A78BFA]/50 text-[#D8B4FE]">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                      Concierge Console
                    </h3>
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#EDE9FE] dark:bg-[#2E1A47] text-[#7C3AED] dark:text-[#D8B4FE] border border-[#C4B5FD] dark:border-[#5B21B6]">
                      The Executive Suite
                    </span>
                  </div>
                  <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                    Pusat operasional Concierge: The Executive Trio, portofolio eksekutif &amp; layanan VIP
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
              </button>
            </div>
          </section>
        )}

        {/* 2. LANGGANAN & FITUR */}
        <section className="space-y-2" aria-labelledby="akun-cat-langganan">
          <h2
            id="akun-cat-langganan"
            className="px-1 text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#6B665B] dark:text-[#9A9589]"
          >
            Langganan &amp; Fitur
          </h2>
          <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[var(--kb-border)] divide-y divide-[var(--kb-border)] overflow-hidden shadow-[0_1px_3px_rgba(31,29,24,0.03)]">
            {/* 2.1 CENDANA Account */}
            <button
              type="button"
              onClick={() => onChangeSubView('account_security')}
              data-testid="more-account-security-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EDF3F7] dark:bg-[#1A252E] border border-[#CBD8E4] dark:border-[#2C3E4D] text-[#2B4C65] dark:text-[#93C5FD] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    CENDANA Account
                  </h3>
                  <PlanBadge
                    isPro={subscription.isPro}
                    isSuperuser={subscription.isSuperuser}
                    isFounder={subscription.isFounder}
                    isConcierge={subscription.isConcierge}
                    isLifetime={subscription.isPermanent}
                    isTrial={subscription.isTrial}
                    size="xs"
                  />
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Foto profil, username, password &amp; kunci cepat PIN 6 digit
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>

            {/* 2.2 KasBon Subscription */}
            <button
              type="button"
              onClick={() => onChangeSubView('subscription')}
              data-testid="more-subscription-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] text-[#9A7418] dark:text-[#E8C563] flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    CENDANA Subscription
                  </h3>
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  {subscription.isSuperuser
                    ? 'Akses penuh Developer · seluruh fitur Pro aktif permanen & bebas batas'
                    : subscription.isPro
                      ? 'Status CENDANA Pro, kuota fitur & riwayat invoice'
                      : 'Upgrade ke CENDANA Pro (QRIS, E-Wallet & VA) atau pantau kuota Starter'}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>

            {/* 2.3 Soraya · AI Advisor */}
            <button
              type="button"
              onClick={() =>
                subscription.isPro
                  ? onChangeSubView('ai_advisor')
                  : onOpenUpgrade('ai_advisor')
              }
              data-testid="more-ai-advisor-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <SorayaAvatar
                size="lg"
                className="!w-10 !h-10 sm:!w-11 sm:!h-11 !rounded-full shadow-xs"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    Soraya · AI Advisor
                  </h3>
                  <ProFeatureBadge locked={!subscription.isPro} label="PRO" />
                  <span
                    data-testid="more-ai-advisor-status-badge"
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-1 whitespace-nowrap ${
                      featureStatus.aiAdvisorMaintenance
                        ? 'bg-[#FAF3DF] dark:bg-[#382E17] border-[#E6D49A] dark:border-[#53421B] text-[#8C6D1F] dark:text-[#FCD34D]'
                        : 'bg-[#EAF3EC] dark:bg-[#1C3222] border-[#B6D5BE] dark:border-[#2E5439] text-[#081B2C] dark:text-[#86EFAC]'
                    }`}
                  >
                    {featureStatus.aiAdvisorMaintenance ? (
                      <>
                        <Wrench className="w-3 h-3 shrink-0" />
                        <span>Sedang Maintenance</span>
                      </>
                    ) : (
                      <>
                        <Wifi className="w-3 h-3 shrink-0" />
                        <span>Online</span>
                      </>
                    )}
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  {featureStatus.aiAdvisorMaintenance && subscription.isPro
                    ? featureStatus.aiAdvisorNote
                    : subscription.isPro
                      ? 'Asisten keuangan pribadi & scan foto struk belanja otomatis'
                      : 'Khusus CENDANA Pro — ngobrol santai & scan struk otomatis'}
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>

            {/* 2.4 Tampilan & Halaman */}
            <button
              type="button"
              onClick={() => onChangeSubView('display_settings')}
              data-testid="more-display-settings-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#E7F4F1] dark:bg-[#172C28] border border-[#BCE0D8] dark:border-[#284C45] text-[#1A6B5C] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
                <SlidersHorizontal className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                  Tampilan &amp; Halaman
                </h3>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Mode aplikasi, tema kertas, skala huruf &amp; preferensi visual
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>
          </div>
        </section>

        {/* 3. BANTUAN & KOMUNITAS */}
        <section className="space-y-2" aria-labelledby="akun-cat-bantuan">
          <h2
            id="akun-cat-bantuan"
            className="px-1 text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#6B665B] dark:text-[#9A9589]"
          >
            Bantuan &amp; Komunitas
          </h2>
          <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[var(--kb-border)] divide-y divide-[var(--kb-border)] overflow-hidden shadow-[0_1px_3px_rgba(31,29,24,0.03)]">
            {/* 3.1 Panduan Aplikasi */}
            <button
              type="button"
              onClick={() => onChangeSubView('guide')}
              data-testid="more-user-guide-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#E7F4F1] dark:bg-[#172C28] border border-[#BCE0D8] dark:border-[#284C45] text-[#1A6B5C] dark:text-[#5EEAD4] flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    Panduan Aplikasi
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#E7F4F1] dark:bg-[#172C28] text-[#1A6B5C] dark:text-[#5EEAD4] border border-[#BCE0D8] dark:border-[#284C45]">
                    PDF
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Panduan penggunaan fitur CENDANA &amp; unduh buku panduan PDF
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>

            {/* 3.2 Layanan CS */}
            <button
              type="button"
              onClick={() => onChangeSubView('cs_service')}
              data-testid="more-cs-service-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#EAF4ED] dark:bg-[#1A2D20] border border-[#C5DEC9] dark:border-[#2C4B35] text-[#102A43] dark:text-[#86EFAC] flex items-center justify-center shrink-0">
                <Headset className="w-5 h-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    Layanan CS
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#EAF3EC] dark:bg-[#1C3222] text-[#102A43] dark:text-[#86EFAC] border border-[#C5DEC9] dark:border-[#2C4B35]">
                    Admin Resmi
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Hubungi Customer Service admin CENDANA via WhatsApp &amp; email resmi
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>

            {/* 3.3 Rating & Reviews */}
            <button
              type="button"
              onClick={() => onChangeSubView('reviews')}
              data-testid="more-rating-reviews-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] text-[#B0831A] dark:text-[#FCD34D] flex items-center justify-center shrink-0">
                <Star className="w-5 h-5 fill-current" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    Rating &amp; Reviews
                  </h3>
                  <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-[#FAF3DF] dark:bg-[#382E17] text-[#8C6D1F] dark:text-[#FCD34D] border border-[#E6D49A] dark:border-[#53421B]">
                    {liveAppVersion}
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Beri rating bintang, tulis ulasan &amp; lihat Dev. Support
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>
          </div>
        </section>

        {/* 4. INFORMASI & LEGAL (Compact Menu Card + Semantic Theme Tokens) */}
        <section className="space-y-2" aria-labelledby="akun-cat-info">
          <h2
            id="akun-cat-info"
            className="px-1 text-[11px] font-extrabold uppercase tracking-[0.09em] text-[#6B665B] dark:text-[#9A9589]"
          >
            Informasi &amp; Legal
          </h2>
          <div className="rounded-3xl bg-white dark:bg-[#1B1D1A] border border-[var(--kb-border)] divide-y divide-[var(--kb-border)] overflow-hidden shadow-[0_1px_3px_rgba(31,29,24,0.03)]">
            {/* 4.1 Tentang Aplikasi */}
            <button
              type="button"
              onClick={() => onChangeSubView('about')}
              data-testid="more-about-app-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[58px]"
            >
              <span className="w-10 h-10 rounded-full bg-[var(--kb-linen)] border border-[var(--kb-border)] text-[var(--founder-ivory-muted,var(--kb-forest))] dark:text-[var(--founder-ivory-muted,#C8C3B8)] flex items-center justify-center shrink-0">
                <Info className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                    Tentang Aplikasi
                  </h3>
                  <span
                    data-testid="more-about-app-version"
                    className="text-[11px] font-extrabold font-num text-[#102A43] dark:text-[#E2BC59]"
                  >
                    {liveAppVersion}
                  </span>
                </div>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Profil CENDANA, fitur &amp; riwayat versi
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>

            {/* 4.2 Privasi, Syarat & Refund */}
            <button
              type="button"
              onClick={() => onChangeSubView('privacy')}
              data-testid="more-privacy-btn"
              className="w-full text-left px-3.5 py-3 sm:px-5 sm:py-3.5 flex items-center gap-3 sm:gap-3.5 hover:bg-[#FAF8F3] dark:hover:bg-[#222520] active:bg-[#F3EFE6] dark:active:bg-[#272B25] transition-colors cursor-pointer min-h-[58px]"
            >
              <span className="w-10 h-10 rounded-full bg-[var(--kb-linen)] border border-[var(--kb-border)] text-[var(--founder-metallic-text,var(--kb-forest))] dark:text-[var(--founder-metallic-text,var(--kb-gold))] flex items-center justify-center shrink-0">
                <ShieldCheck className="w-[18px] h-[18px]" />
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-[14px] sm:text-[15px] font-bold text-[#1F1D18] dark:text-[#F3F1EB] leading-snug">
                  Privasi, Syarat &amp; Refund
                </h3>
                <p className="text-[11.5px] sm:text-xs text-[#6B665B] dark:text-[#A39E93] mt-0.5 leading-snug break-words">
                  Kebijakan privasi, ketentuan SaaS &amp; refund
                </p>
              </div>
              <ChevronRight className="w-4 h-4 text-[#9B9589] dark:text-[#787368] shrink-0" />
            </button>
          </div>
        </section>
      </div>

      {/* App Version & Kai Studio Project Copyright Footer */}
      <footer
        data-testid="more-copyright-footer"
        className="pt-2.5 pb-1 text-center space-y-0.5 border-t border-[var(--kb-border)]"
      >
        <p className="text-xs font-bold text-[#5E594F] dark:text-[#C8C3B8] font-num">
          {liveVersionSignature}
        </p>
        <p className="text-[11px] text-[#8C867A] dark:text-[#8E897E]">
          {APP_INFO.copyright}
        </p>
      </footer>
        </>
      )}
    </div>
  );
};
