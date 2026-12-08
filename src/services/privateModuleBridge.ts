import React from 'react';
import * as LucideIcons from 'lucide-react';
import { auth } from '../services/firebase';
import * as kasbonStore from '../services/kasbonStore';
import * as billingApi from '../services/billingApi';
import * as hostingExportApi from '../services/hostingExportApi';
import * as apiBase from '../services/apiBase';
import * as subscription from '../utils/subscription';
import * as finance from '../utils/finance';
import * as richText from '../utils/richText';
import * as changelogConfig from '../utils/changelogConfig';
import * as featureStatus from '../utils/featureStatus';
import * as featureUpdates from '../utils/featureUpdates';
import * as devNotifications from '../utils/devNotifications';
import * as developerGuideData from '../utils/developerGuideData';
import * as promoVideoRenderer from '../utils/promoVideoRenderer';
import * as zipBuilder from '../utils/zipBuilder';
import { APP_INFO } from '../config/appInfo';
import { UserGuideView } from '../components/UserGuideView';
import type { NavigationThemePalette } from '../utils/displayPreferences';
import type {
  DeveloperNotification,
  FeatureUpdateItem,
  MoreSubView,
  ProPricingPromoConfig,
} from '../types/kasbon';

export interface CustomFeatureUpdateFormInput {
  version: string;
  title: string;
  summary: string;
  highlights: string[];
  releaseDate: string;
  status: 'pending' | 'verified';
}

export interface FounderVisualFoundationPublicSpec {
  suiteName: string;
  designPhilosophy: string;
  tagline: string;
  baseSurface: string;
  signatureGold: string;
  membershipFont: string;
  uiFont: string;
  emblemTitle: string;
  emblemSymbolUrl: string;
  emblemFullUrl: string;
  emblemAvatarUrl: string;
  conciergeEmblemTitle?: string;
  conciergeEmblemSymbolUrl?: string;
  conciergeEmblemFullUrl?: string;
  conciergeEmblemAvatarUrl?: string;
  activeCasteId?: string;
  activeCasteName?: string;
  activeMaterialName?: string;
  metallicText?: string;
  ivory?: string;
  ivoryMuted?: string;
  modalSurface?: string;
  borderSoft?: string;
  borderHairline?: string;
  chartTrack?: string;
  chartInflowColor?: string;
  chartOutflowColor?: string;
  heroCardClasses: string;
  headerSurfaceClasses: string;
  headerBellClasses: string;
  badgeClasses: string;
  badgeText: string;
  profileCardClasses: string;
  quickModalClasses: string;
  navActiveIndicatorClasses: string;
  navFabRingClasses: string;
  navGoldStops: Array<{ offset: string; color: string }>;
  navPalette: NavigationThemePalette;
  setActiveCaste?: (casteId: string) => void;
  injectStyles: () => void;
  cleanupStyles: () => void;
}

export interface FounderPrivateModuleExports {
  SuperuserConsoleTab: React.FC<{
    currentEmail: string;
    currentUid?: string;
    isDeveloperVerified?: boolean;
    pricingConfig?: ProPricingPromoConfig;
    onBack: () => void;
    onOpenImperialLiving?: () => void;
    onOpenSubView?: (subView: MoreSubView) => void;
    consoleResetTick?: number;
    onSelectWorkspaceSection?: (sectionId: string | null) => void;
    onNotify: (msg: string) => void;
  }>;
  ProSubscribersTrackerTab: React.FC<{
    todayIso: string;
    pricingConfig?: ProPricingPromoConfig;
    onBack: () => void;
    onNotify: (msg: string) => void;
  }>;
  HostingExportTab: React.FC<{
    onBack: () => void;
    onNotify: (msg: string) => void;
  }>;
  PromoPricingTab: React.FC<{
    currentEmail: string;
    pricingConfig?: ProPricingPromoConfig;
    onBack: () => void;
    onNotify: (msg: string) => void;
  }>;
  DeveloperNotificationsDrawer: React.FC<{
    open: boolean;
    notifications: DeveloperNotification[];
    featureUpdates: FeatureUpdateItem[];
    refreshing: boolean;
    onClose: () => void;
    onRefresh: () => void;
    onMarkRead: (item: DeveloperNotification) => void;
    onMarkAllRead: () => void;
    onDelete: (item: DeveloperNotification) => void;
    onNavigateView: (subView: MoreSubView) => void;
    onVerifyFeatureUpdate: (item: FeatureUpdateItem) => Promise<void>;
    onUnverifyFeatureUpdate: (item: FeatureUpdateItem) => Promise<void>;
    onCreateFeatureUpdate: (input: CustomFeatureUpdateFormInput) => Promise<void>;
    onUpdateFeatureUpdate: (
      item: FeatureUpdateItem,
      updated: CustomFeatureUpdateFormInput
    ) => Promise<void>;
    onDeleteFeatureUpdate: (item: FeatureUpdateItem) => Promise<void>;
  }>;
  ImperialSixThemeSelector?: React.FC<{
    compact?: boolean;
    onSelectCaste?: (casteName: string, materialName: string) => void;
  }>;
  ImperialLivingSuiteSection?: React.FC<{
    activeWalletsCount: number;
    onNavigateTab: (tab: import('../types/kasbon').TabId, moreSub?: MoreSubView) => void;
    onOpenWallet: () => void;
    onOpenAvatarPicker: () => void;
    onOpenImperialConsole: () => void;
  }>;
  visualFoundation?: FounderVisualFoundationPublicSpec;
}

declare global {
  interface Window {
    __CENDANA_PRIVATE_HOST_DEPS__?: Record<string, unknown>;
    __CENDANA_PRIVATE_MODULES__?: FounderPrivateModuleExports;
  }
}

export function ensurePrivateHostDependenciesRegistered(): void {
  if (typeof window === 'undefined') return;
  if (window.__CENDANA_PRIVATE_HOST_DEPS__) return;
  window.__CENDANA_PRIVATE_HOST_DEPS__ = {
    React,
    LucideIcons,
    auth,
    kasbonStore,
    billingApi,
    hostingExportApi,
    apiBase,
    subscription,
    finance,
    richText,
    changelogConfig,
    featureStatus,
    featureUpdates,
    devNotifications,
    developerGuideData,
    promoVideoRenderer,
    zipBuilder,
    APP_INFO,
    UserGuideView,
  };
}

let cachedPrivateModules: FounderPrivateModuleExports | null = null;
let inFlightPromise: Promise<FounderPrivateModuleExports | null> | null = null;
const privateModuleListeners = new Set<() => void>();

function notifyPrivateModuleListeners(): void {
  for (const listener of privateModuleListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function getFounderVisualFoundation(): FounderVisualFoundationPublicSpec | null {
  if (cachedPrivateModules?.visualFoundation) {
    return cachedPrivateModules.visualFoundation;
  }
  if (typeof window !== 'undefined' && window.__CENDANA_PRIVATE_MODULES__?.visualFoundation) {
    return window.__CENDANA_PRIVATE_MODULES__.visualFoundation;
  }
  return null;
}

export function clearFounderPrivateModulesCache(): void {
  const activeVf = getFounderVisualFoundation();
  if (activeVf?.cleanupStyles) {
    activeVf.cleanupStyles();
  }
  cachedPrivateModules = null;
  inFlightPromise = null;
  if (typeof window !== 'undefined') {
    delete window.__CENDANA_PRIVATE_MODULES__;
  }
  notifyPrivateModuleListeners();
}

export async function loadFounderPrivateModules(): Promise<FounderPrivateModuleExports | null> {
  if (typeof window === 'undefined') return null;
  if (cachedPrivateModules) return cachedPrivateModules;
  if (window.__CENDANA_PRIVATE_MODULES__) {
    cachedPrivateModules = window.__CENDANA_PRIVATE_MODULES__;
    cachedPrivateModules.visualFoundation?.injectStyles?.();
    return cachedPrivateModules;
  }
  if (inFlightPromise) return inFlightPromise;

  ensurePrivateHostDependenciesRegistered();

  inFlightPromise = (async () => {
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) return null;
      const idToken = await currentUser.getIdToken();
      if (!idToken) return null;

      const endpoint = await apiBase.resolveRuntimeApiUrl('/api/private/founder-bundle.js');
      const res = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'application/javascript',
        },
        cache: 'no-store',
      });

      if (!res.ok) {
        return null;
      }

      const jsText = await res.text();
      if (!jsText || !jsText.trim()) {
        return null;
      }

      const blob = new Blob([jsText], { type: 'text/javascript' });
      const blobUrl = URL.createObjectURL(blob);

      await new Promise<void>((resolve, reject) => {
        const script = document.createElement('script');
        script.src = blobUrl;
        script.async = true;
        script.onload = () => {
          URL.revokeObjectURL(blobUrl);
          script.remove();
          resolve();
        };
        script.onerror = (err) => {
          URL.revokeObjectURL(blobUrl);
          script.remove();
          reject(err);
        };
        document.head.appendChild(script);
      });

      const resolved = window.__CENDANA_PRIVATE_MODULES__ || null;
      if (resolved) {
        cachedPrivateModules = resolved;
        resolved.visualFoundation?.injectStyles?.();
        notifyPrivateModuleListeners();
      }
      return resolved;
    } catch {
      return null;
    } finally {
      inFlightPromise = null;
    }
  })();

  return inFlightPromise;
}

export function useFounderPrivateModules(enabled: boolean): {
  modules: FounderPrivateModuleExports | null;
  loading: boolean;
} {
  const [modules, setModules] = React.useState<FounderPrivateModuleExports | null>(
    () => cachedPrivateModules || (typeof window !== 'undefined' ? window.__CENDANA_PRIVATE_MODULES__ || null : null)
  );
  const [loading, setLoading] = React.useState<boolean>(false);

  React.useEffect(() => {
    const syncState = () => {
      setModules(
        enabled
          ? cachedPrivateModules || (typeof window !== 'undefined' ? window.__CENDANA_PRIVATE_MODULES__ || null : null)
          : null
      );
    };
    privateModuleListeners.add(syncState);
    return () => {
      privateModuleListeners.delete(syncState);
    };
  }, [enabled]);

  React.useEffect(() => {
    if (!enabled) {
      setModules(null);
      setLoading(false);
      return;
    }
    if (cachedPrivateModules) {
      cachedPrivateModules.visualFoundation?.injectStyles?.();
      setModules(cachedPrivateModules);
      setLoading(false);
      return;
    }
    let mounted = true;
    setLoading(true);
    void loadFounderPrivateModules().then((loaded) => {
      if (!mounted) return;
      setModules(loaded);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, [enabled]);

  return { modules, loading };
}

export function useFounderVisualFoundation(
  enabled: boolean
): FounderVisualFoundationPublicSpec | null {
  const [vf, setVf] = React.useState<FounderVisualFoundationPublicSpec | null>(() => {
    if (!enabled) return null;
    const current = getFounderVisualFoundation();
    return current ? { ...current } : null;
  });

  React.useEffect(() => {
    const sync = () => {
      if (!enabled) {
        setVf(null);
        return;
      }
      const current = getFounderVisualFoundation();
      setVf(current ? { ...current } : null);
    };
    sync();
    privateModuleListeners.add(sync);
    if (typeof window !== 'undefined') {
      window.addEventListener('cendana:founder-caste-change', sync);
    }
    return () => {
      privateModuleListeners.delete(sync);
      if (typeof window !== 'undefined') {
        window.removeEventListener('cendana:founder-caste-change', sync);
      }
    };
  }, [enabled]);

  return enabled ? vf : null;
}
