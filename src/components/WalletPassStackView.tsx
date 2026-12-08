import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from 'framer-motion';
import {
  AlertTriangle,
  ArrowDown,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUp,
  ArrowUpRight,
  Banknote,
  BellRing,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  GripVertical,
  Hand,
  Landmark,
  Layers,
  Pencil,
  PiggyBank,
  Plus,
  ReceiptText,
  Smartphone,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import type { PaywallFeatureKey, Transaction, Wallet } from '../types/kasbon';
import {
  formatRupiah,
  formatShortDateID,
  formatWalletLabel,
  getWalletCategoryGroup,
  getWalletGroupLabel,
  type WalletCategoryGroup,
  type WalletLedgerStats,
} from '../utils/finance';
import { loadActiveRoleTheme } from '../utils/displayPreferences';
import { useFounderVisualFoundation } from '../services/privateModuleBridge';
import {
  getCardTiersForBank,
  resolveWalletCardDesign,
  type BankCardTierOption,
} from '../utils/walletCardDesigns';
import {
  LOW_BALANCE_PRESET_AMOUNTS,
  resolveWalletLowBalanceStatus,
  type WalletLowBalanceThresholdMap,
} from '../utils/walletLowBalanceAlerts';
import { BankLogoBadge } from './BankLogoBadge';
import {
  AuthenticBankPriorityBadge,
  CardNetworkMark,
  CardPatternOverlay,
  EmvChipAndContactless,
} from './AuthenticBankCardArtwork';

interface WalletPassStackViewProps {
  wallets: Wallet[];
  transactions: Transaction[];
  statsByWalletId: Map<string, WalletLedgerStats>;
  masked: boolean;
  totalBalance: number;
  isWalletLimitReached: boolean;
  reordering: boolean;
  openingDrafts: Record<string, string>;
  openingErrors: Record<string, string>;
  savingOpeningId: string | null;
  savedNoticeId: string | null;
  confirmDeleteId: string | null;
  deletingId: string | null;
  formatDotsNumeric: (val: number) => string;
  parseNumericDigits: (raw: string) => number;
  onChangeOpeningDraft: (walletId: string, value: string) => void;
  onFocusOpeningDraft: (walletId: string, currentOpening: number) => void;
  onSaveOpeningBalance: (wallet: Wallet) => Promise<void>;
  onCancelOpeningEdit: (walletId: string) => void;
  onQuickSwitchTier?: (wallet: Wallet, nextTierId: string) => Promise<void>;
  onViewWalletMutasi: (walletId: string) => void;
  onOpenAddTransactionForWallet?: (walletId: string) => void;
  onOpenEditWallet?: (wallet: Wallet) => void;
  onMoveCard?: (walletId: string, direction: 'up' | 'down') => Promise<void>;
  onReorderCardToTarget?: (sourceWalletId: string, targetWalletId: string) => Promise<void>;
  onRequestDelete: (walletId: string | null) => void;
  onConfirmDelete: (wallet: Wallet) => Promise<void>;
  onOpenAddWallet: () => void;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
  canReorderWallet: (wallet: Wallet) => { canUp: boolean; canDown: boolean; canReorder: boolean };
  lowBalanceThresholds: WalletLowBalanceThresholdMap;
  onChangeLowBalanceThreshold: (walletId: string, nextThreshold: number) => void;
}

type PopupTabKey = 'detail' | 'history';
type HistoryFilterKey = 'all' | 'outflow' | 'inflow';
type CategoryFilterKey = 'all' | WalletCategoryGroup;

interface ActiveHoldDrag {
  walletId: string;
  groupKey: WalletCategoryGroup;
  pointerId: number;
  startX: number;
  startY: number;
  deltaX: number;
  deltaY: number;
  initialIndex: number;
  targetIndex: number;
  groupSize: number;
  stepPx: number;
}

interface PendingPressState {
  walletId: string;
  groupKey: WalletCategoryGroup;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  initialIndex: number;
  groupSize: number;
  stepPx: number;
  element: HTMLDivElement | null;
}

const CARD_SPRING = {
  type: 'spring' as const,
  stiffness: 380,
  damping: 30,
  mass: 0.82,
};

const DRAG_TRACK_SPRING = {
  type: 'spring' as const,
  stiffness: 680,
  damping: 42,
  mass: 0.35,
};

const POPUP_CARD_VARIANTS = {
  enter: (direction: number) => ({
    x: direction > 0 ? 110 : -110,
    opacity: 0,
    scale: 0.94,
    rotate: direction > 0 ? 2.5 : -2.5,
  }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    rotate: 0,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? -110 : 110,
    opacity: 0,
    scale: 0.94,
    rotate: direction > 0 ? -2.5 : 2.5,
  }),
};

const CATEGORY_META: Record<
  WalletCategoryGroup,
  { indexLabel: string; title: string; shortTitle: string; emptyHint: string }
> = {
  cash: {
    indexLabel: '1.',
    title: 'Dana Tunai',
    shortTitle: 'Dana Tunai',
    emptyHint: 'Belum ada akun Dana Tunai di dompetmu.',
  },
  bank: {
    indexLabel: '2.',
    title: 'Rekening Bank',
    shortTitle: 'Rekening Bank',
    emptyHint: 'Belum ada Rekening Bank yang tersimpan.',
  },
  ewallet: {
    indexLabel: '3.',
    title: 'E-Wallet',
    shortTitle: 'E-Wallet',
    emptyHint: 'Belum ada akun E-Wallet yang tersimpan.',
  },
};

function CategoryIcon({
  group,
  className = 'w-3.5 h-3.5',
}: {
  group: CategoryFilterKey;
  className?: string;
}) {
  if (group === 'cash') return <Banknote className={className} />;
  if (group === 'bank') return <Landmark className={className} />;
  if (group === 'ewallet') return <Smartphone className={className} />;
  return <Layers className={className} />;
}

/**
 * Resolves how a transaction affects a specific wallet (signed delta & flow direction).
 */
function resolveWalletTxEffect(
  tx: Transaction,
  walletId: string
): {
  direction: 'in' | 'out' | 'transfer_in' | 'transfer_out' | 'savings_virtual';
  signedAmount: number;
} {
  const amt = Math.abs(Number(tx.amount) || 0);
  const fee = Math.max(0, Number(tx.adminFee) || 0);

  if (
    tx.type === 'savings_allocate' ||
    tx.type === 'savings_release' ||
    tx.type === 'savings_adjust'
  ) {
    return { direction: 'savings_virtual', signedAmount: fee > 0 ? -fee : 0 };
  }

  if (tx.type === 'transfer') {
    if (tx.toWalletId === walletId && tx.walletId !== walletId) {
      return { direction: 'transfer_in', signedAmount: amt };
    }
    return { direction: 'transfer_out', signedAmount: -(amt + fee) };
  }

  if (tx.type === 'income') {
    return { direction: 'in', signedAmount: amt };
  }

  return { direction: 'out', signedAmount: -(amt + fee) };
}

/**
 * Pass2Wallet leather card holder view powered by framer-motion:
 * - Categorized into Dana Tunai, Rekening Bank, and E-Wallet (with interactive category tabs + grouped sections)
 * - Press-and-hold & drag cards smoothly to reorder within their category (real-time slot shifting)
 * - Quick tap opens card details & filtered Riwayat Transaksi pop-up modal
 */
export const WalletPassStackView: React.FC<WalletPassStackViewProps> = ({
  wallets,
  transactions,
  statsByWalletId,
  masked,
  totalBalance,
  isWalletLimitReached,
  reordering,
  openingDrafts,
  openingErrors,
  savingOpeningId,
  savedNoticeId,
  confirmDeleteId,
  deletingId,
  formatDotsNumeric,
  parseNumericDigits,
  onChangeOpeningDraft,
  onFocusOpeningDraft,
  onSaveOpeningBalance,
  onCancelOpeningEdit,
  onQuickSwitchTier,
  onViewWalletMutasi,
  onOpenAddTransactionForWallet,
  onOpenEditWallet,
  onMoveCard,
  onReorderCardToTarget,
  onRequestDelete,
  onConfirmDelete,
  onOpenAddWallet,
  onOpenUpgrade,
  canReorderWallet,
  lowBalanceThresholds,
  onChangeLowBalanceThreshold,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const vf = useFounderVisualFoundation(Boolean(loadActiveRoleTheme().isSuperuser));

  // Category filter in Mode Dompet: Semua | Dana Tunai | Rekening Bank | E-Wallet
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilterKey>('all');
  const [thresholdDraftById, setThresholdDraftById] = useState<Record<string, string>>({});

  // Detail modal opens ONLY when user taps/clicks a card
  const [openDetailId, setOpenDetailId] = useState<string | null>(null);
  const [popupTab, setPopupTab] = useState<PopupTabKey>('detail');
  const [historyFilter, setHistoryFilter] = useState<HistoryFilterKey>('all');
  const [hoveredCardId, setHoveredCardId] = useState<string | null>(null);
  const [holdingWalletId, setHoldingWalletId] = useState<string | null>(null);
  const [activeDrag, setActiveDrag] = useState<ActiveHoldDrag | null>(null);
  const [slideDirection, setSlideDirection] = useState<number>(1);
  const [savingTierId, setSavingTierId] = useState<string | null>(null);
  const [gestureToast, setGestureToast] = useState<string | null>(null);

  // Refs for smooth 60fps press-and-hold pointer drag tracking
  const suppressClickUntilRef = useRef<number>(0);
  const holdTimerRef = useRef<number | null>(null);
  const pendingPressRef = useRef<PendingPressState | null>(null);
  const activeDragRef = useRef<ActiveHoldDrag | null>(null);

  // Categorize wallets into 1. Dana Tunai, 2. Rekening Bank, 3. E-Wallet
  const categorizedGroups = useMemo(() => {
    const groups: Record<WalletCategoryGroup, Wallet[]> = {
      cash: [],
      bank: [],
      ewallet: [],
    };
    for (const w of wallets) {
      groups[getWalletCategoryGroup(w)].push(w);
    }
    return (['cash', 'bank', 'ewallet'] as WalletCategoryGroup[]).map((key) => ({
      key,
      ...CATEGORY_META[key],
      items: groups[key],
      subtotal: groups[key].reduce((sum, w) => sum + (Number(w.balance) || 0), 0),
    }));
  }, [wallets]);

  const groupItemsMap = useMemo(() => {
    const map = new Map<WalletCategoryGroup, Wallet[]>();
    for (const g of categorizedGroups) {
      map.set(g.key, g.items);
    }
    return map;
  }, [categorizedGroups]);

  // Visible category sections inside the leather holder
  const visibleGroups = useMemo(() => {
    if (selectedCategory === 'all') {
      return categorizedGroups.filter((g) => g.items.length > 0);
    }
    return categorizedGroups.filter((g) => g.key === selectedCategory);
  }, [categorizedGroups, selectedCategory]);

  // Flattened list of currently visible wallets (for pop-up prev/next navigation)
  const navWallets = useMemo(
    () => visibleGroups.flatMap((g) => g.items),
    [visibleGroups]
  );

  // Footer total & title dynamically reflect the active category filter
  const footerSummary = useMemo(() => {
    if (selectedCategory === 'all') {
      return {
        label: 'CENDANA WALLET',
        balance: totalBalance,
        count: wallets.length,
      };
    }
    const found = categorizedGroups.find((g) => g.key === selectedCategory);
    return {
      label: (found?.title ?? 'CENDANA WALLET').toUpperCase(),
      balance: found?.subtotal ?? 0,
      count: found?.items.length ?? 0,
    };
  }, [selectedCategory, categorizedGroups, totalBalance, wallets.length]);

  const walletNameById = useMemo(
    () => new Map<string, string>(wallets.map((w) => [w.id, formatWalletLabel(w.name)])),
    [wallets]
  );

  // Keep latest callbacks accessible from window pointer listeners
  const reorderCallbacksRef = useRef({
    onReorderCardToTarget,
    onMoveCard,
    groupItemsMap,
    reordering,
  });
  reorderCallbacksRef.current = {
    onReorderCardToTarget,
    onMoveCard,
    groupItemsMap,
    reordering,
  };

  // Close pop-up if its wallet was deleted
  useEffect(() => {
    if (openDetailId && !wallets.some((w) => w.id === openDetailId)) {
      setOpenDetailId(null);
    }
  }, [wallets, openDetailId]);

  // Clear transient gesture hint
  useEffect(() => {
    if (!gestureToast) return;
    const t = window.setTimeout(() => setGestureToast(null), 2400);
    return () => window.clearTimeout(t);
  }, [gestureToast]);

  const clearHoldTimer = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  }, []);

  const activateHoldDrag = useCallback(
    (initialDeltaX = 0, initialDeltaY = 0) => {
      const pending = pendingPressRef.current;
      if (!pending || activeDragRef.current) return;
      clearHoldTimer();

      const rawSteps =
        pending.groupSize > 1 ? Math.round(initialDeltaY / pending.stepPx) : 0;
      const targetIndex =
        pending.groupSize > 1
          ? Math.max(0, Math.min(pending.groupSize - 1, pending.initialIndex + rawSteps))
          : pending.initialIndex;

      const nextDrag: ActiveHoldDrag = {
        walletId: pending.walletId,
        groupKey: pending.groupKey,
        pointerId: pending.pointerId,
        startX: pending.startX,
        startY: pending.startY,
        deltaX: initialDeltaX,
        deltaY: initialDeltaY,
        initialIndex: pending.initialIndex,
        targetIndex,
        groupSize: pending.groupSize,
        stepPx: pending.stepPx,
      };

      activeDragRef.current = nextDrag;
      setActiveDrag(nextDrag);
      setHoveredCardId(null);
      setHoldingWalletId(null);
      suppressClickUntilRef.current = Date.now() + 600;

      if (pending.element) {
        try {
          pending.element.setPointerCapture(pending.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable in synthetic environments
        }
      }

      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        try {
          navigator.vibrate(12);
        } catch {
          // Ignore vibration restrictions
        }
      }
    },
    [clearHoldTimer]
  );

  // Global window pointer listeners for silky hold-and-drag card reordering
  useEffect(() => {
    const handleWindowPointerMove = (e: PointerEvent) => {
      const drag = activeDragRef.current;
      if (drag && e.pointerId === drag.pointerId) {
        if (e.cancelable) {
          e.preventDefault();
        }
        const deltaX = e.clientX - drag.startX;
        const deltaY = e.clientY - drag.startY;
        const rawSteps = drag.groupSize > 1 ? Math.round(deltaY / drag.stepPx) : 0;
        const targetIndex =
          drag.groupSize > 1
            ? Math.max(0, Math.min(drag.groupSize - 1, drag.initialIndex + rawSteps))
            : drag.initialIndex;

        const updated: ActiveHoldDrag = {
          ...drag,
          deltaX,
          deltaY,
          targetIndex,
        };
        activeDragRef.current = updated;
        setActiveDrag(updated);
        return;
      }

      const pending = pendingPressRef.current;
      if (!pending || e.pointerId !== pending.pointerId) return;

      const dx = e.clientX - pending.startX;
      const dy = e.clientY - pending.startY;
      const dist = Math.hypot(dx, dy);

      if (pending.pointerType === 'mouse') {
        // Mouse: dragging >= 7px while button held immediately lifts card into drag mode
        if (dist >= 7) {
          activateHoldDrag(dx, dy);
        }
      } else {
        // Touch: moving >= 12px BEFORE hold activates means user wants to scroll page
        if (dist >= 12) {
          clearHoldTimer();
          pendingPressRef.current = null;
          setHoldingWalletId(null);
        }
      }
    };

    const finishPointerInteraction = (e: PointerEvent, cancelled: boolean) => {
      const drag = activeDragRef.current;
      const pending = pendingPressRef.current;

      if (drag && e.pointerId === drag.pointerId) {
        clearHoldTimer();
        if (pending?.element) {
          try {
            if (pending.element.hasPointerCapture(drag.pointerId)) {
              pending.element.releasePointerCapture(drag.pointerId);
            }
          } catch {
            // Ignore release errors
          }
        }

        suppressClickUntilRef.current = Date.now() + 280;

        if (!cancelled) {
          const {
            onReorderCardToTarget: reorderToTarget,
            onMoveCard: moveCard,
            groupItemsMap: groupsMap,
            reordering: isReordering,
          } = reorderCallbacksRef.current;
          const groupWallets = groupsMap.get(drag.groupKey) ?? [];
          const draggedWallet = groupWallets.find((w) => w.id === drag.walletId);

          if (
            !isReordering &&
            drag.groupSize > 1 &&
            drag.targetIndex !== drag.initialIndex
          ) {
            const targetWallet = groupWallets[drag.targetIndex];
            if (targetWallet && targetWallet.id !== drag.walletId) {
              if (reorderToTarget) {
                void reorderToTarget(drag.walletId, targetWallet.id);
              } else if (moveCard) {
                const dir = drag.targetIndex < drag.initialIndex ? 'up' : 'down';
                void moveCard(drag.walletId, dir);
              }
              if (draggedWallet) {
                setGestureToast(
                  `Urutan ${formatWalletLabel(draggedWallet.name)} dipindah ke posisi #${drag.targetIndex + 1}`
                );
              }
            }
          } else if (
            drag.groupSize <= 1 &&
            (Math.abs(drag.deltaY) > 22 || Math.abs(drag.deltaX) > 22)
          ) {
            setGestureToast(
              `Tambah kartu lain di ${getWalletGroupLabel(drag.groupKey)} untuk menggeser urutan`
            );
          }
        }

        activeDragRef.current = null;
        pendingPressRef.current = null;
        setActiveDrag(null);
        setHoldingWalletId(null);
        return;
      }

      if (pending && e.pointerId === pending.pointerId) {
        clearHoldTimer();
        pendingPressRef.current = null;
        setHoldingWalletId(null);
      }
    };

    const handlePointerUp = (e: PointerEvent) => finishPointerInteraction(e, false);
    const handlePointerCancel = (e: PointerEvent) => finishPointerInteraction(e, true);

    window.addEventListener('pointermove', handleWindowPointerMove, { passive: false });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);

    return () => {
      clearHoldTimer();
      window.removeEventListener('pointermove', handleWindowPointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [activateHoldDrag, clearHoldTimer]);

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    wallet: Wallet,
    groupKey: WalletCategoryGroup,
    indexInGroup: number,
    groupSize: number,
    stepPx: number,
    immediateDrag = false
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    clearHoldTimer();

    pendingPressRef.current = {
      walletId: wallet.id,
      groupKey,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      initialIndex: indexInGroup,
      groupSize,
      stepPx,
      element: e.currentTarget,
    };

    if (immediateDrag) {
      activateHoldDrag(0, 0);
      return;
    }

    setHoldingWalletId(wallet.id);
    const holdDelay = e.pointerType === 'touch' ? 220 : 180;
    holdTimerRef.current = window.setTimeout(() => {
      activateHoldDrag(0, 0);
    }, holdDelay);
  };

  const activeIndex = useMemo(
    () => (openDetailId ? navWallets.findIndex((w) => w.id === openDetailId) : -1),
    [navWallets, openDetailId]
  );

  const activeWallet = useMemo(() => {
    if (!openDetailId) return null;
    if (activeIndex >= 0) return navWallets[activeIndex];
    return wallets.find((w) => w.id === openDetailId) ?? null;
  }, [openDetailId, activeIndex, navWallets, wallets]);

  const activeDesign: BankCardTierOption | null = activeWallet
    ? resolveWalletCardDesign(activeWallet)
    : null;
  const activeTiers = useMemo(
    () =>
      activeWallet
        ? getCardTiersForBank(activeWallet.bankType, activeWallet.name)
        : [],
    [activeWallet]
  );

  // Automatically filter transactions strictly for the currently opened wallet card
  const activeWalletTransactions = useMemo(() => {
    if (!activeWallet) return [];
    const targetId = activeWallet.id;
    return transactions
      .filter((tx) => tx.walletId === targetId || tx.toWalletId === targetId)
      .sort((a, b) => {
        const keyA = `${a.date || ''} ${a.time || '00:00'}`;
        const keyB = `${b.date || ''} ${b.time || '00:00'}`;
        return keyB.localeCompare(keyA);
      });
  }, [activeWallet, transactions]);

  const filteredWalletTransactions = useMemo(() => {
    if (!activeWallet) return [];
    if (historyFilter === 'all') return activeWalletTransactions;
    return activeWalletTransactions.filter((tx) => {
      const effect = resolveWalletTxEffect(tx, activeWallet.id);
      if (historyFilter === 'outflow') return effect.signedAmount < 0;
      return effect.signedAmount > 0;
    });
  }, [activeWallet, activeWalletTransactions, historyFilter]);

  const closeDetailPopup = useCallback(() => {
    setOpenDetailId(null);
    setPopupTab('detail');
    setHistoryFilter('all');
    onRequestDelete(null);
  }, [onRequestDelete]);

  const handleSelectPrev = useCallback(() => {
    if (navWallets.length <= 1 || activeIndex < 0) return;
    setSlideDirection(-1);
    const prevIdx = activeIndex <= 0 ? navWallets.length - 1 : activeIndex - 1;
    setOpenDetailId(navWallets[prevIdx].id);
    onRequestDelete(null);
  }, [navWallets, activeIndex, onRequestDelete]);

  const handleSelectNext = useCallback(() => {
    if (navWallets.length <= 1 || activeIndex < 0) return;
    setSlideDirection(1);
    const nextIdx = activeIndex >= navWallets.length - 1 ? 0 : activeIndex + 1;
    setOpenDetailId(navWallets[nextIdx].id);
    onRequestDelete(null);
  }, [navWallets, activeIndex, onRequestDelete]);

  // Keyboard navigation & Escape close when pop-up is open
  useEffect(() => {
    if (!openDetailId) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (e.key === 'Escape') {
        closeDetailPopup();
      } else if (!isTyping && e.key === 'ArrowLeft') {
        handleSelectPrev();
      } else if (!isTyping && e.key === 'ArrowRight') {
        handleSelectNext();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [openDetailId, closeDetailPopup, handleSelectPrev, handleSelectNext]);

  const handleOpenCardPopup = (walletId: string) => {
    if (Date.now() < suppressClickUntilRef.current || activeDragRef.current) return;
    setSlideDirection(1);
    setPopupTab('detail');
    setHistoryFilter('all');
    setOpenDetailId(walletId);
    onRequestDelete(null);
  };

  const handlePopupCardSwipeEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (navWallets.length <= 1) return;
    if (info.offset.x < -55 || info.velocity.x < -360) {
      handleSelectNext();
    } else if (info.offset.x > 55 || info.velocity.x > 360) {
      handleSelectPrev();
    }
  };

  const handleTriggerAddWallet = () => {
    if (isWalletLimitReached) {
      onOpenUpgrade?.('multi_wallet');
      return;
    }
    onOpenAddWallet();
  };

  const handleTierQuickPick = async (wallet: Wallet, tierId: string) => {
    if (!onQuickSwitchTier || savingTierId) return;
    if (resolveWalletCardDesign(wallet).id === tierId) return;
    setSavingTierId(tierId);
    try {
      await onQuickSwitchTier(wallet, tierId);
    } finally {
      setSavingTierId(null);
    }
  };

  const cardHeightPx = 122;

  return (
    <div data-testid="wallet-pass2wallet-view" className="space-y-3">
      {/* Centered Pass2Wallet Category Tabs + Leather Card Holder */}
      <div className="w-full max-w-[440px] mx-auto space-y-2.5">
        {/* Category Filter Bar: Semua | Dana Tunai | Rekening Bank | E-Wallet */}
        <div
          role="tablist"
          aria-label="Filter kategori dompet"
          data-testid="pass-category-filter"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-[#EFECE4] dark:bg-[#1E201D] border border-[#E2DDD2] dark:border-[#2E312C]"
        >
          {(
            [
              { key: 'all' as const, label: 'Semua', count: wallets.length },
              ...categorizedGroups.map((g) => ({
                key: g.key,
                label: g.shortTitle,
                count: g.items.length,
              })),
            ] as Array<{ key: CategoryFilterKey; label: string; count: number }>
          ).map((tab) => {
            const isActive = selectedCategory === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                data-testid={`pass-category-tab-${tab.key}`}
                aria-selected={isActive}
                onClick={() => setSelectedCategory(tab.key)}
                className={`h-8 px-2 rounded-xl text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] shadow-xs'
                    : 'text-[#544F45] dark:text-[#B5B0A4] hover:bg-black/5 dark:hover:bg-white/5 hover:text-[#1F1D18] dark:hover:text-white'
                }`}
              >
                <CategoryIcon group={tab.key} className="w-3 h-3 shrink-0" />
                <span className="truncate">{tab.label}</span>
                <span
                  className={`text-[10px] font-num tabular-nums ${
                    isActive ? 'opacity-90' : 'opacity-65'
                  }`}
                >
                  ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Pass2Wallet Leather Card Holder */}
        <div
          className={`relative rounded-[28px] bg-[#E8E3D9] dark:bg-[#191B18] border border-[#DDD6C8] dark:border-[#2C2F2B] pt-3.5 px-3 pb-0 overflow-hidden ${
            vf
              ? 'founder-wallet-holder'
              : 'shadow-[0_14px_34px_rgba(31,26,18,0.12)] dark:shadow-[0_16px_38px_rgba(0,0,0,0.45)]'
          }`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/5 to-transparent dark:from-black/30"
          />

          {/* Categorized Stacked Wallet Cards inside Leather Holder */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={`pass-cat-view-${selectedCategory}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative space-y-3"
              onMouseLeave={() => setHoveredCardId(null)}
            >
              {visibleGroups.map((group, groupIdx) => {
                const isLastGroup = groupIdx === visibleGroups.length - 1;
                const stepPx = group.items.length > 5 ? 56 : 64;
                const groupStackHeight =
                  group.items.length > 0
                    ? (group.items.length - 1) * stepPx + cardHeightPx
                    : 0;
                const hoveredIdxInGroup = hoveredCardId
                  ? group.items.findIndex((item) => item.id === hoveredCardId)
                  : -1;
                const isDraggingThisGroup = activeDrag?.groupKey === group.key;

                return (
                  <div
                    key={group.key}
                    data-testid={`pass-category-section-${group.key}`}
                    className={`relative ${!isLastGroup ? 'pb-1' : ''}`}
                    style={{ zIndex: isDraggingThisGroup ? 60 : groupIdx + 1 }}
                  >
                    {/* Category Subheader (1. Dana Tunai / 2. Rekening Bank / 3. E-Wallet) */}
                    <div className="relative z-10 flex items-center justify-between gap-2 px-1.5 pb-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="w-5 h-5 rounded-md bg-white/80 dark:bg-[#252823] border border-[#D8D1C2] dark:border-[#343832] text-[#102A43] dark:text-[#E2BC59] flex items-center justify-center shrink-0">
                          <CategoryIcon group={group.key} className="w-3 h-3" />
                        </span>
                        <span className="text-[11px] font-extrabold text-[#3B372E] dark:text-[#DEDAD0] truncate">
                          {selectedCategory === 'all' ? `${group.indexLabel} ` : ''}
                          {group.title}
                        </span>
                        <span className="text-[10px] font-semibold text-[#7A7468] dark:text-[#969185] shrink-0">
                          · {group.items.length}
                        </span>
                      </div>
                      <span className="text-[11px] font-extrabold font-num tabular-nums text-[#102A43] dark:text-[#E2BC59] shrink-0">
                        {formatRupiah(group.subtotal, masked)}
                      </span>
                    </div>

                    {group.items.length === 0 ? (
                      <div className="rounded-[18px] border border-dashed border-[#C7BFAE] dark:border-[#383C36] bg-white/55 dark:bg-[#222520]/80 px-4 pt-5 pb-16 text-center space-y-2">
                        <p className="text-xs font-bold text-[#4A453B] dark:text-[#C8C3B8]">
                          {group.emptyHint}
                        </p>
                        <button
                          type="button"
                          onClick={handleTriggerAddWallet}
                          className="h-8 px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-xs"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Tambah {group.title}</span>
                        </button>
                      </div>
                    ) : (
                      <div
                        className="relative w-full"
                        style={{ height: `${groupStackHeight}px` }}
                        role="list"
                        aria-label={`Daftar kartu ${group.title}`}
                      >
                        <AnimatePresence initial={false}>
                          {group.items.map((w, idx) => {
                            const design = resolveWalletCardDesign(w);
                            const isDarkText = design.textTone === 'dark';
                            const lowBalance = resolveWalletLowBalanceStatus(w, lowBalanceThresholds);
                            const isDraggingThis = activeDrag?.walletId === w.id;
                            const isHoldingThis = holdingWalletId === w.id;
                            const isPopupOpenForThis = openDetailId === w.id;
                            const canReorderInGroup = group.items.length > 1;
                            const topPx = idx * stepPx;

                            // Real-time sibling shift when dragging another card in the SAME category
                            let siblingDragShiftY = 0;
                            if (
                              activeDrag &&
                              activeDrag.groupKey === group.key &&
                              !isDraggingThis
                            ) {
                              if (
                                activeDrag.initialIndex < activeDrag.targetIndex &&
                                idx > activeDrag.initialIndex &&
                                idx <= activeDrag.targetIndex
                              ) {
                                siblingDragShiftY = -stepPx;
                              } else if (
                                activeDrag.initialIndex > activeDrag.targetIndex &&
                                idx >= activeDrag.targetIndex &&
                                idx < activeDrag.initialIndex
                              ) {
                                siblingDragShiftY = stepPx;
                              }
                            }

                            const cascadeHoverOffsetY =
                              !prefersReducedMotion &&
                              hoveredIdxInGroup >= 0 &&
                              !activeDrag &&
                              idx > hoveredIdxInGroup
                                ? 12
                                : 0;

                            const clampedDragX = isDraggingThis
                              ? Math.max(-46, Math.min(46, activeDrag.deltaX * 0.28))
                              : 0;
                            const trackedDragY = isDraggingThis
                              ? group.items.length > 1
                                ? activeDrag.deltaY
                                : Math.max(-44, Math.min(44, activeDrag.deltaY * 0.32))
                              : 0;
                            const dragTilt = isDraggingThis
                              ? Math.max(-2.6, Math.min(2.6, activeDrag.deltaX * 0.025))
                              : 0;

                            const targetY = isDraggingThis
                              ? trackedDragY
                              : siblingDragShiftY !== 0
                                ? siblingDragShiftY
                                : isPopupOpenForThis
                                  ? -8
                                  : cascadeHoverOffsetY;

                            return (
                              <motion.div
                                key={w.id}
                                layout={!prefersReducedMotion && !activeDrag}
                                role="button"
                                tabIndex={0}
                                data-bank-card-artwork="true"
                                data-testid={`pass-stack-card-${w.id}`}
                                data-category={group.key}
                                data-dragging={isDraggingThis ? 'true' : 'false'}
                                aria-label={`Buka detail kartu ${formatWalletLabel(w.name)}, saldo ${formatRupiah(w.balance, masked)}. Klik tahan dan geser untuk ubah urutan.`}
                                initial={
                                  prefersReducedMotion
                                    ? false
                                    : { opacity: 0, y: 18, scale: 0.96 }
                                }
                                animate={{
                                  opacity: 1,
                                  x: clampedDragX,
                                  y: targetY,
                                  scale: isDraggingThis
                                    ? 1.04
                                    : isHoldingThis
                                      ? 0.988
                                      : isPopupOpenForThis
                                        ? 1.014
                                        : 1,
                                  rotate: dragTilt,
                                }}
                                exit={
                                  prefersReducedMotion
                                    ? { opacity: 0 }
                                    : { opacity: 0, scale: 0.92, y: -18 }
                                }
                                transition={isDraggingThis ? DRAG_TRACK_SPRING : CARD_SPRING}
                                whileHover={
                                  prefersReducedMotion || activeDrag !== null
                                    ? undefined
                                    : {
                                        y: -10,
                                        scale: 1.012,
                                        transition: {
                                          type: 'spring',
                                          stiffness: 440,
                                          damping: 28,
                                        },
                                      }
                                }
                                onPointerDown={(e) =>
                                  handleCardPointerDown(
                                    e,
                                    w,
                                    group.key,
                                    idx,
                                    group.items.length,
                                    stepPx,
                                    false
                                  )
                                }
                                onMouseEnter={() => {
                                  if (!activeDrag) setHoveredCardId(w.id);
                                }}
                                onClick={() => handleOpenCardPopup(w.id)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleOpenCardPopup(w.id);
                                  } else if (
                                    e.key === 'ArrowUp' &&
                                    e.altKey &&
                                    onMoveCard &&
                                    idx > 0
                                  ) {
                                    e.preventDefault();
                                    void onMoveCard(w.id, 'up');
                                  } else if (
                                    e.key === 'ArrowDown' &&
                                    e.altKey &&
                                    onMoveCard &&
                                    idx < group.items.length - 1
                                  ) {
                                    e.preventDefault();
                                    void onMoveCard(w.id, 'down');
                                  }
                                }}
                                style={{
                                  position: 'absolute',
                                  top: `${topPx}px`,
                                  left: 0,
                                  right: 0,
                                  zIndex: isDraggingThis ? 65 : idx + 1,
                                  background: design.bgGradient,
                                  borderColor:
                                    isDraggingThis || isPopupOpenForThis
                                      ? isDarkText
                                        ? '#1D1506'
                                        : '#F6E2A2'
                                      : lowBalance.isLow
                                        ? '#F59E0B'
                                        : design.borderColor,
                                  touchAction: isDraggingThis ? 'none' : 'pan-y',
                                }}
                                className={`w-full h-[122px] rounded-t-[18px] rounded-b-[14px] border px-3.5 pt-2.5 pb-3 text-left overflow-hidden select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8C567] ${
                                  isDraggingThis
                                    ? 'cursor-grabbing ring-2 ring-[#E8C567] shadow-[0_24px_48px_rgba(0,0,0,0.46)]'
                                    : isPopupOpenForThis
                                      ? 'cursor-grab ring-2 ring-[#E8C567]/95 shadow-[0_-8px_22px_rgba(0,0,0,0.34)]'
                                      : lowBalance.isLow
                                        ? 'cursor-grab ring-2 ring-[#F59E0B]/95 shadow-[0_-4px_18px_rgba(245,158,11,0.34)]'
                                        : 'cursor-grab shadow-[0_-4px_14px_rgba(0,0,0,0.22)]'
                                }`}
                              >
                                <CardPatternOverlay
                                  pattern={design.pattern}
                                  accentColor={design.accentColor}
                                  textTone={design.textTone}
                                  bankKey={design.bankKey}
                                  tierId={design.id}
                                  compact
                                />

                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-white/35"
                                />

                                {/* Live drag badge when lifted */}
                                {isDraggingThis && (
                                  <div
                                    data-testid="pass-drag-active-badge"
                                    className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 z-20 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide whitespace-nowrap shadow-sm ${
                                      isDarkText
                                        ? 'bg-[#1B1406]/85 text-[#FCE8B2]'
                                        : 'bg-black/65 text-[#FFE59B]'
                                    }`}
                                  >
                                    {group.items.length > 1
                                      ? activeDrag.targetIndex !== activeDrag.initialIndex
                                        ? `Lepas untuk pindah ke posisi #${activeDrag.targetIndex + 1}`
                                        : 'Geser atas/bawah untuk ubah urutan'
                                      : 'Kartu tunggal di kategori ini'}
                                  </div>
                                )}

                                {/* Top visible strip */}
                                <div className="relative z-10 flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2 min-w-0 pt-0.5">
                                    {canReorderInGroup && (
                                      <span
                                        data-testid={`pass-card-grip-${w.id}`}
                                        onPointerDown={(e) => {
                                          e.stopPropagation();
                                          handleCardPointerDown(
                                            e as unknown as React.PointerEvent<HTMLDivElement>,
                                            w,
                                            group.key,
                                            idx,
                                            group.items.length,
                                            stepPx,
                                            true
                                          );
                                        }}
                                        title="Tahan & geser untuk ubah urutan kartu"
                                        className={`w-5 h-7 -ml-1 rounded-md flex items-center justify-center shrink-0 cursor-grab active:cursor-grabbing ${
                                          isDarkText
                                            ? 'text-[#1B1406]/55 hover:text-[#1B1406] hover:bg-[#1B1406]/10'
                                            : 'text-white/60 hover:text-white hover:bg-white/15'
                                        }`}
                                      >
                                        <GripVertical className="w-3.5 h-3.5" />
                                      </span>
                                    )}
                                    <BankLogoBadge
                                      bankType={w.bankType}
                                      walletName={w.name}
                                      size="xs"
                                      className="w-8 h-8 rounded-[9px] ring-1 ring-white/50 shadow-xs shrink-0 bg-white/95"
                                    />
                                    <div className="min-w-0">
                                      <span
                                        className={`text-[13px] sm:text-sm font-extrabold tracking-tight truncate leading-tight block ${
                                          isDarkText ? 'text-[#1B1406]' : 'text-white'
                                        }`}
                                      >
                                        {formatWalletLabel(w.name)}
                                      </span>
                                      <p
                                        className="text-[9px] font-extrabold uppercase tracking-[0.11em] truncate leading-tight mt-0.5"
                                        style={{
                                          color: isDarkText
                                            ? 'rgba(27,20,6,0.78)'
                                            : design.accentColor,
                                        }}
                                      >
                                        {design.shortBadge}
                                        {w.isPrimary ? ' · UTAMA' : ''}
                                      </p>
                                    </div>
                                  </div>

                                  <div className="flex flex-col items-end justify-start gap-1 shrink-0 text-right">
                                    <div className="flex items-center gap-1 justify-end">
                                      {lowBalance.isLow && (
                                        <span
                                          data-testid={`pass-low-balance-badge-${w.id}`}
                                          title={`Saldo di bawah ambang batas ${formatRupiah(lowBalance.threshold)}`}
                                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#B91C1C] text-white text-[9px] font-extrabold tracking-tight shadow-sm animate-pulse"
                                        >
                                          <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
                                          <span>Saldo Rendah</span>
                                        </span>
                                      )}
                                      <AuthenticBankPriorityBadge
                                        tierId={design.id}
                                        bankKey={design.bankKey}
                                        compact
                                      />
                                    </div>
                                    <p
                                      className={`text-xs sm:text-[13px] font-extrabold font-num tabular-nums leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${
                                        w.balance < 0
                                          ? isDarkText
                                            ? 'text-[#8F1D14]'
                                            : 'text-[#FFD1CC]'
                                          : isDarkText
                                            ? 'text-[#1B1406]'
                                            : 'text-white'
                                      }`}
                                    >
                                      {formatRupiah(w.balance, masked)}
                                    </p>
                                  </div>
                                </div>
                              </motion.div>
                            );
                          })}
                        </AnimatePresence>
                      </div>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </AnimatePresence>

          {/* Leather Pocket Footer */}
          <div className="relative -mx-3 -mt-12 z-50 select-none">
            <svg
              viewBox="0 0 400 34"
              preserveAspectRatio="none"
              className="block w-full h-[28px] -mb-[1px] drop-shadow-[0_-5px_10px_rgba(0,0,0,0.28)]"
              aria-hidden="true"
            >
              <defs>
                <linearGradient id="kasbonLeatherTopGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0%"
                    stopColor={vf ? 'var(--founder-wallet-pocket-top)' : '#8A6043'}
                  />
                  <stop
                    offset="100%"
                    stopColor={vf ? 'var(--founder-wallet-pocket-bottom)' : '#754E35'}
                  />
                </linearGradient>
              </defs>
              <path
                d="M0,4 L126,4 C148,4 166,26 200,26 C234,26 252,4 274,4 L400,4 L400,34 L0,34 Z"
                fill="url(#kasbonLeatherTopGrad)"
              />
              <path
                d="M0,4.8 L126,4.8 C148,4.8 166,26.8 200,26.8 C234,26.8 252,4.8 274,4.8 L400,4.8"
                fill="none"
                stroke={vf ? 'var(--founder-metallic-text)' : '#C49B76'}
                strokeWidth="1.5"
                strokeOpacity={vf ? '0.65' : '0.85'}
              />
            </svg>

            <div
              className={`relative px-4 pt-3.5 pb-4 rounded-b-[26px] ${
                vf ? 'founder-wallet-pocket' : ''
              }`}
              style={
                vf
                  ? undefined
                  : {
                      background:
                        'linear-gradient(180deg, #7E563B 0%, #6A452D 55%, #523420 100%)',
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.12)',
                    }
              }
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.16] rounded-b-[26px]"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(20,10,4,0.65) 0.75px, transparent 0.75px), radial-gradient(rgba(255,238,215,0.32) 0.65px, transparent 0.65px)',
                  backgroundSize: '8px 8px',
                  backgroundPosition: '0 0, 4px 4px',
                }}
              />

              <div
                aria-hidden="true"
                className={`pointer-events-none absolute inset-x-2.5 top-0 bottom-2.5 rounded-b-[20px] border-x-2 border-b-2 border-dashed ${
                  vf ? 'border-[var(--founder-metallic-text)]/45' : 'border-[#FCECD8]/85'
                }`}
              />

              <div className="relative z-10 min-h-[96px] flex items-end justify-between px-2.5 pb-1.5 pt-2">
                <div className="space-y-0.5 min-w-0 pr-2">
                  <p
                    data-testid="pass-leather-footer-label"
                    className={`text-[10px] font-black tracking-[0.24em] uppercase drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)] ${
                      vf ? 'text-[var(--founder-metallic-text)]' : 'text-[#FFE2B8]'
                    }`}
                  >
                    {footerSummary.label}
                  </p>
                  <p className="text-base sm:text-lg font-extrabold font-num tabular-nums text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] truncate">
                    {formatRupiah(footerSummary.balance, masked)}
                  </p>
                  <p className="text-[11px] font-bold text-[#FFF4E4]/90">
                    {footerSummary.count} kartu tersimpan
                  </p>
                </div>

                <motion.button
                  type="button"
                  data-testid="pass-leather-add-btn"
                  whileHover={prefersReducedMotion ? undefined : { scale: 1.07 }}
                  whileTap={prefersReducedMotion ? undefined : { scale: 0.93 }}
                  onClick={handleTriggerAddWallet}
                  aria-label="Tambah akun bank atau e-wallet baru"
                  title={
                    isWalletLimitReached
                      ? 'Upgrade PRO untuk menambah lebih dari 2 wallet'
                      : 'Tambah akun bank atau e-wallet baru'
                  }
                  className="w-12 h-12 rounded-full bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] hover:opacity-95 flex items-center justify-center shadow-md cursor-pointer shrink-0"
                >
                  <Plus className="w-6 h-6 stroke-[2.6]" />
                </motion.button>
              </div>
            </div>
          </div>
        </div>

        {/* Quiet gesture caption beneath leather holder */}
        <div className="mt-2 flex flex-col items-center gap-1 text-center px-2">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#6B665B] dark:text-[#9A9589]">
            <Hand className="w-3.5 h-3.5 text-[#8C6D1F] dark:text-[#E2BC59] shrink-0" />
            <span>
              Ketuk kartu untuk detail &amp; riwayat · Klik tahan &amp; geser kartu untuk atur urutan
            </span>
          </p>

          <AnimatePresence>
            {gestureToast && (
              <motion.p
                key="gesture-toast"
                data-testid="pass-gesture-toast"
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                role="status"
                className="text-[11px] font-bold text-[#102A43] dark:text-[#93C5FD]"
              >
                {gestureToast}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* POP-UP MODAL: Card Detail & Filtered Transaction History */}
      <AnimatePresence>
        {activeWallet && activeDesign && (
          <motion.div
            key="wallet-card-detail-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeDetailPopup}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[3px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          >
            <motion.div
              key="wallet-card-detail-dialog"
              layout={!prefersReducedMotion}
              role="dialog"
              aria-modal="true"
              aria-labelledby="pass-card-detail-title"
              data-testid="pass-selected-detail-panel"
              initial={
                prefersReducedMotion
                  ? { opacity: 0, scale: 0.96 }
                  : { opacity: 0, y: 48, scale: 0.94 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0, scale: 0.96 }
                  : { opacity: 0, y: 36, scale: 0.95 }
              }
              transition={{ type: 'spring', stiffness: 360, damping: 30, mass: 0.85 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-[500px] max-h-[92vh] bg-white dark:bg-[#1B1D1A] border border-[#E6E2D8] dark:border-[#2E312C] rounded-t-[28px] sm:rounded-[28px] shadow-[0_24px_60px_rgba(0,0,0,0.45)] flex flex-col overflow-hidden"
            >
              {/* Mobile grab handle */}
              <div className="sm:hidden pt-2.5 pb-0.5 flex justify-center shrink-0">
                <span className="w-10 h-1.5 rounded-full bg-[#D8D2C5] dark:bg-[#3A3E38]" />
              </div>

              {/* Pop-up Header */}
              <div className="flex items-center justify-between gap-2 px-4 sm:px-5 pt-3 pb-3 border-b border-[#EFECE4] dark:border-[#2A2D28] shrink-0">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#6B665B] dark:text-[#9A9589]">
                    <CreditCard className="w-3.5 h-3.5 text-[#102A43] dark:text-[#E8D59B] shrink-0" />
                    <span className="truncate">
                      {getWalletGroupLabel(getWalletCategoryGroup(activeWallet))}
                    </span>
                    {navWallets.length > 1 && activeIndex >= 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-num tabular-nums shrink-0">
                          {activeIndex + 1}/{navWallets.length}
                        </span>
                      </>
                    )}
                  </div>
                  <h3
                    id="pass-card-detail-title"
                    className="text-base sm:text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB] truncate leading-tight mt-0.5"
                  >
                    {formatWalletLabel(activeWallet.name)}
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {navWallets.length > 1 && activeIndex >= 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleSelectPrev}
                        aria-label="Kartu sebelumnya"
                        className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5DA] dark:hover:bg-[#31352F] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleSelectNext}
                        aria-label="Kartu berikutnya"
                        className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5DA] dark:hover:bg-[#31352F] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    data-testid="pass-detail-close-btn"
                    onClick={closeDetailPopup}
                    aria-label="Tutup detail kartu"
                    className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5DA] dark:hover:bg-[#31352F] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Pop-up Segmented Tabs: Detail Kartu | Riwayat Transaksi */}
              <div className="px-4 sm:px-5 pt-3 pb-1 shrink-0">
                <div
                  role="tablist"
                  aria-label="Navigasi detail kartu"
                  data-testid="pass-detail-tabs"
                  className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#F3F0E8] dark:bg-[#242723] border border-[#E5E0D4] dark:border-[#323630]"
                >
                  <button
                    type="button"
                    role="tab"
                    data-testid="pass-tab-detail"
                    aria-selected={popupTab === 'detail'}
                    onClick={() => setPopupTab('detail')}
                    className={`h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      popupTab === 'detail'
                        ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] shadow-xs'
                        : 'text-[#5C574D] dark:text-[#B3AEA2] hover:text-[#1F1D18] dark:hover:text-white'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span>Detail Kartu</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="pass-tab-history"
                    aria-selected={popupTab === 'history'}
                    onClick={() => setPopupTab('history')}
                    className={`h-9 px-3 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                      popupTab === 'history'
                        ? 'bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] shadow-xs'
                        : 'text-[#5C574D] dark:text-[#B3AEA2] hover:text-[#1F1D18] dark:hover:text-white'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span>Riwayat Transaksi</span>
                    <span className="font-num tabular-nums opacity-80">
                      ({activeWalletTransactions.length})
                    </span>
                  </button>
                </div>
              </div>

              {/* Pop-up Scrollable Body */}
              <div className="flex-1 overflow-y-auto px-4 sm:px-5 py-3.5">
                {(() => {
                  const w = activeWallet;
                  const stats = statsByWalletId.get(w.id) ?? {
                    currentBalance: w.balance,
                    openingBalance: w.balance,
                    inflow: 0,
                    outflow: 0,
                    savings: 0,
                    netFlow: 0,
                  };
                  const isDarkText = activeDesign.textTone === 'dark';
                  const isEditingOpening = openingDrafts[w.id] !== undefined;
                  const displayedOpeningInput = isEditingOpening
                    ? openingDrafts[w.id]
                    : formatDotsNumeric(stats.openingBalance);
                  const openingErr = openingErrors[w.id];
                  const reorderState = canReorderWallet(w);
                  const isDeletingConfirm = confirmDeleteId === w.id;

                  return (
                    <AnimatePresence mode="wait" initial={false}>
                      {popupTab === 'detail' ? (
                        <motion.div
                          key="tab-content-detail"
                          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 16 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="space-y-4"
                        >
                          {/* Swipeable Physical Bank Card Face */}
                          <div className="relative overflow-hidden rounded-[22px]">
                            <AnimatePresence mode="popLayout" initial={false} custom={slideDirection}>
                              <motion.div
                                key={w.id}
                                custom={slideDirection}
                                data-bank-card-artwork="true"
                                variants={prefersReducedMotion ? undefined : POPUP_CARD_VARIANTS}
                                initial={prefersReducedMotion ? { opacity: 0 } : 'enter'}
                                animate={prefersReducedMotion ? { opacity: 1 } : 'center'}
                                exit={prefersReducedMotion ? { opacity: 0 } : 'exit'}
                                transition={CARD_SPRING}
                                drag={!prefersReducedMotion && navWallets.length > 1 ? 'x' : false}
                                dragConstraints={{ left: 0, right: 0 }}
                                dragElastic={0.34}
                                onDragEnd={handlePopupCardSwipeEnd}
                                className={`relative overflow-hidden rounded-[20px] p-4 sm:p-5 shadow-[0_14px_30px_rgba(15,20,28,0.22)] select-none ${
                                  navWallets.length > 1 ? 'cursor-grab active:cursor-grabbing' : ''
                                }`}
                                style={{
                                  background: activeDesign.bgGradient,
                                  border: `1px solid ${activeDesign.borderColor}`,
                                }}
                              >
                                <CardPatternOverlay
                                  pattern={activeDesign.pattern}
                                  accentColor={activeDesign.accentColor}
                                  textTone={activeDesign.textTone}
                                  bankKey={activeDesign.bankKey}
                                  tierId={activeDesign.id}
                                />

                                <div className="relative z-10 flex flex-col justify-between min-h-[192px] gap-3">
                                  {/* Top Row */}
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                      <BankLogoBadge
                                        bankType={w.bankType}
                                        walletName={w.name}
                                        size="sm"
                                        className="ring-1 ring-white/45 shadow-sm shrink-0 bg-white/95"
                                      />
                                      <div className="min-w-0">
                                        <h4
                                          className={`text-base font-extrabold tracking-tight truncate leading-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${
                                            isDarkText ? 'text-[#1B1406]' : 'text-white'
                                          }`}
                                        >
                                          {formatWalletLabel(w.name)}
                                        </h4>
                                        <p
                                          className="text-[10px] font-bold tracking-[0.08em] truncate mt-0.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                                          style={{
                                            color: isDarkText
                                              ? 'rgba(27,20,6,0.78)'
                                              : activeDesign.accentColor,
                                          }}
                                        >
                                          {activeDesign.cardCategoryLabel}
                                        </p>
                                      </div>
                                    </div>

                                    <AuthenticBankPriorityBadge
                                      tierId={activeDesign.id}
                                      bankKey={activeDesign.bankKey}
                                    />
                                  </div>

                                  {/* Middle Row */}
                                  <div className="flex items-center justify-between gap-3 pt-1">
                                    <EmvChipAndContactless
                                      chipStyle={activeDesign.chipStyle}
                                      textTone={activeDesign.textTone}
                                    />

                                    <div className="text-right min-w-0 space-y-0.5">
                                      <p
                                        className={`text-[9.5px] font-bold uppercase tracking-[0.14em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                                          isDarkText ? 'text-[#1B1406]/70' : 'text-white/80'
                                        }`}
                                      >
                                        SALDO SAAT INI
                                      </p>
                                      <p
                                        className={`text-2xl sm:text-[26px] font-extrabold font-num tabular-nums tracking-tight leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.55)] ${
                                          w.balance < 0
                                            ? isDarkText
                                              ? 'text-[#8F1D14]'
                                              : 'text-[#FFC7C0]'
                                            : isDarkText
                                              ? 'text-[#1B1406]'
                                              : 'text-white'
                                        }`}
                                      >
                                        {formatRupiah(w.balance, masked)}
                                      </p>
                                      {savedNoticeId === w.id && (
                                        <span
                                          className={`text-[11px] font-bold inline-flex items-center justify-end gap-1 ${
                                            isDarkText ? 'text-[#164E27]' : 'text-[#D9F9E0]'
                                          }`}
                                        >
                                          <Check className="w-3.5 h-3.5" />
                                          Tersimpan
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Bottom Row */}
                                  <div className="flex items-end justify-between gap-3 pt-1">
                                    <div className="min-w-0 space-y-0.5">
                                      <p
                                        className={`text-xs sm:text-[13px] font-mono tracking-[0.18em] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)] ${
                                          isDarkText ? 'text-[#1B1406]/85' : 'text-white/95'
                                        }`}
                                      >
                                        •••• •••• •••• {1400 + (w.id.charCodeAt(0) % 89)}
                                      </p>
                                      <p
                                        className={`text-[10px] font-semibold truncate drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] ${
                                          isDarkText ? 'text-[#1B1406]/75' : 'text-white/85'
                                        }`}
                                      >
                                        {w.note?.trim() || (w.isPrimary ? 'Rekening Utama CENDANA' : w.bankType)}
                                      </p>
                                    </div>
                                    <CardNetworkMark
                                      network={activeDesign.network}
                                      textTone={activeDesign.textTone}
                                      tierId={activeDesign.id}
                                      showWordmark
                                    />
                                  </div>
                                </div>
                              </motion.div>
                            </AnimatePresence>
                          </div>

                          {/* Card Carousel Dots */}
                          {wallets.length > 1 && (
                            <div className="flex items-center justify-center gap-1.5 -mt-1">
                              {wallets.map((item, dotIdx) => {
                                const isCurrent = item.id === w.id;
                                return (
                                  <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => {
                                      setSlideDirection(dotIdx > activeIndex ? 1 : -1);
                                      setOpenDetailId(item.id);
                                      onRequestDelete(null);
                                    }}
                                    aria-label={`Lihat kartu ${formatWalletLabel(item.name)}`}
                                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                      isCurrent
                                        ? 'w-5 bg-[#102A43] dark:bg-[#E2BC59]'
                                        : 'w-1.5 bg-[#D4CEC2] dark:bg-[#3A3E38] hover:bg-[#ACA496]'
                                    }`}
                                  />
                                );
                              })}
                            </div>
                          )}

                          {/* Quick Card Tier / Type Selector */}
                          {activeTiers.length > 1 && onQuickSwitchTier && (
                            <div className="space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-[#5E594E] dark:text-[#A8A398] inline-flex items-center gap-1">
                                  <Sparkles className="w-3.5 h-3.5 text-[#C8AD7F]" />
                                  Tipe Desain Kartu ({w.bankType})
                                </span>
                                {savingTierId && (
                                  <span className="text-[10px] font-semibold text-[#102A43] dark:text-[#93C5FD]">
                                    Menyimpan tampilan...
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                                {activeTiers.map((tier) => {
                                  const isActiveTier = activeDesign.id === tier.id;
                                  return (
                                    <button
                                      key={tier.id}
                                      type="button"
                                      disabled={Boolean(savingTierId)}
                                      onClick={() => void handleTierQuickPick(w, tier.id)}
                                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold whitespace-nowrap inline-flex items-center gap-1.5 border cursor-pointer transition-colors shrink-0 ${
                                        isActiveTier
                                          ? 'bg-[#1F1D18] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] border-[#1F1D18] dark:border-[#C8AD7F] shadow-xs'
                                          : 'bg-[#F6F3EC] dark:bg-[#232622] text-[#4C473E] dark:text-[#C5C0B4] border-[#E5DFD3] dark:border-[#323630] hover:border-[#B8B0A0]'
                                      }`}
                                    >
                                      <span
                                        className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0"
                                        style={{ background: tier.bgGradient }}
                                      />
                                      <span>{tier.label}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          {/* Inline Saldo Awal + Masuk/Keluar */}
                          <div className="rounded-2xl bg-[#F7F4ED] dark:bg-[#222521] border border-[#E9E4D8] dark:border-[#30342E] p-3.5 space-y-3">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <label
                                  htmlFor={`pass-opening-balance-${w.id}`}
                                  className="text-xs font-bold text-[#4C473E] dark:text-[#C5C0B4] whitespace-nowrap shrink-0"
                                >
                                  Saldo Awal
                                </label>
                                <div className="relative flex-1 min-w-0">
                                  <input
                                    id={`pass-opening-balance-${w.id}`}
                                    type="text"
                                    inputMode="numeric"
                                    disabled={savingOpeningId === w.id}
                                    value={masked && !isEditingOpening ? '••••••' : displayedOpeningInput}
                                    onFocus={() =>
                                      onFocusOpeningDraft(w.id, Math.max(0, stats.openingBalance))
                                    }
                                    onChange={(e) => {
                                      const parsed = parseNumericDigits(e.target.value);
                                      onChangeOpeningDraft(
                                        w.id,
                                        e.target.value.trim() === '' ? '' : formatDotsNumeric(parsed)
                                      );
                                    }}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter') {
                                        e.preventDefault();
                                        void onSaveOpeningBalance(w);
                                      } else if (e.key === 'Escape') {
                                        e.stopPropagation();
                                        onCancelOpeningEdit(w.id);
                                      }
                                    }}
                                    aria-label={`Edit saldo awal manual ${formatWalletLabel(w.name)}`}
                                    className="w-full h-9 px-3 rounded-xl bg-white dark:bg-[#191B18] border border-[#DDD7CA] dark:border-[#343832] focus:border-[#102A43] dark:focus:border-[#C8AD7F] text-xs sm:text-sm font-bold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
                                  />
                                </div>

                                {isEditingOpening && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      disabled={savingOpeningId === w.id}
                                      onClick={() => void onSaveOpeningBalance(w)}
                                      className="h-9 px-3 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                      <span>{savingOpeningId === w.id ? '...' : 'Simpan'}</span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={savingOpeningId === w.id}
                                      onClick={() => onCancelOpeningEdit(w.id)}
                                      aria-label="Batal edit saldo awal"
                                      className="w-9 h-9 rounded-xl bg-[#E8E2D5] dark:bg-[#2E322C] text-[#4C473E] dark:text-[#D5D0C5] flex items-center justify-center cursor-pointer"
                                    >
                                      <X className="w-4 h-4" />
                                    </button>
                                  </div>
                                )}
                              </div>
                              {openingErr && (
                                <p
                                  role="alert"
                                  className="text-[11px] font-semibold text-[#B45349] dark:text-[#F09A90]"
                                >
                                  {openingErr}
                                </p>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-[#E6E0D3] dark:border-[#323630]">
                              <div>
                                <p className="text-[10px] font-semibold text-[#6B665B] dark:text-[#9A9589]">
                                  Masuk
                                </p>
                                <p className="text-xs sm:text-sm font-extrabold font-num tabular-nums text-[#102A43] dark:text-[#86CF96]">
                                  {formatRupiah(stats.inflow, masked)}
                                </p>
                              </div>
                              <div>
                                <p className="text-[10px] font-semibold text-[#6B665B] dark:text-[#9A9589]">
                                  Keluar
                                </p>
                                <p className="text-xs sm:text-sm font-extrabold font-num tabular-nums text-[#B45349] dark:text-[#F09A90]">
                                  {formatRupiah(stats.outflow, masked)}
                                </p>
                              </div>
                            </div>
                            {(stats.virtualAllocated ?? 0) > 0 && (
                              <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[#E6E0D3] dark:border-[#323630] text-[11px]">
                                <span className="font-semibold text-[#5E594F] dark:text-[#C8C3B8]">
                                  Alokasi NabungYuk!! (Virtual)
                                </span>
                                <span className="font-extrabold font-num tabular-nums text-[#2E6A40] dark:text-[#7BC48B]">
                                  {formatRupiah(stats.virtualAllocated ?? 0, masked)}
                                </span>
                              </div>
                            )}

                            {/* Low Balance Warning Alert + Configurable Threshold */}
                            {(() => {
                              const activeLowStatus = resolveWalletLowBalanceStatus(
                                w,
                                lowBalanceThresholds
                              );
                              const draftText =
                                thresholdDraftById[w.id] !== undefined
                                  ? thresholdDraftById[w.id]
                                  : activeLowStatus.threshold > 0
                                    ? formatDotsNumeric(activeLowStatus.threshold)
                                    : '';
                              const parsedDraft = parseNumericDigits(draftText);
                              const hasUnsavedThreshold =
                                thresholdDraftById[w.id] !== undefined &&
                                parsedDraft !== activeLowStatus.threshold;

                              return (
                                <div className="pt-2.5 border-t border-[#E6E0D3] dark:border-[#323630] space-y-2">
                                  {activeLowStatus.isLow && (
                                    <div
                                      role="alert"
                                      data-testid="pass-detail-low-balance-alert"
                                      className="rounded-xl bg-[#FEF2F2] dark:bg-[#3A1E1C] border border-[#FECACA] dark:border-[#6E302C] px-3 py-2 flex items-start gap-2 text-[11px] text-[#991B1B] dark:text-[#FCA5A5]"
                                    >
                                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                      <div className="min-w-0">
                                        <p className="font-extrabold leading-snug">
                                          Peringatan Saldo Rendah!
                                        </p>
                                        <p className="text-[10px] opacity-90 mt-0.5 leading-relaxed">
                                          Saldo saat ini ({formatRupiah(w.balance, masked)}) berada di
                                          bawah ambang batas {formatRupiah(activeLowStatus.threshold)}.
                                        </p>
                                      </div>
                                    </div>
                                  )}

                                  <div className="flex items-center justify-between gap-2">
                                    <label
                                      htmlFor={`pass-threshold-${w.id}`}
                                      className="text-[11px] font-bold text-[#4C473E] dark:text-[#C5C0B4] inline-flex items-center gap-1"
                                    >
                                      <BellRing className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FBBF24]" />
                                      <span>Batas Peringatan Saldo Rendah</span>
                                    </label>
                                    <span className="text-[10px] font-bold font-num text-[#6B665B] dark:text-[#9A9589]">
                                      {activeLowStatus.isEnabled
                                        ? formatRupiah(activeLowStatus.threshold)
                                        : 'Nonaktif'}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-1.5">
                                    <input
                                      id={`pass-threshold-${w.id}`}
                                      data-testid={`pass-threshold-input-${w.id}`}
                                      type="text"
                                      inputMode="numeric"
                                      value={draftText}
                                      placeholder="0 (Nonaktif)"
                                      onChange={(e) => {
                                        const parsed = parseNumericDigits(e.target.value);
                                        setThresholdDraftById((prev) => ({
                                          ...prev,
                                          [w.id]:
                                            e.target.value.trim() === ''
                                              ? ''
                                              : formatDotsNumeric(parsed),
                                        }));
                                      }}
                                      onKeyDown={(e) => {
                                        if (e.key === 'Enter') {
                                          e.preventDefault();
                                          onChangeLowBalanceThreshold(w.id, parsedDraft);
                                          setThresholdDraftById((prev) => {
                                            const next = { ...prev };
                                            delete next[w.id];
                                            return next;
                                          });
                                        }
                                      }}
                                      className="flex-1 min-w-0 h-8 px-2.5 rounded-xl bg-white dark:bg-[#191B18] border border-[#DDD7CA] dark:border-[#343832] focus:border-[#D97706] dark:focus:border-[#FBBF24] text-xs font-bold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none"
                                    />
                                    {hasUnsavedThreshold && (
                                      <button
                                        type="button"
                                        data-testid={`pass-threshold-save-${w.id}`}
                                        onClick={() => {
                                          onChangeLowBalanceThreshold(w.id, parsedDraft);
                                          setThresholdDraftById((prev) => {
                                            const next = { ...prev };
                                            delete next[w.id];
                                            return next;
                                          });
                                        }}
                                        className="h-8 px-2.5 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] text-white dark:text-[#16140F] text-[11px] font-extrabold cursor-pointer shrink-0"
                                      >
                                        Simpan
                                      </button>
                                    )}
                                  </div>

                                  <div className="flex flex-wrap gap-1">
                                    {LOW_BALANCE_PRESET_AMOUNTS.map((preset) => {
                                      const isSelected = activeLowStatus.threshold === preset.value;
                                      return (
                                        <button
                                          key={preset.value}
                                          type="button"
                                          onClick={() => {
                                            onChangeLowBalanceThreshold(w.id, preset.value);
                                            setThresholdDraftById((prev) => {
                                              const next = { ...prev };
                                              delete next[w.id];
                                              return next;
                                            });
                                          }}
                                          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                                            isSelected
                                              ? 'bg-[#D97706] text-white'
                                              : 'bg-white dark:bg-[#191B18] border border-[#E2DDD2] dark:border-[#323630] text-[#5E594E] dark:text-[#B5B0A4] hover:border-[#D97706]'
                                          }`}
                                        >
                                          {preset.label}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })()}
                          </div>

                          {/* Action Bar */}
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <button
                                type="button"
                                onClick={() => {
                                  closeDetailPopup();
                                  onOpenAddTransactionForWallet?.(w.id);
                                }}
                                className="h-10 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:opacity-95 text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Top Up / Catat</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  closeDetailPopup();
                                  onViewWalletMutasi(w.id);
                                }}
                                className="h-10 px-3.5 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5DA] dark:hover:bg-[#31352F] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                              >
                                <ReceiptText className="w-3.5 h-3.5" />
                                <span>Mutasi</span>
                              </button>
                            </div>

                            <div className="flex items-center gap-1.5">
                              {reorderState.canReorder && onMoveCard && (
                                <>
                                  <button
                                    type="button"
                                    disabled={!reorderState.canUp || reordering}
                                    onClick={() => void onMoveCard(w.id, 'up')}
                                    aria-label={`Geser ${formatWalletLabel(w.name)} ke atas`}
                                    title="Geser urutan ke atas"
                                    className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] disabled:opacity-35 text-[#4C473E] dark:text-[#D5D0C5] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={!reorderState.canDown || reordering}
                                    onClick={() => void onMoveCard(w.id, 'down')}
                                    aria-label={`Geser ${formatWalletLabel(w.name)} ke bawah`}
                                    title="Geser urutan ke bawah"
                                    className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] disabled:opacity-35 text-[#4C473E] dark:text-[#D5D0C5] flex items-center justify-center cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}

                              {onOpenEditWallet && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    closeDetailPopup();
                                    onOpenEditWallet(w);
                                  }}
                                  aria-label={`Edit detail ${formatWalletLabel(w.name)}`}
                                  title="Edit nama, desain kartu & catatan"
                                  className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5DA] dark:hover:bg-[#31352F] text-[#4C473E] dark:text-[#D5D0C5] flex items-center justify-center cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              )}

                              {wallets.length > 1 && (
                                <button
                                  type="button"
                                  onClick={() => onRequestDelete(isDeletingConfirm ? null : w.id)}
                                  aria-label={`Hapus akun ${formatWalletLabel(w.name)}`}
                                  title="Hapus akun"
                                  className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#F6E9E7] dark:hover:bg-[#3A2220] text-[#8B4F47] dark:text-[#F09A90] flex items-center justify-center cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>

                          {isDeletingConfirm && (
                            <div className="rounded-xl bg-[#F6E9E7] dark:bg-[#3A2220] border border-[#E8CEC9] dark:border-[#59332F] p-3 flex items-center justify-between gap-2 text-xs">
                              <span className="font-bold text-[#8B4F47] dark:text-[#F2B5AD]">
                                Hapus akun {formatWalletLabel(w.name)}?
                              </span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={deletingId === w.id}
                                  onClick={() => onRequestDelete(null)}
                                  className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-[#242723] text-[#1F1D18] dark:text-[#F3F1EB] font-semibold cursor-pointer"
                                >
                                  Batal
                                </button>
                                <button
                                  type="button"
                                  disabled={deletingId === w.id}
                                  onClick={async () => {
                                    await onConfirmDelete(w);
                                    closeDetailPopup();
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-[#D9534F] hover:bg-[#C64541] text-white font-bold cursor-pointer disabled:opacity-60"
                                >
                                  {deletingId === w.id ? '...' : 'Ya, Hapus'}
                                </button>
                              </div>
                            </div>
                          )}
                        </motion.div>
                      ) : (
                        <motion.div
                          key="tab-content-history"
                          data-testid="pass-wallet-history-panel"
                          initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 16 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          className="space-y-3"
                        >
                          {/* Compact Active Wallet Balance + Flow Strip */}
                          <div className="rounded-2xl bg-[#F7F4ED] dark:bg-[#222521] border border-[#E9E4D8] dark:border-[#30342E] p-3 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <BankLogoBadge
                                bankType={w.bankType}
                                walletName={w.name}
                                size="xs"
                                className="w-9 h-9 rounded-xl shrink-0 bg-white ring-1 ring-black/5"
                              />
                              <div className="min-w-0">
                                <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-[#6B665B] dark:text-[#9A9589]">
                                  Saldo {formatWalletLabel(w.name)}
                                </p>
                                <p className="text-base font-extrabold font-num tabular-nums text-[#1F1D18] dark:text-[#F3F1EB] truncate">
                                  {formatRupiah(w.balance, masked)}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0 space-y-0.5">
                              <p className="text-[11px] font-bold font-num tabular-nums text-[#102A43] dark:text-[#86CF96]">
                                +{formatRupiah(stats.inflow, masked)}
                              </p>
                              <p className="text-[11px] font-bold font-num tabular-nums text-[#B45349] dark:text-[#F09A90]">
                                -{formatRupiah(stats.outflow, masked)}
                              </p>
                            </div>
                          </div>

                          {/* Filter Controls: Semua / Pengeluaran / Pemasukan */}
                          <div className="flex items-center justify-between gap-2">
                            <div
                              role="group"
                              aria-label="Filter riwayat transaksi wallet"
                              className="inline-flex items-center gap-1 p-0.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252824] border border-[#E5E0D4] dark:border-[#323630]"
                            >
                              {(
                                [
                                  { key: 'all', label: 'Semua' },
                                  { key: 'outflow', label: 'Pengeluaran' },
                                  { key: 'inflow', label: 'Pemasukan' },
                                ] as const
                              ).map((opt) => (
                                <button
                                  key={opt.key}
                                  type="button"
                                  data-testid={`pass-history-filter-${opt.key}`}
                                  onClick={() => setHistoryFilter(opt.key)}
                                  className={`h-7 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                    historyFilter === opt.key
                                      ? 'bg-white dark:bg-[#181A17] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                                      : 'text-[#6B665B] dark:text-[#9A9589] hover:text-[#1F1D18] dark:hover:text-white'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>

                            <span className="text-[11px] font-semibold font-num tabular-nums text-[#6B665B] dark:text-[#9A9589] whitespace-nowrap">
                              {filteredWalletTransactions.length} transaksi
                            </span>
                          </div>

                          {/* Filtered Transactions List */}
                          {filteredWalletTransactions.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-[#DFD9CC] dark:border-[#343832] bg-[#FAF8F4] dark:bg-[#1F221E] px-4 py-7 text-center space-y-2">
                              <div className="w-10 h-10 rounded-xl bg-[#F0ECE2] dark:bg-[#2A2D28] text-[#7A7468] dark:text-[#9A9589] flex items-center justify-center mx-auto">
                                <ReceiptText className="w-5 h-5" />
                              </div>
                              <p className="text-xs font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]">
                                Belum ada transaksi{' '}
                                {historyFilter === 'outflow'
                                  ? 'pengeluaran'
                                  : historyFilter === 'inflow'
                                    ? 'pemasukan'
                                    : ''}{' '}
                                untuk kartu ini
                              </p>
                              <p className="text-[11px] text-[#6B665B] dark:text-[#9A9589] max-w-[260px] mx-auto">
                                Semua transaksi yang tercatat pada {formatWalletLabel(w.name)} akan otomatis muncul di sini.
                              </p>
                            </div>
                          ) : (
                            <div
                              data-testid="pass-wallet-history-list"
                              className="rounded-2xl border border-[#EAE5DA] dark:border-[#2E312C] divide-y divide-[#EFECE4] dark:divide-[#282B27] overflow-hidden bg-white dark:bg-[#181A17]"
                            >
                              {filteredWalletTransactions.slice(0, 25).map((tx) => {
                                const effect = resolveWalletTxEffect(tx, w.id);
                                const isSavingsVirtual = effect.direction === 'savings_virtual';
                                const isInflow = effect.signedAmount > 0;
                                const isTransfer =
                                  effect.direction === 'transfer_in' ||
                                  effect.direction === 'transfer_out';

                                const transferPartnerLabel = isTransfer
                                  ? effect.direction === 'transfer_in'
                                    ? `Dari ${walletNameById.get(tx.walletId) || 'Akun lain'}`
                                    : `Ke ${walletNameById.get(tx.toWalletId) || 'Akun lain'}`
                                  : isSavingsVirtual
                                    ? tx.type === 'savings_release'
                                      ? 'Pelepasan Tabungan'
                                      : 'Alokasi Virtual NabungYuk!!'
                                    : tx.categoryName || 'Transaksi';

                                return (
                                  <div
                                    key={tx.id}
                                    data-testid={`pass-history-row-${tx.id}`}
                                    className="px-3.5 py-2.5 flex items-center justify-between gap-2.5"
                                  >
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                      <div
                                        className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                                          isSavingsVirtual
                                            ? 'bg-[#FAF5E8] dark:bg-[#2C2719] text-[#8C6D1F] dark:text-[#E2BC59]'
                                            : isTransfer
                                              ? 'bg-[#EEF3F7] dark:bg-[#212E38] text-[#3F637D] dark:text-[#9AC0DA]'
                                              : isInflow
                                                ? 'bg-[#EAF5ED] dark:bg-[#1C2F22] text-[#102A43] dark:text-[#86CF96]'
                                                : 'bg-[#F8EBE9] dark:bg-[#35211F] text-[#B45349] dark:text-[#F09A90]'
                                        }`}
                                      >
                                        {isSavingsVirtual ? (
                                          <PiggyBank className="w-4 h-4" />
                                        ) : isTransfer ? (
                                          <ArrowLeftRight className="w-3.5 h-3.5" />
                                        ) : isInflow ? (
                                          <ArrowDownLeft className="w-4 h-4" />
                                        ) : (
                                          <ArrowUpRight className="w-4 h-4" />
                                        )}
                                      </div>

                                      <div className="min-w-0 flex-1">
                                        <p className="text-xs font-bold text-[#1F1D18] dark:text-[#F3F1EB] truncate leading-snug">
                                          {tx.title || transferPartnerLabel}
                                        </p>
                                        <div className="flex items-center gap-1.5 text-[10px] font-medium text-[#7A7468] dark:text-[#9A9589] mt-0.5 truncate">
                                          <span className="truncate">{transferPartnerLabel}</span>
                                          <span aria-hidden="true">·</span>
                                          <span className="whitespace-nowrap shrink-0">
                                            {formatShortDateID(tx.date)}
                                            {tx.time ? ` ${tx.time}` : ''}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <div className="text-right shrink-0">
                                      <p
                                        className={`text-xs font-extrabold font-num tabular-nums whitespace-nowrap ${
                                          isSavingsVirtual
                                            ? 'text-[#8C6D1F] dark:text-[#E2BC59]'
                                            : isInflow
                                              ? 'text-[#102A43] dark:text-[#86CF96]'
                                              : 'text-[#B45349] dark:text-[#F09A90]'
                                        }`}
                                      >
                                        {isSavingsVirtual
                                          ? `⇄ ${formatRupiah(Math.abs(Number(tx.amount) || 0), masked)}`
                                          : `${isInflow ? '+' : '-'}${formatRupiah(Math.abs(effect.signedAmount), masked)}`}
                                      </p>
                                      {isSavingsVirtual && (
                                        <p className="text-[9.5px] font-medium text-[#7A7468] dark:text-[#9A9589]">
                                          Saldo kas tidak terpotong
                                        </p>
                                      )}
                                      {tx.adminFee > 0 && !isInflow && (
                                        <p className="text-[9.5px] font-medium font-num tabular-nums text-[#7A7468] dark:text-[#9A9589]">
                                          inc. admin {formatRupiah(tx.adminFee, masked)}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}

                          {/* Bottom Actions inside Riwayat Transaksi Tab */}
                          <div className="flex items-center justify-between gap-2 pt-1 pb-1">
                            <button
                              type="button"
                              onClick={() => {
                                closeDetailPopup();
                                onOpenAddTransactionForWallet?.(w.id);
                              }}
                              className="h-10 px-4 rounded-xl bg-[#102A43] dark:bg-[#C8AD7F] hover:opacity-95 text-white dark:text-[#16140F] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Catat Transaksi</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                closeDetailPopup();
                                onViewWalletMutasi(w.id);
                              }}
                              className="h-10 px-3.5 rounded-xl bg-[#F4F1EA] dark:bg-[#262924] hover:bg-[#EAE5DA] dark:hover:bg-[#31352F] text-[#1F1D18] dark:text-[#F3F1EB] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <ReceiptText className="w-3.5 h-3.5" />
                              <span>Buka Mutasi Penuh</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  );
                })()}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
