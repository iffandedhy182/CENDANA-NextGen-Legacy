import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  EmailAuthProvider,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  linkWithCredential,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  Bell,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
} from 'lucide-react';
import { APP_INFO } from './config/appInfo';
import { auth, googleProvider } from './services/firebase';
import { SuccessCelebrationModal } from './components/SuccessCelebrationModal';
import {
  createBillDoc,
  createCategoryDoc,
  createDeveloperNotificationDoc,
  createPendingInvoiceDoc,
  createSavingsGoalDoc,
  createTransactionDoc,
  createWalletDoc,
  deleteAllTransactionsForUser,
  deleteBillDoc,
  deleteBillingInvoiceDoc,
  deleteCategoryDoc,
  deleteDeveloperNotificationDoc,
  deleteFeatureUpdateDoc,
  deleteSavingsGoalDoc,
  deleteTransactionDoc,
  deleteWalletDoc,
  ensureUserProfileAndSeed,
  getLocalAboutAppConfig,
  getLocalLegalDocs,
  getLocalOfficialGuideConfig,
  markAllDeveloperNotificationsReadDocs,
  markDeveloperNotificationReadDoc,
  payBillDoc,
  releaseSavingsGoalDoc,
  reorderCategoriesDoc,
  reorderWalletsDoc,
  saveAboutAppConfig,
  saveFeatureUpdateDoc,
  saveLegalDocs,
  saveOfficialGuideConfig,
  subscribeAboutAppConfig,
  subscribeDeveloperNotifications,
  subscribeFeatureUpdates,
  subscribeLegalDocs,
  subscribeOfficialGuideConfig,
  subscribeProPricingConfig,
  subscribeUserData,
  syncPaidUsersToProSubscribers,
  transferBetweenWalletsDoc,
  superuserSyncPaidEntitlementToFirestore,
  unmarkBillPaidDoc,
  updateBillDoc,
  updateCategoryDoc,
  updateDisplayNameDoc,
  updateSavingsGoalDoc,
  updateTransactionDoc,
  updateUserAvatarDoc,
  updateWalletDoc,
} from './services/kasbonStore';
import {
  canUserSelectAvatarId,
  DEFAULT_AVATAR_ID,
  isProExclusiveAvatarId,
  isSpecialOrDevExclusiveAvatarId,
  isValidAvatarDataUrl,
  isValidAvatarId,
  resolveProfileAvatarDisplay,
} from './config/avatars';
import {
  claimFounderInitialPassword,
  deleteServerBillingOrder,
  deleteServerDeveloperNotification,
  fetchDeveloperServerEntitlements,
  fetchPublishedReleaseManifest,
  fetchServerDeveloperNotifications,
  fetchServerEntitlement,
  markAllServerDeveloperNotificationsRead,
  markServerDeveloperNotificationRead,
  reportServerEmailRegistration,
  requestFounderLoginProvision,
  type CheckoutOrderResponse,
  type PublishedReleaseManifest,
} from './services/billingApi';
import {
  createDemoStateForScenario,
  createInitialBills,
  createInitialCategories,
  createInitialSavingsGoals,
  createInitialTransactions,
  createInitialWallets,
  type DemoScenarioKey,
} from './data/seedData';
import type {
  BillingInvoice,
  Category,
  DeveloperNotification,
  FeatureUpdateItem,
  LegalDocTab,
  LegalDocsContent,
  MoreSubView,
  OfficialGuideConfig,
  OverviewPeriodScope,
  PaywallFeatureKey,
  ProPricingPromoConfig,
  RecurringBill,
  SavingsGoal,
  TabId,
  Transaction,
  UserProfile,
  Wallet,
  WalletColorTheme,
} from './types/kasbon';
import {
  MAX_KASBON_NOMINAL,
  computeBudgetProgress,
  computeMonthlyReport,
  computeNetWorth,
  formatRupiah,
  getTodayIsoDate,
  getWalletCategoryGroup,
  isLegacySavingsExpenseTransaction,
  sortWalletsByGroup,
  validateSavingsNominal,
} from './utils/finance';
import {
  DEFAULT_PRO_PRICING_CONFIG,
  FREE_PLAN_LIMITS,
  getAuthenticatedEmail,
  isCustomCategory,
  isSuperuserEmail,
  resolveSubscriptionState,
  type ServerEntitlementState,
} from './utils/subscription';
import {
  buildDeveloperNotificationToastText,
  buildEmailRegisterNotificationDraft,
  buildSubscriptionCheckoutNotificationDraft,
  countUnreadDeveloperNotifications,
  mergeDeveloperNotifications,
} from './utils/devNotifications';
import {
  buildFeatureUpdateToastText,
  countUnreadFeatureUpdates,
  createDemoVerifiedFeatureUpdates,
  getPendingFeatureUpdates,
  getVerifiedFeatureUpdates,
  readSeenFeatureUpdateIds,
  saveSeenFeatureUpdateIds,
} from './utils/featureUpdates';
import { type AboutAppConfig } from './utils/changelogConfig';
import {
  buildGodModeFeatureUpdateQueue,
  detectPendingPublishRelease,
  normalizeReleaseVersionKey,
  syncLegalDocsWithRelease,
  syncOfficialGuideWithRelease,
  upsertReleaseIntoAboutConfig,
  type ApprovedReleaseSyncInput,
} from './utils/releaseSync';
import {
  hasGoogleAuthProvider,
  hasPasswordAuthProvider,
  isAccountVerifiedForApp,
  isFounderLoginIdentifier,
  isPermissionDeniedError,
  mapGoogleAuthError,
  mapPasswordUpdateError,
  mapProfileSaveError,
  readDeviceUsernameHints,
  resolveLoginIdentifierToEmail,
  saveDeviceUsernameHint,
  validatePasswordSetupInput,
} from './utils/authHelpers';
import {
  DEFAULT_DISPLAY_PREFERENCES,
  getPaperToneMeta,
  getRootFontSizePx,
  loadDisplayPreferences,
  resolveEffectiveDark,
  saveActiveRoleTheme,
  saveDisplayPreferences,
  type DisplayPreferences,
} from './utils/displayPreferences';
import {
  clearPinSessionUnlock,
  isPinEnabledForUser,
  isPinSessionUnlocked,
  isValidSixDigitPin,
  markPinSessionUnlocked,
  removePinLock,
  saveSixDigitPin,
} from './utils/pinLock';
import { KasBonLogo } from './components/KasBonLogo';
import { LoginScreen } from './components/LoginScreen';
import { PinLockOverlay } from './components/PinLockOverlay';
import { OverviewTab } from './components/OverviewTab';
import { PlanBadge } from './components/PlanBadge';
import { QuickUserInfoModal } from './components/QuickUserInfoModal';
import { SculptedBottomNav, type ImperialConsoleNavTab } from './components/SculptedBottomNav';
import { WalletBalancesPanel } from './components/WalletBalancesPanel';
import { TransactionsTab, type TxTypeFilter } from './components/TransactionsTab';
import { BudgetsTab } from './components/BudgetsTab';
import { ReportsTab } from './components/ReportsTab';
import { SavingsGoalsTab, type SavingsGoalFormPayload } from './components/SavingsGoalsTab';
import type { BillFormPayload } from './components/BillsReminderTab';
import { MoreTab } from './components/MoreTab';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PrivacyPolicyView } from './components/PrivacyPolicyView';
import { UpgradeModal } from './components/UpgradeModal';
import {
  clearFounderPrivateModulesCache,
  useFounderPrivateModules,
  type CustomFeatureUpdateFormInput,
} from './services/privateModuleBridge';
import { UserUpdateNotificationsDrawer } from './components/UserUpdateNotificationsDrawer';
import {
  TransactionModal,
  type TransactionFormPayload,
  type TransactionQuickPreset,
} from './components/modals/TransactionModal';
import { TransactionDetailModal } from './components/modals/TransactionDetailModal';
import { AddWalletModal, EditWalletModal, TransferWalletModal } from './components/modals/WalletModals';
import { syncVerifiedReleaseToServer } from './services/hostingExportApi';

const DEMO_STORAGE_KEY = 'kasbon_demo_state_v4';

interface DemoState {
  profile: UserProfile;
  wallets: Wallet[];
  transactions: Transaction[];
  categories: Category[];
  savingsGoals: SavingsGoal[];
  bills: RecurringBill[];
}

const DEMO_SCENARIO_STORAGE_KEY = 'kasbon_demo_scenario_v1';

function loadDemoState(scenario: DemoScenarioKey = 'lengkap'): DemoState {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return createDemoStateForScenario(scenario);
    const parsed = JSON.parse(raw) as DemoState;
    if (parsed && Array.isArray(parsed.wallets) && Array.isArray(parsed.transactions)) {
      return {
        ...parsed,
        savingsGoals: Array.isArray(parsed.savingsGoals)
          ? parsed.savingsGoals
          : createInitialSavingsGoals('demo-user'),
        bills: Array.isArray(parsed.bills)
          ? parsed.bills
          : createInitialBills('demo-user'),
        profile: {
          ...parsed.profile,
          avatarId: isValidAvatarId(parsed.profile?.avatarId)
            ? parsed.profile.avatarId
            : DEFAULT_AVATAR_ID,
          avatarDataUrl: isValidAvatarDataUrl(parsed.profile?.avatarDataUrl)
            ? parsed.profile.avatarDataUrl
            : '',
          workspaceName: 'Centralisasi Dana & Aset',
        },
      };
    }
  } catch {
    // ignore corrupted local storage
  }
  return createDemoStateForScenario(scenario);
}

function checkInitialLegalRoute(): LegalDocTab | null {
  const params = new URLSearchParams(window.location.search);
  const page = params.get('page');
  if (page === 'terms' || window.location.hash === '#terms' || window.location.pathname === '/terms') {
    return 'terms';
  }
  if (
    page === 'refund' ||
    window.location.hash === '#refund' ||
    window.location.pathname === '/refund'
  ) {
    return 'refund';
  }
  if (
    page === 'privacy' ||
    window.location.hash === '#privacy' ||
    window.location.pathname === '/privacy'
  ) {
    return 'privacy';
  }
  return null;
}

export default function App() {
  const todayIso = useMemo(() => getTodayIsoDate(), []);
  const initialDate = useMemo(() => {
    const parts = todayIso.split('-').map(Number);
    return { year: parts[0] || 2026, month: (parts[1] || 11) - 1 };
  }, [todayIso]);

  // Display Preferences (Light / Dark / System, KasBon Paper Tone, Font Scale, Mobile-default Layout)
  const [displayPrefs, setDisplayPrefs] = useState<DisplayPreferences>(() =>
    DEFAULT_DISPLAY_PREFERENCES
  );
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (event: MediaQueryListEvent) => setSystemPrefersDark(event.matches);
    setSystemPrefersDark(mq.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const effectiveDark = resolveEffectiveDark(displayPrefs.themeMode, systemPrefersDark);

  useEffect(() => {
    const root = document.documentElement;
    if (effectiveDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-paper-tone', displayPrefs.paperTone);
    root.setAttribute('data-layout-mode', displayPrefs.layoutMode);
    root.style.fontSize = `${getRootFontSizePx(displayPrefs.fontScale)}px`;

    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        effectiveDark ? '#121311' : getPaperToneMeta(displayPrefs.paperTone).bgHex
      );
    }
    saveDisplayPreferences(displayPrefs, localStorage.getItem('kasbon_active_uid'));
  }, [displayPrefs, effectiveDark]);

  const handleChangeDisplayPrefs = useCallback((patch: Partial<DisplayPreferences>) => {
    setDisplayPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  // 6-digit PIN app lock state (device-local hashed lock per user)
  const [pinLocked, setPinLocked] = useState(false);
  const [pinRevision, setPinRevision] = useState(0);

  // Public standalone Legal views (Privacy, Terms, Refund — accessible before login / direct URL)
  const [publicLegalTab, setPublicLegalTab] = useState<LegalDocTab | null>(checkInitialLegalRoute);

  // Auth & mode state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [quickPinUserData, setQuickPinUserData] = useState<{
    uid: string;
    displayName: string;
    email: string;
    avatarSrc: string;
  } | null>(() => {
    try {
      const lastUserRaw = localStorage.getItem('kasbon_last_device_user_v1');
      if (lastUserRaw) {
        const parsed = JSON.parse(lastUserRaw);
        if (parsed?.uid && sessionStorage.getItem(`kasbon_quick_pin_authed_v1:${parsed.uid}`) === '1') {
          return parsed;
        }
      }
    } catch {}
    return null;
  });

  const quickPinAuthedUid = quickPinUserData?.uid || null;
  const quickPinEmail = quickPinUserData?.email || '';
  const isQuickPinActive = Boolean(quickPinAuthedUid);
  const [emailVerifiedTick, setEmailVerifiedTick] = useState(0);
  const [checkingVerification, setCheckingVerification] = useState(false);
  const [verificationNote, setVerificationNote] = useState<string | null>(null);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });
  const [activeDemoScenario, setActiveDemoScenario] = useState<DemoScenarioKey>(() => {
    try {
      const saved = localStorage.getItem(DEMO_SCENARIO_STORAGE_KEY) as DemoScenarioKey;
      if (saved === 'lengkap' || saved === 'transaksi' || saved === 'tabungan' || saved === 'tagihan') {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'lengkap';
  });

  const handleSwitchDemoScenario = useCallback((scenario: DemoScenarioKey) => {
    setActiveDemoScenario(scenario);
    try {
      localStorage.setItem(DEMO_SCENARIO_STORAGE_KEY, scenario);
      const fresh = createDemoStateForScenario(scenario);
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(fresh));
      setProfile(fresh.profile);
      setWallets(fresh.wallets);
      setTransactions(fresh.transactions);
      setCategories(fresh.categories);
      setSavingsGoals(fresh.savingsGoals);
      setBills(fresh.bills);
    } catch {
      // ignore
    }
  }, []);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [needsFounderClaim, setNeedsFounderClaim] = useState(false);
  const [runtimeError, setRuntimeError] = useState<Error | null>(null);
  const [showQuickUserInfoModal, setShowQuickUserInfoModal] = useState(false);

  const isEmailVerified = useMemo(() => {
    void emailVerifiedTick;
    return isAccountVerifiedForApp(firebaseUser);
  }, [firebaseUser, emailVerifiedTick]);

  const isStrictlyEmailVerified = useMemo(() => {
    void emailVerifiedTick;
    return Boolean(firebaseUser?.emailVerified);
  }, [firebaseUser, emailVerifiedTick]);

  const [authProviderTick, setAuthProviderTick] = useState(0);
  const hasPasswordProvider = useMemo(() => {
    void authProviderTick;
    return hasPasswordAuthProvider(firebaseUser);
  }, [firebaseUser, authProviderTick]);

  // Domain state
  const [profile, setProfile] = useState<UserProfile>(() => loadDemoState(activeDemoScenario).profile);
  const [rawWallets, setWallets] = useState<Wallet[]>(() => loadDemoState(activeDemoScenario).wallets);
  const wallets = useMemo(() => sortWalletsByGroup(rawWallets), [rawWallets]);
  const [transactions, setTransactions] = useState<Transaction[]>(
    () => loadDemoState(activeDemoScenario).transactions
  );
  const [categories, setCategories] = useState<Category[]>(
    () => loadDemoState(activeDemoScenario).categories
  );
  const [savingsGoals, setSavingsGoals] = useState<SavingsGoal[]>(
    () => loadDemoState(activeDemoScenario).savingsGoals
  );
  const [bills, setBills] = useState<RecurringBill[]>(
    () => loadDemoState(activeDemoScenario).bills
  );
  const [invoices, setInvoices] = useState<BillingInvoice[]>([]);
  const [serverEntitlement, setServerEntitlement] = useState<ServerEntitlementState | null>(null);
  const [serverOrders, setServerOrders] = useState<CheckoutOrderResponse[]>([]);
  const [cloudLoading, setCloudLoading] = useState(false);

  // Effective SaaS Subscription Resolution (Superuser kstudioproject182@gmail.com | Pro | Starter Free)
  const authenticatedEmail = useMemo(
    () => getAuthenticatedEmail(firebaseUser),
    [firebaseUser]
  );

  const subscription = useMemo(
    () =>
      resolveSubscriptionState({
        profile,
        authEmail: authenticatedEmail || quickPinEmail,
        emailVerified: isStrictlyEmailVerified || isQuickPinActive,
        serverEntitlement,
        isDemoMode: !firebaseUser && !isQuickPinActive,
      }),
    [profile, authenticatedEmail, quickPinEmail, isStrictlyEmailVerified, isQuickPinActive, serverEntitlement, firebaseUser]
  );

  useEffect(() => {
    if (!authReady) return;
    saveActiveRoleTheme({
      isFounder: subscription.isFounder,
      isConcierge: subscription.isConcierge,
      isSuperuser: subscription.isSuperuser,
      isLifetime: subscription.isPermanent,
      isPro: subscription.isPro,
    });
    if (subscription.isFounder) {
      localStorage.setItem('kasbon_superuser_active', 'true');
    } else {
      localStorage.removeItem('kasbon_superuser_active');
    }
    if (subscription.isConcierge) {
      localStorage.setItem('kasbon_concierge_active', 'true');
    } else {
      localStorage.removeItem('kasbon_concierge_active');
    }
    const currentUid = firebaseUser?.uid || null;
    if (currentUid) {
      localStorage.setItem('kasbon_active_uid', currentUid);
    } else {
      localStorage.removeItem('kasbon_active_uid');
    }
    setDisplayPrefs(
      loadDisplayPreferences(currentUid, {
        isFounder: subscription.isFounder,
        isConcierge: subscription.isConcierge,
        isSuperuser: subscription.isSuperuser,
      })
    );
  }, [authReady, subscription.isSuperuser, subscription.isPermanent, subscription.isPro, subscription.isConcierge, subscription.isFounder, firebaseUser?.uid]);

  const { modules: privateModules } = useFounderPrivateModules(
    Boolean((subscription.isFounder || subscription.isConcierge) && !isDemoMode && firebaseUser)
  );

  useEffect(() => {
    const vf = privateModules?.visualFoundation;
    if (subscription.isFounder && !isDemoMode && vf) {
      vf.injectStyles();
      return;
    }
    if (vf) {
      vf.cleanupStyles();
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        effectiveDark ? '#121311' : getPaperToneMeta(displayPrefs.paperTone).bgHex
      );
    }
  }, [subscription.isFounder, isDemoMode, privateModules, effectiveDark, displayPrefs.paperTone]);

  // Navigation & Period state
  const [activeTab, setActiveTab] = useState<TabId>('beranda');
  const [walletBalancesOpen, setWalletBalancesOpen] = useState(false);
  const [moreSubView, setMoreSubView] = useState<MoreSubView>('menu');
  const [consoleResetTick, setConsoleResetTick] = useState(0);
  const [consoleWorkspaceSection, setConsoleWorkspaceSection] = useState<string | null>(null);
  const [consoleNavFocus, setConsoleNavFocus] = useState<'command' | 'workspaces'>('command');
  const [txWalletPreset, setTxWalletPreset] = useState<string>('all');
  const [txTypePreset, setTxTypePreset] = useState<TxTypeFilter>('all');
  const [overviewScope, setOverviewScope] = useState<OverviewPeriodScope>('monthly');
  const [selectedYear, setSelectedYear] = useState(initialDate.year);
  const [selectedMonth, setSelectedMonth] = useState(initialDate.month);
  const [masked, setMasked] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [successCelebration, setSuccessCelebration] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    type: 'transaction' | 'goal' | 'success';
  }>({
    isOpen: false,
    title: '',
    message: '',
    type: 'transaction',
  });

  // Modals & Paywall
  const [pricingConfig, setPricingConfig] = useState<ProPricingPromoConfig>(
    DEFAULT_PRO_PRICING_CONFIG
  );
  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallFeature, setPaywallFeature] = useState<PaywallFeatureKey>('general');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [txInitialDirect, setTxInitialDirect] = useState(false);
  const [txInitialGoalId, setTxInitialGoalId] = useState<string | null>(null);
  const [txInitialWalletId, setTxInitialWalletId] = useState<string | null>(null);
  const [txWalletLocked, setTxWalletLocked] = useState(false);
  const [txModalPreset, setTxModalPreset] = useState<TransactionQuickPreset | null>(null);
  const [txNewlyCreatedWalletId, setTxNewlyCreatedWalletId] = useState<string | null>(null);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [detailTx, setDetailTx] = useState<Transaction | null>(null);
  const [addWalletOpen, setAddWalletOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [transferWalletOpen, setTransferWalletOpen] = useState(false);
  const [autoStartAiVoice, setAutoStartAiVoice] = useState(false);

  // Developer-only real-time notifications (email registrations & subscription payments)
  const [firestoreDevNotifs, setFirestoreDevNotifs] = useState<DeveloperNotification[]>([]);
  const [serverDevNotifs, setServerDevNotifs] = useState<DeveloperNotification[]>([]);
  const [devNotifDrawerOpen, setDevNotifDrawerOpen] = useState(false);
  const [devNotifRefreshing, setDevNotifRefreshing] = useState(false);
  const seenDevNotifIdsRef = useRef<Set<string>>(new Set());
  const syncedServerEntitlementKeysRef = useRef<Set<string>>(new Set());
  const lastProSubscribersSyncMsRef = useRef<number>(0);
  const devNotifBootstrappedRef = useRef(false);

  const developerNotifications = useMemo(
    () => mergeDeveloperNotifications(firestoreDevNotifs, serverDevNotifs),
    [firestoreDevNotifs, serverDevNotifs]
  );

  const unreadDevNotificationCount = useMemo(
    () => countUnreadDeveloperNotifications(developerNotifications),
    [developerNotifications]
  );

  // Real-time Feature Update notifications (GOD MODE verifies -> instant live delivery to PRO, PRO Trial, FREE, LIFETIME PRO)
  const [firestoreFeatureUpdates, setFirestoreFeatureUpdates] = useState<FeatureUpdateItem[]>([]);
  const [publishedManifest, setPublishedManifest] = useState<PublishedReleaseManifest | null>(null);
  const [liveAboutConfig, setLiveAboutConfig] = useState<AboutAppConfig>(() =>
    getLocalAboutAppConfig()
  );
  const [liveLegalDocs, setLiveLegalDocs] = useState<LegalDocsContent>(() =>
    getLocalLegalDocs()
  );
  const [liveOfficialGuide, setLiveOfficialGuide] = useState<OfficialGuideConfig>(() =>
    getLocalOfficialGuideConfig()
  );
  const liveAboutConfigRef = useRef(liveAboutConfig);
  liveAboutConfigRef.current = liveAboutConfig;
  const liveLegalDocsRef = useRef(liveLegalDocs);
  liveLegalDocsRef.current = liveLegalDocs;
  const liveOfficialGuideRef = useRef(liveOfficialGuide);
  liveOfficialGuideRef.current = liveOfficialGuide;
  const notifiedPendingPublishVersionsRef = useRef<Set<string>>(new Set());

  const [userUpdateDrawerOpen, setUserUpdateDrawerOpen] = useState(false);
  const [seenFeatureUpdateIds, setSeenFeatureUpdateIds] = useState<Set<string>>(() => new Set());
  const seenLiveVerifiedUpdateIdsRef = useRef<Set<string>>(new Set());
  const featureUpdateBootstrappedRef = useRef(false);

  const mergedGodModeFeatureUpdates = useMemo(
    () =>
      buildGodModeFeatureUpdateQueue({
        firestoreUpdates: firestoreFeatureUpdates,
        manifest: subscription.isSuperuser ? publishedManifest : null,
      }),
    [firestoreFeatureUpdates, publishedManifest, subscription.isSuperuser]
  );

  const pendingPublishRelease = useMemo(() => {
    if (!subscription.isSuperuser || isDemoMode) return null;
    return detectPendingPublishRelease({
      godModeQueue: mergedGodModeFeatureUpdates,
      aboutConfig: liveAboutConfig,
      manifest: publishedManifest,
    });
  }, [
    subscription.isSuperuser,
    isDemoMode,
    mergedGodModeFeatureUpdates,
    liveAboutConfig,
    publishedManifest,
  ]);

  const pendingFeatureUpdatesCount = useMemo(
    () => getPendingFeatureUpdates(mergedGodModeFeatureUpdates).length,
    [mergedGodModeFeatureUpdates]
  );

  const verifiedUserFeatureUpdates = useMemo(() => {
    if (isDemoMode && !firebaseUser) {
      return createDemoVerifiedFeatureUpdates();
    }
    return getVerifiedFeatureUpdates(firestoreFeatureUpdates);
  }, [firestoreFeatureUpdates, isDemoMode, firebaseUser]);

  const unreadUserFeatureUpdateCount = useMemo(
    () => countUnreadFeatureUpdates(verifiedUserFeatureUpdates, seenFeatureUpdateIds),
    [verifiedUserFeatureUpdates, seenFeatureUpdateIds]
  );

  const totalGodModeBellBadgeCount = unreadDevNotificationCount + pendingFeatureUpdatesCount;

  const openUpgradeModal = useCallback((feature: PaywallFeatureKey = 'general') => {
    setPaywallFeature(feature);
    setPaywallOpen(true);
  }, []);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const refreshServerDevNotifications = useCallback(async () => {
    if (!subscription.isSuperuser || isDemoMode || !firebaseUser) return;
    setDevNotifRefreshing(true);
    try {
      const [items, paidEntitlements] = await Promise.all([
        fetchServerDeveloperNotifications(),
        fetchDeveloperServerEntitlements(),
      ]);
      setServerDevNotifs(items);

      // Automatically persist any server-verified paid Lynk.id entitlements into Firestore
      // so paid users never revert to Starter Free if the backend container restarts.
      let newlySyncedEntitlement = false;
      for (const ent of paidEntitlements) {
        if (!ent.uid || ent.plan !== 'pro' || ent.planStatus !== 'active') continue;
        const cycle = ent.planCycle === 'lifetime' || ent.planCycle === 'yearly' ? 'lifetime' : 'monthly';
        const syncKey = `${ent.uid}:${cycle}:${ent.expiresAt || ''}`;
        if (syncedServerEntitlementKeysRef.current.has(syncKey)) continue;
        syncedServerEntitlementKeysRef.current.add(syncKey);
        newlySyncedEntitlement = true;
        void superuserSyncPaidEntitlementToFirestore({
          targetUid: ent.uid,
          planCycle: cycle,
          expiresAt: ent.expiresAt || '',
          gateway: ent.gateway || 'lynk',
          email: ent.email,
          amountPaid: ent.amount,
          paymentMethod: ent.paymentMethod,
          orderId: ent.lastOrderId,
          paidDate: ent.updatedAt,
        }).catch(() => {
          syncedServerEntitlementKeysRef.current.delete(syncKey);
        });
      }

      const nowMs = Date.now();
      if (newlySyncedEntitlement || nowMs - lastProSubscribersSyncMsRef.current >= 120_000) {
        lastProSubscribersSyncMsRef.current = nowMs;
        void syncPaidUsersToProSubscribers({
          pricingConfig,
          serverEntitlements: paidEntitlements,
        }).catch(() => {
          lastProSubscribersSyncMsRef.current = 0;
        });
      }
    } finally {
      setDevNotifRefreshing(false);
    }
  }, [subscription.isSuperuser, isDemoMode, firebaseUser, pricingConfig]);

  // Real-time developer notifications subscription (Firestore + server Lynk.id webhooks)
  useEffect(() => {
    if (!subscription.isSuperuser || isDemoMode || !firebaseUser || !isEmailVerified) {
      setFirestoreDevNotifs([]);
      setServerDevNotifs([]);
      seenDevNotifIdsRef.current.clear();
      devNotifBootstrappedRef.current = false;
      return;
    }

    const unsub = subscribeDeveloperNotifications(
      (items) => {
        setFirestoreDevNotifs(items);
      },
      () => {
        // Non-fatal if temporarily offline
      }
    );

    void refreshServerDevNotifications();
    const intervalId = window.setInterval(() => {
      void refreshServerDevNotifications();
    }, 30_000);

    return () => {
      unsub();
      window.clearInterval(intervalId);
    };
  }, [
    subscription.isSuperuser,
    isDemoMode,
    firebaseUser,
    isEmailVerified,
    refreshServerDevNotifications,
  ]);

  // Show an instant toast when a brand-new unread developer notification arrives while online
  useEffect(() => {
    if (!subscription.isSuperuser || isDemoMode) return;
    if (!devNotifBootstrappedRef.current) {
      if (developerNotifications.length > 0) {
        for (const item of developerNotifications) {
          seenDevNotifIdsRef.current.add(item.id);
        }
        devNotifBootstrappedRef.current = true;
      } else {
        const timer = window.setTimeout(() => {
          devNotifBootstrappedRef.current = true;
        }, 2500);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const newlyArrived = developerNotifications.find(
      (item) => !item.isRead && !seenDevNotifIdsRef.current.has(item.id)
    );
    for (const item of developerNotifications) {
      seenDevNotifIdsRef.current.add(item.id);
    }
    if (newlyArrived) {
      showToast(buildDeveloperNotificationToastText(newlyArrived));
    }
  }, [developerNotifications, subscription.isSuperuser, isDemoMode, showToast]);

  const handleMarkDevNotificationRead = useCallback((item: DeveloperNotification) => {
    setFirestoreDevNotifs((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
    );
    setServerDevNotifs((prev) =>
      prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n))
    );
    if (item.source === 'firestore' || item.source === 'both') {
      void markDeveloperNotificationReadDoc(item.id);
    }
    if (item.source === 'server' || item.source === 'both') {
      void markServerDeveloperNotificationRead(item.id);
    }
  }, []);

  const handleMarkAllDevNotificationsRead = useCallback(() => {
    const unreadFirestoreIds = firestoreDevNotifs
      .filter((n) => !n.isRead)
      .map((n) => n.id);
    setFirestoreDevNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setServerDevNotifs((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (unreadFirestoreIds.length > 0) {
      void markAllDeveloperNotificationsReadDocs(unreadFirestoreIds);
    }
    void markAllServerDeveloperNotificationsRead();
  }, [firestoreDevNotifs]);

  const handleDeleteDevNotification = useCallback((item: DeveloperNotification) => {
    setFirestoreDevNotifs((prev) => prev.filter((n) => n.id !== item.id));
    setServerDevNotifs((prev) => prev.filter((n) => n.id !== item.id));
    if (item.source === 'firestore' || item.source === 'both') {
      void deleteDeveloperNotificationDoc(item.id);
    }
    if (item.source === 'server' || item.source === 'both') {
      void deleteServerDeveloperNotification(item.id);
    }
  }, []);

  // Load per-user seen verified feature updates from localStorage
  useEffect(() => {
    const uidKey = firebaseUser?.uid || (isDemoMode ? 'demo' : '');
    if (!uidKey) {
      setSeenFeatureUpdateIds(new Set());
      return;
    }
    setSeenFeatureUpdateIds(readSeenFeatureUpdateIds(uidKey));
  }, [firebaseUser?.uid, isDemoMode]);

  // Real-Time Firestore subscription for feature updates (GOD MODE sees pending+verified; other users see ONLY verified)
  useEffect(() => {
    if (isDemoMode || !firebaseUser || !isEmailVerified) {
      setFirestoreFeatureUpdates([]);
      seenLiveVerifiedUpdateIdsRef.current.clear();
      featureUpdateBootstrappedRef.current = false;
      return;
    }

    const unsub = subscribeFeatureUpdates(
      subscription.isSuperuser,
      (items) => {
        setFirestoreFeatureUpdates(items);
      },
      () => {
        // Non-fatal if offline or rules not yet propagated
      }
    );

    return () => unsub();
  }, [subscription.isSuperuser, isDemoMode, firebaseUser, isEmailVerified]);

  // Instant live toast for non-GOD MODE users whenever GOD MODE verifies a new feature update
  useEffect(() => {
    if (subscription.isSuperuser || isDemoMode || !firebaseUser) return;
    if (!featureUpdateBootstrappedRef.current) {
      if (verifiedUserFeatureUpdates.length > 0) {
        for (const item of verifiedUserFeatureUpdates) {
          seenLiveVerifiedUpdateIdsRef.current.add(item.id);
        }
        featureUpdateBootstrappedRef.current = true;
      } else {
        const timer = window.setTimeout(() => {
          featureUpdateBootstrappedRef.current = true;
        }, 2200);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const newlyVerified = verifiedUserFeatureUpdates.find(
      (item) => !seenLiveVerifiedUpdateIdsRef.current.has(item.id)
    );
    for (const item of verifiedUserFeatureUpdates) {
      seenLiveVerifiedUpdateIdsRef.current.add(item.id);
    }
    if (newlyVerified) {
      showToast(buildFeatureUpdateToastText(newlyVerified));
    }
  }, [verifiedUserFeatureUpdates, subscription.isSuperuser, isDemoMode, firebaseUser, showToast]);

  const handleMarkFeatureUpdateRead = useCallback(
    (updateId: string) => {
      const uidKey = firebaseUser?.uid || 'demo';
      setSeenFeatureUpdateIds((prev) => {
        const next = new Set(prev);
        next.add(updateId);
        saveSeenFeatureUpdateIds(uidKey, next);
        return next;
      });
    },
    [firebaseUser?.uid]
  );

  const handleMarkAllFeatureUpdatesRead = useCallback(() => {
    const uidKey = firebaseUser?.uid || 'demo';
    setSeenFeatureUpdateIds((prev) => {
      const next = new Set(prev);
      for (const item of verifiedUserFeatureUpdates) {
        next.add(item.id);
      }
      saveSeenFeatureUpdateIds(uidKey, next);
      return next;
    });
  }, [firebaseUser?.uid, verifiedUserFeatureUpdates]);

  // Subscribe to real-time About App, Legal Docs, and Official Guide configs
  useEffect(() => {
    const unsubAbout = subscribeAboutAppConfig((cfg) => {
      setLiveAboutConfig(cfg);
    });
    const unsubLegal = subscribeLegalDocs((docs) => {
      setLiveLegalDocs(docs);
    });
    const unsubGuide = subscribeOfficialGuideConfig((guide) => {
      setLiveOfficialGuide(guide);
    });
    return () => {
      unsubAbout();
      unsubLegal();
      unsubGuide();
    };
  }, []);

  // Poll AI Studio live published release manifest for GOD MODE approval gate
  const refreshPublishedReleaseManifest = useCallback(async () => {
    if (!subscription.isSuperuser || isDemoMode || !firebaseUser || !isEmailVerified) {
      return;
    }
    const manifest = await fetchPublishedReleaseManifest();
    if (manifest) {
      setPublishedManifest(manifest);
    }
  }, [subscription.isSuperuser, isDemoMode, firebaseUser, isEmailVerified]);

  useEffect(() => {
    if (!subscription.isSuperuser || isDemoMode || !firebaseUser || !isEmailVerified) {
      setPublishedManifest(null);
      notifiedPendingPublishVersionsRef.current.clear();
      return;
    }

    void refreshPublishedReleaseManifest();
    const intervalId = window.setInterval(() => {
      void refreshPublishedReleaseManifest();
    }, 60_000);

    const handleWindowFocus = () => {
      void refreshPublishedReleaseManifest();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void refreshPublishedReleaseManifest();
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [
    subscription.isSuperuser,
    isDemoMode,
    firebaseUser,
    isEmailVerified,
    refreshPublishedReleaseManifest,
  ]);


  const syncApprovedReleaseAcrossAppDocs = useCallback(
    async (input: ApprovedReleaseSyncInput) => {
      const actorEmail = authenticatedEmail || profile.email || 'FOUNDER';
      const releaseType =
        publishedManifest &&
        normalizeReleaseVersionKey(publishedManifest.publishedVersion) ===
          normalizeReleaseVersionKey(input.version)
          ? publishedManifest.releaseType
          : input.type || 'Fitur Baru';

      const payload: ApprovedReleaseSyncInput = {
        ...input,
        type: releaseType,
      };

      const nextAbout = upsertReleaseIntoAboutConfig(liveAboutConfigRef.current, payload);
      const nextLegal = syncLegalDocsWithRelease(liveLegalDocsRef.current, payload);
      const nextGuide = syncOfficialGuideWithRelease(liveOfficialGuideRef.current, payload);

      // Update active React state immediately so Riwayat Pembaruan Versi & version badges reflect instantly
      liveAboutConfigRef.current = nextAbout;
      setLiveAboutConfig(nextAbout);
      liveLegalDocsRef.current = nextLegal;
      setLiveLegalDocs(nextLegal);
      liveOfficialGuideRef.current = nextGuide;
      setLiveOfficialGuide(nextGuide);

      const topRelease = nextAbout.releases[0];

      await Promise.allSettled([
        saveAboutAppConfig(nextAbout, actorEmail),
        saveLegalDocs(nextLegal, actorEmail),
        saveOfficialGuideConfig(nextGuide, actorEmail),
        syncVerifiedReleaseToServer({
          version: topRelease?.version || payload.version,
          date: topRelease?.date || payload.date,
          type: topRelease?.type || payload.type || 'Fitur Baru',
          summary: topRelease?.summary || payload.summary || payload.title || payload.version,
          highlights: topRelease?.highlights || payload.highlights || [],
        }),
      ]);

      void refreshPublishedReleaseManifest();
    },
    [authenticatedEmail, profile.email, publishedManifest, refreshPublishedReleaseManifest]
  );

  const handleVerifyFeatureUpdate = useCallback(
    async (item: FeatureUpdateItem) => {
      await saveFeatureUpdateDoc({
        id: item.id,
        version: item.version,
        title: item.title,
        summary: item.summary,
        highlights: item.highlights,
        releaseDate: item.releaseDate || todayIso,
        status: 'verified',
        verifiedBy: 'FOUNDER',
      });
      await syncApprovedReleaseAcrossAppDocs({
        version: item.version,
        title: item.title,
        date: item.releaseDate || todayIso,
        summary: item.summary || item.title,
        highlights: item.highlights,
      });
      showToast(
        `Rilis ${item.version} diverifikasi! Riwayat Pembaruan Versi, paket ZIP, panduan & notifikasi user tersinkron real-time.`
      );
    },
    [todayIso, showToast, syncApprovedReleaseAcrossAppDocs]
  );

  const handleUnverifyFeatureUpdate = useCallback(
    async (item: FeatureUpdateItem) => {
      await saveFeatureUpdateDoc({
        id: item.id,
        version: item.version,
        title: item.title,
        summary: item.summary,
        highlights: item.highlights,
        releaseDate: item.releaseDate || todayIso,
        status: 'pending',
        verifiedBy: '',
      });
      showToast('Update fitur ditarik kembali ke status Pending.');
    },
    [todayIso, showToast]
  );

  const handleCreateFeatureUpdate = useCallback(
    async (input: CustomFeatureUpdateFormInput) => {
      await saveFeatureUpdateDoc({
        version: input.version,
        title: input.title,
        summary: input.summary,
        highlights: input.highlights,
        releaseDate: input.releaseDate || todayIso,
        status: input.status,
        verifiedBy: input.status === 'verified' ? 'FOUNDER' : '',
      });
      if (input.status === 'verified') {
        await syncApprovedReleaseAcrossAppDocs({
          version: input.version,
          title: input.title,
          date: input.releaseDate || todayIso,
          summary: input.summary || input.title,
          highlights: input.highlights,
        });
      }
      showToast(
        input.status === 'verified'
          ? `Rilis ${input.version} diverifikasi! Riwayat Pembaruan Versi, paket ZIP & notifikasi user tersinkron real-time.`
          : 'Draft update fitur disimpan (Menunggu Verifikasi FOUNDER).'
      );
    },
    [todayIso, showToast, syncApprovedReleaseAcrossAppDocs]
  );

  const handleUpdateFeatureUpdate = useCallback(
    async (item: FeatureUpdateItem, updated: CustomFeatureUpdateFormInput) => {
      await saveFeatureUpdateDoc({
        id: item.id,
        version: updated.version,
        title: updated.title,
        summary: updated.summary,
        highlights: updated.highlights,
        releaseDate: updated.releaseDate || todayIso,
        status: updated.status,
        verifiedBy: updated.status === 'verified' ? 'FOUNDER' : '',
      });
      if (updated.status === 'verified') {
        await syncApprovedReleaseAcrossAppDocs({
          version: updated.version,
          title: updated.title,
          date: updated.releaseDate || todayIso,
          summary: updated.summary || updated.title,
          highlights: updated.highlights,
        });
      }
      showToast(
        updated.status === 'verified'
          ? `Rilis ${updated.version} aktif! Riwayat Pembaruan Versi, paket ZIP & notifikasi user langsung ter-update!`
          : 'Perubahan draft update berhasil disimpan (siap diverifikasi).'
      );
    },
    [todayIso, showToast, syncApprovedReleaseAcrossAppDocs]
  );

  const handleDeleteFeatureUpdate = useCallback(
    async (item: FeatureUpdateItem) => {
      await deleteFeatureUpdateDoc(item.id);
      showToast('Pengumuman update fitur dihapus.');
    },
    [showToast]
  );

  // Surface Firestore errors cleanly to ErrorBoundary
  if (runtimeError) {
    throw runtimeError;
  }

  // Firebase Auth subscription
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      if (user) {
        setIsDemoMode(false);
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Real-Time global Pro pricing & promo banner subscription
  useEffect(() => {
    const unsub = subscribeProPricingConfig((cfg) => {
      setPricingConfig(cfg);
    });
    return () => unsub();
  }, []);

  // Load Demo data when entering Demo Mode
  useEffect(() => {
    if (!isDemoMode || firebaseUser) return;
    const saved = loadDemoState(activeDemoScenario);
    setProfile(saved.profile);
    setWallets(saved.wallets);
    setTransactions(saved.transactions);
    setCategories(saved.categories);
    setSavingsGoals(saved.savingsGoals);
    setBills(saved.bills);
  }, [isDemoMode, firebaseUser, activeDemoScenario]);

  // Persist Demo data to localStorage
  useEffect(() => {
    if (!isDemoMode || firebaseUser) return;
    try {
      const payload: DemoState = {
        profile,
        wallets,
        transactions,
        categories,
        savingsGoals,
        bills,
      };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore storage quota errors
    }
  }, [isDemoMode, firebaseUser, profile, wallets, transactions, categories, savingsGoals, bills]);

  // Persist last active device user for quick PIN login on login screen
  useEffect(() => {
    const isAuthenticatedSession = Boolean((firebaseUser && isEmailVerified) || isDemoMode || isQuickPinActive);
    if (!isAuthenticatedSession || !profile.uid) return;
    try {
      const resolvedEmail = authenticatedEmail || profile.email || '';
      const avatarSrc = resolveProfileAvatarDisplay({
        avatarId: profile.avatarId,
        avatarDataUrl: profile.avatarDataUrl,
        isSuperuser: subscription.isSuperuser,
        isPro: subscription.isPro,
        userEmail: resolvedEmail,
      }).src;
      const record = {
        uid: profile.uid,
        displayName: profile.displayName,
        email: resolvedEmail,
        avatarSrc,
        avatarId: profile.avatarId,
        avatarDataUrl: profile.avatarDataUrl,
      };
      localStorage.setItem('kasbon_last_device_user_v1', JSON.stringify(record));
    } catch {}
  }, [
    firebaseUser,
    isEmailVerified,
    isDemoMode,
    isQuickPinActive,
    profile.uid,
    profile.displayName,
    profile.email,
    profile.avatarId,
    profile.avatarDataUrl,
    authenticatedEmail,
    subscription.isSuperuser,
    subscription.isPro,
  ]);

  // Real-Time Firebase Firestore subscription when signed in & verified
  useEffect(() => {
    if (!authReady || !firebaseUser || !isEmailVerified) return;

    let cancelled = false;
    let unsubscribeData: (() => void) | null = null;
    setCloudLoading(true);

    ensureUserProfileAndSeed(firebaseUser)
      .then((initialProfile) => {
        if (cancelled) return;
        setProfile(initialProfile);
        unsubscribeData = subscribeUserData(firebaseUser.uid, {
          onProfile: (p) => {
            if (p) setProfile(p);
          },
          onWallets: (list) => setWallets(list),
          onTransactions: (list) => setTransactions(list),
          onCategories: (list) => setCategories(list),
          onSavingsGoals: (list) => setSavingsGoals(list),
          onBills: (list) => setBills(list),
          onInvoices: (list) => setInvoices(list),
          onError: (err) => setRuntimeError(err),
        });
        void fetchServerEntitlement()
          .then((ent) => {
            if (cancelled || !ent) return;
            setServerEntitlement(ent);
            setServerOrders(ent.orders || []);
          })
          .catch(() => {
            // Non-fatal if offline
          });
        setCloudLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setCloudLoading(false);
          setRuntimeError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
      if (unsubscribeData) unsubscribeData();
    };
  }, [authReady, firebaseUser, isEmailVerified]);

  // Auth handlers
  const handleGoogleLogin = async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
      setIsDemoMode(false);
      showToast('Terhubung dengan Firebase Cloud real-time');
    } catch (err) {
      const errStr = String(err).toLowerCase();
      const errObjCode = typeof err === 'object' && err !== null && 'code' in err ? String((err as { code?: unknown }).code ?? '').toLowerCase() : '';
      if (errStr.includes('popup-closed-by-user') || errStr.includes('cancelled-popup-request') || errObjCode.includes('popup-closed-by-user') || errObjCode.includes('cancelled-popup-request')) {
        return;
      }
      console.warn('Google Sign-In warning:', err);
      const msg = mapGoogleAuthError(err, window.location.hostname);
      setAuthError(msg);
      showToast(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!firebaseUser) return;
    try {
      await deleteUser(firebaseUser);
      setIsDemoMode(false);
      showToast('Akun dan seluruh data berhasil dihapus permanen.');
    } catch (err) {
      throw new Error(
        err instanceof Error
          ? err.message
          : 'Gagal menghapus akun. Silakan masuk ulang (re-login) lalu coba lagi.'
      );
    }
  };

  const mapEmailAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code ?? '')
        : '';
    if (
      code.includes('invalid-credential') ||
      code.includes('wrong-password') ||
      code.includes('user-not-found')
    ) {
      return 'Email/username atau kata sandi tidak sesuai. Periksa kembali atau gunakan Masuk dengan Google.';
    }
    if (code.includes('email-already-in-use')) {
      return 'Email ini sudah terdaftar. Silakan langsung masuk dengan email tersebut.';
    }
    if (code.includes('weak-password')) {
      return 'Kata sandi terlalu lemah. Gunakan minimal 6 karakter.';
    }
    if (code.includes('invalid-email')) {
      return 'Format alamat email tidak valid.';
    }
    if (code.includes('operation-not-allowed')) {
      return 'Login Email/Sandi belum diaktifkan di Firebase Console. Silakan gunakan "Masuk dengan Google" atau "Coba Mode Demo".';
    }
    return 'Gagal memproses login. Silakan coba lagi atau gunakan Masuk dengan Google.';
  };

  const handleEmailLogin = async (identifier: string, password: string) => {
    setIsSigningIn(true);
    setAuthError(null);
    setNeedsFounderClaim(false);
    try {
      const resolved = resolveLoginIdentifierToEmail(identifier, readDeviceUsernameHints());
      if (!resolved.email) {
        const msg = resolved.error || 'Masukkan email atau username akun Anda.';
        setAuthError(msg);
        throw new Error(msg);
      }

      if (isFounderLoginIdentifier(identifier)) {
        const prov = await requestFounderLoginProvision(identifier, password);
        if (prov.status === 'needs_claim') {
          try {
            await signInWithEmailAndPassword(auth, resolved.email, password);
            setIsDemoMode(false);
            showToast('Berhasil masuk sebagai Founder · Sinkronisasi Firebase aktif');
            return;
          } catch (fbErr) {
            const fbCode =
              typeof fbErr === 'object' && fbErr !== null && 'code' in fbErr
                ? String((fbErr as { code?: unknown }).code ?? '').toLowerCase()
                : '';
            if (
              fbCode.includes('user-not-found') ||
              fbCode.includes('invalid-credential') ||
              fbCode.includes('invalid-login-credentials')
            ) {
              setNeedsFounderClaim(true);
              const claimMsg =
                'Sandi awal Founder belum dikonfigurasi di server. Klik "Aktifkan Akun Founder" untuk menyetel sandi ini sebagai sesi Founder pertama kali.';
              setAuthError(claimMsg);
              throw new Error(claimMsg);
            }
            throw fbErr;
          }
        }
      }

      await signInWithEmailAndPassword(auth, resolved.email, password);
      setIsDemoMode(false);
      showToast(
        isFounderLoginIdentifier(identifier)
          ? 'Berhasil masuk sebagai Founder · Sinkronisasi Firebase aktif'
          : 'Berhasil masuk · Sinkronisasi Firebase aktif'
      );
    } catch (err) {
      const msg =
        err instanceof Error &&
        (err.message.includes('Username belum tersimpan') ||
          err.message.includes('Format alamat email') ||
          err.message.includes('Masukkan email') ||
          err.message.includes('Founder') ||
          err.message.includes('Terlalu banyak percobaan') ||
          err.message.includes('Kata sandi minimal') ||
          err.message.includes('role Firebase Authentication Admin'))
          ? err.message
          : mapEmailAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleClaimFounderPassword = async (password: string) => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const { email: founderEmail } = await claimFounderInitialPassword('founder', password);
      await signInWithEmailAndPassword(auth, founderEmail, password);
      setNeedsFounderClaim(false);
      setIsDemoMode(false);
      showToast('Akun Founder diaktifkan · Sesi login berhasil');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal mengaktifkan akun Founder. Periksa kembali kata sandi Anda.';
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleEmailRegister = async (
    email: string,
    password: string,
    displayName: string,
    initialPin?: string
  ) => {
    setIsSigningIn(true);
    setAuthError(null);
    setVerificationNote(null);
    try {
      if (isSuperuserEmail(email)) {
        const restrictedMsg =
          'Email ini khusus akun Founder dan tidak dapat didaftarkan melalui registrasi umum.';
        setAuthError(restrictedMsg);
        throw new Error(restrictedMsg);
      }
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      const cleanName = displayName.trim().slice(0, 80);
      if (cleanName) {
        await updateProfile(cred.user, { displayName: cleanName });
      }
      const registeredEmail = (cred.user.email || email).trim().toLowerCase();
      let pinConfigured = false;
      if (initialPin && isValidSixDigitPin(initialPin)) {
        try {
          await saveSixDigitPin(cred.user.uid, initialPin);
          setPinRevision((r) => r + 1);
          const defaultAvatarSrc = resolveProfileAvatarDisplay({
            userEmail: registeredEmail,
          }).src;
          localStorage.setItem(
            'kasbon_last_device_user_v1',
            JSON.stringify({
              uid: cred.user.uid,
              displayName: cleanName || cred.user.displayName || registeredEmail.split('@')[0],
              email: registeredEmail,
              avatarSrc: defaultAvatarSrc,
            })
          );
          pinConfigured = true;
        } catch {
          // non-fatal if localStorage/crypto unavailable
        }
      }
      if (!isSuperuserEmail(registeredEmail)) {
        void createDeveloperNotificationDoc(
          buildEmailRegisterNotificationDraft({
            uid: cred.user.uid,
            email: registeredEmail,
            displayName: cleanName || cred.user.displayName || '',
            providerLabel: 'Email & Kata Sandi',
          })
        );
        void reportServerEmailRegistration({
          displayName: cleanName || cred.user.displayName || '',
          providerLabel: 'Email & Kata Sandi',
        });
      }
      try {
        await sendEmailVerification(cred.user);
        setVerificationNote('Tautan verifikasi telah dikirim ke email Anda.');
      } catch {
        setVerificationNote('Silakan klik "Kirim Ulang Verifikasi" jika email belum masuk.');
      }
      setIsDemoMode(false);
      showToast(
        pinConfigured
          ? 'Akun & PIN 6 digit dibuat · Verifikasi email untuk sinkronisasi Firestore'
          : 'Akun dibuat · Verifikasi email untuk sinkronisasi Firestore'
      );
    } catch (err) {
      const msg =
        err instanceof Error && err.message.includes('khusus akun Founder')
          ? err.message
          : mapEmailAuthError(err);
      setAuthError(msg);
      throw new Error(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleCheckEmailVerification = async () => {
    if (!firebaseUser) return;
    setCheckingVerification(true);
    setVerificationNote(null);
    try {
      await firebaseUser.reload();
      await firebaseUser.getIdToken(true);
      setEmailVerifiedTick((t) => t + 1);
      if (auth.currentUser?.emailVerified) {
        showToast('Email terverifikasi · Sinkronisasi Firebase aktif');
      } else {
        setVerificationNote('Email belum terverifikasi. Cek folder Inbox atau Spam email Anda.');
      }
    } catch {
      setVerificationNote('Gagal memeriksa status verifikasi. Silakan coba lagi.');
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleResendVerification = async () => {
    if (!firebaseUser) return;
    setCheckingVerification(true);
    setVerificationNote(null);
    try {
      await sendEmailVerification(firebaseUser);
      setVerificationNote('Email verifikasi baru telah dikirim. Silakan cek Inbox/Spam.');
    } catch {
      setVerificationNote('Terlalu sering mengirim email. Tunggu sebentar lalu coba lagi.');
    } finally {
      setCheckingVerification(false);
    }
  };

  const handleDemoLogin = () => {
    setAuthError(null);
    setIsDemoMode(true);
  };

  const handlePinLogin = (uid: string) => {
    markPinSessionUnlocked(uid);
    try {
      sessionStorage.setItem(`kasbon_quick_pin_authed_v1:${uid}`, '1');
      const lastUserRaw = localStorage.getItem('kasbon_last_device_user_v1');
      if (lastUserRaw) {
        const parsed = JSON.parse(lastUserRaw);
        if (parsed?.uid === uid) {
          setQuickPinUserData(parsed);
          setProfile((prev) => ({
            ...prev,
            uid: parsed.uid,
            displayName: parsed.displayName || prev.displayName,
            email: parsed.email || prev.email,
            ...(parsed.avatarId ? { avatarId: parsed.avatarId } : {}),
            ...(parsed.avatarDataUrl ? { avatarDataUrl: parsed.avatarDataUrl } : {}),
          }));
        }
      }
    } catch {}
    showToast('Berhasil masuk cepat dengan PIN perangkat.');
  };

  const handleLogout = async () => {
    if (quickPinAuthedUid) {
      try {
        sessionStorage.removeItem(`kasbon_quick_pin_authed_v1:${quickPinAuthedUid}`);
      } catch {}
      setQuickPinUserData(null);
    }
    clearFounderPrivateModulesCache();
    clearPinSessionUnlock(profile.uid);
    setPinLocked(false);

    localStorage.removeItem('kasbon_active_uid');
    localStorage.removeItem('kasbon_concierge_active');
    localStorage.removeItem('kasbon_active_role_theme_v1');
    localStorage.removeItem('kasbon_superuser_active');

    if (firebaseUser) {
      await signOut(auth);
    }
    setIsDemoMode(false);
    setInvoices([]);
    setServerEntitlement(null);
    setServerOrders([]);
    setPaywallOpen(false);
    setWalletBalancesOpen(false);
    setActiveTab('beranda');
    setMoreSubView('menu');
    setDisplayPrefs(loadDisplayPreferences(null));
  };

  useEffect(() => {
    const isAuthenticatedSession = Boolean((firebaseUser && isEmailVerified) || isDemoMode || quickPinAuthedUid);
    if (!isAuthenticatedSession || !profile.uid) {
      setPinLocked(false);
      return;
    }
    if (isPinEnabledForUser(profile.uid) && !isPinSessionUnlocked(profile.uid)) {
      setPinLocked(true);
    } else {
      setPinLocked(false);
    }
  }, [firebaseUser, isEmailVerified, isDemoMode, quickPinAuthedUid, profile.uid, pinRevision]);

  const handleLockAppNow = useCallback(() => {
    if (!profile.uid || !isPinEnabledForUser(profile.uid)) return;
    clearPinSessionUnlock(profile.uid);
    setPinLocked(true);
  }, [profile.uid]);

  const handleForgotPinLogout = useCallback(async () => {
    if (profile.uid) {
      removePinLock(profile.uid);
    }
    setPinLocked(false);
    await handleLogout();
  }, [profile.uid]);

  useEffect(() => {
    if (!firebaseUser || !isEmailVerified) return;
    const activeEmail = authenticatedEmail || profile.email;
    if (profile.displayName && activeEmail) {
      saveDeviceUsernameHint(profile.displayName, activeEmail);
    }
  }, [firebaseUser, isEmailVerified, authenticatedEmail, profile.displayName, profile.email]);

  const persistDisplayNameWithRetry = async (targetUser: User, cleanedName: string) => {
    try {
      await updateDisplayNameDoc(targetUser.uid, cleanedName);
    } catch (firstErr) {
      if (!isPermissionDeniedError(firstErr)) {
        throw new Error(mapProfileSaveError(firstErr));
      }
      try {
        const current = auth.currentUser ?? targetUser;
        await current.reload();
        await current.getIdToken(true);
        await new Promise((resolve) => window.setTimeout(resolve, 350));
        await updateDisplayNameDoc(current.uid, cleanedName);
      } catch (retryErr) {
        throw new Error(mapProfileSaveError(retryErr));
      }
    }
  };

  const handleUpdateDisplayName = async (newName: string) => {
    const cleaned = newName.trim().slice(0, 100);
    if (!cleaned) return;
    if (firebaseUser) {
      await persistDisplayNameWithRetry(firebaseUser, cleaned);
      try {
        await updateProfile(auth.currentUser ?? firebaseUser, { displayName: cleaned });
      } catch {
        // non-blocking Auth displayName mirror
      }
      setProfile((prev) => ({ ...prev, displayName: cleaned }));
      const activeEmail = authenticatedEmail || profile.email;
      if (activeEmail) {
        saveDeviceUsernameHint(cleaned, activeEmail);
      }
      showToast('Username diperbarui di Firebase Cloud');
      return;
    }
    setProfile((prev) => ({ ...prev, displayName: cleaned }));
    showToast('Username berhasil diperbarui');
  };

  const handleSaveAccountCredentials = async (payload: {
    displayName: string;
    newPassword: string;
    confirmPassword: string;
  }) => {
    const cleanedName = payload.displayName.trim().slice(0, 100);
    if (!cleanedName) {
      throw new Error('Nama pengguna tidak boleh kosong.');
    }

    const nameChanged = cleanedName !== profile.displayName.trim();

    if (!firebaseUser) {
      if (nameChanged) {
        setProfile((prev) => ({ ...prev, displayName: cleanedName }));
        showToast('Username berhasil diperbarui');
      }
      return;
    }

    const pwCheck = validatePasswordSetupInput({
      newPassword: payload.newPassword,
      confirmPassword: payload.confirmPassword,
    });
    if (pwCheck.error) {
      throw new Error(pwCheck.error);
    }

    const activeEmail = authenticatedEmail || profile.email;
    const activeUser = auth.currentUser ?? firebaseUser;

    // 1. Persist username BEFORE password update/link so Firestore writes use the active
    //    unrevoked session token (updatePassword revokes prior Auth tokens immediately).
    if (nameChanged) {
      await persistDisplayNameWithRetry(activeUser, cleanedName);
      try {
        await updateProfile(auth.currentUser ?? activeUser, { displayName: cleanedName });
      } catch {
        // non-blocking Auth displayName mirror
      }
      setProfile((prev) => ({ ...prev, displayName: cleanedName }));
    }

    // 2. Update or link login password, then force-refresh ID token so Firestore stays synced.
    if (pwCheck.shouldUpdatePassword) {
      if (!activeEmail) {
        throw new Error('Alamat email akun tidak ditemukan untuk menautkan kata sandi.');
      }

      const extractCode = (err: unknown): string =>
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code ?? '')
          : '';

      const createReauthGoogleProvider = () => {
        const provider = new GoogleAuthProvider();
        provider.setCustomParameters({
          prompt: 'select_account',
          login_hint: activeEmail,
        });
        return provider;
      };

      const applyPasswordUpdate = async () => {
        const target = auth.currentUser ?? activeUser;
        try {
          await updatePassword(target, payload.newPassword);
        } catch (updErr) {
          if (
            extractCode(updErr).includes('requires-recent-login') &&
            hasGoogleAuthProvider(target)
          ) {
            await reauthenticateWithPopup(target, createReauthGoogleProvider());
            await updatePassword(auth.currentUser ?? target, payload.newPassword);
            return;
          }
          throw updErr;
        }
      };

      try {
        const target = auth.currentUser ?? activeUser;
        if (!hasPasswordProvider) {
          const emailCred = EmailAuthProvider.credential(activeEmail, payload.newPassword);
          try {
            await linkWithCredential(target, emailCred);
          } catch (linkErr) {
            const code = extractCode(linkErr);
            if (code.includes('requires-recent-login') && hasGoogleAuthProvider(target)) {
              await reauthenticateWithPopup(target, createReauthGoogleProvider());
              await linkWithCredential(auth.currentUser ?? target, emailCred);
            } else if (code.includes('provider-already-linked')) {
              await applyPasswordUpdate();
            } else {
              throw linkErr;
            }
          }
        } else {
          await applyPasswordUpdate();
        }

        const refreshed = auth.currentUser ?? activeUser;
        await refreshed.reload();
        await refreshed.getIdToken(true);
        setAuthProviderTick((t) => t + 1);
        setEmailVerifiedTick((t) => t + 1);
      } catch (err) {
        throw new Error(mapPasswordUpdateError(err));
      }
    }

    if (activeEmail) {
      saveDeviceUsernameHint(cleanedName, activeEmail);
    }

    if (pwCheck.shouldUpdatePassword && nameChanged) {
      showToast('Username & kata sandi login berhasil disimpan!');
    } else if (pwCheck.shouldUpdatePassword) {
      showToast(
        hasPasswordProvider
          ? 'Kata sandi login berhasil diperbarui!'
          : 'Kata sandi dibuat · Kini bisa masuk tanpa Google!'
      );
    } else if (nameChanged) {
      showToast('Username diperbarui di Firebase Cloud');
    } else {
      showToast('Tidak ada perubahan yang disimpan');
    }
  };

  const handleUpdateAvatar = async (updates: {
    avatarId?: string;
    avatarDataUrl?: string;
  }) => {
    const nextPayload: { avatarId?: string; avatarDataUrl?: string } = {};
    if (updates.avatarDataUrl && isValidAvatarDataUrl(updates.avatarDataUrl)) {
      nextPayload.avatarDataUrl = updates.avatarDataUrl;
    } else {
      const activeUserEmail = profile.email || firebaseUser?.email || '';
      if (
        !canUserSelectAvatarId(updates.avatarId, {
          isSuperuser: subscription.isSuperuser,
          isPro: subscription.isPro,
          userEmail: activeUserEmail,
        })
      ) {
        if (isSpecialOrDevExclusiveAvatarId(updates.avatarId)) {
          showToast('Avatar ini eksklusif hanya untuk akun Developer & akun VIP terdaftar.');
          return;
        }
        if (isProExclusiveAvatarId(updates.avatarId)) {
          showToast('Avatar eksklusif ini khusus untuk pengguna CENDANA Pro ke atas.');
          openUpgradeModal('general');
          return;
        }
      }
      nextPayload.avatarId = isValidAvatarId(updates.avatarId)
        ? updates.avatarId
        : DEFAULT_AVATAR_ID;
      nextPayload.avatarDataUrl = '';
    }

    if (firebaseUser) {
      await updateUserAvatarDoc(firebaseUser.uid, nextPayload);
      setProfile((prev) => ({ ...prev, ...nextPayload }));
      showToast('Foto profil diperbarui di Firebase Cloud');
      return;
    }
    setProfile((prev) => ({ ...prev, ...nextPayload }));
    showToast('Foto profil berhasil diperbarui');
  };

  // Derived analytics
  const netWorth = useMemo(
    () => computeNetWorth(wallets, savingsGoals),
    [wallets, savingsGoals]
  );
  const overviewReport = useMemo(
    () =>
      computeMonthlyReport(
        transactions,
        categories,
        selectedYear,
        selectedMonth,
        [],
        overviewScope,
        savingsGoals
      ),
    [transactions, categories, selectedYear, selectedMonth, overviewScope, savingsGoals]
  );
  const budgetProgress = useMemo(
    () =>
      computeBudgetProgress(
        transactions,
        categories,
        selectedYear,
        selectedMonth,
        overviewScope,
        savingsGoals
      ),
    [transactions, categories, selectedYear, selectedMonth, overviewScope, savingsGoals]
  );

  const handleChangeMonth = (delta: number) => {
    const dt = new Date(Date.UTC(selectedYear, selectedMonth + delta, 1));
    setSelectedYear(dt.getUTCFullYear());
    setSelectedMonth(dt.getUTCMonth());
  };

  const handleSelectYearMonth = (year: number, monthIndex: number) => {
    setSelectedYear(year);
    setSelectedMonth(monthIndex);
  };

  const isDevOnlySubView = (sub?: MoreSubView): boolean =>
    sub === 'superuser' ||
    sub === 'pro_tracker' ||
    sub === 'promo_pricing' ||
    sub === 'hosting_export';

  const canAccessConsoleSubView = (sub?: MoreSubView): boolean => {
    if (!sub || !isDevOnlySubView(sub)) return true;
    if (subscription.isFounder || subscription.isSuperuser) return true;
    if (sub === 'superuser' && subscription.isConcierge) return true;
    return false;
  };

  const handleNavigateTab = (tab: TabId, moreSub?: MoreSubView) => {
    if (tab === 'lainnya' && moreSub === 'ai_advisor' && !subscription.isPro) {
      openUpgradeModal('ai_advisor');
      return;
    }
    if (tab === 'lainnya' && !canAccessConsoleSubView(moreSub)) {
      showToast('Akses terbatas khusus akun developer terverifikasi.');
      return;
    }
    setActiveTab(tab);
    setWalletBalancesOpen(false);
    if (tab === 'lainnya') {
      setMoreSubView(moreSub ?? 'menu');
      if (moreSub === 'superuser') {
        setConsoleNavFocus('command');
      }
    }
    if (tab === 'transaksi') {
      setTxWalletPreset('all');
      setTxTypePreset('all');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  useEffect(() => {
    if (activeTab === 'lainnya' && moreSubView === 'ai_advisor' && !subscription.isPro) {
      setMoreSubView('menu');
    }
    if (activeTab === 'lainnya' && !canAccessConsoleSubView(moreSubView)) {
      setMoreSubView('menu');
    }
  }, [activeTab, moreSubView, subscription.isPro, subscription.isSuperuser, subscription.isFounder, subscription.isConcierge]);

  // --- CRUD HANDLERS (Real-time Firebase Cloud + Instant Demo Mode) ---

  const handleSubmitTx = async (payload: TransactionFormPayload, existingTx: Transaction | null) => {
    const amountValidation = validateSavingsNominal(payload.amount, { label: 'Nominal transaksi' });
    if (!amountValidation.valid) {
      throw new Error(amountValidation.error || 'Nominal transaksi tidak valid.');
    }
    const safeAmount = amountValidation.sanitized;
    const safeFee = Math.max(0, Math.min(1_000_000_000, Math.round(payload.adminFee || 0)));
    const safePayload: TransactionFormPayload = {
      ...payload,
      amount: safeAmount,
      adminFee: safeFee,
    };

    const wallet = wallets.find((w) => w.id === safePayload.walletId);
    const linkedGoal =
      safePayload.type === 'savings_allocate' || safePayload.type === 'expense'
        ? savingsGoals.find((g) => g.id === safePayload.categoryId)
        : undefined;

    if (firebaseUser) {
      if (existingTx) {
        await updateTransactionDoc(
          firebaseUser.uid,
          existingTx,
          { ...safePayload, toWalletId: existingTx.toWalletId, linkedLoanId: '' },
          wallets,
          savingsGoals
        );
        showToast('Transaksi diperbarui di Firebase Cloud');
      } else {
        await createTransactionDoc(
          firebaseUser.uid,
          { ...safePayload, toWalletId: '', linkedLoanId: '' },
          wallet,
          linkedGoal
        );
        showToast(
          linkedGoal
            ? `Alokasi tabungan "${linkedGoal.title}" tercatat di Firebase Cloud`
            : 'Transaksi baru tersimpan di Firebase Cloud'
        );
        setSuccessCelebration({
          isOpen: true,
          title: linkedGoal ? `Alokasi "${linkedGoal.title}" Berhasil!` : 'Transaksi Berhasil Dicatat!',
          message: linkedGoal
            ? `Alokasi tabungan sebesar ${formatRupiah(safePayload.amount)} telah dicatat ke goal tanpa mengurangi total aset.`
            : `Transaksi ${safePayload.type === 'income' ? 'Pemasukan' : safePayload.type === 'expense' ? 'Pengeluaran' : 'Alokasi'} sebesar ${formatRupiah(safePayload.amount)} tersimpan.`,
          type: linkedGoal ? 'goal' : 'transaction',
        });
      }
      return;
    }

    const demoCashDelta = (t: Transaction['type'], amt: number, fee: number) => {
      if (t === 'income') return amt;
      if (t === 'expense') return -(amt + fee);
      return 0; // savings_allocate, savings_release, savings_adjust are virtual allocations
    };

    if (existingTx) {
      const oldDelta = demoCashDelta(existingTx.type, existingTx.amount, existingTx.adminFee || 0);
      const newDelta = demoCashDelta(safePayload.type, safePayload.amount, safePayload.adminFee || 0);

      if (safePayload.type === 'savings_allocate' && wallet && wallet.balance < safePayload.amount) {
        throw new Error(
          `Saldo wallet "${wallet.name}" (${formatRupiah(wallet.balance)}) tidak mencukupi untuk alokasi ini.`
        );
      }

      if (oldDelta !== 0 || newDelta !== 0) {
        for (const w of wallets) {
          let nextBalance = w.balance;
          if (w.id === existingTx.walletId && w.id === safePayload.walletId) {
            nextBalance = w.balance + (newDelta - oldDelta);
          } else if (w.id === existingTx.walletId) {
            nextBalance = w.balance - oldDelta;
          } else if (w.id === safePayload.walletId) {
            nextBalance = w.balance + newDelta;
          }
          if (nextBalance < 0) {
            throw new Error(
              `Saldo wallet "${w.name}" tidak mencukupi. Saldo tidak boleh bernilai minus.`
            );
          }
          if (nextBalance > MAX_KASBON_NOMINAL) {
            throw new Error('Saldo wallet melebihi batas maksimal.');
          }
        }
      }

      const oldGoalWasLinked =
        existingTx.type === 'savings_allocate' ||
        existingTx.type === 'savings_release' ||
        isLegacySavingsExpenseTransaction(existingTx, savingsGoals);
      const oldGoalId = oldGoalWasLinked ? existingTx.categoryId : '';
      const newGoalId = linkedGoal ? linkedGoal.id : '';

      const oldGoalSign = existingTx.type === 'savings_release' ? -1 : 1;
      const newGoalSign = 1;

      if (oldGoalId || newGoalId) {
        for (const g of savingsGoals) {
          let deltaG = 0;
          if (g.id === oldGoalId) deltaG -= existingTx.amount * oldGoalSign;
          if (g.id === newGoalId) deltaG += safePayload.amount * newGoalSign;
          const nextSaved = Math.round(g.currentAmount + deltaG);
          if (nextSaved < 0) {
            throw new Error(`Perubahan dibatalkan karena saldo goal "${g.title}" tidak mencukupi.`);
          }
          if (nextSaved > MAX_KASBON_NOMINAL) {
            throw new Error('Saldo terkumpul goal melebihi batas maksimal.');
          }
        }
      }

      setTransactions((prev) =>
        prev.map((t) => (t.id === existingTx.id ? { ...t, ...safePayload } : t))
      );
      if (oldDelta !== 0 || newDelta !== 0) {
        setWallets((prev) =>
          prev.map((w) => {
            if (w.id === existingTx.walletId && w.id === safePayload.walletId) {
              return { ...w, balance: w.balance + (newDelta - oldDelta) };
            }
            if (w.id === existingTx.walletId) return { ...w, balance: w.balance - oldDelta };
            if (w.id === safePayload.walletId) return { ...w, balance: w.balance + newDelta };
            return w;
          })
        );
      }
      if (oldGoalId || newGoalId) {
        setSavingsGoals((prev) =>
          prev.map((g) => {
            let deltaG = 0;
            if (g.id === oldGoalId) deltaG -= existingTx.amount * oldGoalSign;
            if (g.id === newGoalId) deltaG += safePayload.amount * newGoalSign;
            if (deltaG === 0) return g;
            const nextSaved = Math.max(0, Math.round(g.currentAmount + deltaG));
            return {
              ...g,
              currentAmount: nextSaved,
              status: nextSaved >= g.targetAmount ? 'completed' : 'active',
            };
          })
        );
      }
      showToast('Transaksi berhasil diperbarui');
    } else {
      if (safePayload.type === 'savings_allocate' && wallet && wallet.balance < safePayload.amount) {
        throw new Error(
          `Saldo wallet "${wallet.name}" (${formatRupiah(wallet.balance)}) tidak mencukupi untuk alokasi ini.`
        );
      }
      const delta = demoCashDelta(safePayload.type, safePayload.amount, safePayload.adminFee || 0);
      if (wallet && delta < 0 && wallet.balance + delta < 0) {
        throw new Error(
          `Saldo wallet "${wallet.name}" tidak mencukupi (tersedia ${formatRupiah(wallet.balance)}). Saldo tidak boleh minus.`
        );
      }

      const newTx: Transaction = {
        id: `tx-${Date.now()}`,
        ownerId: profile.uid,
        ...safePayload,
        toWalletId: '',
        linkedLoanId: '',
      };
      setTransactions((prev) => [newTx, ...prev]);
      if (wallet && delta !== 0) {
        setWallets((prev) =>
          prev.map((w) => (w.id === wallet.id ? { ...w, balance: w.balance + delta } : w))
        );
      }
      if (linkedGoal) {
        setSavingsGoals((prev) =>
          prev.map((g) => {
            if (g.id !== linkedGoal.id) return g;
            const nextSaved = Math.min(
              MAX_KASBON_NOMINAL,
              Math.max(0, Math.round(g.currentAmount + safePayload.amount))
            );
            return {
              ...g,
              currentAmount: nextSaved,
              status: nextSaved >= g.targetAmount ? 'completed' : 'active',
            };
          })
        );
      }
      showToast(
        linkedGoal
          ? `Alokasi tabungan "${linkedGoal.title}" berhasil dicatat`
          : 'Transaksi baru berhasil dicatat'
      );
      setSuccessCelebration({
        isOpen: true,
        title: linkedGoal ? `Alokasi "${linkedGoal.title}" Berhasil!` : 'Transaksi Berhasil Dicatat!',
        message: linkedGoal
          ? `Alokasi tabungan sebesar ${formatRupiah(safePayload.amount)} telah dicatat ke goal tanpa mengurangi total aset.`
          : `Transaksi baru sebesar ${formatRupiah(safePayload.amount)} berhasil dicatat.`,
        type: linkedGoal ? 'goal' : 'transaction',
      });
    }
  };

  const handleDeleteTx = async (tx: Transaction) => {
    if (firebaseUser) {
      await deleteTransactionDoc(firebaseUser.uid, tx, wallets, savingsGoals);
      showToast('Transaksi dihapus dari Firebase Cloud');
      return;
    }
    if (tx.type === 'expense' || tx.type === 'income') {
      const cashDelta =
        tx.type === 'income'
          ? tx.amount
          : -(tx.amount + (tx.adminFee || 0));
      const revert = -cashDelta;
      const targetWallet = wallets.find((w) => w.id === tx.walletId);
      if (targetWallet && targetWallet.balance + revert < 0) {
        throw new Error(
          `Penghapusan transaksi dibatalkan karena membuat saldo wallet "${targetWallet.name}" bernilai minus.`
        );
      }
      setWallets((prev) =>
        prev.map((w) => (w.id === tx.walletId ? { ...w, balance: w.balance + revert } : w))
      );
    }

    const isGoalLinked =
      tx.type === 'savings_allocate' ||
      tx.type === 'savings_release' ||
      tx.type === 'savings_adjust' ||
      isLegacySavingsExpenseTransaction(tx, savingsGoals);

    if (isGoalLinked && tx.categoryId) {
      let goalDelta = tx.type === 'savings_release' ? -tx.amount : tx.amount;
      if (tx.type === 'savings_adjust') {
        const dirDown =
          String(tx.place || '').toLowerCase() === 'adjust_down' ||
          String(tx.title || '').includes('(-)');
        goalDelta = dirDown ? -tx.amount : tx.amount;
      }
      const targetGoal = savingsGoals.find((g) => g.id === tx.categoryId);
      if (targetGoal && targetGoal.currentAmount - goalDelta < 0) {
        throw new Error(
          `Catatan tidak dapat dihapus karena saldo goal "${targetGoal.title}" sudah dilepas/berubah.`
        );
      }
      setSavingsGoals((prev) =>
        prev.map((g) => {
          if (g.id !== tx.categoryId) return g;
          const reverted = Math.max(0, Math.round(g.currentAmount - goalDelta));
          return {
            ...g,
            currentAmount: reverted,
            status: reverted >= g.targetAmount ? 'completed' : 'active',
          };
        })
      );
    }

    setTransactions((prev) => prev.filter((t) => t.id !== tx.id));
    showToast('Transaksi berhasil dihapus');
  };

  const handleClearAllTransactions = async () => {
    const hasAllocatedGoals = savingsGoals.some((g) => (Number(g.currentAmount) || 0) > 0);
    if (hasAllocatedGoals) {
      showToast(
        'Lepas saldo NabungYuk!! terlebih dahulu sebelum menghapus seluruh riwayat transaksi.'
      );
      return;
    }
    if (firebaseUser) {
      const count = await deleteAllTransactionsForUser(firebaseUser.uid);
      showToast(
        count > 0
          ? `${count} riwayat transaksi dihapus dari Firebase Cloud`
          : 'Tidak ada riwayat transaksi untuk dihapus'
      );
      return;
    }
    setTransactions([]);
    showToast('Seluruh riwayat transaksi berhasil dihapus');
  };

  const handleDeleteBillingInvoice = async (orderId: string, invoiceDocId?: string) => {
    if (firebaseUser && invoiceDocId) {
      await deleteBillingInvoiceDoc(firebaseUser.uid, invoiceDocId);
    }
    await deleteServerBillingOrder(orderId).catch(() => {});
    setServerOrders((prev) => prev.filter((ord) => ord.orderId !== orderId));
    showToast(`Riwayat transaksi ${orderId} dihapus`);
  };

  const handleOpenAddWalletModal = () => {
    if (!subscription.isPro && wallets.length >= FREE_PLAN_LIMITS.maxWallets) {
      openUpgradeModal('multi_wallet');
      return;
    }
    setAddWalletOpen(true);
  };

  const handleOpenAddTxForWallet = (walletId: string) => {
    setTxInitialWalletId(walletId);
    setTxWalletLocked(true);
    setTxInitialDirect(false);
    setTxInitialGoalId(null);
    setTxModalPreset(null);
    setTxNewlyCreatedWalletId(null);
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const handleOpenTransactionPreset = (preset: TransactionQuickPreset) => {
    setEditingTx(null);
    setTxInitialWalletId(null);
    setTxWalletLocked(false);
    setTxInitialDirect(Boolean(preset.directTransfer));
    setTxInitialGoalId(null);
    setTxNewlyCreatedWalletId(null);
    setTxModalPreset(preset);
    setTxModalOpen(true);
  };

  const handleAddWallet = async (payload: {
    name: string;
    bankType: string;
    balance: number;
    colorTheme: WalletColorTheme;
    cardTier?: string;
    note: string;
  }): Promise<string | null> => {
    if (!subscription.isPro && wallets.length >= FREE_PLAN_LIMITS.maxWallets) {
      openUpgradeModal('multi_wallet');
      return null;
    }
    const safeBalance = Math.max(0, Math.min(1_000_000_000_000, Math.round(payload.balance || 0)));
    const cleanCardTier =
      typeof payload.cardTier === 'string'
        ? payload.cardTier
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '')
            .slice(0, 40)
        : undefined;
    if (firebaseUser) {
      const createdId = await createWalletDoc(firebaseUser.uid, {
        ...payload,
        ...(cleanCardTier ? { cardTier: cleanCardTier } : {}),
        balance: safeBalance,
        isPrimary: wallets.length === 0,
      });
      if (txModalOpen) {
        setTxNewlyCreatedWalletId(createdId);
      }
      showToast(`Wallet ${payload.name} tersimpan di Firebase Cloud`);
      return createdId;
    }
    const newWallet: Wallet = {
      id: `wallet-${Date.now()}`,
      ownerId: profile.uid,
      ...payload,
      ...(cleanCardTier ? { cardTier: cleanCardTier } : {}),
      balance: safeBalance,
      isPrimary: wallets.length === 0,
    };
    setWallets((prev) => [...prev, newWallet]);
    if (txModalOpen) {
      setTxNewlyCreatedWalletId(newWallet.id);
    }
    showToast(`Wallet ${payload.name} ditambahkan`);
    return newWallet.id;
  };

  const handleDeleteWallet = async (wallet: Wallet) => {
    if (firebaseUser) {
      await deleteWalletDoc(firebaseUser.uid, wallet.id);
      showToast(`Wallet ${wallet.name} dihapus`);
      return;
    }
    setWallets((prev) => prev.filter((w) => w.id !== wallet.id));
    showToast(`Wallet ${wallet.name} dihapus`);
  };

  const handleUpdateWallet = async (
    walletId: string,
    updates: { name: string; balance: number; note: string; cardTier?: string }
  ) => {
    const cleanName = updates.name.trim().slice(0, 60);
    if (!cleanName) return;
    const cleanBalance = Math.max(
      0,
      Math.min(1_000_000_000_000, Math.round(updates.balance || 0))
    );
    const cleanNote = updates.note.trim().slice(0, 120);
    const cleanCardTier =
      typeof updates.cardTier === 'string'
        ? updates.cardTier
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9_-]/g, '')
            .slice(0, 40)
        : undefined;

    if (firebaseUser) {
      await updateWalletDoc(firebaseUser.uid, walletId, {
        name: cleanName,
        balance: cleanBalance,
        note: cleanNote,
        ...(cleanCardTier !== undefined ? { cardTier: cleanCardTier } : {}),
      });
      showToast(`Wallet ${cleanName} diperbarui di Firebase Cloud`);
      return;
    }

    setWallets((prev) =>
      prev.map((w) =>
        w.id === walletId
          ? {
              ...w,
              name: cleanName,
              balance: cleanBalance,
              note: cleanNote,
              ...(cleanCardTier !== undefined ? { cardTier: cleanCardTier } : {}),
            }
          : w
      )
    );
    showToast(`Wallet ${cleanName} diperbarui`);
  };

  const handleReorderWallets = async (nextWallets: Wallet[]) => {
    const normalized = sortWalletsByGroup(nextWallets);
    setWallets(normalized);
    if (firebaseUser) {
      await reorderWalletsDoc(
        firebaseUser.uid,
        normalized.map((w, idx) => ({
          id: w.id,
          sortOrder: typeof w.sortOrder === 'number' ? w.sortOrder : idx,
        }))
      );
      showToast('Urutan kartu akun tersimpan');
      return;
    }
    showToast('Urutan kartu akun diperbarui');
  };

  const handleTransferWallet = async (payload: {
    fromWalletId: string;
    toWalletId: string;
    amount: number;
    adminFee: number;
    date: string;
    note: string;
  }) => {
    const fromWallet = wallets.find((w) => w.id === payload.fromWalletId);
    const toWallet = wallets.find((w) => w.id === payload.toWalletId);
    if (!fromWallet || !toWallet) return;

    if (firebaseUser) {
      await transferBetweenWalletsDoc(
        firebaseUser.uid,
        fromWallet,
        toWallet,
        payload.amount,
        payload.adminFee,
        payload.date,
        payload.note
      );
      showToast('Transfer antar wallet tercatat di Firebase Cloud');
      return;
    }

    if (fromWallet.balance - payload.amount - payload.adminFee < 0) {
      throw new Error(
        `Saldo wallet "${fromWallet.name}" tidak mencukupi (tersedia ${formatRupiah(fromWallet.balance)}). Saldo tidak boleh minus.`
      );
    }

    setWallets((prev) =>
      prev.map((w) => {
        if (w.id === fromWallet.id) {
          return { ...w, balance: w.balance - payload.amount - payload.adminFee };
        }
        if (w.id === toWallet.id) {
          return { ...w, balance: w.balance + payload.amount };
        }
        return w;
      })
    );
    const nowTime = new Date().toTimeString().slice(0, 5);
    setTransactions((prev) => [
      {
        id: `tx-${Date.now()}`,
        ownerId: profile.uid,
        type: 'transfer',
        amount: payload.amount,
        adminFee: payload.adminFee,
        walletId: fromWallet.id,
        toWalletId: toWallet.id,
        categoryId: '',
        categoryName: 'Transfer Wallet',
        title: `Transfer ${fromWallet.name} → ${toWallet.name}`,
        date: payload.date,
        time: nowTime,
        personName: '',
        place: `${fromWallet.name} ke ${toWallet.name}`,
        needOrWant: 'none',
        linkedLoanId: '',
        note: payload.note,
      },
      ...prev,
    ]);
    showToast(`Berhasil transfer dari ${fromWallet.name} ke ${toWallet.name}`);
  };

  const handleAddCategory = async (payload: {
    name: string;
    type: 'expense' | 'income';
    monthlyBudget: number;
    colorTheme: WalletColorTheme;
  }): Promise<string | null> => {
    const customCategoriesCount = categories.filter((c) => isCustomCategory(c)).length;
    if (!subscription.isPro && customCategoriesCount >= FREE_PLAN_LIMITS.maxCustomCategories) {
      openUpgradeModal('custom_category');
      return null;
    }
    const nextOrder = categories.filter((c) => c.type === payload.type).length;
    if (firebaseUser) {
      const createdId = await createCategoryDoc(firebaseUser.uid, {
        ...payload,
        icon: 'tag',
        sortOrder: nextOrder,
      });
      showToast('Kategori baru tersimpan di Firebase Cloud');
      return createdId;
    }
    const localCatId = `cat-${Date.now()}`;
    setCategories((prev) => [
      ...prev,
      {
        id: localCatId,
        ownerId: profile.uid,
        icon: 'tag',
        sortOrder: nextOrder,
        ...payload,
      },
    ]);
    showToast('Kategori baru ditambahkan');
    return localCatId;
  };

  const handleReorderCategories = async (nextCategories: Category[]) => {
    setCategories(nextCategories);
    if (firebaseUser) {
      const updates = nextCategories.map((c, idx) => ({
        id: c.id,
        sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : idx,
      }));
      await reorderCategoriesDoc(firebaseUser.uid, updates);
      showToast('Urutan panel tersimpan di Firebase Cloud');
      return;
    }
    showToast('Urutan panel diperbarui');
  };

  const handleUpdateCategory = async (
    categoryId: string,
    updates: { name: string; monthlyBudget: number }
  ) => {
    const cleanName = updates.name.trim().slice(0, 60) || 'Kategori';
    const cleanBudget = Math.max(0, Math.round(updates.monthlyBudget));
    if (firebaseUser) {
      await updateCategoryDoc(firebaseUser.uid, categoryId, {
        name: cleanName,
        monthlyBudget: cleanBudget,
      });
      showToast('Kategori & Budget diperbarui di Firebase Cloud');
      return;
    }
    setCategories((prev) =>
      prev.map((c) =>
        c.id === categoryId ? { ...c, name: cleanName, monthlyBudget: cleanBudget } : c
      )
    );
    setTransactions((prev) =>
      prev.map((tx) => (tx.categoryId === categoryId ? { ...tx, categoryName: cleanName } : tx))
    );
    showToast('Kategori & Budget diperbarui');
  };

  const handleDeleteCategory = async (category: Category) => {
    if (firebaseUser) {
      await deleteCategoryDoc(firebaseUser.uid, category.id);
      showToast(`Kategori ${category.name} dihapus`);
      return;
    }
    setCategories((prev) => prev.filter((c) => c.id !== category.id));
    showToast(`Kategori ${category.name} dihapus`);
  };

  const handleAddSavingsGoal = async (payload: SavingsGoalFormPayload) => {
    const targetCheck = validateSavingsNominal(payload.targetAmount, { label: 'Target nominal' });
    if (!targetCheck.valid) {
      throw new Error(targetCheck.error || 'Target nominal tabungan tidak valid.');
    }
    const currentCheck = validateSavingsNominal(payload.currentAmount || 0, {
      allowZero: true,
      label: 'Saldo terkumpul awal',
    });
    if (!currentCheck.valid) {
      throw new Error(currentCheck.error || 'Saldo terkumpul awal tidak valid.');
    }
    const safeTarget = targetCheck.sanitized;
    const safeCurrent = currentCheck.sanitized;
    const willBeActive = safeCurrent < safeTarget;

    const activeGoalsCount = savingsGoals.filter(
      (g) => g.status === 'active' || (Number(g.currentAmount) || 0) < (Number(g.targetAmount) || 1)
    ).length;
    if (!subscription.isPro && willBeActive && activeGoalsCount >= FREE_PLAN_LIMITS.maxActiveSavingsGoals) {
      openUpgradeModal('savings_goal');
      return;
    }
    if (firebaseUser) {
      await createSavingsGoalDoc(firebaseUser.uid, {
        ...payload,
        targetAmount: safeTarget,
        currentAmount: safeCurrent,
      });
      showToast(`Target "${payload.title}" tersimpan di Firebase Cloud`);
      setSuccessCelebration({
        isOpen: true,
        title: safeCurrent >= safeTarget ? `Goal "${payload.title}" Tercapai! 🎉` : 'Target Tabungan Disimpan',
        message: safeCurrent >= safeTarget ? 'Selamat! Target tabungan impian Anda telah tercapai.' : `Target "${payload.title}" berhasil disimpan.`,
        type: 'goal',
      });
      return;
    }
    const newGoal: SavingsGoal = {
      id: `goal-${Date.now()}`,
      ownerId: profile.uid,
      title: payload.title.trim().slice(0, 80) || 'Target Tabungan',
      description: payload.description.trim().slice(0, 300),
      targetAmount: safeTarget,
      currentAmount: safeCurrent,
      targetDate: payload.targetDate,
      colorTheme: payload.colorTheme,
      status: safeCurrent >= safeTarget ? 'completed' : 'active',
    };
    setSavingsGoals((prev) => [newGoal, ...prev]);
    showToast(`Target "${newGoal.title}" berhasil dibuat`);
    setSuccessCelebration({
      isOpen: true,
      title: safeCurrent >= safeTarget ? `Goal "${newGoal.title}" Tercapai! 🎉` : 'Target Tabungan Baru',
      message: safeCurrent >= safeTarget ? 'Selamat! Target tabungan impian Anda telah tercapai.' : `Target "${newGoal.title}" berhasil dibuat.`,
      type: 'goal',
    });
  };

  const handleUpdateSavingsGoal = async (goalId: string, payload: SavingsGoalFormPayload) => {
    const targetCheck = validateSavingsNominal(payload.targetAmount, { label: 'Target nominal' });
    if (!targetCheck.valid) {
      throw new Error(targetCheck.error || 'Target nominal tabungan tidak valid.');
    }
    const currentCheck = validateSavingsNominal(payload.currentAmount, {
      allowZero: true,
      label: 'Saldo terkumpul',
    });
    if (!currentCheck.valid) {
      throw new Error(currentCheck.error || 'Saldo terkumpul tidak valid.');
    }
    const safeTarget = targetCheck.sanitized;
    const safeCurrent = currentCheck.sanitized;
    const nextStatus: SavingsGoal['status'] = safeCurrent >= safeTarget ? 'completed' : 'active';
    const defaultWalletId = wallets[0]?.id || '';

    if (firebaseUser) {
      await updateSavingsGoalDoc(firebaseUser.uid, goalId, {
        ...payload,
        targetAmount: safeTarget,
        currentAmount: safeCurrent,
        defaultWalletId,
      });
      showToast('Target tabungan diperbarui di Firebase Cloud');
      setSuccessCelebration({
        isOpen: true,
        title: safeCurrent >= safeTarget ? 'Goal Tercapai! 🎉' : 'Target Diperbarui',
        message: safeCurrent >= safeTarget ? 'Selamat! Target tabungan impian Anda telah tercapai.' : 'Target tabungan berhasil diperbarui.',
        type: 'goal',
      });
      return;
    }

    const prevGoal = savingsGoals.find((g) => g.id === goalId);
    if (!prevGoal) {
      throw new Error('Target tabungan tidak ditemukan.');
    }
    const otherActiveCount = savingsGoals.filter(
      (g) => g.id !== goalId && (g.status === 'active' || g.currentAmount < g.targetAmount)
    ).length;
    if (
      !subscription.isPro &&
      prevGoal.status === 'completed' &&
      nextStatus === 'active' &&
      otherActiveCount >= FREE_PLAN_LIMITS.maxActiveSavingsGoals
    ) {
      throw new Error(
        `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} goal aktif terpenuhi. Goal tidak dapat diaktifkan kembali sebelum slot tersedia.`
      );
    }

    const safeTitle = payload.title.trim().slice(0, 80) || 'Target Tabungan';
    setSavingsGoals((prev) =>
      prev.map((g) =>
        g.id === goalId
          ? {
              ...g,
              title: safeTitle,
              description: payload.description.trim().slice(0, 300),
              targetAmount: safeTarget,
              currentAmount: safeCurrent,
              targetDate: payload.targetDate,
              colorTheme: payload.colorTheme,
              status: nextStatus,
            }
          : g
      )
    );
    if (safeCurrent !== prevGoal.currentAmount) {
      const delta = safeCurrent - prevGoal.currentAmount;
      const adjustTx: Transaction = {
        id: `tx-adj-${Date.now()}`,
        ownerId: profile.uid,
        type: 'savings_adjust',
        amount: Math.abs(delta),
        adminFee: 0,
        walletId: defaultWalletId,
        toWalletId: '',
        categoryId: goalId,
        categoryName: `NabungYuk!! · ${safeTitle}`.slice(0, 60),
        title: delta > 0 ? 'Penyesuaian Saldo (+)' : 'Penyesuaian Saldo (-)',
        date: todayIso,
        time: '',
        personName: '',
        place: delta > 0 ? 'adjust_up' : 'adjust_down',
        needOrWant: 'none',
        linkedLoanId: '',
        note: `Jurnal penyesuaian saldo: ${formatRupiah(prevGoal.currentAmount)} -> ${formatRupiah(safeCurrent)}`,
      };
      setTransactions((prev) => [adjustTx, ...prev]);
    }
    showToast('Target tabungan diperbarui');
    setSuccessCelebration({
      isOpen: true,
      title: safeCurrent >= safeTarget ? 'Goal Tercapai! 🎉' : 'Target Diperbarui',
      message: safeCurrent >= safeTarget ? 'Selamat! Target tabungan impian Anda telah tercapai.' : 'Target tabungan berhasil diperbarui.',
      type: 'goal',
    });
  };

  const handleReleaseSavingsGoal = async (
    goal: SavingsGoal,
    payload: { walletId: string; amount: number; date: string; note: string }
  ) => {
    const amountCheck = validateSavingsNominal(payload.amount, { label: 'Nominal pelepasan' });
    if (!amountCheck.valid) {
      throw new Error(amountCheck.error || 'Nominal pelepasan tidak valid.');
    }
    const safeAmount = amountCheck.sanitized;

    if (firebaseUser) {
      await releaseSavingsGoalDoc(firebaseUser.uid, {
        goal,
        walletId: payload.walletId || wallets[0]?.id || '',
        amount: safeAmount,
        date: payload.date || todayIso,
        note: payload.note,
      });
      showToast(`Dana ${formatRupiah(safeAmount)} dilepas ke saldo bebas`);
      return;
    }

    const liveCurrent = Math.max(0, Math.round(Number(goal.currentAmount) || 0));
    if (safeAmount > liveCurrent) {
      throw new Error(
        `Nominal pelepasan melebihi alokasi goal "${goal.title}" (${formatRupiah(liveCurrent)}).`
      );
    }
    const nextSaved = Math.max(0, liveCurrent - safeAmount);
    const nextStatus: SavingsGoal['status'] = nextSaved >= goal.targetAmount ? 'completed' : 'active';
    const otherActiveCount = savingsGoals.filter(
      (g) => g.id !== goal.id && (g.status === 'active' || g.currentAmount < g.targetAmount)
    ).length;
    if (
      !subscription.isPro &&
      goal.status === 'completed' &&
      nextStatus === 'active' &&
      otherActiveCount >= FREE_PLAN_LIMITS.maxActiveSavingsGoals
    ) {
      throw new Error(
        `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} goal aktif terpenuhi. Goal selesai tidak dapat diaktifkan kembali sebelum slot tersedia.`
      );
    }

    const releaseTx: Transaction = {
      id: `tx-rel-${Date.now()}`,
      ownerId: profile.uid,
      type: 'savings_release',
      amount: safeAmount,
      adminFee: 0,
      walletId: payload.walletId || wallets[0]?.id || '',
      toWalletId: '',
      categoryId: goal.id,
      categoryName: `NabungYuk!! · ${goal.title}`.slice(0, 60),
      title: `Pelepasan Dana · ${goal.title}`.slice(0, 120),
      date: payload.date || todayIso,
      time: '',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: payload.note.trim() || 'Dana dilepas ke saldo bebas wallet',
    };
    setTransactions((prev) => [releaseTx, ...prev]);
    setSavingsGoals((prev) =>
      prev.map((g) =>
        g.id === goal.id ? { ...g, currentAmount: nextSaved, status: nextStatus } : g
      )
    );
    showToast(`Dana ${formatRupiah(safeAmount)} dilepas ke saldo bebas`);
  };

  const handleDeleteSavingsGoal = async (
    goal: SavingsGoal,
    options?: { releaseAndDetach?: boolean }
  ) => {
    const defaultWalletId = wallets[0]?.id || '';
    if (firebaseUser) {
      await deleteSavingsGoalDoc(firebaseUser.uid, goal.id, {
        releaseAndDetach: Boolean(options?.releaseAndDetach),
        defaultWalletId,
      });
      showToast(`Target "${goal.title}" dihapus`);
      return;
    }

    const liveCurrent = Math.max(0, Math.round(Number(goal.currentAmount) || 0));
    if (liveCurrent > 0 && !options?.releaseAndDetach) {
      throw new Error(
        `Goal "${goal.title}" masih menyimpan alokasi ${formatRupiah(liveCurrent)}. Lepas dana terlebih dahulu atau pilih "Lepas Saldo & Hapus".`
      );
    }
    if (liveCurrent > 0 && options?.releaseAndDetach) {
      const releaseTx: Transaction = {
        id: `tx-rel-${Date.now()}`,
        ownerId: profile.uid,
        type: 'savings_release',
        amount: liveCurrent,
        adminFee: 0,
        walletId: defaultWalletId,
        toWalletId: '',
        categoryId: goal.id,
        categoryName: `NabungYuk!! · ${goal.title}`.slice(0, 60),
        title: `Pelepasan Dana · ${goal.title}`.slice(0, 120),
        date: todayIso,
        time: '',
        personName: '',
        place: '',
        needOrWant: 'none',
        linkedLoanId: '',
        note: `Otomatis dilepas saat penghapusan goal "${goal.title}"`,
      };
      setTransactions((prev) => [releaseTx, ...prev]);
    }
    setSavingsGoals((prev) => prev.filter((g) => g.id !== goal.id));
    showToast(`Target "${goal.title}" dihapus`);
  };

  // --- RECURRING BILLS (PENGINGAT TAGIHAN) HANDLERS ---
  const handleAddBill = async (payload: BillFormPayload) => {
    const activeBillsCount = bills.filter((b) => b.isActive !== false).length;
    if (!subscription.isPro && activeBillsCount >= FREE_PLAN_LIMITS.maxActiveBills) {
      openUpgradeModal('bills_limit');
      return;
    }
    if (firebaseUser) {
      await createBillDoc(firebaseUser.uid, payload);
      showToast(`Tagihan "${payload.title}" tersimpan di Firebase Cloud`);
      return;
    }
    const newBill: RecurringBill = {
      id: `bill-${Date.now()}`,
      ownerId: profile.uid,
      ...payload,
      lastPaidPeriod: '',
      paidPeriods: [],
    };
    setBills((prev) =>
      [...prev, newBill].sort((a, b) => b.amount - a.amount || a.dueDay - b.dueDay || a.title.localeCompare(b.title, 'id'))
    );
    showToast(`Pengingat "${newBill.title}" ditambahkan`);
  };

  const handleUpdateBill = async (billId: string, payload: BillFormPayload) => {
    if (firebaseUser) {
      await updateBillDoc(firebaseUser.uid, billId, payload);
      showToast('Pengingat tagihan diperbarui di Firebase Cloud');
      return;
    }
    setBills((prev) =>
      prev
        .map((b) => (b.id === billId ? { ...b, ...payload } : b))
        .sort((a, b) => b.amount - a.amount || a.dueDay - b.dueDay || a.title.localeCompare(b.title, 'id'))
    );
    showToast('Pengingat tagihan diperbarui');
  };

  const handleDeleteBill = async (bill: RecurringBill) => {
    if (firebaseUser) {
      await deleteBillDoc(firebaseUser.uid, bill.id);
      showToast(`Tagihan "${bill.title}" dihapus`);
      return;
    }
    setBills((prev) => prev.filter((b) => b.id !== bill.id));
    showToast(`Tagihan "${bill.title}" dihapus`);
  };

  const handlePayBill = async (
    bill: RecurringBill,
    periodKey: string,
    payDate: string,
    walletId: string
  ) => {
    const wallet = wallets.find((w) => w.id === walletId) ?? wallets[0];
    if (firebaseUser) {
      await payBillDoc(firebaseUser.uid, bill, periodKey, payDate, wallet, profile.displayName);
      showToast(`Tagihan "${bill.title}" lunas & tercatat di Firebase Cloud`);
      return;
    }

    const safeAmount = Math.max(1, Math.round(bill.amount));
    const safeFee = Math.max(0, Math.round(bill.adminFee || 0));
    if (wallet && wallet.balance - (safeAmount + safeFee) < 0) {
      throw new Error(
        `Saldo wallet "${wallet.name}" tidak mencukupi (tersedia ${formatRupiah(wallet.balance)}). Saldo tidak boleh minus.`
      );
    }

    setBills((prev) =>
      prev.map((b) => {
        if (b.id !== bill.id) return b;
        const nextPeriods = Array.from(new Set([periodKey, ...(b.paidPeriods || [])])).slice(0, 24);
        return { ...b, lastPaidPeriod: periodKey, paidPeriods: nextPeriods };
      })
    );

    const isCashWallet = wallet ? getWalletCategoryGroup(wallet) === 'cash' : false;
    const methodLower = bill.paymentMethod.toLowerCase();
    const channel: Transaction['needOrWant'] = isCashWallet
      ? 'none'
      : methodLower.includes('qris')
        ? 'qris'
        : methodLower.includes('virtual') || methodLower.includes('va')
          ? 'virtual_account'
          : 'transfer_bank';

    const newTx: Transaction = {
      id: `tx-${Date.now()}`,
      ownerId: profile.uid,
      type: 'expense',
      amount: safeAmount,
      adminFee: safeFee,
      walletId: wallet?.id ?? bill.walletId,
      toWalletId: '',
      categoryId: '',
      categoryName: bill.category,
      title: bill.title,
      date: payDate,
      time: '',
      personName: profile.displayName,
      place: bill.paymentMethod,
      needOrWant: channel,
      linkedLoanId: '',
      note: bill.note
        ? `Pembayaran tagihan periode ${periodKey} · ${bill.note}`
        : `Pembayaran tagihan bulanan periode ${periodKey}`,
    };
    setTransactions((prev) => [newTx, ...prev]);

    if (wallet) {
      setWallets((prev) =>
        prev.map((w) =>
          w.id === wallet.id ? { ...w, balance: w.balance - (safeAmount + safeFee) } : w
        )
      );
    }
    showToast(`Tagihan "${bill.title}" berhasil dibayar & tercatat`);
  };

  const handleUnmarkBillPaid = async (bill: RecurringBill, periodKey: string) => {
    if (firebaseUser) {
      await unmarkBillPaidDoc(firebaseUser.uid, bill, periodKey);
      showToast(`Status lunas "${bill.title}" dibatalkan`);
      return;
    }
    setBills((prev) =>
      prev.map((b) => {
        if (b.id !== bill.id) return b;
        const nextPeriods = (b.paidPeriods || []).filter((p) => p !== periodKey);
        return { ...b, paidPeriods: nextPeriods, lastPaidPeriod: nextPeriods[0] ?? '' };
      })
    );
    showToast(`Status lunas "${bill.title}" dibatalkan`);
  };

  // Standalone public Legal pages (Privacy, Terms, Refund — accessible directly or from Login screen)
  if (publicLegalTab) {
    return (
      <PrivacyPolicyView
        standalone
        initialTab={publicLegalTab}
        backLabel="Kembali ke CENDANA"
        isDeveloper={subscription.isSuperuser}
        developerEmail={profile.email}
        onNotify={showToast}
        onBack={() => {
          setPublicLegalTab(null);
          if (
            window.location.hash === '#privacy' ||
            window.location.hash === '#terms' ||
            window.location.hash === '#refund'
          ) {
            window.history.replaceState(null, '', window.location.pathname + window.location.search);
          }
        }}
      />
    );
  }

  // Show loading splash while Firebase Auth resolves initial state
  if (!authReady) {
    return (
      <div className="min-h-[100dvh] bg-[#FAF8F3] dark:bg-[#121311] flex flex-col items-center justify-center gap-3 p-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <KasBonLogo size="lg" />
        <p className="text-sm font-semibold text-[#5E594F] dark:text-[#A39E93]">
          Menyiapkan CENDANA...
        </p>
      </div>
    );
  }

  // Show Login Page if not signed in & not in Demo Mode & not quick-pin authenticated
  if (!firebaseUser && !isDemoMode && !quickPinAuthedUid) {
    return (
      <>
        <OfflineIndicator />
        <LoginScreen
          onEmailLogin={handleEmailLogin}
          onEmailRegister={handleEmailRegister}
          onGoogleLogin={handleGoogleLogin}
          onDemoLogin={handleDemoLogin}
          onOpenPrivacy={() => setPublicLegalTab('privacy')}
          onOpenLegal={(tab) => setPublicLegalTab(tab)}
          authError={authError}
          isSigningIn={isSigningIn}
          needsFounderClaim={needsFounderClaim}
          onClaimFounderPassword={handleClaimFounderPassword}
          onPinLogin={handlePinLogin}
        />
      </>
    );
  }

  // Require email verification before Firestore read/write (enforced by firestore.rules isVerifiedOwner)
  if (firebaseUser && !isEmailVerified) {
    return (
      <div className="min-h-[100dvh] bg-[#FAF8F3] dark:bg-[#121311] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center p-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <OfflineIndicator />
        <div className="w-full max-w-md bg-white dark:bg-[#1A1C19] border border-[#EAE6DC] dark:border-[#2C2F2B] rounded-3xl p-6 sm:p-7 space-y-5 shadow-sm">
          <div className="flex items-center gap-3">
            <KasBonLogo size="sm" />
            <div>
              <p className="text-base font-extrabold leading-none">CENDANA</p>
              <p className="text-xs text-[#6B675E] dark:text-[#9A9589] mt-0.5">
                {APP_INFO.tagline}
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EAF4EE] dark:bg-[#1E3528] text-[#1F5E3B] dark:text-[#8BE0A2] text-xs font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verifikasi Email Diperlukan</span>
            </div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Verifikasi alamat email Anda
            </h1>
            <p className="text-xs sm:text-sm text-[#6B675E] dark:text-[#A39E93] leading-relaxed">
              Demi keamanan database Firebase Firestore, klik tautan verifikasi yang dikirim ke{' '}
              <span className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                {authenticatedEmail || firebaseUser.email}
              </span>{' '}
              agar seluruh transaksi dan saldo Anda tersinkronisasi real-time.
            </p>
          </div>

          {verificationNote && (
            <div className="p-3 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] text-xs font-medium text-[#4A463D] dark:text-[#D5D0C5]">
              {verificationNote}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={handleCheckEmailVerification}
              disabled={checkingVerification}
              className="w-full h-11 rounded-2xl bg-[#102A43] hover:bg-[#23402A] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              {checkingVerification ? 'Memeriksa...' : 'Saya Sudah Verifikasi Email'}
            </button>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={checkingVerification}
              className="w-full h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#242722] hover:bg-[#EAE5DA] dark:hover:bg-[#2E322C] text-[#1F1D18] dark:text-[#F3F1EB] text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
            >
              Kirim Ulang Email Verifikasi
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="w-full h-10 rounded-2xl text-xs font-semibold text-[#6B675E] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-[#F3F1EB] transition-colors cursor-pointer"
            >
              Keluar &amp; Gunakan Akun Google / Mode Demo
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isDark = effectiveDark;
  const isAiAdvisorView = activeTab === 'lainnya' && moreSubView === 'ai_advisor';
  const isMobileLayout = displayPrefs.layoutMode === 'mobile';
  const isWebLayout = displayPrefs.layoutMode === 'web';
  const contentWidthClass = isMobileLayout
    ? 'max-w-[480px] px-4'
    : isWebLayout
      ? 'max-w-[1220px] px-4 sm:px-6'
      : 'max-w-[980px] px-4 sm:px-6';
  const bottomDockWidthClass = isMobileLayout
    ? 'max-w-[456px]'
    : isWebLayout
      ? 'max-w-[540px]'
      : 'max-w-[500px]';
  const pinOverlayAvatarSrc = resolveProfileAvatarDisplay({
    avatarId: profile.avatarId,
    avatarDataUrl: profile.avatarDataUrl,
    isSuperuser: subscription.isSuperuser,
    isPro: subscription.isPro,
    userEmail: profile.email,
  }).src;

  return (
    <div
      className={`${
        isAiAdvisorView ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
      } ${
        isMobileLayout
          ? 'bg-[var(--kb-outer-bg)] dark:bg-[#0A0B09]'
          : 'bg-[var(--kb-bg)] dark:bg-[#121311]'
      } text-[#1F1D18] dark:text-[#F3F1EB] transition-colors duration-200`}
    >
      <div
        className={`${
          isAiAdvisorView ? 'h-[100dvh] overflow-hidden' : 'min-h-[100dvh]'
        } ${
          isMobileLayout
            ? 'max-w-[480px] mx-auto w-full bg-[var(--kb-bg)] dark:bg-[#121311] md:shadow-[0_0_48px_rgba(31,29,24,0.09)] md:dark:shadow-[0_0_52px_rgba(0,0,0,0.55)] md:border-x md:border-[#E5DFD2]/90 md:dark:border-[#262924]'
            : 'w-full'
        } flex flex-col transition-colors duration-200`}
      >
      <OfflineIndicator />
      {/* NATIVE-APP TOP BAR (consistent across Mobile & Web, iOS safe-area aware, solid crisp rendering) */}
      <header
        className={`sticky top-0 z-30 pt-[env(safe-area-inset-top)] pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] bg-[var(--kb-bg)] dark:bg-[#121311] border-b border-[#EFECE4] dark:border-[#262924] ${
          subscription.isFounder && !isDemoMode && privateModules?.visualFoundation
            ? privateModules.visualFoundation.headerSurfaceClasses
            : ''
        } no-print transition-colors duration-200`}
      >
        <div className={`${contentWidthClass} mx-auto h-14 flex items-center justify-between gap-1.5 sm:gap-3`}>
          {/* Brand Identity */}
          <button
            type="button"
            onClick={() => handleNavigateTab('beranda')}
            className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 shrink text-left cursor-pointer select-none"
          >
            <KasBonLogo
              size="sm"
              isFounder={subscription.isFounder}
              isConcierge={subscription.isConcierge}
              emblemUrl={privateModules?.visualFoundation?.emblemSymbolUrl}
            />
            <div className="min-w-0 flex flex-col justify-center">
              <p className="text-[15px] sm:text-base font-extrabold tracking-tight text-[#1F1D18] dark:text-[#F3F1EB] leading-none whitespace-nowrap">
                CENDANA
              </p>
              <p className="text-[10px] sm:text-[11px] text-[#7A7468] dark:text-[#9A9589] truncate mt-0.5 max-w-[110px] min-[360px]:max-w-[140px] min-[400px]:max-w-none">
                Centralisasi Dana &amp; Aset
              </p>
            </div>
          </button>

          {/* Right Controls: Plan Status Badge + Developer Notification Bell + Light/Dark Mode Toggle */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <PlanBadge
              isPro={subscription.isPro}
              isSuperuser={subscription.isSuperuser}
              isFounder={subscription.isFounder}
              isConcierge={subscription.isConcierge}
              isLifetime={subscription.isPermanent}
              isTrial={subscription.isTrial}
              size="xs"
              testId="header-plan-badge"
              onClick={() => {
                setShowQuickUserInfoModal(true);
              }}
            />

            {subscription.isSuperuser && !isDemoMode ? (
              <button
                type="button"
                onClick={() => {
                  setDevNotifDrawerOpen(true);
                  void refreshServerDevNotifications();
                }}
                aria-label={
                  totalGodModeBellBadgeCount > 0
                    ? `Notifikasi FOUNDER (${totalGodModeBellBadgeCount} perlu perhatian)`
                    : 'Notifikasi FOUNDER'
                }
                title="Notifikasi FOUNDER (Aktivitas User & Verifikasi Update Fitur)"
                className={`relative h-9 sm:h-10 w-9 sm:w-10 rounded-xl ${
                  privateModules?.visualFoundation
                    ? privateModules.visualFoundation.headerBellClasses
                    : 'bg-white dark:bg-[#1E211D] border border-[#EAE6DC] dark:border-[#31352F] hover:bg-[#F4F1EA] dark:hover:bg-[#282C26] text-[#1F1D18] dark:text-[#E2BC59]'
                } flex items-center justify-center transition-colors cursor-pointer`}
              >
                <Bell className="w-[18px] h-[18px] shrink-0" />
                {totalGodModeBellBadgeCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C94A38] text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-xs">
                    {totalGodModeBellBadgeCount > 99 ? '99+' : totalGodModeBellBadgeCount}
                  </span>
                )}
              </button>
            ) : (
              <button
                type="button"
                data-testid="user-feature-updates-bell"
                onClick={() => setUserUpdateDrawerOpen(true)}
                aria-label={
                  unreadUserFeatureUpdateCount > 0
                    ? `Notifikasi Update Fitur (${unreadUserFeatureUpdateCount} belum dibaca)`
                    : 'Notifikasi Update Fitur'
                }
                title="Notifikasi Update Fitur CENDANA"
                className="relative h-9 sm:h-10 w-9 sm:w-10 rounded-xl bg-white dark:bg-[#1E211D] border border-[#EAE6DC] dark:border-[#31352F] hover:bg-[#F4F1EA] dark:hover:bg-[#282C26] text-[#1F1D18] dark:text-[#E2BC59] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Bell className="w-[18px] h-[18px] shrink-0" />
                {unreadUserFeatureUpdateCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C94A38] text-white text-[10px] font-extrabold leading-none flex items-center justify-center shadow-xs">
                    {unreadUserFeatureUpdateCount > 99 ? '99+' : unreadUserFeatureUpdateCount}
                  </span>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                handleChangeDisplayPrefs({ themeMode: isDark ? 'light' : 'dark' })
              }
              aria-label={isDark ? 'Beralih ke tampilan terang' : 'Beralih ke tampilan gelap'}
              aria-pressed={isDark}
              title={isDark ? 'Mode Terang' : 'Mode Gelap (Nyaman di malam hari)'}
              className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-white dark:bg-[#1E211D] border border-[#EAE6DC] dark:border-[#31352F] hover:bg-[#F4F1EA] dark:hover:bg-[#282C26] text-[#1F1D18] dark:text-[#E2BC59] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              {isDark ? (
                <Sun className="w-[18px] h-[18px] shrink-0" />
              ) : (
                <Moon className="w-[18px] h-[18px] shrink-0 text-[#5E594F]" />
              )}
              <span className={`${isMobileLayout ? 'hidden' : 'hidden sm:inline'} text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB]`}>
                {isDark ? 'Terang' : 'Gelap'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN CONTENT AREA */}
      <main
        className={`flex-1 w-full ${contentWidthClass} mx-auto ${
          isAiAdvisorView
            ? 'min-h-0 flex flex-col pt-2.5 sm:pt-3 pb-[calc(5.85rem+env(safe-area-inset-bottom))] sm:pb-[calc(6rem+env(safe-area-inset-bottom))]'
            : 'pt-5 pb-[calc(7.5rem+env(safe-area-inset-bottom))]'
        }`}
      >
        {cloudLoading ? (
          <div className="space-y-4">
            <div className="h-52 rounded-3xl bg-[#EAE6DC]/60 dark:bg-[#232622] animate-pulse" />
            <div className="grid grid-cols-2 gap-4">
              <div className="h-32 rounded-3xl bg-[#EAE6DC]/50 dark:bg-[#232622] animate-pulse" />
              <div className="h-32 rounded-3xl bg-[#EAE6DC]/50 dark:bg-[#232622] animate-pulse" />
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'beranda' &&
              (walletBalancesOpen ? (
                <WalletBalancesPanel
                  wallets={wallets}
                  transactions={transactions}
                  savingsGoals={savingsGoals}
                  totalBalance={netWorth.totalWalletBalance}
                  selectedYear={selectedYear}
                  selectedMonth={selectedMonth}
                  masked={masked}
                  isPro={subscription.isPro}
                  onOpenUpgrade={openUpgradeModal}
                  onToggleMasked={() => setMasked((p) => !p)}
                  onViewWalletMutasi={(walletId) => {
                    setWalletBalancesOpen(false);
                    setTxWalletPreset(walletId);
                    setTxTypePreset('all');
                    setActiveTab('transaksi');
                    window.scrollTo({ top: 0, behavior: 'instant' });
                  }}
                  onOpenAddWallet={handleOpenAddWalletModal}
                  onOpenEditWallet={(wallet) => setEditingWallet(wallet)}
                  onUpdateWallet={handleUpdateWallet}
                  onDeleteWallet={handleDeleteWallet}
                  onReorderWallets={handleReorderWallets}
                  onTransferWalletSubmit={handleTransferWallet}
                  onOpenTransferWallet={() => setTransferWalletOpen(true)}
                  onOpenAddTransactionForWallet={handleOpenAddTxForWallet}
                  onOpenTransactionPreset={handleOpenTransactionPreset}
                  onOpenManageWallets={() => handleNavigateTab('lainnya', 'wallets')}
                  onBackToBeranda={() => handleNavigateTab('beranda')}
                />
                ) : (
                 <>
                   {false && (
                     <div
                       data-testid="demo-scenario-switcher"
                       className="mb-4 rounded-3xl bg-[#FAF3DF] dark:bg-[#2F2715] border border-[#E6D39A] dark:border-[#55441D] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs"
                     >
                       <div className="flex items-center gap-2.5">
                         <Sparkles className="w-4 h-4 text-[#C8AD7F] shrink-0" />
                         <div>
                           <p className="text-xs font-extrabold text-[#7C5E10] dark:text-[#E8C563]">
                             Skenario Data Demo CENDANA
                           </p>
                           <p className="text-[11px] text-[#8C6D1F] dark:text-[#D5BC6E]">
                             Pilih skenario kasus penggunaan untuk menjelajahi fitur aplikasi
                           </p>
                         </div>
                       </div>
                       <div className="flex items-center gap-1.5 flex-wrap">
                         {[
                           { key: 'lengkap', label: 'Skenario Lengkap' },
                           { key: 'transaksi', label: 'Transaksi Harian' },
                           { key: 'tabungan', label: 'Tabungan Target' },
                           { key: 'tagihan', label: 'Tagihan Rutin' },
                         ].map((sc) => {
                           const active = activeDemoScenario === sc.key;
                           return (
                             <button
                               key={sc.key}
                               type="button"
                               onClick={() => handleSwitchDemoScenario(sc.key as DemoScenarioKey)}
                               className={`h-8 px-3 rounded-xl text-xs font-extrabold transition-all cursor-pointer ${
                                 active
                                   ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] shadow-2xs'
                                   : 'bg-white/90 dark:bg-[#1C1E1B] text-[#5C584E] dark:text-[#C5C0B5] hover:bg-white dark:hover:bg-[#252824] border border-[#E5DEC9] dark:border-[#363A34]'
                               }`}
                             >
                               {sc.label}
                             </button>
                           );
                         })}
                       </div>
                     </div>
                   )}
                   <OverviewTab
                     ownerUid={profile.uid}
                     displayName={profile.displayName}
                     todayIso={todayIso}
                     selectedYear={selectedYear}
                     selectedMonth={selectedMonth}
                     periodScope={overviewScope}
                     netWorth={netWorth}
                     periodReport={overviewReport}
                     transactions={transactions}
                     wallets={wallets}
                     categories={categories}
                     bills={bills}
                     savingsGoals={savingsGoals}
                     budgetProgress={budgetProgress}
                     masked={masked}
                     isPro={subscription.isPro}
                     isSuperuser={subscription.isSuperuser}
                     isFounder={subscription.isFounder}
                     isConcierge={subscription.isConcierge}
                     isLifetime={subscription.isPermanent}
                     onToggleMasked={() => setMasked((p) => !p)}
                     onChangeScope={setOverviewScope}
                     onSelectYearMonth={handleSelectYearMonth}
                     onChangeMonth={handleChangeMonth}
                     onNavigateTab={handleNavigateTab}
                     onOpenWalletBalances={() => {
                       setWalletBalancesOpen(true);
                       window.scrollTo({ top: 0, behavior: 'instant' });
                     }}
                     onOpenUpgrade={(feature) => openUpgradeModal(feature ?? 'general')}
                   />
                 </>
               ))}

            {activeTab === 'transaksi' && (
              <TransactionsTab
                transactions={transactions}
                wallets={wallets}
                savingsGoals={savingsGoals}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                masked={masked}
                isDeveloper={subscription.isSuperuser}
                initialWalletFilter={txWalletPreset}
                initialTypeFilter={txTypePreset}
                onBackToBeranda={() => handleNavigateTab('beranda')}
                onChangeMonth={handleChangeMonth}
                onAddTransaction={() => {
                  setEditingTx(null);
                  setTxInitialDirect(false);
                  setTxInitialGoalId(null);
                  setTxInitialWalletId(null);
                  setTxWalletLocked(false);
                  setTxModalPreset(null);
                  setTxModalOpen(true);
                }}
                onAddDirectTransfer={() => {
                  setEditingTx(null);
                  setTxInitialDirect(true);
                  setTxInitialGoalId(null);
                  setTxInitialWalletId(null);
                  setTxWalletLocked(false);
                  setTxModalPreset(null);
                  setTxModalOpen(true);
                }}
                onSelectTransaction={(tx) => {
                  setDetailTx(tx);
                }}
                onDeleteTransaction={subscription.isSuperuser ? handleDeleteTx : undefined}
                onClearAllTransactions={
                  subscription.isSuperuser ? handleClearAllTransactions : undefined
                }
              />
            )}

            {activeTab === 'anggaran' && (
              <BudgetsTab
                categories={categories}
                transactions={transactions}
                savingsGoals={savingsGoals}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                masked={masked}
                isPro={subscription.isPro}
                onBackToBeranda={() => handleNavigateTab('beranda')}
                onOpenUpgrade={openUpgradeModal}
                onChangeMonth={handleChangeMonth}
                onAddCategory={handleAddCategory}
                onUpdateCategory={handleUpdateCategory}
                onDeleteCategory={handleDeleteCategory}
                onReorderCategories={handleReorderCategories}
              />
            )}

            {activeTab === 'laporan' && (
              <ReportsTab
                transactions={transactions}
                wallets={wallets}
                categories={categories}
                savingsGoals={savingsGoals}
                netWorth={netWorth}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                masked={masked}
                isPro={subscription.isPro}
                isSuperuser={subscription.isSuperuser}
                isDemoMode={!firebaseUser}
                onOpenUpgrade={openUpgradeModal}
                onToggleMasked={() => setMasked((p) => !p)}
                onChangeMonth={handleChangeMonth}
                onNavigateTab={handleNavigateTab}
                onSelectTransaction={(tx) => {
                  setDetailTx(tx);
                }}
              />
            )}

            {activeTab === 'nabung' && (
              <SavingsGoalsTab
                goals={savingsGoals}
                transactions={transactions}
                wallets={wallets}
                netWorth={netWorth}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                todayIso={todayIso}
                masked={masked}
                isPro={subscription.isPro}
                onBackToBeranda={() => handleNavigateTab('beranda')}
                onChangeMonth={handleChangeMonth}
                onOpenUpgrade={openUpgradeModal}
                onAddGoal={handleAddSavingsGoal}
                onUpdateGoal={handleUpdateSavingsGoal}
                onReleaseGoal={handleReleaseSavingsGoal}
                onDeleteGoal={handleDeleteSavingsGoal}
                onContributeGoal={(goal) => {
                  setEditingTx(null);
                  setTxInitialDirect(false);
                  setTxInitialGoalId(goal.id);
                  setTxInitialWalletId(null);
                  setTxWalletLocked(false);
                  setTxModalPreset(null);
                  setTxModalOpen(true);
                }}
                onEditTransaction={(tx) => {
                  setEditingTx(tx);
                  setTxInitialDirect(false);
                  setTxInitialGoalId(null);
                  setTxInitialWalletId(null);
                  setTxWalletLocked(false);
                  setTxModalPreset(null);
                  setTxModalOpen(true);
                }}
                onDeleteTransaction={handleDeleteTx}
              />
            )}

            {activeTab === 'lainnya' && (
              <MoreTab
                subView={moreSubView}
                onChangeSubView={(v) => {
                  if (v === 'ai_advisor' && !subscription.isPro) {
                    openUpgradeModal('ai_advisor');
                    return;
                  }
                  if (!canAccessConsoleSubView(v)) {
                    showToast('Akses terbatas khusus akun developer terverifikasi.');
                    return;
                  }
                  setMoreSubView(v);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                wallets={wallets}
                categories={categories}
                transactions={transactions}
                bills={bills}
                savingsGoals={savingsGoals}
                invoices={invoices}
                serverOrders={serverOrders}
                subscription={subscription}
                pricingConfig={pricingConfig}
                todayIso={todayIso}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                profile={profile}
                isDemoMode={!firebaseUser}
                masked={masked}
                onChangeMonth={handleChangeMonth}
                onNavigateTab={handleNavigateTab}
                onOpenUpgrade={openUpgradeModal}
                onNotify={showToast}
                onOpenAddWallet={handleOpenAddWalletModal}
                onOpenEditWallet={(wallet) => setEditingWallet(wallet)}
                onUpdateWallet={handleUpdateWallet}
                onReorderWallets={handleReorderWallets}
                onTransferWalletSubmit={handleTransferWallet}
                onToggleMasked={() => setMasked((p) => !p)}
                onOpenTransferWallet={() => setTransferWalletOpen(true)}
                onOpenAddTransactionForWallet={handleOpenAddTxForWallet}
                onOpenTransactionPreset={handleOpenTransactionPreset}
                onViewWalletMutasi={(walletId) => {
                  setTxWalletPreset(walletId);
                  setTxTypePreset('all');
                  setActiveTab('transaksi');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                onViewTransferHistory={() => {
                  setTxWalletPreset('all');
                  setTxTypePreset('wallet_transfer');
                  setActiveTab('transaksi');
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                onDeleteWallet={handleDeleteWallet}
                onAddBill={handleAddBill}
                onUpdateBill={handleUpdateBill}
                onDeleteBill={handleDeleteBill}
                onPayBill={handlePayBill}
                onUnmarkBillPaid={handleUnmarkBillPaid}
                onUpdateDisplayName={handleUpdateDisplayName}
                hasPasswordProvider={hasPasswordProvider}
                onSaveAccountCredentials={handleSaveAccountCredentials}
                onUpdateAvatar={handleUpdateAvatar}
                onGoogleLogin={handleGoogleLogin}
                onLogout={handleLogout}
                onDeleteAccount={handleDeleteAccount}
                onSubmitTx={async (p) => {
                  if (p.type === 'transfer' && p.toWalletId && p.toWalletId !== p.walletId) {
                    await handleTransferWallet({
                      fromWalletId: p.walletId,
                      toWalletId: p.toWalletId,
                      amount: p.amount,
                      adminFee: p.adminFee || 0,
                      date: p.date,
                      note: p.note || p.title || 'Transfer via AI Advisor',
                    });
                    return;
                  }
                  await handleSubmitTx({
                    type: p.type === 'transfer' ? 'expense' : p.type,
                    amount: p.amount,
                    adminFee: p.adminFee || 0,
                    walletId: p.walletId,
                    categoryId: p.categoryId,
                    categoryName: p.categoryName,
                    title: p.title,
                    date: p.date,
                    time: p.time || '12:00',
                    personName: p.personName || '',
                    place: p.place || '',
                    needOrWant: p.needOrWant,
                    note: p.note || '',
                  }, null);
                }}
                onDeleteInvoice={subscription.isSuperuser ? handleDeleteBillingInvoice : undefined}
                onBackToWallet={() => {
                  setActiveTab('beranda');
                  setWalletBalancesOpen(true);
                  window.scrollTo({ top: 0, behavior: 'instant' });
                }}
                autoStartVoice={autoStartAiVoice}
                onAutoStartVoiceConsumed={() => setAutoStartAiVoice(false)}
                pendingPublishCount={subscription.isSuperuser ? pendingFeatureUpdatesCount : 0}
                onOpenDevNotifications={
                  subscription.isSuperuser
                    ? () => {
                        setDevNotifDrawerOpen(true);
                        void refreshServerDevNotifications();
                        void refreshPublishedReleaseManifest();
                      }
                    : undefined
                }
                displayPrefs={displayPrefs}
                effectiveDark={isDark}
                onChangeDisplayPrefs={handleChangeDisplayPrefs}
                onLockAppNow={handleLockAppNow}
                onPinStatusChanged={() => setPinRevision((n) => n + 1)}
                consoleResetTick={consoleResetTick}
                onSelectConsoleWorkspaceSection={(sec) => {
                  setConsoleWorkspaceSection(sec);
                  if (sec) {
                    setConsoleNavFocus('workspaces');
                  }
                }}
              />
            )}
          </>
        )}
      </main>

      {/* UNIFIED 5-SLOT SCULPTED BOTTOM NAVIGATION DOCK: Beranda | Wallet | + Catat | Soraya | Akun (or Imperial Console 5-Slot Dock) */}
      <SculptedBottomNav
        widthClass={bottomDockWidthClass}
        headerCardTheme={displayPrefs.headerCardTheme}
        isSuperuser={subscription.isSuperuser}
        isFounder={subscription.isFounder}
        isConcierge={subscription.isConcierge}
        isLifetime={subscription.isPermanent}
        isPro={subscription.isPro}
        isHomeActive={activeTab === 'beranda' && !walletBalancesOpen}
        isWalletActive={
          (activeTab === 'beranda' && walletBalancesOpen) ||
          (activeTab === 'lainnya' && moreSubView === 'wallets')
        }
        isSorayaActive={activeTab === 'lainnya' && moreSubView === 'ai_advisor'}
        isAccountActive={
          activeTab === 'lainnya' && moreSubView !== 'wallets' && moreSubView !== 'ai_advisor'
        }
        onSelectHome={() => handleNavigateTab('beranda')}
        onSelectWallet={() => {
          setActiveTab('beranda');
          setWalletBalancesOpen(true);
          window.scrollTo({ top: 0, behavior: 'instant' });
        }}
        onOpenAddTransaction={() => {
          setEditingTx(null);
          setTxInitialDirect(false);
          setTxInitialGoalId(null);
          setTxInitialWalletId(null);
          setTxWalletLocked(false);
          setTxModalPreset(null);
          setTxModalOpen(true);
        }}
        onSelectSoraya={() => handleNavigateTab('lainnya', 'ai_advisor')}
        onSelectAccount={() => handleNavigateTab('lainnya', 'menu')}
        isConsoleMode={Boolean(
          subscription.isFounder &&
            !isDemoMode &&
            activeTab === 'lainnya' &&
            isDevOnlySubView(moreSubView)
        )}
        activeConsoleTab={
          devNotifDrawerOpen
            ? 'notifications'
            : moreSubView === 'hosting_export'
              ? 'vault'
              : moreSubView === 'pro_tracker' ||
                  moreSubView === 'promo_pricing' ||
                  (moreSubView === 'superuser' && consoleWorkspaceSection !== null)
                ? 'workspaces'
                : consoleNavFocus
        }
        consoleNotificationCount={totalGodModeBellBadgeCount}
        onSelectConsoleCommand={() => {
          setDevNotifDrawerOpen(false);
          setConsoleWorkspaceSection(null);
          setConsoleNavFocus('command');
          setConsoleResetTick((n) => n + 1);
          setActiveTab('lainnya');
          setMoreSubView('superuser');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectConsoleWorkspaces={() => {
          setDevNotifDrawerOpen(false);
          setConsoleWorkspaceSection(null);
          setConsoleNavFocus('workspaces');
          setConsoleResetTick((n) => n + 1);
          setActiveTab('lainnya');
          setMoreSubView('superuser');
          window.setTimeout(() => {
            const gridEl = document.querySelector('[data-testid="developer-console-card-grid"]');
            if (gridEl) {
              gridEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
          }, 60);
        }}
        onSelectConsoleNotifications={() => {
          setDevNotifDrawerOpen(true);
          void refreshServerDevNotifications();
          void refreshPublishedReleaseManifest();
        }}
        onSelectConsoleVault={() => {
          setDevNotifDrawerOpen(false);
          handleNavigateTab('lainnya', 'hosting_export');
        }}
        onSelectBackToLiving={() => {
          setDevNotifDrawerOpen(false);
          handleNavigateTab('beranda');
        }}
      />

      {/* TOAST NOTIFICATION */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-[calc(88px+max(0.5rem,env(safe-area-inset-bottom)))] sm:bottom-24 left-1/2 -translate-x-1/2 z-50 px-5 py-3 rounded-2xl bg-[#26231D] dark:bg-[#102A43] text-white text-xs font-semibold shadow-xl whitespace-nowrap mobile-safe-dock max-w-[calc(100vw-1.5rem)] truncate"
        >
          {toast}
        </div>
      )}

      {/* MODALS */}
      <SuccessCelebrationModal
        isOpen={successCelebration.isOpen}
        title={successCelebration.title}
        message={successCelebration.message}
        type={successCelebration.type}
        onClose={() => setSuccessCelebration((prev) => ({ ...prev, isOpen: false }))}
      />

      <TransactionModal
        open={txModalOpen}
        editingTx={editingTx}
        initialDirectTransfer={txInitialDirect}
        initialGoalId={txInitialGoalId}
        initialWalletId={txInitialWalletId}
        initialPreset={txModalPreset}
        walletLocked={txWalletLocked}
        recentlyCreatedWalletId={txNewlyCreatedWalletId}
        wallets={wallets}
        categories={categories}
        savingsGoals={savingsGoals}
        defaultPersonName={profile.displayName}
        onClose={() => {
          setTxModalOpen(false);
          setTxInitialDirect(false);
          setTxInitialGoalId(null);
          setTxInitialWalletId(null);
          setTxWalletLocked(false);
          setTxModalPreset(null);
          setTxNewlyCreatedWalletId(null);
          setEditingTx(null);
        }}
        onSubmit={handleSubmitTx}
        onDelete={handleDeleteTx}
        onDuplicate={async (payload) => {
          await handleSubmitTx(payload, null);
        }}
        onCreateCategory={handleAddCategory}
        onRequestCreateWallet={handleOpenAddWalletModal}
        isPro={subscription.isPro}
        onOpenUpgrade={openUpgradeModal}
      />

      <TransactionDetailModal
        tx={detailTx}
        wallets={wallets}
        masked={masked}
        onClose={() => setDetailTx(null)}
        onEdit={(tx) => {
          setDetailTx(null);
          setEditingTx(tx);
          setTxInitialDirect(false);
          setTxInitialGoalId(null);
          setTxInitialWalletId(null);
          setTxWalletLocked(false);
          setTxModalPreset(null);
          setTxModalOpen(true);
        }}
        onDelete={handleDeleteTx}
      />

      <AddWalletModal
        open={addWalletOpen}
        onClose={() => setAddWalletOpen(false)}
        onAddWallet={handleAddWallet}
      />

      <EditWalletModal
        open={Boolean(editingWallet)}
        wallet={editingWallet}
        transactions={transactions}
        savingsGoals={savingsGoals}
        onClose={() => setEditingWallet(null)}
        onSaveWallet={handleUpdateWallet}
      />

      <TransferWalletModal
        open={transferWalletOpen}
        wallets={wallets}
        onClose={() => setTransferWalletOpen(false)}
        onTransfer={handleTransferWallet}
      />

      <UpgradeModal
        open={paywallOpen}
        triggerFeature={paywallFeature}
        isPro={subscription.isPro}
        isSuperuser={subscription.isSuperuser}
        isDemoMode={!firebaseUser}
        userEmail={authenticatedEmail || profile.email}
        pricingConfig={pricingConfig}
        onClose={() => setPaywallOpen(false)}
        onOpenPromoEditor={
          subscription.isSuperuser
            ? () => {
                setPaywallOpen(false);
                handleNavigateTab('lainnya', 'promo_pricing');
              }
            : undefined
        }
        onRequireLogin={handleGoogleLogin}
        onRecordPendingInvoice={async (order) => {
          if (!firebaseUser) return;
          await createPendingInvoiceDoc(firebaseUser.uid, {
            orderId: order.orderId,
            planCycle: order.planCycle,
            amount: order.amount,
            gateway: order.gateway,
            paymentMethod: order.paymentMethod,
            status: 'pending',
            paidAt: '',
            expiresAt: order.expiresAt,
            checkoutUrl: order.checkoutUrl,
            note: `Checkout ${order.gateway.toUpperCase()} (${order.paymentMethod.toUpperCase()})`,
          });
          if (!subscription.isSuperuser) {
            const methodLabel =
              order.paymentMethod === 'ewallet'
                ? 'E-Wallet Lynk.id'
                : order.paymentMethod === 'va'
                  ? 'VA Lynk.id'
                  : 'QRIS Lynk.id';
            void createDeveloperNotificationDoc(
              buildSubscriptionCheckoutNotificationDraft({
                uid: firebaseUser.uid,
                email: authenticatedEmail || profile.email,
                displayName: profile.displayName,
                planCycle: order.planCycle,
                amount: order.amount,
                orderId: order.orderId,
                paymentMethod: methodLabel,
              })
            );
          }
        }}
        onActivatedPro={(entitlement) => {
          setServerEntitlement(entitlement);
          setProfile((prev) => ({
            ...prev,
            plan: entitlement.plan,
            planStatus: entitlement.planStatus,
            planCycle: entitlement.planCycle,
            expiresAt: entitlement.expiresAt,
            grantedBy: 'payment_gateway',
          }));
          void fetchServerEntitlement()
            .then((fresh) => {
              if (fresh) {
                setServerEntitlement(fresh);
                setServerOrders(fresh.orders || []);
              }
            })
            .catch(() => {});
          showToast('Selamat! Paket CENDANA Pro Anda sudah aktif.');
        }}
      />

      {subscription.isSuperuser && !isDemoMode ? (
        privateModules?.DeveloperNotificationsDrawer ? (
          <privateModules.DeveloperNotificationsDrawer
            open={devNotifDrawerOpen}
            notifications={developerNotifications}
            featureUpdates={mergedGodModeFeatureUpdates}
            refreshing={devNotifRefreshing}
            onClose={() => setDevNotifDrawerOpen(false)}
            onRefresh={() => {
              void refreshServerDevNotifications();
            }}
            onMarkRead={handleMarkDevNotificationRead}
            onMarkAllRead={handleMarkAllDevNotificationsRead}
            onDelete={handleDeleteDevNotification}
            onNavigateView={(subView: MoreSubView) => {
              handleNavigateTab('lainnya', subView);
            }}
            onVerifyFeatureUpdate={handleVerifyFeatureUpdate}
            onUnverifyFeatureUpdate={handleUnverifyFeatureUpdate}
            onCreateFeatureUpdate={handleCreateFeatureUpdate}
            onUpdateFeatureUpdate={handleUpdateFeatureUpdate}
            onDeleteFeatureUpdate={handleDeleteFeatureUpdate}
          />
        ) : null
      ) : (
        <UserUpdateNotificationsDrawer
          open={userUpdateDrawerOpen}
          updates={verifiedUserFeatureUpdates}
          seenIds={seenFeatureUpdateIds}
          onClose={() => setUserUpdateDrawerOpen(false)}
          onMarkRead={handleMarkFeatureUpdateRead}
          onMarkAllRead={handleMarkAllFeatureUpdatesRead}
        />
      )}

      {profile.isBlacklisted && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#1B1D1A] rounded-3xl p-6 max-w-md w-full text-center shadow-2xl border border-red-200 dark:border-red-900">
            <div className="w-16 h-16 rounded-full bg-red-100 dark:bg-red-950/60 text-red-600 dark:text-red-400 mx-auto flex items-center justify-center mb-4 text-2xl font-bold">
              🚫
            </div>
            <h2 className="text-xl font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] mb-2">
              Akun Telah Dibanned / Blacklisted
            </h2>
            <p className="text-sm text-[#6B665B] dark:text-[#A39E93] mb-6">
              Akses akun Anda telah dibatasi oleh Administrator CENDANA karena pelanggaran ketentuan layanan.
            </p>
            <button
              type="button"
              onClick={() => void signOut(auth)}
              className="w-full h-12 rounded-2xl bg-[#9A3A31] hover:bg-[#7F2E27] text-white font-bold text-sm cursor-pointer shadow-md"
            >
              Keluar (Logout)
            </button>
          </div>
        </div>
      )}

      {showQuickUserInfoModal && (
        <QuickUserInfoModal
          profile={profile}
          subscription={subscription}
          activeAvatarSrc={pinOverlayAvatarSrc}
          activeAvatarLabel={profile.displayName}
          isDemoMode={isDemoMode}
          isQuickPin={Boolean(quickPinAuthedUid)}
          onLogout={handleLogout}
          onGoogleLogin={handleGoogleLogin}
          onNavigateToAccount={() => handleNavigateTab('lainnya', 'account_security')}
          onNavigateToImperialLiving={() => handleNavigateTab('beranda')}
          onNavigateToSuperuser={() => handleNavigateTab('lainnya', 'superuser')}
          onClose={() => setShowQuickUserInfoModal(false)}
        />
      )}

      {pinLocked && (
        <PinLockOverlay
          uid={profile.uid}
          displayName={profile.displayName}
          email={profile.email}
          avatarSrc={pinOverlayAvatarSrc}
          onUnlock={() => {
            markPinSessionUnlocked(profile.uid);
            setPinLocked(false);
          }}
          onForgotPinLogout={handleForgotPinLogout}
        />
      )}
      </div>
    </div>
  );
}
