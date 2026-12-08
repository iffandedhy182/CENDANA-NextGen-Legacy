import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GripVertical,
  Info,
  LayoutGrid,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { FeatureHeroHeader } from './FeatureHeroHeader';
import type {
  Category,
  PaywallFeatureKey,
  SavingsGoal,
  Transaction,
  WalletColorTheme,
} from '../types/kasbon';
import {
  formatMonthYearID,
  formatRupiah,
  isSavingsTransaction,
  reorderCategoriesByType,
  sortCategoriesByOrder,
} from '../utils/finance';
import { FREE_PLAN_LIMITS, isCustomCategory } from '../utils/subscription';
import { ProFeatureBadge, QuotaMeterBar } from './PlanBadge';

interface BudgetsTabProps {
  categories: Category[];
  transactions: Transaction[];
  savingsGoals?: SavingsGoal[];
  selectedYear: number;
  selectedMonth: number;
  masked: boolean;
  isPro?: boolean;
  onBackToBeranda?: () => void;
  onOpenUpgrade?: (feature: PaywallFeatureKey) => void;
  onChangeMonth: (delta: number) => void;
  onAddCategory: (payload: {
    name: string;
    type: 'expense' | 'income';
    monthlyBudget: number;
    colorTheme: WalletColorTheme;
  }) => Promise<unknown>;
  onUpdateCategory: (
    categoryId: string,
    updates: { name: string; monthlyBudget: number }
  ) => Promise<void>;
  onDeleteCategory: (category: Category) => Promise<void>;
  onReorderCategories: (nextCategories: Category[]) => Promise<void>;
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

export const BudgetsTab: React.FC<BudgetsTabProps> = ({
  categories,
  transactions,
  savingsGoals = [],
  selectedYear,
  selectedMonth,
  masked,
  isPro = false,
  onBackToBeranda,
  onOpenUpgrade,
  onChangeMonth,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onReorderCategories,
}) => {
  const [budgetType, setBudgetType] = useState<'expense' | 'income'>('expense');
  const [budgetViewMode, setBudgetViewMode] = useState<'kartu' | 'daftar' | 'padat'>('kartu');
  const [showBudgetGuide, setShowBudgetGuide] = useState(false);
  const [showAddCatForm, setShowAddCatForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatBudget, setNewCatBudget] = useState('');

  // Inline edit state for BOTH category name/description AND monthly budget
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editingCatName, setEditingCatName] = useState('');
  const [editingBudgetValue, setEditingBudgetValue] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  // Unified long-press (mobile touch) & hold-drag (desktop mouse) reorder state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragPreviewCategories, setDragPreviewCategories] = useState<Category[] | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const dragSessionRef = useRef<{
    pointerId: number;
    pointerType: string;
    catId: string;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    active: boolean;
    didReorder: boolean;
    holdTimer: number | null;
    latestPreview: Category[] | null;
  } | null>(null);
  const categoriesRef = useRef(categories);
  const budgetTypeRef = useRef(budgetType);
  const onReorderRef = useRef(onReorderCategories);

  useEffect(() => {
    categoriesRef.current = categories;
  }, [categories]);
  useEffect(() => {
    budgetTypeRef.current = budgetType;
  }, [budgetType]);
  useEffect(() => {
    onReorderRef.current = onReorderCategories;
  }, [onReorderCategories]);

  // Prevent native touch-scroll ONLY while actively dragging a picked-up panel
  useEffect(() => {
    if (!draggingId) return;
    const preventTouchScroll = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
    };
    window.addEventListener('touchmove', preventTouchScroll, { passive: false });
    return () => {
      window.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [draggingId]);

  // Clean up any active hold timer on unmount
  useEffect(() => {
    return () => {
      if (dragSessionRef.current?.holdTimer != null) {
        window.clearTimeout(dragSessionRef.current.holdTimer);
      }
    };
  }, []);

  const findTargetCategoryAtPoint = (clientX: number, clientY: number, activeId: string): string | null => {
    let directMatch: string | null = null;
    let closestId: string | null = null;
    let closestDist = Infinity;

    for (const [id, el] of cardRefs.current.entries()) {
      const rect = el.getBoundingClientRect();
      if (
        clientX >= rect.left &&
        clientX <= rect.right &&
        clientY >= rect.top &&
        clientY <= rect.bottom
      ) {
        directMatch = id;
        break;
      }
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dist = Math.hypot(clientX - cx, clientY - cy);
      if (dist < closestDist) {
        closestDist = dist;
        closestId = id;
      }
    }

    const hitId = directMatch ?? (closestDist < 160 ? closestId : null);
    if (!hitId || hitId === activeId) return null;
    return hitId;
  };

  const handleCardPointerDown = (e: React.PointerEvent<HTMLDivElement>, catId: string) => {
    if (editingCatId === catId) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    const targetEl = e.target as HTMLElement | null;
    if (targetEl?.closest('button, input, textarea, select, form, label, a')) {
      return;
    }

    if (dragSessionRef.current?.holdTimer != null) {
      window.clearTimeout(dragSessionRef.current.holdTimer);
    }

    const isTouch = e.pointerType === 'touch' || e.pointerType === 'pen';
    const holdDelayMs = isTouch ? 240 : 140;

    const session = {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      catId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      active: false,
      didReorder: false,
      holdTimer: null as number | null,
      latestPreview: null as Category[] | null,
    };
    dragSessionRef.current = session;

    const activateDrag = () => {
      if (dragSessionRef.current !== session || session.active) return;
      session.active = true;
      session.holdTimer = null;
      session.latestPreview = categoriesRef.current;
      setDraggingId(catId);
      setDragPreviewCategories(categoriesRef.current);
      setDragOffset({ x: session.lastX - session.startX, y: session.lastY - session.startY });
      if (isTouch && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(18);
      }
    };

    session.holdTimer = window.setTimeout(activateDrag, holdDelayMs);

    const handleWindowMove = (ev: PointerEvent) => {
      if (ev.pointerId !== session.pointerId || dragSessionRef.current !== session) return;
      session.lastX = ev.clientX;
      session.lastY = ev.clientY;
      const dx = ev.clientX - session.startX;
      const dy = ev.clientY - session.startY;
      const movedDist = Math.hypot(dx, dy);

      if (!session.active) {
        if (isTouch) {
          // User is scrolling vertically on mobile — cancel long-press immediately
          if (movedDist > 10) {
            cleanup();
          }
          return;
        }
        // On desktop mouse, moving > 7px while holding button also begins drag right away
        if (movedDist > 7) {
          if (session.holdTimer != null) window.clearTimeout(session.holdTimer);
          activateDrag();
        } else {
          return;
        }
      }

      ev.preventDefault();
      setDragOffset({
        x: Math.max(-42, Math.min(42, dx * 0.35)),
        y: Math.max(-36, Math.min(36, dy * 0.25)),
      });

      // Gentle viewport auto-scroll when dragging near top/bottom edge
      if (ev.clientY < 88) {
        window.scrollBy(0, -10);
      } else if (ev.clientY > window.innerHeight - 108) {
        window.scrollBy(0, 10);
      }

      const targetId = findTargetCategoryAtPoint(ev.clientX, ev.clientY, session.catId);
      if (targetId) {
        const base = session.latestPreview ?? categoriesRef.current;
        const next = reorderCategoriesByType(base, budgetTypeRef.current, session.catId, targetId);
        if (next !== base) {
          session.latestPreview = next;
          session.didReorder = true;
          session.startX = ev.clientX;
          session.startY = ev.clientY;
          setDragOffset({ x: 0, y: 0 });
          setDragPreviewCategories(next);
          if (isTouch && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
            navigator.vibrate(10);
          }
        }
      }
    };

    const cleanup = () => {
      if (session.holdTimer != null) {
        window.clearTimeout(session.holdTimer);
        session.holdTimer = null;
      }
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
      if (dragSessionRef.current === session) {
        dragSessionRef.current = null;
      }
      setDraggingId(null);
      setDragOffset({ x: 0, y: 0 });
      setDragPreviewCategories(null);
    };

    const handleWindowUp = (ev: PointerEvent) => {
      if (ev.pointerId !== session.pointerId || dragSessionRef.current !== session) return;
      const shouldCommit = session.active && session.didReorder && session.latestPreview;
      const committed = session.latestPreview;
      cleanup();
      if (shouldCommit && committed) {
        void onReorderRef.current(committed);
      }
    };

    window.addEventListener('pointermove', handleWindowMove, { passive: false });
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
  };

  const monthSpentMaps = useMemo(() => {
    const byId = new Map<string, number>();
    const byName = new Map<string, number>();
    for (const tx of transactions) {
      const parts = tx.date.split('-').map(Number);
      if (parts[0] !== selectedYear || parts[1] - 1 !== selectedMonth) continue;
      if (tx.type !== budgetType) continue;
      if (isSavingsTransaction(tx, savingsGoals)) continue;
      if (tx.categoryId) {
        byId.set(tx.categoryId, (byId.get(tx.categoryId) ?? 0) + tx.amount);
      } else {
        const key = tx.categoryName.toLowerCase();
        byName.set(key, (byName.get(key) ?? 0) + tx.amount);
      }
    }
    return { byId, byName };
  }, [transactions, savingsGoals, selectedYear, selectedMonth, budgetType]);

  const getSpentForCategory = (cat: Category) =>
    (monthSpentMaps.byId.get(cat.id) ?? 0) +
    (monthSpentMaps.byName.get(cat.name.toLowerCase()) ?? 0);

  const customCategoriesCount = useMemo(
    () => categories.filter((c) => isCustomCategory(c)).length,
    [categories]
  );
  const isCustomCatLimitReached =
    !isPro && customCategoriesCount >= FREE_PLAN_LIMITS.maxCustomCategories;

  const activeCategories = dragPreviewCategories ?? categories;
  const filteredCategories = useMemo(
    () => sortCategoriesByOrder(activeCategories.filter((c) => c.type === budgetType)),
    [activeCategories, budgetType]
  );
  const totalBudget = filteredCategories.reduce((sum, c) => sum + (c.monthlyBudget || 0), 0);
  const totalSpent = filteredCategories.reduce((sum, c) => sum + getSpentForCategory(c), 0);
  const overallPercent =
    totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

  const remainingBudget = Math.max(0, totalBudget - totalSpent);
  const overBudget = Math.max(0, totalSpent - totalBudget);

  const { warningCount, overCount } = useMemo(() => {
    if (budgetType !== 'expense') return { warningCount: 0, overCount: 0 };
    let w = 0;
    let o = 0;
    for (const cat of filteredCategories) {
      if (cat.monthlyBudget <= 0) continue;
      const spent = getSpentForCategory(cat);
      const pct = Math.round((spent / cat.monthlyBudget) * 100);
      if (spent > cat.monthlyBudget) {
        o++;
      } else if (pct >= 80) {
        w++;
      }
    }
    return { warningCount: w, overCount: o };
  }, [filteredCategories, budgetType, monthSpentMaps]);

  return (
    <div className="space-y-4 sm:space-y-5">
      <FeatureHeroHeader
        onBack={onBackToBeranda}
        topRightActions={
          <button
            type="button"
            onClick={() => {
              if (isCustomCatLimitReached) {
                onOpenUpgrade?.('custom_category');
                return;
              }
              setShowAddCatForm((p) => !p);
            }}
            data-testid="add-custom-category-btn"
            className="h-9 px-3.5 rounded-full bg-gradient-to-r from-[#EAF5ED] via-[#F7FBF8] to-[#FAF3DF] dark:from-[#102A43] dark:via-[#102A43] dark:to-[#102A43] border border-[#102A43] dark:border-[#2457A7]/60 text-[#081B2C] dark:text-[#E8EDF5] text-[11px] font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>Tambah Kategori</span>
            {!isPro && !isCustomCatLimitReached && (
              <span className="px-1.5 py-0.5 rounded-md bg-white/15 dark:bg-black/15 text-[10px] font-extrabold font-num">
                {customCategoriesCount}/{FREE_PLAN_LIMITS.maxCustomCategories}
              </span>
            )}
            {isCustomCatLimitReached && <ProFeatureBadge locked label="PRO" />}
          </button>
        }
        eyebrow="PERENCANAAN ANGGARAN BULANAN"
        title="Budget & Kategori"
        titleAccessory={
          <button
            type="button"
            onClick={() => setShowBudgetGuide(true)}
            aria-label="Kenalan dengan layar Budget dan Kategori"
            className="w-7 h-7 rounded-full border border-white/25 text-white/85 hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        }
        subtitle={`Periode ${formatMonthYearID(selectedYear, selectedMonth)} · ${filteredCategories.length} kategori aktif`}
        badgeText={
          budgetType === 'expense'
            ? `${overallPercent}% Terpakai`
            : `${filteredCategories.length} Kategori`
        }
        badgeTone={
          budgetType === 'expense'
            ? overallPercent > 85
              ? 'negative'
              : 'positive'
            : 'neutral'
        }
        stats={
          budgetType === 'expense'
            ? [
                {
                  label: 'Total Terpakai',
                  value: formatRupiah(totalSpent, masked),
                },
                {
                  label: 'Total Batas Budget',
                  value: formatRupiah(totalBudget, masked),
                },
                {
                  label: overBudget > 0 ? 'Melebihi Budget' : 'Sisa Anggaran',
                  value: formatRupiah(overBudget > 0 ? overBudget : remainingBudget, masked),
                  valueTone: overBudget > 0 ? 'negative' : 'positive',
                },
              ]
            : [
                {
                  label: 'Total Pemasukan',
                  value: formatRupiah(totalSpent, masked),
                  valueTone: 'positive',
                },
                {
                  label: 'Kategori Pemasukan',
                  value: `${filteredCategories.length} Kategori`,
                },
                {
                  label: 'Periode Aktif',
                  value: formatMonthYearID(selectedYear, selectedMonth),
                  valueTone: 'gold',
                },
              ]
        }
      >
        {budgetType === 'expense' && (
          <div className="space-y-1.5 pt-1">
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${overallPercent}%`,
                  backgroundColor: overallPercent > 85 ? '#F09A90' : '#E2BC59',
                }}
              />
            </div>
          </div>
        )}
      </FeatureHeroHeader>

      {/* Month Switcher */}
      <div className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-3xl p-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => onChangeMonth(-1)}
          aria-label="Bulan sebelumnya"
          className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <p className="text-sm sm:text-base font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
          {formatMonthYearID(selectedYear, selectedMonth)}
        </p>
        <button
          type="button"
          onClick={() => onChangeMonth(1)}
          aria-label="Bulan berikutnya"
          className="w-11 h-11 rounded-2xl bg-[#F4F1EA] dark:bg-[#252823] hover:bg-[#EAE5D9] dark:hover:bg-[#30342E] flex items-center justify-center text-[#1F1D18] dark:text-[#F3F1EB] cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* Pengeluaran / Pemasukan & View Mode Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="grid grid-cols-2 gap-1.5 bg-[#F4F1EA] dark:bg-[#1E201D] p-1.5 rounded-2xl flex-1">
          <button
            type="button"
            onClick={() => {
              setBudgetType('expense');
              setEditingCatId(null);
            }}
            className={`min-h-[40px] py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              budgetType === 'expense'
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                : 'text-[#6B665B] dark:text-[#9A9589]'
            }`}
          >
            Pengeluaran
          </button>
          <button
            type="button"
            onClick={() => {
              setBudgetType('income');
              setEditingCatId(null);
            }}
            className={`min-h-[40px] py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              budgetType === 'income'
                ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                : 'text-[#6B665B] dark:text-[#9A9589]'
            }`}
          >
            Pemasukan
          </button>
        </div>

        <div className="grid grid-cols-3 sm:flex items-center gap-1 bg-[#F4F1EA] dark:bg-[#1E201D] p-1.5 rounded-2xl w-full sm:w-auto">
          {(
            [
              { id: 'kartu', label: 'Kartu' },
              { id: 'daftar', label: 'Daftar' },
              { id: 'padat', label: 'Padat' },
            ] as const
          ).map((mode) => (
            <button
              key={mode.id}
              type="button"
              onClick={() => setBudgetViewMode(mode.id)}
              className={`min-h-[40px] px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap text-center ${
                budgetViewMode === mode.id
                  ? 'bg-white dark:bg-[#2B2E29] text-[#1F1D18] dark:text-[#F3F1EB] shadow-xs'
                  : 'text-[#6B665B] dark:text-[#9A9589]'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {/* Starter Plan Custom Category Quota Meter (2 custom category cards free) */}
      {!isPro && (
        <QuotaMeterBar
          label="Paket Starter"
          used={customCategoriesCount}
          limit={FREE_PLAN_LIMITS.maxCustomCategories}
          unitLabel="Kartu Kategori Kustom"
          onUpgrade={() => onOpenUpgrade?.('custom_category')}
        />
      )}

      {/* Inline Add Category Form */}
      {showAddCatForm && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newCatName.trim()) return;
            await onAddCategory({
              name: newCatName.trim(),
              type: budgetType,
              monthlyBudget: Number(newCatBudget.replace(/[^\d]/g, '')) || 0,
              colorTheme: budgetType === 'income' ? 'forest' : 'gold',
            });
            setNewCatName('');
            setNewCatBudget('');
            setShowAddCatForm(false);
          }}
          className="bg-white dark:bg-[#1B1D1A] border border-[#EAE6DC] dark:border-[#2E312C] rounded-2xl p-4 space-y-3"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              maxLength={60}
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Nama / deskripsi kategori baru"
              aria-label="Nama kategori baru"
              className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-sm text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A]"
            />
            {budgetType === 'expense' && (
              <input
                type="text"
                inputMode="numeric"
                value={newCatBudget}
                onChange={(e) => setNewCatBudget(e.target.value.replace(/[^\d]/g, ''))}
                placeholder="Batas Budget bulanan (Rp)"
                aria-label="Batas Budget bulanan"
                className="px-4 py-2.5 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-sm font-num text-[#1F1D18] dark:text-[#F3F1EB] placeholder:text-[#8C867A]"
              />
            )}
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddCatForm(false)}
              className="px-4 py-2 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-xs font-semibold text-[#1F1D18] dark:text-[#E6E2D8] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#26231D] dark:bg-[#C8AD7F] text-xs font-semibold text-white cursor-pointer"
            >
              Simpan Kategori
            </button>
          </div>
        </form>
      )}

      {/* Real-time Dynamic Budget Alerts (>80% / Overbudget) */}
      {budgetType === 'expense' && (warningCount > 0 || overCount > 0) && (
        <div className="flex items-start gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-amber-50 to-amber-100/60 dark:from-amber-950/40 dark:to-amber-900/20 border border-amber-300/80 dark:border-amber-700/60 text-amber-900 dark:text-amber-200 text-xs shadow-sm">
          <span className="text-lg shrink-0 pt-0.5 animate-pulse">⚠️</span>
          <div className="space-y-1 flex-1">
            <p className="font-extrabold tracking-tight">
              Peringatan Budget Real-Time ({overCount > 0 ? `${overCount} Overbudget` : ''} {overCount > 0 && warningCount > 0 ? ', ' : ''} {warningCount > 0 ? `${warningCount} Waspada &gt;80%` : ''})
            </p>
            <p className="text-[11px] opacity-90 leading-relaxed">
              Kategori dengan highlight khusus telah mencapai atau melebihi 80% dari batas alokasi bulanan. Segera kurangi pengeluaran agar kondisi finansial tetap aman hingga akhir bulan.
            </p>
          </div>
        </div>
      )}

      {/* Subtle Drag-Reorder Hint & Active Banner */}
      {filteredCategories.length > 1 && (
        <div
          className={`flex items-center justify-between gap-2 px-3.5 py-2 rounded-2xl text-[11px] font-medium transition-colors ${
            draggingId
              ? 'bg-[#FAF3DF] dark:bg-[#332B18] text-[#7C601A] dark:text-[#E8D59B] border border-[#DFC989] dark:border-[#5C4B22]'
              : 'bg-[#F4F1EA]/70 dark:bg-[#1B1D1A] text-[#7A7468] dark:text-[#9A9589]'
          }`}
        >
          <span className="inline-flex items-center gap-1.5">
            <GripVertical className="w-3.5 h-3.5 shrink-0" />
            <span>
              {draggingId
                ? 'Geser panel ke atas atau bawah ke posisi tujuan, lalu lepas'
                : 'Tahan lama panel (mobile) atau tahan dengan kursor (web) lalu geser untuk atur urutan'}
            </span>
          </span>
        </div>
      )}

      {/* Categories Grid / List */}
      <div
        data-testid="budgets-panel-list"
        className={
          budgetViewMode === 'kartu'
            ? 'grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-3.5'
            : 'space-y-2.5'
        }
      >
        {filteredCategories.map((cat) => {
          const palette = THEME_SURFACE[cat.colorTheme] ?? THEME_SURFACE.gold;
          const spent = getSpentForCategory(cat);
          const pct =
            cat.monthlyBudget > 0 ? Math.min(100, Math.round((spent / cat.monthlyBudget) * 100)) : 0;
          const remaining = Math.max(0, cat.monthlyBudget - spent);
          const isOver = cat.monthlyBudget > 0 && spent > cat.monthlyBudget;
          const isWarning = cat.monthlyBudget > 0 && !isOver && pct >= 80;
          const isEditing = editingCatId === cat.id;
          const isDragging = draggingId === cat.id;
          const isKartu = budgetViewMode === 'kartu';

          return (
            <div
              key={cat.id}
              data-category-id={cat.id}
              ref={(el) => {
                if (el) {
                  cardRefs.current.set(cat.id, el);
                } else {
                  cardRefs.current.delete(cat.id);
                }
              }}
              onPointerDown={(e) => handleCardPointerDown(e, cat.id)}
              onContextMenu={(e) => {
                if (draggingId || dragSessionRef.current) e.preventDefault();
              }}
              style={
                isDragging
                  ? {
                      transform: `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0) scale(1.03)`,
                      touchAction: 'none',
                    }
                  : undefined
              }
              className={`${palette.cardBg} ${
                isKartu ? 'rounded-2xl sm:rounded-3xl p-3 sm:p-4' : budgetViewMode === 'padat' ? 'rounded-2xl p-3' : 'rounded-3xl p-4'
              } flex flex-col justify-between gap-2.5 sm:gap-3 select-none transition-shadow duration-150 ${
                isEditing
                  ? ''
                  : isDragging
                    ? 'relative z-20 ring-2 ring-[#C8AD7F] shadow-2xl cursor-grabbing opacity-95'
                    : isOver
                      ? 'ring-2 ring-red-500/70 dark:ring-red-500/60 shadow-md'
                      : isWarning
                        ? 'ring-2 ring-amber-500/70 dark:ring-amber-500/60 shadow-md'
                        : draggingId
                          ? 'opacity-85 transition-transform duration-150'
                          : 'cursor-grab active:cursor-grabbing'
              }`}
            >
              {/* Top Row: Icon + Category Title directly beside icon */}
              <div className="flex items-start justify-between gap-1.5">
                <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
                  <span
                    className={`${
                      isKartu ? 'w-8 h-8 sm:w-9 sm:h-9 rounded-xl' : 'w-10 h-10 rounded-2xl'
                    } ${palette.iconBg} text-white flex items-center justify-center shrink-0`}
                  >
                    <LayoutGrid className="w-4 h-4" />
                  </span>
                  <h3
                    data-testid={`budget-cat-title-${cat.id}`}
                    className={`${
                      isKartu
                        ? 'text-[12px] sm:text-sm leading-snug break-words'
                        : 'text-sm leading-snug break-words'
                    } font-bold text-[#1F1D18] dark:text-[#F3F1EB] min-w-0`}
                  >
                    {cat.name}
                  </h3>
                </div>

                {!isKartu && (
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      aria-hidden="true"
                      title="Tahan & geser untuk ubah urutan"
                      className="w-6 h-7 rounded-lg text-[#8C867A]/75 dark:text-[#9A9589]/75 flex items-center justify-center"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingCatId(null);
                        } else {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                          setEditingBudgetValue(String(cat.monthlyBudget || 0));
                        }
                      }}
                      aria-label={`Ubah kategori ${cat.name}`}
                      className="w-7 h-7 rounded-lg bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-[#5E594F] dark:text-[#E6E2D8] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat)}
                      aria-label={`Hapus kategori ${cat.name}`}
                      className="w-7 h-7 rounded-lg bg-white/80 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-[#9D6159] dark:text-[#E89B92] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Amount & Progress Section */}
              <div className="space-y-1.5">
                <p
                  className={`${
                    isKartu ? 'text-[13px] min-[390px]:text-sm sm:text-base' : 'text-base'
                  } font-extrabold font-num text-[#1F1D18] dark:text-[#F3F1EB] break-words`}
                >
                  {formatRupiah(spent, masked)}
                </p>
                {budgetType === 'expense' && cat.monthlyBudget > 0 && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-0.5 text-[10px] sm:text-[11px] text-[#7A7468] dark:text-[#A39E93] font-num">
                      <span>dari {formatRupiah(cat.monthlyBudget, masked)}</span>
                      <span className={`shrink-0 font-bold px-1.5 py-0.5 rounded-md ${
                        isOver
                          ? 'bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300'
                          : isWarning
                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            : ''
                      }`}>
                        {isOver ? `🚨 ${pct}% (Over)` : isWarning ? `⚠️ ${pct}% (Waspada)` : `${pct}%`}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white dark:bg-black/30 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: isOver ? '#9D6159' : isWarning ? '#D97706' : '#52835B',
                        }}
                      />
                    </div>
                    <p
                      className={`text-[10px] sm:text-[11px] font-semibold font-num break-words ${
                        isOver
                          ? 'text-[#8B4F47] dark:text-[#F09A90]'
                          : isWarning
                            ? 'text-amber-800 dark:text-amber-300'
                            : 'text-[#2E6A40] dark:text-[#7BC48B]'
                      }`}
                    >
                      {isOver
                        ? `Lebih ${formatRupiah(spent - cat.monthlyBudget, masked)}`
                        : isWarning
                          ? `⚠️ Waspada (>80%) • Sisa ${formatRupiah(remaining, masked)}`
                          : `Sisa ${formatRupiah(remaining, masked)}`}
                    </p>
                  </>
                )}
              </div>

              {/* Compact Bottom Action Bar in Kartu Mode so title beside logo gets full breathing room */}
              {isKartu && (
                <div className="flex items-center justify-between gap-1 pt-1.5 border-t border-black/6 dark:border-white/10">
                  <span
                    aria-hidden="true"
                    title="Tahan & geser untuk ubah urutan"
                    className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#8C867A]/80 dark:text-[#9A9589]/80"
                  >
                    <GripVertical className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Geser</span>
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditing) {
                          setEditingCatId(null);
                        } else {
                          setEditingCatId(cat.id);
                          setEditingCatName(cat.name);
                          setEditingBudgetValue(String(cat.monthlyBudget || 0));
                        }
                      }}
                      aria-label={`Ubah kategori ${cat.name}`}
                      className="w-7 h-7 rounded-lg bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-[#5E594F] dark:text-[#E6E2D8] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Pencil className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteCategory(cat)}
                      aria-label={`Hapus kategori ${cat.name}`}
                      className="w-7 h-7 rounded-lg bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 text-[#9D6159] dark:text-[#E89B92] flex items-center justify-center cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Inline Edit Category Description + Budget */}
              {isEditing && (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const trimmedName = editingCatName.trim();
                    if (!trimmedName) return;
                    setSavingEdit(true);
                    try {
                      await onUpdateCategory(cat.id, {
                        name: trimmedName,
                        monthlyBudget:
                          budgetType === 'expense'
                            ? Number(editingBudgetValue.replace(/[^\d]/g, '')) || 0
                            : 0,
                      });
                      setEditingCatId(null);
                    } finally {
                      setSavingEdit(false);
                    }
                  }}
                  className="pt-2 mt-1 border-t border-black/8 dark:border-white/10 space-y-2"
                >
                  <div className="space-y-1">
                    <label
                      htmlFor={`edit-cat-name-${cat.id}`}
                      className="block text-[10px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#A39E93]"
                    >
                      Deskripsi Kategori
                    </label>
                    <input
                      id={`edit-cat-name-${cat.id}`}
                      aria-label="Deskripsi kategori"
                      type="text"
                      maxLength={60}
                      value={editingCatName}
                      onChange={(e) => setEditingCatName(e.target.value)}
                      placeholder="Nama kategori"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#171917] border border-[#E4DFD3] dark:border-[#363A34] text-xs font-semibold text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                    />
                  </div>
                  {budgetType === 'expense' && (
                    <div className="space-y-1">
                      <label
                        htmlFor={`edit-cat-budget-${cat.id}`}
                        className="block text-[10px] font-bold uppercase tracking-wider text-[#6B665B] dark:text-[#A39E93]"
                      >
                        Batas Budget (Rp)
                      </label>
                      <input
                        id={`edit-cat-budget-${cat.id}`}
                        aria-label="Batas Budget"
                        type="text"
                        inputMode="numeric"
                        value={editingBudgetValue}
                        onChange={(e) =>
                          setEditingBudgetValue(e.target.value.replace(/[^\d]/g, ''))
                        }
                        placeholder="0"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#171917] border border-[#E4DFD3] dark:border-[#363A34] text-xs font-bold font-num text-[#1F1D18] dark:text-[#F3F1EB] focus:outline-none focus:ring-2 focus:ring-[#C8AD7F]/50"
                      />
                    </div>
                  )}
                  <div className="flex items-center justify-end gap-1.5 pt-0.5">
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/80 dark:bg-white/10 text-[#5E594F] dark:text-[#C8C3B8] text-xs font-semibold cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={savingEdit || !editingCatName.trim()}
                      className="px-3 py-1.5 rounded-lg bg-[#26231D] dark:bg-[#C8AD7F] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                    >
                      {savingEdit ? '...' : 'Simpan'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          );
        })}
      </div>

      {/* Guide Modal */}
      {showBudgetGuide && (
        <div
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="budget-guide-title"
        >
          <div className="bg-white dark:bg-[#1B1D1A] border border-transparent dark:border-[#2E312C] w-full max-w-[400px] rounded-3xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h2
                id="budget-guide-title"
                className="text-lg font-extrabold text-[#1F1D18] dark:text-[#F3F1EB]"
              >
                Kenalan dengan layar ini
              </h2>
              <button
                type="button"
                onClick={() => setShowBudgetGuide(false)}
                aria-label="Tutup panduan"
                className="w-9 h-9 rounded-xl bg-[#F4F1EA] dark:bg-[#252823] text-[#1F1D18] dark:text-[#F3F1EB] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <ol className="space-y-4 text-sm">
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#FAF3DF] dark:bg-[#332B18] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-bold flex items-center justify-center shrink-0">
                  1
                </span>
                <div>
                  <p className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">Atur Budget</p>
                  <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
                    Isi batas belanja tiap kategori agar pengeluaran bulanan tetap terkendali.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#FAF3DF] dark:bg-[#332B18] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-bold flex items-center justify-center shrink-0">
                  2
                </span>
                <div>
                  <p className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">Tambah kategori</p>
                  <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
                    Buat kategori khusus sesuai kebutuhan pengeluaran harian atau usaha Anda.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="w-6 h-6 rounded-full bg-[#FAF3DF] dark:bg-[#332B18] text-[#8C6D1F] dark:text-[#E2BC59] text-xs font-bold flex items-center justify-center shrink-0">
                  3
                </span>
                <div>
                  <p className="font-bold text-[#1F1D18] dark:text-[#F3F1EB]">
                    Ubah deskripsi &amp; batas
                  </p>
                  <p className="text-xs text-[#6B665B] dark:text-[#A39E93]">
                    Ketuk ikon pensil untuk mengubah nama/deskripsi kategori sekaligus batas
                    Budget bulanan kapan saja.
                  </p>
                </div>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowBudgetGuide(false)}
              className="w-full py-3.5 rounded-2xl bg-[#26231D] dark:bg-[#C8AD7F] text-white text-sm font-bold cursor-pointer"
            >
              Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
