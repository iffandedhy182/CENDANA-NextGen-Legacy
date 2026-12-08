import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
  type WriteBatch,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AppReview,
  AppReviewVote,
  BillingInvoice,
  Category,
  DeveloperNotification,
  DevSupportConfig,
  FeatureUpdateItem,
  LegalDocsContent,
  OfficialGuideConfig,
  ProPricingPromoConfig,
  ProSubscriberRecord,
  RecurringBill,
  SavingsGoal,
  Transaction,
  UserProfile,
  Wallet,
} from '../types/kasbon';
import { sanitizeFeatureUpdateId } from '../utils/featureUpdates';
import {
  buildEmailRegisterNotificationDraft,
  clampNotificationText,
  sanitizeNotificationIdSegment,
  type DeveloperNotificationDraft,
} from '../utils/devNotifications';
import { DEFAULT_LEGAL_DOCS } from '../config/legalDocs';
import {
  DEFAULT_OFFICIAL_GUIDE,
  normalizeOfficialGuideConfig,
} from '../utils/developerGuideData';
import {
  DEFAULT_FEATURE_STATUS_CONFIG,
  normalizeFeatureStatusConfig,
  type FeatureStatusConfig,
} from '../utils/featureStatus';
import {
  DEFAULT_ABOUT_APP_CONFIG,
  mergeNewerBuiltInReleases,
  normalizeAboutAppConfig,
  type AboutAppConfig,
} from '../utils/changelogConfig';
import {
  DEFAULT_DEV_SUPPORT_CONFIG,
  normalizeDevSupportConfig,
} from '../utils/reviewsAndSupport';
import {
  computeSevenDayTrialExpiryIso,
  DEFAULT_PRO_PRICING_CONFIG,
  FREE_PLAN_LIMITS,
  getAuthenticatedEmail,
  isSuperuserEmail,
  isSuperuserIdentity,
  normalizeComparisonRows,
  normalizePricingConfig,
  sanitizeLynkPaymentUrl,
  SUPERUSER_EMAIL,
} from '../utils/subscription';
import {
  createInitialBills,
  createInitialCategories,
  createInitialSavingsGoals,
  createInitialTransactions,
  createInitialWallets,
  LEGACY_SEED_CATEGORY_NAMES,
} from '../data/seedData';
import {
  clampString,
  formatRupiah,
  getTodayIsoDate,
  getWalletCategoryGroup,
  isLegacySavingsExpenseTransaction,
  MAX_KASBON_NOMINAL,
  sortCategoriesByOrder,
  sortWalletsByGroup,
  validateSavingsNominal,
} from '../utils/finance';

class DomainValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainValidationError';
  }
}

function generateSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now().toString(36)}-${random}`;
}

function resolveUserProEligibilityFromData(data: Record<string, unknown> | undefined): boolean {
  if (!data) return false;
  const email = typeof data.email === 'string' ? data.email : '';
  if (isSuperuserEmail(email)) return true;
  const plan = data.plan === 'pro' ? 'pro' : 'free';
  const planStatus = typeof data.planStatus === 'string' ? data.planStatus : 'active';
  if (plan !== 'pro' || planStatus !== 'active') return false;
  const planCycle = typeof data.planCycle === 'string' ? data.planCycle : 'monthly';
  const expiresAt = typeof data.expiresAt === 'string' ? data.expiresAt : '';
  if (planCycle === 'lifetime' && !expiresAt) return true;
  if (expiresAt) {
    const expMs = Date.parse(expiresAt);
    if (Number.isFinite(expMs) && expMs <= Date.now()) return false;
  }
  return true;
}

function getWalletCashDelta(type: Transaction['type'], amount: number, adminFee: number): number {
  if (type === 'income') return amount;
  if (type === 'expense') return -(amount + adminFee);
  return 0;
}

function getGoalBalanceDelta(
  type: Transaction['type'],
  amount: number,
  isSavingsGoalLinked: boolean
): number {
  if (type === 'savings_allocate') return amount;
  if (type === 'savings_release') return -amount;
  if (type === 'expense' && isSavingsGoalLinked) return amount;
  return 0;
}

async function commitBatchedOps(
  ops: Array<(batch: WriteBatch) => void>,
  chunkSize = 10
): Promise<void> {
  for (let i = 0; i < ops.length; i += chunkSize) {
    const batch = writeBatch(db);
    const slice = ops.slice(i, i + chunkSize);
    for (const applyOp of slice) {
      applyOp(batch);
    }
    await batch.commit();
  }
}

export async function ensureUserProfileAndSeed(user: User): Promise<UserProfile> {
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);

  try {
    const authEmail = getAuthenticatedEmail(user);
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      // Non-destructive one-time upgrade ONLY if legacy v1 category IDs still exist
      const catsRef = collection(db, `users/${user.uid}/categories`);
      const existingCatsSnap = await getDocs(query(catsRef, where('ownerId', '==', user.uid)));
      const existingCatIds = new Set(existingCatsSnap.docs.map((d) => d.id));
      const hasLegacyV1Categories = Object.keys(LEGACY_SEED_CATEGORY_NAMES).some((id) =>
        existingCatIds.has(id)
      );
      const hasNewStandard =
        existingCatIds.has('cat-topup-ewallet') ||
        existingCatIds.has('cat-belanja-kebutuhan') ||
        existingCatIds.has('cat-koin-tiktok');

      if (hasLegacyV1Categories && !hasNewStandard) {
        const migOps: Array<(batch: WriteBatch) => void> = [];
        for (const c of createInitialCategories(user.uid)) {
          if (!existingCatIds.has(c.id)) {
            migOps.push((migBatch) => {
              migBatch.set(doc(db, `users/${user.uid}/categories`, c.id), {
                ownerId: user.uid,
                name: clampString(c.name, 60),
                type: c.type,
                icon: clampString(c.icon, 40),
                colorTheme: c.colorTheme,
                monthlyBudget: c.monthlyBudget,
                sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : 0,
                createdAt: serverTimestamp(),
                updatedAt: serverTimestamp(),
              });
            });
          }
        }
        for (const oldDoc of existingCatsSnap.docs) {
          const expectedOldName = LEGACY_SEED_CATEGORY_NAMES[oldDoc.id];
          const data = oldDoc.data() as { name?: string };
          if (expectedOldName && data.name === expectedOldName) {
            migOps.push((migBatch) => {
              migBatch.delete(doc(db, `users/${user.uid}/categories`, oldDoc.id));
            });
          }
        }
        if (migOps.length > 0) {
          await commitBatchedOps(migOps, 10);
        }
      }
      const existingProfile = snap.data() as UserProfile;
      const isSuper = isSuperuserIdentity(
        authEmail || existingProfile.email,
        user.emailVerified
      );
      // Safe one-time backfill for legacy profiles created before SaaS subscription fields
      if (!existingProfile.plan) {
        const backfill = {
          plan: isSuper ? 'pro' : 'free',
          planStatus: 'active',
          planCycle: isSuper ? 'lifetime' : 'starter',
          expiresAt: '',
          role: isSuper ? 'superuser' : 'user',
          grantedBy: isSuper ? 'system' : '',
        } as const;
        await updateDoc(userRef, {
          ...backfill,
          updatedAt: serverTimestamp(),
        });
        return { ...existingProfile, ...backfill };
      }
      // Ensure verified developer profile stays synced as PRO · DEVELOPER in Firestore
      if (
        isSuper &&
        (existingProfile.role !== 'superuser' ||
          existingProfile.plan !== 'pro' ||
          existingProfile.planStatus !== 'active' ||
          existingProfile.planCycle !== 'lifetime' ||
          existingProfile.expiresAt !== '')
      ) {
        const syncedSuper = {
          plan: 'pro',
          planStatus: 'active',
          planCycle: 'lifetime',
          expiresAt: '',
          role: 'superuser',
          grantedBy: 'system',
        } as const;
        await updateDoc(userRef, {
          ...syncedSuper,
          updatedAt: serverTimestamp(),
        });
        return { ...existingProfile, ...syncedSuper };
      }
      return existingProfile;
    }

    const isSuper = isSuperuserIdentity(authEmail, user.emailVerified);
    const fallbackDisplayName = user.displayName || 'Pengguna CENDANA';
    const fallbackEmail = authEmail || 'user@kasbon.app';
    const profile: UserProfile = {
      uid: user.uid,
      displayName: clampString(fallbackDisplayName, 100) || 'Pengguna CENDANA',
      workspaceName: 'Centralisasi Dana & Aset',
      email: clampString(fallbackEmail, 200),
      reminderLeadDays: 3,
      autoReminderEnabled: false,
      plan: isSuper ? 'pro' : 'pro',
      planStatus: 'active',
      planCycle: isSuper ? 'lifetime' : 'trial',
      expiresAt: isSuper ? '' : computeSevenDayTrialExpiryIso(),
      role: isSuper ? 'superuser' : 'user',
      grantedBy: isSuper ? 'system' : 'email_trial_7d',
    };

    // Create parent profile document first so subcollection security rules (userProfileExists)
    // resolve with a single exists() check per item and never exceed Firestore's 20-lookup batch cap.
    await setDoc(userRef, {
      ...profile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    // Notify developer on brand-new non-superuser user onboarding (idempotent reg_<uid>)
    if (!isSuper) {
      const providerId = user.providerData?.[0]?.providerId || '';
      const providerLabel =
        providerId === 'google.com' ? 'Google' : 'Email & Kata Sandi';
      void createDeveloperNotificationDoc(
        buildEmailRegisterNotificationDraft({
          uid: user.uid,
          email: profile.email,
          displayName: profile.displayName,
          providerLabel,
        })
      );
    }

    // Clean Start Initialization for brand-new users:
    // Seed ONLY 3 default wallets (balance 0) and standard categories (budget 0) exactly once upon account creation.
    // Do NOT seed sample transactions, fictitious balances, investments, budget nominals, goals, loans, or bills.
    const seedOps: Array<(batch: WriteBatch) => void> = [];

    for (const w of createInitialWallets(user.uid)) {
      const wRef = doc(db, `users/${user.uid}/wallets`, w.id);
      seedOps.push((batch) => {
        batch.set(wRef, {
          ownerId: user.uid,
          name: clampString(w.name, 60),
          bankType: clampString(w.bankType, 40),
          balance: 0,
          isPrimary: w.isPrimary,
          colorTheme: w.colorTheme,
          note: clampString(w.note, 120),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }
    for (const c of createInitialCategories(user.uid)) {
      const cRef = doc(db, `users/${user.uid}/categories`, c.id);
      seedOps.push((batch) => {
        batch.set(cRef, {
          ownerId: user.uid,
          name: clampString(c.name, 60),
          type: c.type,
          icon: clampString(c.icon, 40),
          colorTheme: c.colorTheme,
          monthlyBudget: 0,
          sortOrder: typeof c.sortOrder === 'number' ? c.sortOrder : 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });
    }

    if (seedOps.length > 0) {
      await commitBatchedOps(seedOps, 10);
    }

    return profile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export interface RealtimeSubscriptions {
  onProfile: (profile: UserProfile | null) => void;
  onWallets: (wallets: Wallet[]) => void;
  onTransactions: (transactions: Transaction[]) => void;
  onCategories: (categories: Category[]) => void;
  onSavingsGoals: (goals: SavingsGoal[]) => void;
  onBills: (bills: RecurringBill[]) => void;
  onInvoices?: (invoices: BillingInvoice[]) => void;
  onError: (err: Error) => void;
}

export function subscribeUserData(
  uid: string,
  callbacks: RealtimeSubscriptions
): Unsubscribe {
  const unsubs: Unsubscribe[] = [];

  const profilePath = `users/${uid}`;
  unsubs.push(
    onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        callbacks.onProfile(snap.exists() ? (snap.data() as UserProfile) : null);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.GET, profilePath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const walletsPath = `users/${uid}/wallets`;
  unsubs.push(
    onSnapshot(
      query(collection(db, walletsPath), where('ownerId', '==', uid)),
      (snap) => {
        const list: Wallet[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<Wallet, 'id'>),
          id: d.id,
        }));
        callbacks.onWallets(sortWalletsByGroup(list));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, walletsPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const txPath = `users/${uid}/transactions`;
  unsubs.push(
    onSnapshot(
      query(collection(db, txPath), where('ownerId', '==', uid)),
      (snap) => {
        const list: Transaction[] = snap.docs
          .map((d) => ({
            ...(d.data() as Omit<Transaction, 'id'>),
            id: d.id,
          }))
          .filter(
            (tx) => tx.type === 'expense' || tx.type === 'income' || tx.type === 'transfer'
          );
        list.sort((a, b) => {
          const dateCmp = b.date.localeCompare(a.date);
          if (dateCmp !== 0) return dateCmp;
          return (b.time || '').localeCompare(a.time || '');
        });
        callbacks.onTransactions(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, txPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const catsPath = `users/${uid}/categories`;
  unsubs.push(
    onSnapshot(
      query(collection(db, catsPath), where('ownerId', '==', uid)),
      (snap) => {
        const list: Category[] = sortCategoriesByOrder(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<Category, 'id'>),
            id: d.id,
          }))
        );
        callbacks.onCategories(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, catsPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const goalsPath = `users/${uid}/savingsGoals`;
  unsubs.push(
    onSnapshot(
      query(collection(db, goalsPath), where('ownerId', '==', uid)),
      (snap) => {
        const list: SavingsGoal[] = snap.docs.map((d) => ({
          ...(d.data() as Omit<SavingsGoal, 'id'>),
          id: d.id,
        }));
        list.sort((a, b) => {
          if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
          return a.title.localeCompare(b.title);
        });
        callbacks.onSavingsGoals(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, goalsPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  const billsPath = `users/${uid}/bills`;
  unsubs.push(
    onSnapshot(
      query(collection(db, billsPath), where('ownerId', '==', uid)),
      (snap) => {
        const list: RecurringBill[] = snap.docs.map((d) => {
          const data = d.data() as Omit<RecurringBill, 'id'>;
          return {
            ...data,
            paidPeriods: Array.isArray(data.paidPeriods) ? data.paidPeriods : [],
            id: d.id,
          };
        });
        list.sort((a, b) => a.dueDay - b.dueDay || a.title.localeCompare(b.title, 'id'));
        callbacks.onBills(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, billsPath);
        } catch (wrapped) {
          callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    )
  );

  if (callbacks.onInvoices) {
    const invPath = `users/${uid}/invoices`;
    unsubs.push(
      onSnapshot(
        query(collection(db, invPath), where('ownerId', '==', uid)),
        (snap) => {
          const list: BillingInvoice[] = snap.docs.map((d) => ({
            ...(d.data() as Omit<BillingInvoice, 'id'>),
            id: d.id,
          }));
          list.sort((a, b) => (b.orderId || '').localeCompare(a.orderId || ''));
          callbacks.onInvoices?.(list);
        },
        (err) => {
          try {
            handleFirestoreError(err, OperationType.LIST, invPath);
          } catch (wrapped) {
            callbacks.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      )
    );
  }

  return () => {
    unsubs.forEach((fn) => fn());
  };
}

export async function createTransactionDoc(
  uid: string,
  txInput: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  wallet: Wallet | undefined,
  linkedGoal?: SavingsGoal
): Promise<string> {
  const txId = generateSafeId('tx');
  const path = `users/${uid}/transactions/${txId}`;
  const amountCheck = validateSavingsNominal(txInput.amount, { label: 'Nominal transaksi' });
  if (!amountCheck.valid) {
    throw new DomainValidationError(amountCheck.error || 'Nominal transaksi tidak valid.');
  }
  const safeAmount = amountCheck.sanitized;
  const safeFee = Math.max(0, Math.min(1_000_000_000, Math.round(txInput.adminFee || 0)));
  const cleanWalletId = clampString(txInput.walletId, 128);
  const cleanCategoryId = clampString(txInput.categoryId, 128);
  const targetGoalId =
    txInput.type === 'savings_allocate' ||
    txInput.type === 'savings_release' ||
    (txInput.type === 'expense' && Boolean(linkedGoal?.id))
      ? linkedGoal?.id || cleanCategoryId
      : '';

  try {
    await runTransaction(db, async (trx) => {
      const txRef = doc(db, `users/${uid}/transactions`, txId);
      const walletRef = cleanWalletId ? doc(db, `users/${uid}/wallets`, cleanWalletId) : null;
      const goalRef = targetGoalId ? doc(db, `users/${uid}/savingsGoals`, targetGoalId) : null;
      const userRef = doc(db, 'users', uid);
      const slot1Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_1');
      const slot2Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_2');

      const [walletSnap, goalSnap, userSnap, slot1Snap, slot2Snap] = await Promise.all([
        walletRef ? trx.get(walletRef) : Promise.resolve(null),
        goalRef ? trx.get(goalRef) : Promise.resolve(null),
        goalRef && txInput.type === 'savings_release' ? trx.get(userRef) : Promise.resolve(null),
        goalRef && txInput.type === 'savings_release' ? trx.get(slot1Ref) : Promise.resolve(null),
        goalRef && txInput.type === 'savings_release' ? trx.get(slot2Ref) : Promise.resolve(null),
      ]);

      let slot1GoalSnap = null;
      let slot2GoalSnap = null;
      if (txInput.type === 'savings_release' && slot1Snap && slot2Snap) {
        const s1GoalId = slot1Snap.exists() ? String(slot1Snap.data().goalId || '') : '';
        const s2GoalId = slot2Snap.exists() ? String(slot2Snap.data().goalId || '') : '';
        [slot1GoalSnap, slot2GoalSnap] = await Promise.all([
          s1GoalId && s1GoalId !== targetGoalId
            ? trx.get(doc(db, `users/${uid}/savingsGoals`, s1GoalId))
            : Promise.resolve(null),
          s2GoalId && s2GoalId !== targetGoalId
            ? trx.get(doc(db, `users/${uid}/savingsGoals`, s2GoalId))
            : Promise.resolve(null),
        ]);
      }

      if (walletRef) {
        if (!walletSnap || !walletSnap.exists()) {
          throw new DomainValidationError('Wallet sumber tidak ditemukan atau telah dihapus.');
        }
        const liveBalance = Math.round(Number(walletSnap.data().balance) || 0);
        const walletLabel = String(walletSnap.data().name || wallet?.name || 'Wallet');

        if (txInput.type === 'savings_allocate') {
          if (liveBalance < safeAmount) {
            throw new DomainValidationError(
              `Saldo wallet "${walletLabel}" (${formatRupiah(liveBalance)}) tidak mencukupi untuk alokasi ${formatRupiah(safeAmount)}.`
            );
          }
        } else {
          const cashDelta = getWalletCashDelta(txInput.type, safeAmount, safeFee);
          const nextBalance = Math.round(liveBalance + cashDelta);
          if (nextBalance < 0) {
            throw new DomainValidationError(
              `Saldo wallet "${walletLabel}" tidak mencukupi. Saldo tidak boleh minus.`
            );
          }
          if (nextBalance > MAX_KASBON_NOMINAL) {
            throw new DomainValidationError('Saldo wallet melebihi batas maksimal yang diizinkan.');
          }
          if (cashDelta !== 0) {
            trx.update(walletRef, {
              balance: nextBalance,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }

      if (goalRef) {
        if (!goalSnap || !goalSnap.exists()) {
          throw new DomainValidationError('Goal tabungan tidak ditemukan atau telah dihapus.');
        }
        const gData = goalSnap.data() as SavingsGoal;
        const liveCurrent = Math.max(0, Math.round(Number(gData.currentAmount) || 0));
        const liveTarget = Math.max(1, Math.round(Number(gData.targetAmount) || 1));
        const goalDelta = getGoalBalanceDelta(txInput.type, safeAmount, true);
        const nextSaved = Math.round(liveCurrent + goalDelta);

        if (nextSaved < 0) {
          throw new DomainValidationError(
            `Nominal pelepasan melebihi alokasi goal "${gData.title}" (${formatRupiah(liveCurrent)}).`
          );
        }
        if (nextSaved > MAX_KASBON_NOMINAL) {
          throw new DomainValidationError('Saldo terkumpul goal melebihi batas maksimal.');
        }

        const nextStatus: SavingsGoal['status'] = nextSaved >= liveTarget ? 'completed' : 'active';

        // If a Free user releases funds from a completed goal (reactivating it), verify/claim an active slot
        if (
          txInput.type === 'savings_release' &&
          gData.status === 'completed' &&
          nextStatus === 'active'
        ) {
          const isPro = resolveUserProEligibilityFromData(userSnap?.data());
          if (!isPro) {
            const s1GoalId = slot1Snap?.exists() ? String(slot1Snap.data().goalId || '') : '';
            const s2GoalId = slot2Snap?.exists() ? String(slot2Snap.data().goalId || '') : '';
            const alreadyInSlot = s1GoalId === targetGoalId || s2GoalId === targetGoalId;
            if (!alreadyInSlot) {
              const s1Free =
                !s1GoalId ||
                !slot1GoalSnap?.exists() ||
                slot1GoalSnap.data()?.status === 'completed';
              const s2Free =
                !s2GoalId ||
                !slot2GoalSnap?.exists() ||
                slot2GoalSnap.data()?.status === 'completed';
              if (s1Free) {
                trx.set(slot1Ref, { ownerId: uid, goalId: targetGoalId, updatedAt: serverTimestamp() });
              } else if (s2Free) {
                trx.set(slot2Ref, { ownerId: uid, goalId: targetGoalId, updatedAt: serverTimestamp() });
              } else {
                throw new DomainValidationError(
                  `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} goal aktif terpenuhi. Goal yang sudah selesai tidak dapat diaktifkan kembali sebelum slot tersedia.`
                );
              }
            }
          }
        }

        trx.update(goalRef, {
          currentAmount: nextSaved,
          status: nextStatus,
          updatedAt: serverTimestamp(),
        });
      }

      trx.set(txRef, {
        ownerId: uid,
        type: txInput.type,
        amount: safeAmount,
        adminFee: safeFee,
        walletId: cleanWalletId,
        toWalletId: clampString(txInput.toWalletId, 128),
        categoryId: cleanCategoryId,
        categoryName: clampString(txInput.categoryName, 60),
        title: clampString(txInput.title, 120) || 'Transaksi',
        date: clampString(txInput.date, 20),
        time: clampString(txInput.time, 10),
        personName: clampString(txInput.personName, 100),
        place: clampString(txInput.place, 100),
        needOrWant: txInput.needOrWant,
        linkedLoanId: '',
        note: clampString(txInput.note, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    return txId;
  } catch (error) {
    if (error instanceof DomainValidationError) throw error;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateTransactionDoc(
  uid: string,
  oldTx: Transaction,
  txInput: Omit<Transaction, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
  wallets: Wallet[],
  savingsGoals: SavingsGoal[] = []
): Promise<void> {
  const path = `users/${uid}/transactions/${oldTx.id}`;
  const amountCheck = validateSavingsNominal(txInput.amount, { label: 'Nominal transaksi' });
  if (!amountCheck.valid) {
    throw new DomainValidationError(amountCheck.error || 'Nominal transaksi tidak valid.');
  }
  const safeAmount = amountCheck.sanitized;
  const safeFee = Math.max(0, Math.min(1_000_000_000, Math.round(txInput.adminFee || 0)));
  const newWalletId = clampString(txInput.walletId, 128);
  const newCategoryId = clampString(txInput.categoryId, 128);

  const knownGoalIds = new Set(savingsGoals.map((g) => g.id));

  try {
    await runTransaction(db, async (trx) => {
      const txRef = doc(db, `users/${uid}/transactions`, oldTx.id);
      const txSnap = await trx.get(txRef);
      if (!txSnap.exists()) {
        throw new DomainValidationError('Transaksi tidak ditemukan atau telah dihapus.');
      }
      const liveOld = { ...(txSnap.data() as Transaction), id: oldTx.id };

      const oldWalletId = String(liveOld.walletId || '');
      const oldWalletRef = oldWalletId ? doc(db, `users/${uid}/wallets`, oldWalletId) : null;
      const newWalletRef =
        newWalletId && newWalletId !== oldWalletId
          ? doc(db, `users/${uid}/wallets`, newWalletId)
          : oldWalletRef;

      const oldWasGoalLinked =
        liveOld.type === 'savings_allocate' ||
        liveOld.type === 'savings_release' ||
        isLegacySavingsExpenseTransaction(liveOld, savingsGoals);
      const oldGoalId = oldWasGoalLinked ? String(liveOld.categoryId || '') : '';

      const newIsGoalLinked =
        txInput.type === 'savings_allocate' ||
        txInput.type === 'savings_release' ||
        (txInput.type === 'expense' &&
          Boolean(newCategoryId) &&
          knownGoalIds.has(newCategoryId));
      const newGoalId = newIsGoalLinked ? newCategoryId : '';

      const oldGoalRef = oldGoalId ? doc(db, `users/${uid}/savingsGoals`, oldGoalId) : null;
      const newGoalRef =
        newGoalId && newGoalId !== oldGoalId
          ? doc(db, `users/${uid}/savingsGoals`, newGoalId)
          : oldGoalRef;

      const [oldWalletSnap, newWalletSnap, oldGoalSnap, newGoalSnap] = await Promise.all([
        oldWalletRef ? trx.get(oldWalletRef) : Promise.resolve(null),
        newWalletRef && newWalletRef !== oldWalletRef
          ? trx.get(newWalletRef)
          : Promise.resolve(null),
        oldGoalRef ? trx.get(oldGoalRef) : Promise.resolve(null),
        newGoalRef && newGoalRef !== oldGoalRef ? trx.get(newGoalRef) : Promise.resolve(null),
      ]);

      const resolvedNewWalletSnap =
        newWalletRef === oldWalletRef ? oldWalletSnap : newWalletSnap;
      const resolvedNewGoalSnap =
        newGoalRef === oldGoalRef ? oldGoalSnap : newGoalSnap;

      const oldCashDelta = getWalletCashDelta(
        liveOld.type,
        Math.round(Number(liveOld.amount) || 0),
        Math.round(Number(liveOld.adminFee) || 0)
      );
      const newCashDelta = getWalletCashDelta(txInput.type, safeAmount, safeFee);

      if (oldWalletRef && newWalletRef && oldWalletId === newWalletId) {
        if (oldCashDelta !== 0 || newCashDelta !== 0 || txInput.type === 'savings_allocate') {
          if (!oldWalletSnap || !oldWalletSnap.exists()) {
            throw new DomainValidationError('Wallet sumber tidak ditemukan.');
          }
          const liveBal = Math.round(Number(oldWalletSnap.data().balance) || 0);
          const wName = String(
            oldWalletSnap.data().name ||
              wallets.find((w) => w.id === oldWalletId)?.name ||
              'Wallet'
          );
          if (txInput.type === 'savings_allocate' && liveBal < safeAmount) {
            throw new DomainValidationError(
              `Saldo wallet "${wName}" (${formatRupiah(liveBal)}) tidak mencukupi untuk alokasi ini.`
            );
          }
          const nextBal = Math.round(liveBal + (newCashDelta - oldCashDelta));
          if (nextBal < 0) {
            throw new DomainValidationError(
              `Saldo wallet "${wName}" tidak mencukupi. Saldo tidak boleh minus.`
            );
          }
          if (nextBal > MAX_KASBON_NOMINAL) {
            throw new DomainValidationError('Saldo wallet melebihi batas maksimal.');
          }
          if (newCashDelta !== oldCashDelta) {
            trx.update(oldWalletRef, { balance: nextBal, updatedAt: serverTimestamp() });
          }
        }
      } else {
        if (oldWalletRef && oldCashDelta !== 0 && oldWalletSnap?.exists()) {
          const liveOldBal = Math.round(Number(oldWalletSnap.data().balance) || 0);
          const nextOldBal = Math.round(liveOldBal - oldCashDelta);
          if (nextOldBal < 0) {
            throw new DomainValidationError(
              `Perubahan transaksi akan membuat saldo wallet "${oldWalletSnap.data().name}" menjadi minus.`
            );
          }
          trx.update(oldWalletRef, { balance: nextOldBal, updatedAt: serverTimestamp() });
        }
        if (newWalletRef) {
          if (!resolvedNewWalletSnap || !resolvedNewWalletSnap.exists()) {
            throw new DomainValidationError('Wallet tujuan tidak ditemukan.');
          }
          const liveNewBal = Math.round(Number(resolvedNewWalletSnap.data().balance) || 0);
          const newWName = String(resolvedNewWalletSnap.data().name || 'Wallet');
          if (txInput.type === 'savings_allocate' && liveNewBal < safeAmount) {
            throw new DomainValidationError(
              `Saldo wallet "${newWName}" (${formatRupiah(liveNewBal)}) tidak mencukupi untuk alokasi ini.`
            );
          }
          if (newCashDelta !== 0) {
            const nextNewBal = Math.round(liveNewBal + newCashDelta);
            if (nextNewBal < 0) {
              throw new DomainValidationError(
                `Saldo wallet "${newWName}" tidak mencukupi. Saldo tidak boleh minus.`
              );
            }
            if (nextNewBal > MAX_KASBON_NOMINAL) {
              throw new DomainValidationError('Saldo wallet melebihi batas maksimal.');
            }
            trx.update(newWalletRef, { balance: nextNewBal, updatedAt: serverTimestamp() });
          }
        }
      }

      const oldGoalDelta = getGoalBalanceDelta(
        liveOld.type,
        Math.round(Number(liveOld.amount) || 0),
        oldWasGoalLinked
      );
      const newGoalDelta = getGoalBalanceDelta(txInput.type, safeAmount, newIsGoalLinked);

      if (oldGoalRef && newGoalRef && oldGoalId === newGoalId) {
        if (oldGoalSnap?.exists()) {
          const gData = oldGoalSnap.data() as SavingsGoal;
          const diff = newGoalDelta - oldGoalDelta;
          if (diff !== 0) {
            const nextSaved = Math.round((Number(gData.currentAmount) || 0) + diff);
            if (nextSaved < 0) {
              throw new DomainValidationError(
                `Perubahan membuat saldo goal "${gData.title}" menjadi negatif.`
              );
            }
            if (nextSaved > MAX_KASBON_NOMINAL) {
              throw new DomainValidationError('Saldo terkumpul goal melebihi batas maksimal.');
            }
            trx.update(oldGoalRef, {
              currentAmount: nextSaved,
              status: nextSaved >= gData.targetAmount ? 'completed' : 'active',
              updatedAt: serverTimestamp(),
            });
          }
        }
      } else {
        if (oldGoalRef && oldGoalDelta !== 0 && oldGoalSnap?.exists()) {
          const gData = oldGoalSnap.data() as SavingsGoal;
          const nextSaved = Math.round((Number(gData.currentAmount) || 0) - oldGoalDelta);
          if (nextSaved < 0) {
            throw new DomainValidationError(
              `Perubahan dibatalkan karena saldo goal "${gData.title}" tidak mencukupi.`
            );
          }
          trx.update(oldGoalRef, {
            currentAmount: nextSaved,
            status: nextSaved >= gData.targetAmount ? 'completed' : 'active',
            updatedAt: serverTimestamp(),
          });
        }
        if (newGoalRef && newGoalDelta !== 0) {
          if (!resolvedNewGoalSnap || !resolvedNewGoalSnap.exists()) {
            throw new DomainValidationError('Goal tabungan target tidak ditemukan.');
          }
          const gData = resolvedNewGoalSnap.data() as SavingsGoal;
          const nextSaved = Math.round((Number(gData.currentAmount) || 0) + newGoalDelta);
          if (nextSaved < 0) {
            throw new DomainValidationError(
              `Saldo goal "${gData.title}" tidak mencukupi untuk pengurangan ini.`
            );
          }
          if (nextSaved > MAX_KASBON_NOMINAL) {
            throw new DomainValidationError('Saldo terkumpul goal melebihi batas maksimal.');
          }
          trx.update(newGoalRef, {
            currentAmount: nextSaved,
            status: nextSaved >= gData.targetAmount ? 'completed' : 'active',
            updatedAt: serverTimestamp(),
          });
        }
      }

      trx.update(txRef, {
        type: txInput.type,
        amount: safeAmount,
        adminFee: safeFee,
        walletId: newWalletId,
        toWalletId: clampString(txInput.toWalletId, 128),
        categoryId: newCategoryId,
        categoryName: clampString(txInput.categoryName, 60),
        title: clampString(txInput.title, 120) || 'Transaksi',
        date: clampString(txInput.date, 20),
        time: clampString(txInput.time, 10),
        personName: clampString(txInput.personName, 100),
        place: clampString(txInput.place, 100),
        needOrWant: txInput.needOrWant,
        linkedLoanId: '',
        note: clampString(txInput.note, 500),
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (error instanceof DomainValidationError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTransactionDoc(
  uid: string,
  tx: Transaction,
  wallets: Wallet[],
  savingsGoals: SavingsGoal[] = []
): Promise<void> {
  const path = `users/${uid}/transactions/${tx.id}`;

  try {
    await runTransaction(db, async (trx) => {
      const txRef = doc(db, `users/${uid}/transactions`, tx.id);
      const txSnap = await trx.get(txRef);
      if (!txSnap.exists()) {
        return;
      }
      const liveTx = { ...(txSnap.data() as Transaction), id: tx.id };
      const liveAmount = Math.round(Number(liveTx.amount) || 0);
      const liveFee = Math.round(Number(liveTx.adminFee) || 0);

      const cashDelta = getWalletCashDelta(liveTx.type, liveAmount, liveFee);
      const walletRef =
        cashDelta !== 0 && liveTx.walletId
          ? doc(db, `users/${uid}/wallets`, liveTx.walletId)
          : null;

      const isGoalLinked =
        liveTx.type === 'savings_allocate' ||
        liveTx.type === 'savings_release' ||
        liveTx.type === 'savings_adjust' ||
        isLegacySavingsExpenseTransaction(liveTx, savingsGoals);
      const goalRef =
        isGoalLinked && liveTx.categoryId
          ? doc(db, `users/${uid}/savingsGoals`, liveTx.categoryId)
          : null;

      const [walletSnap, goalSnap] = await Promise.all([
        walletRef ? trx.get(walletRef) : Promise.resolve(null),
        goalRef ? trx.get(goalRef) : Promise.resolve(null),
      ]);

      if (walletRef && walletSnap?.exists()) {
        const liveBal = Math.round(Number(walletSnap.data().balance) || 0);
        const revert = -cashDelta;
        const nextBal = Math.round(liveBal + revert);
        if (nextBal < 0) {
          const wName = String(
            walletSnap.data().name ||
              wallets.find((w) => w.id === liveTx.walletId)?.name ||
              'Wallet'
          );
          throw new DomainValidationError(
            `Transaksi ini tidak dapat dihapus karena akan membuat saldo wallet "${wName}" menjadi minus.`
          );
        }
        trx.update(walletRef, {
          balance: nextBal,
          updatedAt: serverTimestamp(),
        });
      }

      if (goalRef && goalSnap?.exists()) {
        const gData = goalSnap.data() as SavingsGoal;
        let goalDelta = getGoalBalanceDelta(liveTx.type, liveAmount, true);
        if (liveTx.type === 'savings_adjust') {
          const dirDown =
            String(liveTx.place || '').toLowerCase() === 'adjust_down' ||
            String(liveTx.title || '').includes('(-)');
          goalDelta = dirDown ? -liveAmount : liveAmount;
        }
        const reverted = Math.round((Number(gData.currentAmount) || 0) - goalDelta);
        if (reverted < 0) {
          throw new DomainValidationError(
            `Catatan tidak dapat dihapus karena saldo goal "${gData.title}" sudah dilepas/berubah.`
          );
        }
        trx.update(goalRef, {
          currentAmount: reverted,
          status: reverted >= gData.targetAmount ? 'completed' : 'active',
          updatedAt: serverTimestamp(),
        });
      }

      trx.delete(txRef);
    });
  } catch (error) {
    if (error instanceof DomainValidationError) throw error;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function releaseSavingsGoalDoc(
  uid: string,
  params: {
    goal: SavingsGoal;
    walletId: string;
    amount: number;
    date: string;
    note?: string;
  }
): Promise<string> {
  const { goal, walletId, amount, date, note } = params;
  const check = validateSavingsNominal(amount, { label: 'Nominal penarikan' });
  if (!check.valid) {
    throw new DomainValidationError(check.error || 'Nominal penarikan tidak valid.');
  }
  const titleLabel = `Pelepasan Dana · ${goal.title}`.slice(0, 120);
  const categoryLabel = `NabungYuk!! · ${goal.title}`.slice(0, 60);
  return createTransactionDoc(
    uid,
    {
      type: 'savings_release',
      amount: check.sanitized,
      adminFee: 0,
      walletId: clampString(walletId, 128),
      toWalletId: '',
      categoryId: goal.id,
      categoryName: categoryLabel,
      title: titleLabel,
      date: clampString(date, 20) || getTodayIsoDate(),
      time: '',
      personName: '',
      place: '',
      needOrWant: 'none',
      linkedLoanId: '',
      note: clampString(note || 'Dana dilepas ke saldo bebas wallet', 500),
    },
    undefined,
    goal
  );
}

export async function createWalletDoc(
  uid: string,
  walletInput: Omit<Wallet, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const walletId = generateSafeId('wallet');
  const path = `users/${uid}/wallets/${walletId}`;
  const roundedBalance = Math.round(walletInput.balance || 0);
  if (roundedBalance < 0) {
    throw new Error('Saldo awal wallet tidak boleh bernilai minus.');
  }
  const cleanCardTier =
    typeof walletInput.cardTier === 'string'
      ? walletInput.cardTier
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, '')
          .slice(0, 40)
      : '';
  try {
    const payload: Record<string, unknown> = {
      ownerId: uid,
      name: clampString(walletInput.name, 60) || 'Wallet Baru',
      bankType: clampString(walletInput.bankType, 40) || 'Lainnya',
      balance: Math.min(1_000_000_000_000, roundedBalance),
      isPrimary: Boolean(walletInput.isPrimary),
      colorTheme: walletInput.colorTheme,
      note: clampString(walletInput.note, 120),
      sortOrder: Math.max(0, Math.min(10000, Math.round(walletInput.sortOrder ?? 999))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (cleanCardTier) {
      payload.cardTier = cleanCardTier;
    }
    await setDoc(doc(db, `users/${uid}/wallets`, walletId), payload);
    return walletId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reorderWalletsDoc(
  uid: string,
  orderedWallets: Array<{ id: string; sortOrder: number }>
): Promise<void> {
  const path = `users/${uid}/wallets`;
  try {
    const batch = writeBatch(db);
    for (const item of orderedWallets) {
      const safeOrder = Math.max(0, Math.min(10000, Math.round(item.sortOrder)));
      batch.update(doc(db, `users/${uid}/wallets`, item.id), {
        sortOrder: safeOrder,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateWalletDoc(
  uid: string,
  walletId: string,
  updates: {
    name: string;
    balance: number;
    note: string;
    cardTier?: string;
  }
): Promise<void> {
  const path = `users/${uid}/wallets/${walletId}`;
  const roundedBalance = Math.round(updates.balance || 0);
  if (roundedBalance < 0) {
    throw new Error('Saldo wallet tidak boleh bernilai minus.');
  }
  try {
    const safeName = clampString(updates.name, 60) || 'Wallet';
    const safeBalance = Math.min(1_000_000_000_000, roundedBalance);
    const safeNote = clampString(updates.note, 120);
    const payload: Record<string, unknown> = {
      name: safeName,
      balance: safeBalance,
      note: safeNote,
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.cardTier === 'string') {
      payload.cardTier = updates.cardTier
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '')
        .slice(0, 40);
    }
    await updateDoc(doc(db, `users/${uid}/wallets`, walletId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteWalletDoc(uid: string, walletId: string): Promise<void> {
  const path = `users/${uid}/wallets/${walletId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/wallets`, walletId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function transferBetweenWalletsDoc(
  uid: string,
  fromWallet: Wallet,
  toWallet: Wallet,
  amount: number,
  adminFee: number,
  date: string,
  note: string
): Promise<void> {
  const path = `users/${uid}/wallets/${fromWallet.id}`;
  const safeAmount = Math.max(1, Math.round(amount));
  const safeFee = Math.max(0, Math.round(adminFee || 0));
  if (Math.round(fromWallet.balance - safeAmount - safeFee) < 0) {
    throw new Error(
      `Saldo wallet "${fromWallet.name}" tidak mencukupi untuk transfer. Saldo tidak boleh minus.`
    );
  }

  try {
    const batch = writeBatch(db);

    batch.update(doc(db, `users/${uid}/wallets`, fromWallet.id), {
      balance: Math.round(fromWallet.balance - safeAmount - safeFee),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, `users/${uid}/wallets`, toWallet.id), {
      balance: Math.round(toWallet.balance + safeAmount),
      updatedAt: serverTimestamp(),
    });

    const txId = generateSafeId('tx');
    const nowTime = new Date().toTimeString().slice(0, 5);
    batch.set(doc(db, `users/${uid}/transactions`, txId), {
      ownerId: uid,
      type: 'transfer',
      amount: safeAmount,
      adminFee: safeFee,
      walletId: fromWallet.id,
      toWalletId: toWallet.id,
      categoryId: '',
      categoryName: 'Transfer Wallet',
      title: clampString(`Transfer ${fromWallet.name} → ${toWallet.name}`, 120),
      date: clampString(date, 20),
      time: nowTime,
      personName: '',
      place: `${fromWallet.name} ke ${toWallet.name}`,
      needOrWant: 'none',
      linkedLoanId: '',
      note: clampString(note, 500),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createCategoryDoc(
  uid: string,
  catInput: Omit<Category, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const catId = generateSafeId('cat');
  const path = `users/${uid}/categories/${catId}`;
  try {
    await setDoc(doc(db, `users/${uid}/categories`, catId), {
      ownerId: uid,
      name: clampString(catInput.name, 60) || 'Kategori Baru',
      type: catInput.type,
      icon: clampString(catInput.icon, 40) || 'tag',
      colorTheme: catInput.colorTheme,
      monthlyBudget: Math.max(0, Math.round(catInput.monthlyBudget || 0)),
      sortOrder: Math.max(0, Math.min(10000, Math.round(catInput.sortOrder ?? 999))),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return catId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function reorderCategoriesDoc(
  uid: string,
  orderedCategories: Array<{ id: string; sortOrder: number }>
): Promise<void> {
  const path = `users/${uid}/categories`;
  try {
    const batch = writeBatch(db);
    for (const item of orderedCategories) {
      const safeOrder = Math.max(0, Math.min(10000, Math.round(item.sortOrder)));
      batch.update(doc(db, `users/${uid}/categories`, item.id), {
        sortOrder: safeOrder,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateDisplayNameDoc(
  uid: string,
  displayName: string
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: clampString(displayName, 100) || 'Pengguna CENDANA',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserAvatarDoc(
  uid: string,
  updates: { avatarId?: string; avatarDataUrl?: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof updates.avatarId === 'string') {
      payload.avatarId = clampString(updates.avatarId, 30) || 'pria';
    }
    if (typeof updates.avatarDataUrl === 'string') {
      payload.avatarDataUrl = updates.avatarDataUrl.slice(0, 45000);
    }
    await updateDoc(doc(db, 'users', uid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCategoryDoc(
  uid: string,
  categoryId: string,
  updates: { name: string; monthlyBudget: number }
): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/categories`, categoryId), {
      name: clampString(updates.name, 60) || 'Kategori',
      monthlyBudget: Math.max(0, Math.round(updates.monthlyBudget)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCategoryBudgetDoc(
  uid: string,
  categoryId: string,
  monthlyBudget: number
): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/categories`, categoryId), {
      monthlyBudget: Math.max(0, Math.round(monthlyBudget)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCategoryDoc(uid: string, categoryId: string): Promise<void> {
  const path = `users/${uid}/categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/categories`, categoryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createSavingsGoalDoc(
  uid: string,
  goalInput: Omit<SavingsGoal, 'id' | 'ownerId' | 'status' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const goalId = generateSafeId('goal');
  const path = `users/${uid}/savingsGoals/${goalId}`;

  const targetCheck = validateSavingsNominal(goalInput.targetAmount, { label: 'Target nominal' });
  if (!targetCheck.valid) {
    throw new DomainValidationError(targetCheck.error || 'Target nominal tabungan tidak valid.');
  }
  const currentCheck = validateSavingsNominal(goalInput.currentAmount || 0, {
    allowZero: true,
    label: 'Saldo terkumpul awal',
  });
  if (!currentCheck.valid) {
    throw new DomainValidationError(currentCheck.error || 'Saldo awal tabungan tidak valid.');
  }
  const safeTarget = targetCheck.sanitized;
  const safeCurrent = currentCheck.sanitized;
  const cleanTargetDate = clampString(goalInput.targetDate, 20);
  if (cleanTargetDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanTargetDate)) {
    throw new DomainValidationError('Format tanggal target harus YYYY-MM-DD.');
  }
  const status: SavingsGoal['status'] = safeCurrent >= safeTarget ? 'completed' : 'active';

  try {
    // Pre-read active goals outside transaction to detect any legacy active goals not yet bound to slots
    const existingGoalsSnap = await getDocs(
      query(collection(db, `users/${uid}/savingsGoals`), where('ownerId', '==', uid))
    );
    const activeLegacyGoalIds = existingGoalsSnap.docs
      .filter((d) => {
        const g = d.data() as SavingsGoal;
        const amt = Math.max(0, Math.round(Number(g.currentAmount) || 0));
        const tgt = Math.max(1, Math.round(Number(g.targetAmount) || 1));
        return g.status === 'active' || amt < tgt;
      })
      .map((d) => d.id);

    await runTransaction(db, async (trx) => {
      const userRef = doc(db, 'users', uid);
      const goalRef = doc(db, `users/${uid}/savingsGoals`, goalId);
      const slot1Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_1');
      const slot2Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_2');

      const [userSnap, slot1Snap, slot2Snap] = await Promise.all([
        trx.get(userRef),
        trx.get(slot1Ref),
        trx.get(slot2Ref),
      ]);

      const s1GoalId = slot1Snap.exists() ? String(slot1Snap.data().goalId || '') : '';
      const s2GoalId = slot2Snap.exists() ? String(slot2Snap.data().goalId || '') : '';
      const [slot1GoalSnap, slot2GoalSnap] = await Promise.all([
        s1GoalId ? trx.get(doc(db, `users/${uid}/savingsGoals`, s1GoalId)) : Promise.resolve(null),
        s2GoalId ? trx.get(doc(db, `users/${uid}/savingsGoals`, s2GoalId)) : Promise.resolve(null),
      ]);

      const isPro = resolveUserProEligibilityFromData(userSnap.data());

      if (!isPro && status === 'active') {
        if (activeLegacyGoalIds.length >= FREE_PLAN_LIMITS.maxActiveSavingsGoals) {
          throw new DomainValidationError(
            `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} target tabungan aktif terpenuhi. Upgrade ke CENDANA Pro untuk menambah goal tanpa batas.`
          );
        }

        const s1Free =
          !s1GoalId || !slot1GoalSnap?.exists() || slot1GoalSnap.data()?.status === 'completed';
        const s2Free =
          !s2GoalId || !slot2GoalSnap?.exists() || slot2GoalSnap.data()?.status === 'completed';

        if (s1Free) {
          trx.set(slot1Ref, { ownerId: uid, goalId, updatedAt: serverTimestamp() });
        } else if (s2Free) {
          trx.set(slot2Ref, { ownerId: uid, goalId, updatedAt: serverTimestamp() });
        } else {
          throw new DomainValidationError(
            `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} target tabungan aktif terpenuhi.`
          );
        }
      }

      trx.set(goalRef, {
        ownerId: uid,
        title: clampString(goalInput.title, 80) || 'Target Tabungan',
        description: clampString(goalInput.description, 300),
        targetAmount: safeTarget,
        currentAmount: safeCurrent,
        targetDate: cleanTargetDate,
        colorTheme: goalInput.colorTheme,
        status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    return goalId;
  } catch (error) {
    if (error instanceof DomainValidationError) throw error;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateSavingsGoalDoc(
  uid: string,
  goalId: string,
  updates: {
    title: string;
    description: string;
    targetAmount: number;
    currentAmount: number;
    targetDate: string;
    colorTheme: SavingsGoal['colorTheme'];
    defaultWalletId?: string;
    adjustmentNote?: string;
  }
): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goalId}`;
  const targetCheck = validateSavingsNominal(updates.targetAmount, { label: 'Target nominal' });
  if (!targetCheck.valid) {
    throw new DomainValidationError(targetCheck.error || 'Target nominal tidak valid.');
  }
  const currentCheck = validateSavingsNominal(updates.currentAmount, {
    allowZero: true,
    label: 'Saldo terkumpul',
  });
  if (!currentCheck.valid) {
    throw new DomainValidationError(currentCheck.error || 'Saldo terkumpul tidak valid.');
  }
  const safeTarget = targetCheck.sanitized;
  const safeCurrent = currentCheck.sanitized;
  const cleanTargetDate = clampString(updates.targetDate, 20);
  if (cleanTargetDate && !/^\d{4}-\d{2}-\d{2}$/.test(cleanTargetDate)) {
    throw new DomainValidationError('Format tanggal target harus YYYY-MM-DD.');
  }
  const safeTitle = clampString(updates.title, 80) || 'Target Tabungan';
  const nextStatus: SavingsGoal['status'] = safeCurrent >= safeTarget ? 'completed' : 'active';

  try {
    const existingGoalsSnap = await getDocs(
      query(collection(db, `users/${uid}/savingsGoals`), where('ownerId', '==', uid))
    );
    const otherActiveCount = existingGoalsSnap.docs.filter((d) => {
      if (d.id === goalId) return false;
      const g = d.data() as SavingsGoal;
      const amt = Math.max(0, Math.round(Number(g.currentAmount) || 0));
      const tgt = Math.max(1, Math.round(Number(g.targetAmount) || 1));
      return g.status === 'active' || amt < tgt;
    }).length;

    await runTransaction(db, async (trx) => {
      const userRef = doc(db, 'users', uid);
      const goalRef = doc(db, `users/${uid}/savingsGoals`, goalId);
      const slot1Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_1');
      const slot2Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_2');

      const [goalSnap, userSnap, slot1Snap, slot2Snap] = await Promise.all([
        trx.get(goalRef),
        trx.get(userRef),
        trx.get(slot1Ref),
        trx.get(slot2Ref),
      ]);

      if (!goalSnap.exists()) {
        throw new DomainValidationError('Target tabungan tidak ditemukan atau telah dihapus.');
      }

      const prevData = goalSnap.data() as SavingsGoal;
      const livePrevCurrent = Math.max(0, Math.round(Number(prevData.currentAmount) || 0));
      const s1GoalId = slot1Snap.exists() ? String(slot1Snap.data().goalId || '') : '';
      const s2GoalId = slot2Snap.exists() ? String(slot2Snap.data().goalId || '') : '';

      const [slot1GoalSnap, slot2GoalSnap] = await Promise.all([
        s1GoalId && s1GoalId !== goalId
          ? trx.get(doc(db, `users/${uid}/savingsGoals`, s1GoalId))
          : Promise.resolve(null),
        s2GoalId && s2GoalId !== goalId
          ? trx.get(doc(db, `users/${uid}/savingsGoals`, s2GoalId))
          : Promise.resolve(null),
      ]);

      const isPro = resolveUserProEligibilityFromData(userSnap.data());

      if (!isPro && prevData.status === 'completed' && nextStatus === 'active') {
        if (otherActiveCount >= FREE_PLAN_LIMITS.maxActiveSavingsGoals) {
          throw new DomainValidationError(
            `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} goal aktif terpenuhi. Goal ini tidak dapat diaktifkan kembali sebelum slot tersedia.`
          );
        }
        const alreadyInSlot = s1GoalId === goalId || s2GoalId === goalId;
        if (!alreadyInSlot) {
          const s1Free =
            !s1GoalId || !slot1GoalSnap?.exists() || slot1GoalSnap.data()?.status === 'completed';
          const s2Free =
            !s2GoalId || !slot2GoalSnap?.exists() || slot2GoalSnap.data()?.status === 'completed';
          if (s1Free) {
            trx.set(slot1Ref, { ownerId: uid, goalId, updatedAt: serverTimestamp() });
          } else if (s2Free) {
            trx.set(slot2Ref, { ownerId: uid, goalId, updatedAt: serverTimestamp() });
          } else {
            throw new DomainValidationError(
              `Kuota Paket Starter maksimal ${FREE_PLAN_LIMITS.maxActiveSavingsGoals} goal aktif terpenuhi.`
            );
          }
        }
      } else if (nextStatus === 'completed') {
        if (s1GoalId === goalId) {
          trx.set(slot1Ref, { ownerId: uid, goalId: '', updatedAt: serverTimestamp() });
        }
        if (s2GoalId === goalId) {
          trx.set(slot2Ref, { ownerId: uid, goalId: '', updatedAt: serverTimestamp() });
        }
      }

      trx.update(goalRef, {
        title: safeTitle,
        description: clampString(updates.description, 300),
        targetAmount: safeTarget,
        currentAmount: safeCurrent,
        targetDate: cleanTargetDate,
        colorTheme: updates.colorTheme,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      // Automatic Adjustment Journal (jurnal penyesuaian) when currentAmount is edited directly
      if (safeCurrent !== livePrevCurrent) {
        const delta = safeCurrent - livePrevCurrent;
        const adjustTxId = generateSafeId('tx');
        trx.set(doc(db, `users/${uid}/transactions`, adjustTxId), {
          ownerId: uid,
          type: 'savings_adjust',
          amount: Math.abs(delta),
          adminFee: 0,
          walletId: clampString(updates.defaultWalletId || '', 128),
          toWalletId: '',
          categoryId: goalId,
          categoryName: `NabungYuk!! · ${safeTitle}`.slice(0, 60),
          title: delta > 0 ? 'Penyesuaian Saldo (+)' : 'Penyesuaian Saldo (-)',
          date: getTodayIsoDate(),
          time: '',
          personName: '',
          place: delta > 0 ? 'adjust_up' : 'adjust_down',
          needOrWant: 'none',
          linkedLoanId: '',
          note: clampString(
            updates.adjustmentNote ||
              `Jurnal penyesuaian saldo: ${formatRupiah(livePrevCurrent)} -> ${formatRupiah(safeCurrent)}`,
            500
          ),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof DomainValidationError) throw error;
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteSavingsGoalDoc(
  uid: string,
  goalId: string,
  options?: { releaseAndDetach?: boolean; defaultWalletId?: string }
): Promise<void> {
  const path = `users/${uid}/savingsGoals/${goalId}`;
  try {
    await runTransaction(db, async (trx) => {
      const goalRef = doc(db, `users/${uid}/savingsGoals`, goalId);
      const slot1Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_1');
      const slot2Ref = doc(db, `users/${uid}/savingsSlots`, 'slot_2');

      const [goalSnap, slot1Snap, slot2Snap] = await Promise.all([
        trx.get(goalRef),
        trx.get(slot1Ref),
        trx.get(slot2Ref),
      ]);

      if (!goalSnap.exists()) {
        return;
      }

      const gData = goalSnap.data() as SavingsGoal;
      const liveCurrent = Math.max(0, Math.round(Number(gData.currentAmount) || 0));

      if (liveCurrent > 0 && !options?.releaseAndDetach) {
        throw new DomainValidationError(
          `Goal "${gData.title}" masih menyimpan alokasi ${formatRupiah(liveCurrent)}. Lepas dana terlebih dahulu atau konfirmasi penghapusan dengan pelepasan saldo.`
        );
      }

      if (liveCurrent > 0 && options?.releaseAndDetach) {
        const releaseTxId = generateSafeId('tx');
        trx.set(doc(db, `users/${uid}/transactions`, releaseTxId), {
          ownerId: uid,
          type: 'savings_release',
          amount: liveCurrent,
          adminFee: 0,
          walletId: clampString(options.defaultWalletId || '', 128),
          toWalletId: '',
          categoryId: goalId,
          categoryName: `NabungYuk!! · ${gData.title}`.slice(0, 60),
          title: `Pelepasan Dana · Hapus ${gData.title}`.slice(0, 120),
          date: getTodayIsoDate(),
          time: '',
          personName: '',
          place: '',
          needOrWant: 'none',
          linkedLoanId: '',
          note: clampString(
            `Otomatis melepas alokasi ${formatRupiah(liveCurrent)} sebelum goal dihapus.`,
            500
          ),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const s1GoalId = slot1Snap.exists() ? String(slot1Snap.data().goalId || '') : '';
      const s2GoalId = slot2Snap.exists() ? String(slot2Snap.data().goalId || '') : '';
      if (s1GoalId === goalId) {
        trx.set(slot1Ref, { ownerId: uid, goalId: '', updatedAt: serverTimestamp() });
      }
      if (s2GoalId === goalId) {
        trx.set(slot2Ref, { ownerId: uid, goalId: '', updatedAt: serverTimestamp() });
      }

      trx.delete(goalRef);
    });
  } catch (error) {
    if (error instanceof DomainValidationError) throw error;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export type BillDocInput = Omit<
  RecurringBill,
  'id' | 'ownerId' | 'lastPaidPeriod' | 'paidPeriods' | 'createdAt' | 'updatedAt'
>;

export async function createBillDoc(uid: string, input: BillDocInput): Promise<string> {
  const billId = generateSafeId('bill');
  const path = `users/${uid}/bills/${billId}`;
  try {
    await setDoc(doc(db, `users/${uid}/bills`, billId), {
      ownerId: uid,
      title: clampString(input.title, 80) || 'Tagihan Bulanan',
      category: input.category,
      paymentMethod: clampString(input.paymentMethod, 60) || 'Transfer Bank',
      dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay || 1))),
      amount: Math.max(1, Math.round(input.amount || 1)),
      adminFee: Math.max(0, Math.round(input.adminFee || 0)),
      walletId: clampString(input.walletId, 128),
      reminderDaysBefore: Math.max(0, Math.min(30, Math.round(input.reminderDaysBefore ?? 3))),
      lastPaidPeriod: '',
      paidPeriods: [],
      isActive: input.isActive !== false,
      note: clampString(input.note, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return billId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBillDoc(
  uid: string,
  billId: string,
  input: BillDocInput
): Promise<void> {
  const path = `users/${uid}/bills/${billId}`;
  try {
    await updateDoc(doc(db, `users/${uid}/bills`, billId), {
      title: clampString(input.title, 80) || 'Tagihan Bulanan',
      category: input.category,
      paymentMethod: clampString(input.paymentMethod, 60) || 'Transfer Bank',
      dueDay: Math.max(1, Math.min(31, Math.round(input.dueDay || 1))),
      amount: Math.max(1, Math.round(input.amount || 1)),
      adminFee: Math.max(0, Math.round(input.adminFee || 0)),
      walletId: clampString(input.walletId, 128),
      reminderDaysBefore: Math.max(0, Math.min(30, Math.round(input.reminderDaysBefore ?? 3))),
      isActive: input.isActive !== false,
      note: clampString(input.note, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBillDoc(uid: string, billId: string): Promise<void> {
  const path = `users/${uid}/bills/${billId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/bills`, billId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function payBillDoc(
  uid: string,
  bill: RecurringBill,
  periodKey: string,
  payDate: string,
  wallet: Wallet | undefined,
  personName: string
): Promise<void> {
  const path = `users/${uid}/bills/${bill.id}`;
  const safeAmount = Math.max(1, Math.round(bill.amount));
  const safeFee = Math.max(0, Math.round(bill.adminFee || 0));

  if (wallet && Math.round(wallet.balance - (safeAmount + safeFee)) < 0) {
    throw new Error(
      `Saldo wallet "${wallet.name}" tidak mencukupi untuk membayar tagihan ini. Saldo tidak boleh minus.`
    );
  }

  try {
    const batch = writeBatch(db);

    const prevPeriods = Array.isArray(bill.paidPeriods) ? bill.paidPeriods : [];
    const nextPeriods = Array.from(new Set([periodKey, ...prevPeriods])).slice(0, 24);

    batch.update(doc(db, `users/${uid}/bills`, bill.id), {
      lastPaidPeriod: clampString(periodKey, 7),
      paidPeriods: nextPeriods,
      updatedAt: serverTimestamp(),
    });

    const txId = generateSafeId('tx');
    const isCashWallet = wallet ? getWalletCategoryGroup(wallet) === 'cash' : false;
    const methodLower = bill.paymentMethod.toLowerCase();
    const channel: Transaction['needOrWant'] = isCashWallet
      ? 'none'
      : methodLower.includes('qris')
        ? 'qris'
        : methodLower.includes('virtual') || methodLower.includes('va')
          ? 'virtual_account'
          : 'transfer_bank';

    batch.set(doc(db, `users/${uid}/transactions`, txId), {
      ownerId: uid,
      type: 'expense',
      amount: safeAmount,
      adminFee: safeFee,
      walletId: clampString(wallet?.id ?? bill.walletId, 128),
      toWalletId: '',
      categoryId: '',
      categoryName: clampString(bill.category, 60) || 'Tagihan Rutin',
      title: clampString(bill.title, 120) || 'Tagihan Bulanan',
      date: clampString(payDate, 20),
      time: '',
      personName: clampString(personName, 100),
      place: clampString(bill.paymentMethod, 100),
      needOrWant: channel,
      linkedLoanId: '',
      note: clampString(
        bill.note
          ? `Pembayaran tagihan periode ${periodKey} · ${bill.note}`
          : `Pembayaran tagihan bulanan periode ${periodKey}`,
        500
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (wallet) {
      batch.update(doc(db, `users/${uid}/wallets`, wallet.id), {
        balance: Math.round(wallet.balance - (safeAmount + safeFee)),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function unmarkBillPaidDoc(
  uid: string,
  bill: RecurringBill,
  periodKey: string
): Promise<void> {
  const path = `users/${uid}/bills/${bill.id}`;
  try {
    const prevPeriods = Array.isArray(bill.paidPeriods) ? bill.paidPeriods : [];
    const nextPeriods = prevPeriods.filter((p) => p !== periodKey);
    const nextLast = nextPeriods[0] ?? '';
    await updateDoc(doc(db, `users/${uid}/bills`, bill.id), {
      lastPaidPeriod: nextLast,
      paidPeriods: nextPeriods,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createPendingInvoiceDoc(
  uid: string,
  input: Omit<BillingInvoice, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const invoiceId = generateSafeId('inv');
  const path = `users/${uid}/invoices/${invoiceId}`;
  try {
    await setDoc(doc(db, `users/${uid}/invoices`, invoiceId), {
      ownerId: uid,
      orderId: clampString(input.orderId, 80),
      planCycle: input.planCycle,
      amount: Math.max(0, Math.round(input.amount)),
      gateway: input.gateway,
      paymentMethod: input.paymentMethod,
      status: 'pending',
      paidAt: '',
      expiresAt: clampString(input.expiresAt, 40),
      checkoutUrl: clampString(input.checkoutUrl, 500),
      note: clampString(input.note, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return invoiceId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function fetchAllUsersForSuperuser(): Promise<UserProfile[]> {
  const usersPath = 'users';
  try {
    const snap = await getDocs(collection(db, usersPath));
    const list: UserProfile[] = snap.docs.map((d) => d.data() as UserProfile);
    list.sort((a, b) => (a.email || '').localeCompare(b.email || ''));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, usersPath);
  }
}

function normalizeStrictIsoDateOnly(raw?: string | null, fallback = ''): string {
  const clean = typeof raw === 'string' ? raw.trim() : '';
  if (!clean) return fallback;
  const candidate = clean.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(candidate) ? candidate : fallback;
}

function formatPaymentMethodLabel(raw?: string | null): string {
  const clean = (raw || '').trim();
  const lower = clean.toLowerCase();
  if (!clean) return 'QRIS Lynk.id';
  if (lower === 'qris') return 'QRIS Lynk.id';
  if (lower === 'ewallet' || lower === 'e-wallet') return 'E-Wallet Lynk.id';
  if (lower === 'va') return 'Virtual Account';
  if (lower === 'manual_grant' || lower === 'superuser') return 'Aktivasi Founder';
  return clampString(clean, 40) || 'QRIS Lynk.id';
}

export async function upsertProSubscriberAuto(params: {
  email: string;
  displayName?: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  amountPaid?: number;
  paymentMethod?: string;
  orderId?: string;
  paidDate?: string;
  expiresAt?: string;
  status?: 'active' | 'pending' | 'expired';
  note?: string;
  pricingConfig?: ProPricingPromoConfig;
}): Promise<boolean> {
  const cleanEmail = clampString((params.email || '').trim().toLowerCase(), 200);
  if (!cleanEmail || !cleanEmail.includes('@') || isSuperuserEmail(cleanEmail)) {
    return false;
  }

  let activePricing = params.pricingConfig
    ? normalizePricingConfig(params.pricingConfig)
    : { ...DEFAULT_PRO_PRICING_CONFIG };
  if (!params.pricingConfig && params.amountPaid == null) {
    try {
      const pricingSnap = await getDoc(doc(db, 'appConfig', 'pricing'));
      if (pricingSnap.exists()) {
        activePricing = normalizePricingConfig(
          pricingSnap.data() as Partial<ProPricingPromoConfig>
        );
      }
    } catch {
      // fallback to default pricing
    }
  }

  const normalizedCycle: 'monthly' | 'yearly' | 'lifetime' =
    params.planCycle === 'lifetime'
      ? 'lifetime'
      : params.planCycle === 'yearly'
        ? 'yearly'
        : 'monthly';
  const defaultAmount =
    normalizedCycle === 'lifetime' || normalizedCycle === 'yearly'
      ? activePricing.yearlyAmount
      : activePricing.monthlyAmount;
  const resolvedAmount = Math.max(
    0,
    Math.min(
      100_000_000,
      Math.round(
        typeof params.amountPaid === 'number' && Number.isFinite(params.amountPaid) && params.amountPaid >= 0
          ? params.amountPaid
          : defaultAmount
      )
    )
  );
  const todayStr = new Date().toISOString().slice(0, 10);
  const resolvedPaidDate = normalizeStrictIsoDateOnly(params.paidDate, todayStr);
  const resolvedExpiresAt =
    normalizedCycle === 'lifetime'
      ? ''
      : normalizeStrictIsoDateOnly(params.expiresAt, '');
  const resolvedStatus: 'active' | 'pending' | 'expired' =
    params.status === 'pending' || params.status === 'expired' ? params.status : 'active';
  const fallbackName = cleanEmail.split('@')[0] || 'Pelanggan CENDANA Pro';
  const resolvedName = clampString((params.displayName || '').trim(), 100) || fallbackName;
  const resolvedMethod = formatPaymentMethodLabel(params.paymentMethod);
  const resolvedOrderId = clampString((params.orderId || '').trim(), 80);
  const resolvedNote = clampString((params.note || '').trim(), 300);

  const existingSnap = await getDocs(
    query(collection(db, 'proSubscribers'), where('email', '==', cleanEmail), limit(1))
  );

  if (!existingSnap.empty) {
    const existingDoc = existingSnap.docs[0];
    const existing = existingDoc.data() as Partial<ProSubscriberRecord>;
    const needsUpdate =
      existing.status !== resolvedStatus ||
      (resolvedStatus === 'active' &&
        (existing.planCycle !== normalizedCycle ||
          (resolvedExpiresAt && existing.expiresAt !== resolvedExpiresAt) ||
          (resolvedOrderId && !existing.orderId)));
    if (!needsUpdate) {
      return false;
    }
    await updateDoc(doc(db, 'proSubscribers', existingDoc.id), {
      email: cleanEmail,
      displayName: clampString(existing.displayName || resolvedName, 100) || fallbackName,
      planCycle: normalizedCycle,
      amountPaid:
        typeof existing.amountPaid === 'number' && existing.amountPaid > 0
          ? existing.amountPaid
          : resolvedAmount,
      paymentMethod: clampString(existing.paymentMethod || resolvedMethod, 40) || 'QRIS Lynk.id',
      orderId: clampString(resolvedOrderId || existing.orderId || '', 80),
      paidDate: normalizeStrictIsoDateOnly(existing.paidDate, resolvedPaidDate),
      expiresAt: normalizedCycle === 'lifetime' ? '' : resolvedExpiresAt || normalizeStrictIsoDateOnly(existing.expiresAt, ''),
      status: resolvedStatus,
      note: clampString(existing.note || resolvedNote, 300),
      updatedAt: serverTimestamp(),
    });
    return true;
  }

  if (resolvedStatus !== 'active') {
    return false;
  }

  const id = generateSafeId('prosub');
  await setDoc(doc(db, 'proSubscribers', id), {
    email: cleanEmail,
    displayName: resolvedName,
    planCycle: normalizedCycle,
    amountPaid: resolvedAmount,
    paymentMethod: resolvedMethod,
    orderId: resolvedOrderId,
    paidDate: resolvedPaidDate,
    expiresAt: resolvedExpiresAt,
    status: 'active',
    note: resolvedNote,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return true;
}

export async function superuserSetUserPlan(params: {
  targetUser: UserProfile;
  makePro: boolean;
  cycle: 'monthly' | 'yearly' | 'lifetime' | 'trial';
  superuserEmail: string;
  pricingConfig?: ProPricingPromoConfig;
}): Promise<void> {
  const { targetUser, makePro, cycle, superuserEmail, pricingConfig } = params;
  const userPath = `users/${targetUser.uid}`;
  try {
    let activePricing = pricingConfig
      ? normalizePricingConfig(pricingConfig)
      : { ...DEFAULT_PRO_PRICING_CONFIG };

    if (makePro && !pricingConfig) {
      try {
        const pricingSnap = await getDoc(doc(db, 'appConfig', 'pricing'));
        if (pricingSnap.exists()) {
          activePricing = normalizePricingConfig(
            pricingSnap.data() as Partial<ProPricingPromoConfig>
          );
        }
      } catch {
        // fallback to default pricing if read fails
      }
    }

    const batch = writeBatch(db);
    const now = Date.now();
    const nextExpiresAt = !makePro
      ? ''
      : cycle === 'lifetime'
        ? ''
        : cycle === 'trial'
          ? computeSevenDayTrialExpiryIso(now)
          : new Date(now + (cycle === 'yearly' ? 365 : 30) * 86_400_000).toISOString();

    const grantLabel =
      cycle === 'trial' ? 'dev_trial_7d' : clampString(superuserEmail, 200);

    batch.update(doc(db, 'users', targetUser.uid), {
      plan: makePro ? 'pro' : 'free',
      planStatus: 'active',
      planCycle: makePro ? cycle : 'starter',
      expiresAt: nextExpiresAt,
      grantedBy: grantLabel,
      updatedAt: serverTimestamp(),
    });

    const generatedOrderId = `GRANT-${now.toString(36).toUpperCase()}`;
    const isLifetimeGrant = cycle === 'lifetime' || cycle === 'yearly';
    const grantAmount = isLifetimeGrant ? activePricing.yearlyAmount : activePricing.monthlyAmount;

    if (makePro) {
      const invId = generateSafeId('inv-su');
      batch.set(doc(db, `users/${targetUser.uid}/invoices`, invId), {
        ownerId: targetUser.uid,
        orderId: generatedOrderId,
        planCycle: isLifetimeGrant ? 'lifetime' : 'monthly',
        amount: grantAmount,
        gateway: 'superuser',
        paymentMethod: 'manual_grant',
        status: 'paid',
        paidAt: new Date(now).toISOString(),
        expiresAt: nextExpiresAt,
        checkoutUrl: '',
        note: `Aktivasi Pro (${cycle}) oleh Developer ${superuserEmail}`,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();

    if (targetUser.email && !isSuperuserEmail(targetUser.email)) {
      if (makePro && cycle !== 'trial') {
        void upsertProSubscriberAuto({
          email: targetUser.email,
          displayName: targetUser.displayName,
          planCycle: isLifetimeGrant ? 'lifetime' : 'monthly',
          amountPaid: grantAmount,
          paymentMethod: 'Aktivasi Founder',
          orderId: generatedOrderId,
          paidDate: new Date(now).toISOString().slice(0, 10),
          expiresAt: nextExpiresAt,
          status: 'active',
          note: `Tercatat otomatis saat aktivasi Pro oleh Founder (${superuserEmail})`,
          pricingConfig: activePricing,
        }).catch(() => {
          // Non-fatal
        });
      } else if (!makePro) {
        void upsertProSubscriberAuto({
          email: targetUser.email,
          displayName: targetUser.displayName,
          planCycle: 'monthly',
          status: 'expired',
          pricingConfig: activePricing,
        }).catch(() => {
          // Non-fatal
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function superuserSetUserBlacklist(params: {
  targetUser: UserProfile;
  isBlacklisted: boolean;
  superuserEmail: string;
}): Promise<void> {
  const { targetUser, isBlacklisted } = params;
  const userPath = `users/${targetUser.uid}`;
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      isBlacklisted,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

export async function superuserSyncPaidEntitlementToFirestore(params: {
  targetUid: string;
  planCycle: 'monthly' | 'yearly' | 'lifetime';
  expiresAt: string;
  gateway?: string;
  email?: string;
  displayName?: string;
  amountPaid?: number;
  paymentMethod?: string;
  orderId?: string;
  paidDate?: string;
}): Promise<void> {
  const userPath = `users/${params.targetUid}`;
  try {
    const normalizedCycle: 'monthly' | 'lifetime' =
      params.planCycle === 'lifetime' || params.planCycle === 'yearly' ? 'lifetime' : 'monthly';
    await updateDoc(doc(db, 'users', params.targetUid), {
      plan: 'pro',
      planStatus: 'active',
      planCycle: normalizedCycle,
      expiresAt: normalizedCycle === 'lifetime' ? '' : clampString(params.expiresAt || '', 40),
      grantedBy: clampString(params.gateway ? `payment_gateway:${params.gateway}` : 'payment_gateway', 200),
      updatedAt: serverTimestamp(),
    });

    let resolvedEmail = (params.email || '').trim().toLowerCase();
    let resolvedName = (params.displayName || '').trim();
    if (!resolvedEmail) {
      try {
        const userSnap = await getDoc(doc(db, 'users', params.targetUid));
        if (userSnap.exists()) {
          const data = userSnap.data() as Partial<UserProfile>;
          resolvedEmail = (data.email || '').trim().toLowerCase();
          resolvedName = resolvedName || (data.displayName || '').trim();
        }
      } catch {
        // ignore lookup failure
      }
    }

    if (resolvedEmail && !isSuperuserEmail(resolvedEmail)) {
      await upsertProSubscriberAuto({
        email: resolvedEmail,
        displayName: resolvedName,
        planCycle: normalizedCycle,
        amountPaid: params.amountPaid,
        paymentMethod: params.paymentMethod || (params.gateway === 'superuser' ? 'Aktivasi Founder' : 'QRIS Lynk.id'),
        orderId: params.orderId,
        paidDate: params.paidDate,
        expiresAt: params.expiresAt,
        status: 'active',
        note:
          params.gateway === 'superuser'
            ? 'Tersinkron otomatis dari aktivasi Founder'
            : 'Tercatat otomatis dari pembayaran Lynk.id',
      }).catch(() => {
        // Non-fatal
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, userPath);
  }
}

interface SyncServerEntitlementItem {
  uid: string;
  email?: string;
  plan: 'free' | 'pro';
  planStatus: string;
  planCycle: string;
  expiresAt: string;
  updatedAt: string;
  lastOrderId: string;
  gateway: string;
  amount?: number;
  paymentMethod?: string;
}

export interface SyncedActivePaidUserSummary {
  uid: string;
  email: string;
  planCycle: 'monthly' | 'lifetime';
  expiresAt: string;
}

export async function syncPaidUsersToProSubscribers(params?: {
  pricingConfig?: ProPricingPromoConfig;
  serverEntitlements?: SyncServerEntitlementItem[];
}): Promise<{ syncedCount: number; activePaidUsers: SyncedActivePaidUserSummary[] }> {
  let effectivePricing = params?.pricingConfig
    ? normalizePricingConfig(params.pricingConfig)
    : undefined;
  if (!effectivePricing) {
    try {
      const pricingSnap = await getDoc(doc(db, 'appConfig', 'pricing'));
      if (pricingSnap.exists()) {
        effectivePricing = normalizePricingConfig(
          pricingSnap.data() as Partial<ProPricingPromoConfig>
        );
      }
    } catch {
      // fallback to default pricing inside upsertProSubscriberAuto
    }
  }

  const [usersList, existingSubsSnap] = await Promise.all([
    fetchAllUsersForSuperuser(),
    getDocs(collection(db, 'proSubscribers')),
  ]);

  const existingByEmail = new Map<string, { id: string; data: ProSubscriberRecord }>();
  for (const d of existingSubsSnap.docs) {
    const data = d.data() as ProSubscriberRecord;
    const key = (data.email || '').trim().toLowerCase();
    if (key) {
      existingByEmail.set(key, { id: d.id, data: { ...data, id: d.id } });
    }
  }

  const serverEntByUid = new Map<string, SyncServerEntitlementItem>();
  const serverEntByEmail = new Map<string, SyncServerEntitlementItem>();
  for (const ent of params?.serverEntitlements || []) {
    if (ent.plan !== 'pro' || ent.planStatus !== 'active') continue;
    const expMs = ent.expiresAt ? Date.parse(ent.expiresAt) : NaN;
    if (ent.expiresAt && (!Number.isFinite(expMs) || expMs <= Date.now())) continue;
    if (ent.uid) serverEntByUid.set(ent.uid, ent);
    if (ent.email) serverEntByEmail.set(ent.email.trim().toLowerCase(), ent);
  }

  let syncedCount = 0;
  const processedEmails = new Set<string>();
  const activePaidUsers: SyncedActivePaidUserSummary[] = [];

  for (const u of usersList) {
    const cleanEmail = (u.email || '').trim().toLowerCase();
    if (!cleanEmail || isSuperuserEmail(cleanEmail) || processedEmails.has(cleanEmail)) continue;

    const matchedEnt = serverEntByUid.get(u.uid) || serverEntByEmail.get(cleanEmail);
    const isActivePaidFirestoreUser =
      u.plan === 'pro' &&
      u.planStatus === 'active' &&
      (u.planCycle === 'monthly' || u.planCycle === 'yearly' || u.planCycle === 'lifetime') &&
      (!u.expiresAt || (Number.isFinite(Date.parse(u.expiresAt)) && Date.parse(u.expiresAt) > Date.now()));

    if (!isActivePaidFirestoreUser && !matchedEnt) {
      continue;
    }

    processedEmails.add(cleanEmail);

    const rawCycle: 'monthly' | 'lifetime' =
      matchedEnt?.planCycle === 'lifetime' || matchedEnt?.planCycle === 'yearly'
        ? 'lifetime'
        : u.planCycle === 'lifetime' || u.planCycle === 'yearly'
          ? 'lifetime'
          : 'monthly';
    const resolvedExpiresAt = rawCycle === 'lifetime' ? '' : matchedEnt?.expiresAt || u.expiresAt || '';

    activePaidUsers.push({
      uid: u.uid,
      email: cleanEmail,
      planCycle: rawCycle,
      expiresAt: resolvedExpiresAt,
    });

    const existingRec = existingByEmail.get(cleanEmail)?.data;
    const expectedExpDateOnly =
      rawCycle === 'lifetime' ? '' : normalizeStrictIsoDateOnly(resolvedExpiresAt, '');
    const alreadyUpToDate =
      existingRec &&
      existingRec.status === 'active' &&
      (existingRec.planCycle === rawCycle ||
        (rawCycle === 'lifetime' && existingRec.planCycle === 'yearly')) &&
      (rawCycle === 'lifetime' || !expectedExpDateOnly || existingRec.expiresAt === expectedExpDateOnly) &&
      (!matchedEnt?.lastOrderId || Boolean(existingRec.orderId));

    if (alreadyUpToDate) {
      continue;
    }

    let latestPaidInv: Partial<BillingInvoice> | null = null;
    try {
      const invSnap = await getDocs(
        query(collection(db, `users/${u.uid}/invoices`), limit(10))
      );
      const paidInvs = invSnap.docs
        .map((d) => d.data() as BillingInvoice)
        .filter((inv) => inv.status === 'paid')
        .sort((a, b) => (b.paidAt || '').localeCompare(a.paidAt || ''));
      if (paidInvs.length > 0) {
        latestPaidInv = paidInvs[0];
      }
    } catch {
      // Non-fatal if invoice subcollection is unavailable
    }

    const resolvedMethod =
      matchedEnt?.paymentMethod ||
      latestPaidInv?.paymentMethod ||
      (matchedEnt?.gateway === 'lynk' || u.grantedBy?.includes('lynk')
        ? 'QRIS Lynk.id'
        : 'Aktivasi Founder');

    const created = await upsertProSubscriberAuto({
      email: cleanEmail,
      displayName: u.displayName,
      planCycle: rawCycle,
      amountPaid:
        typeof matchedEnt?.amount === 'number'
          ? matchedEnt.amount
          : typeof latestPaidInv?.amount === 'number'
            ? latestPaidInv.amount
            : undefined,
      paymentMethod: resolvedMethod,
      orderId: matchedEnt?.lastOrderId || latestPaidInv?.orderId || '',
      paidDate: latestPaidInv?.paidAt || matchedEnt?.updatedAt || '',
      expiresAt: resolvedExpiresAt || latestPaidInv?.expiresAt || '',
      status: 'active',
      note:
        matchedEnt?.gateway === 'lynk' || u.grantedBy?.includes('lynk')
          ? 'Tersinkron otomatis dari pembayaran Lynk.id'
          : 'Tersinkron otomatis dari akun Pro aktif',
      pricingConfig: effectivePricing,
    });
    if (created) syncedCount += 1;
  }

  for (const [cleanEmail, ent] of serverEntByEmail.entries()) {
    if (processedEmails.has(cleanEmail) || isSuperuserEmail(cleanEmail)) continue;
    processedEmails.add(cleanEmail);
    const cycle: 'monthly' | 'lifetime' =
      ent.planCycle === 'lifetime' || ent.planCycle === 'yearly' ? 'lifetime' : 'monthly';
    const expIso = cycle === 'lifetime' ? '' : ent.expiresAt || '';
    activePaidUsers.push({
      uid: ent.uid || '',
      email: cleanEmail,
      planCycle: cycle,
      expiresAt: expIso,
    });

    const existingRec = existingByEmail.get(cleanEmail)?.data;
    const expectedExpDateOnly = cycle === 'lifetime' ? '' : normalizeStrictIsoDateOnly(expIso, '');
    const alreadyUpToDate =
      existingRec &&
      existingRec.status === 'active' &&
      existingRec.planCycle === cycle &&
      (cycle === 'lifetime' || !expectedExpDateOnly || existingRec.expiresAt === expectedExpDateOnly) &&
      (!ent.lastOrderId || Boolean(existingRec.orderId));
    if (alreadyUpToDate) continue;

    const created = await upsertProSubscriberAuto({
      email: cleanEmail,
      planCycle: cycle,
      amountPaid: ent.amount,
      paymentMethod: ent.paymentMethod || (ent.gateway === 'lynk' ? 'QRIS Lynk.id' : 'Aktivasi Founder'),
      orderId: ent.lastOrderId,
      paidDate: ent.updatedAt,
      expiresAt: expIso,
      status: 'active',
      note:
        ent.gateway === 'lynk'
          ? 'Tersinkron otomatis dari webhook Lynk.id'
          : 'Tersinkron otomatis dari server billing',
      pricingConfig: effectivePricing,
    });
    if (created) syncedCount += 1;
  }

  return { syncedCount, activePaidUsers };
}

export async function deleteAllTransactionsForUser(targetUid: string): Promise<number> {
  const txPath = `users/${targetUid}/transactions`;
  try {
    const snap = await getDocs(
      query(collection(db, txPath), where('ownerId', '==', targetUid))
    );
    if (snap.empty) return 0;
    const ops: Array<(batch: WriteBatch) => void> = snap.docs.map((d) => (batch) => {
      batch.delete(d.ref);
    });
    await commitBatchedOps(ops, 100);
    return snap.docs.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, txPath);
  }
}

export async function deleteBillingInvoiceDoc(
  targetUid: string,
  invoiceId: string
): Promise<void> {
  const path = `users/${targetUid}/invoices/${invoiceId}`;
  try {
    await deleteDoc(doc(db, `users/${targetUid}/invoices`, invoiceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface AccountWipeSummary {
  targetUid: string;
  totalDeleted: number;
  counts: {
    transactions: number;
    wallets: number;
    categories: number;
    savingsGoals: number;
    bills: number;
    loans: number;
    debts: number;
    investments: number;
    invoices: number;
  };
}

export const ACCOUNT_WIPED_EVENT = 'kasbon:account-wiped';

export function clearLocalUserAccountCaches(
  targetUid: string,
  isCurrentSignedInUser = false
): void {
  if (typeof window === 'undefined' || !targetUid) return;
  try {
    // Store empty arrays on scoped Debts & Investments keys so cloud sync never resurrects legacy items
    localStorage.setItem(`kasbon_debts_v1_${targetUid}`, '[]');
    localStorage.setItem(`kasbon_investments_v1_${targetUid}`, '[]');
    localStorage.removeItem(`kasbon_ai_advisor_history_v1_${targetUid}`);
    localStorage.removeItem(`kasbon_ai_advisor_quota_v1_${targetUid}`);
    localStorage.removeItem(`kasbon_ai_advisor_auto_exec_v1_${targetUid}`);
    localStorage.removeItem(`kasbon_dashboard_budgets_v1_${targetUid}`);

    if (isCurrentSignedInUser) {
      localStorage.removeItem('kasbon_debts_v1');
      localStorage.removeItem('kasbon_investments_v1');
      localStorage.removeItem('kasbon_wallet_low_balance_thresholds_v1');
      window.dispatchEvent(
        new CustomEvent(ACCOUNT_WIPED_EVENT, { detail: { uid: targetUid } })
      );
    }
  } catch {
    // Ignore browser storage errors
  }
}

/**
 * Founder-only destructive wipe that clears ALL financial & app contents of any user account
 * (including the Founder's own account) down to literally 0 items while keeping the user's
 * login account, profile identity, and subscription status intact (so auto-seeding will NOT re-run).
 */
export async function wipeUserAccountContentsToZeroForFounder(
  targetUid: string,
  options?: { isCurrentSignedInUser?: boolean }
): Promise<AccountWipeSummary> {
  const cleanUid = (targetUid || '').trim();
  if (!cleanUid) {
    throw new Error('UID akun target tidak valid.');
  }
  const userPath = `users/${cleanUid}`;
  const subcollections = [
    'transactions',
    'wallets',
    'categories',
    'savingsGoals',
    'bills',
    'loans',
    'debts',
    'investments',
    'invoices',
  ] as const;

  const counts: AccountWipeSummary['counts'] = {
    transactions: 0,
    wallets: 0,
    categories: 0,
    savingsGoals: 0,
    bills: 0,
    loans: 0,
    debts: 0,
    investments: 0,
    invoices: 0,
  };

  try {
    for (const sub of subcollections) {
      const subPath = `users/${cleanUid}/${sub}`;
      for (let round = 0; round < 20; round += 1) {
        const snap = await getDocs(
          query(collection(db, subPath), where('ownerId', '==', cleanUid))
        );
        if (snap.empty) break;
        const ops: Array<(batch: WriteBatch) => void> = snap.docs.map((d) => (batch) => {
          batch.delete(d.ref);
        });
        await commitBatchedOps(ops, 100);
        counts[sub] += snap.docs.length;
        if (snap.docs.length < 100) break;
      }
    }

    // Clean up NabungYuk!! backend quota slot docs too
    const slotsSnap = await getDocs(
      query(collection(db, `users/${cleanUid}/savingsSlots`), where('ownerId', '==', cleanUid))
    );
    if (!slotsSnap.empty) {
      await commitBatchedOps(
        slotsSnap.docs.map((d) => (batch) => batch.delete(d.ref)),
        10
      );
    }

    clearLocalUserAccountCaches(cleanUid, Boolean(options?.isCurrentSignedInUser));

    const totalDeleted = Object.values(counts).reduce((sum, n) => sum + n, 0);
    return {
      targetUid: cleanUid,
      totalDeleted,
      counts,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export async function deleteUserAccountAndDataForDeveloper(
  targetUid: string,
  targetEmail?: string
): Promise<void> {
  if (isSuperuserEmail(targetEmail)) {
    throw new Error('Akun Developer utama tidak dapat dihapus.');
  }
  const userPath = `users/${targetUid}`;
  const subcollections = [
    'transactions',
    'wallets',
    'categories',
    'savingsGoals',
    'savingsSlots',
    'bills',
    'loans',
    'debts',
    'investments',
    'invoices',
  ] as const;

  try {
    for (const sub of subcollections) {
      const subPath = `users/${targetUid}/${sub}`;
      const snap = await getDocs(
        query(collection(db, subPath), where('ownerId', '==', targetUid))
      );
      if (!snap.empty) {
        const ops: Array<(batch: WriteBatch) => void> = snap.docs.map((d) => (batch) => {
          batch.delete(d.ref);
        });
        await commitBatchedOps(ops, 100);
      }
    }
    await deleteDoc(doc(db, 'users', targetUid));
    clearLocalUserAccountCaches(targetUid, false);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, userPath);
  }
}

export type ProSubscriberInput = Omit<
  ProSubscriberRecord,
  'id' | 'createdAt' | 'updatedAt'
>;

export function subscribeProSubscribersForDeveloper(
  onData: (items: ProSubscriberRecord[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'proSubscribers';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const list: ProSubscriberRecord[] = snap.docs.map((d) => ({
        ...(d.data() as Omit<ProSubscriberRecord, 'id'>),
        id: d.id,
      }));
      list.sort((a, b) => {
        const dateCmp = (b.paidDate || '').localeCompare(a.paidDate || '');
        if (dateCmp !== 0) return dateCmp;
        return (a.email || '').localeCompare(b.email || '');
      });
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createProSubscriberDoc(
  input: ProSubscriberInput
): Promise<string> {
  const id = generateSafeId('prosub');
  const path = `proSubscribers/${id}`;
  try {
    await setDoc(doc(db, 'proSubscribers', id), {
      email: clampString(input.email.trim().toLowerCase(), 200) || 'user@kasbon.app',
      displayName: clampString(input.displayName.trim(), 100) || 'Pelanggan CENDANA Pro',
      planCycle: input.planCycle,
      amountPaid: Math.max(0, Math.min(100_000_000, Math.round(input.amountPaid || 0))),
      paymentMethod: clampString(input.paymentMethod.trim(), 40) || 'QRIS Lynk.id',
      orderId: clampString(input.orderId.trim(), 80),
      paidDate: clampString(input.paidDate.trim(), 20),
      expiresAt: clampString((input.expiresAt || '').trim(), 20),
      status: input.status,
      note: clampString((input.note || '').trim(), 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProSubscriberDoc(
  id: string,
  input: ProSubscriberInput
): Promise<void> {
  const path = `proSubscribers/${id}`;
  try {
    await updateDoc(doc(db, 'proSubscribers', id), {
      email: clampString(input.email.trim().toLowerCase(), 200) || 'user@kasbon.app',
      displayName: clampString(input.displayName.trim(), 100) || 'Pelanggan CENDANA Pro',
      planCycle: input.planCycle,
      amountPaid: Math.max(0, Math.min(100_000_000, Math.round(input.amountPaid || 0))),
      paymentMethod: clampString(input.paymentMethod.trim(), 40) || 'QRIS Lynk.id',
      orderId: clampString(input.orderId.trim(), 80),
      paidDate: clampString(input.paidDate.trim(), 20),
      expiresAt: clampString((input.expiresAt || '').trim(), 20),
      status: input.status,
      note: clampString((input.note || '').trim(), 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProSubscriberDoc(id: string): Promise<void> {
  const path = `proSubscribers/${id}`;
  try {
    await deleteDoc(doc(db, 'proSubscribers', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeProPricingConfig(
  onData: (config: ProPricingPromoConfig) => void
): Unsubscribe {
  return onSnapshot(
    doc(db, 'appConfig', 'pricing'),
    (snap) => {
      if (!snap.exists()) {
        onData({ ...DEFAULT_PRO_PRICING_CONFIG });
        return;
      }
      onData(normalizePricingConfig(snap.data() as Partial<ProPricingPromoConfig>));
    },
    () => {
      onData({ ...DEFAULT_PRO_PRICING_CONFIG });
    }
  );
}

export type ProPricingPromoInput = Omit<ProPricingPromoConfig, 'updatedBy' | 'updatedAt'>;

export async function saveProPricingConfig(
  input: ProPricingPromoInput,
  developerEmail: string
): Promise<void> {
  const path = 'appConfig/pricing';
  try {
    const cleanUpdatedBy =
      clampString((developerEmail || '').trim().toLowerCase(), 200) || SUPERUSER_EMAIL;
    await setDoc(doc(db, 'appConfig', 'pricing'), {
      monthlyAmount: Math.max(0, Math.min(100_000_000, Math.round(input.monthlyAmount || 0))),
      monthlyNormalAmount: Math.max(
        0,
        Math.min(100_000_000, Math.round(input.monthlyNormalAmount || 0))
      ),
      yearlyAmount: Math.max(0, Math.min(100_000_000, Math.round(input.yearlyAmount || 0))),
      yearlyNormalAmount: Math.max(
        0,
        Math.min(100_000_000, Math.round(input.yearlyNormalAmount || 0))
      ),
      promoBannerEnabled: Boolean(input.promoBannerEnabled),
      promoBannerText: clampString((input.promoBannerText || '').trim(), 180),
      paywallHeadline: clampString((input.paywallHeadline || '').trim(), 120),
      paywallSubheadline: clampString((input.paywallSubheadline || '').trim(), 260),
      monthlyBadge:
        clampString((input.monthlyBadge || '').trim(), 60) ||
        DEFAULT_PRO_PRICING_CONFIG.monthlyBadge,
      monthlySubtitle:
        clampString((input.monthlySubtitle || '').trim(), 180) ||
        DEFAULT_PRO_PRICING_CONFIG.monthlySubtitle,
      yearlyBadge:
        clampString((input.yearlyBadge || '').trim(), 60) ||
        DEFAULT_PRO_PRICING_CONFIG.yearlyBadge,
      yearlyHighlightNote:
        clampString((input.yearlyHighlightNote || '').trim(), 140) ||
        DEFAULT_PRO_PRICING_CONFIG.yearlyHighlightNote,
      monthlyPaymentLink: sanitizeLynkPaymentUrl(
        input.monthlyPaymentLink,
        DEFAULT_PRO_PRICING_CONFIG.monthlyPaymentLink
      ),
      yearlyPaymentLink: sanitizeLynkPaymentUrl(
        input.yearlyPaymentLink,
        DEFAULT_PRO_PRICING_CONFIG.yearlyPaymentLink
      ),
      comparisonRows: normalizeComparisonRows(input.comparisonRows),
      updatedBy: cleanUpdatedBy.length >= 3 ? cleanUpdatedBy : SUPERUSER_EMAIL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetProPricingConfig(developerEmail: string): Promise<void> {
  await saveProPricingConfig(DEFAULT_PRO_PRICING_CONFIG, developerEmail);
}

const LEGAL_DOCS_LOCAL_KEY = 'kasbon_legal_docs_v4';

function sanitizeLegalText(raw: string): string {
  return raw
    .replace(/\s*\(dan kasbonyuk\.com\)/gi, '')
    .replace(/\s*\(kasbonyuk\.com\)/gi, '')
    .replace(/\s*di kasbonyuk\.com/gi, '')
    .replace(/kasbonyuk\.com/gi, 'Kai Studio Project')
    .replace(
      /dikembangkan dan dikelola oleh Kai Studio Project\.?/gi,
      'Powered by Kai Studio Project.'
    )
    .replace(/Pengelola:\s*Kai Studio Project/gi, 'Powered by Kai Studio Project')
    .replace(/Pengembang:\s*Kai Studio Project/gi, 'Powered by Kai Studio Project');
}

function sanitizeLegalSections(sections: LegalDocsContent['privacy']): LegalDocsContent['privacy'] {
  return sections.map((sec) => ({
    ...sec,
    title: sanitizeLegalText(sec.title || ''),
    body: Array.isArray(sec.body) ? sec.body.map((p) => sanitizeLegalText(p || '')) : [],
  }));
}

function sanitizeLegalDocsContent(docs: LegalDocsContent): LegalDocsContent {
  return {
    ...docs,
    privacy: sanitizeLegalSections(docs.privacy || []),
    terms: sanitizeLegalSections(docs.terms || []),
    refund: sanitizeLegalSections(docs.refund || []),
  };
}

export function getLocalLegalDocs(): LegalDocsContent {
  try {
    const raw = localStorage.getItem(LEGAL_DOCS_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed?.privacy) &&
        Array.isArray(parsed?.terms) &&
        Array.isArray(parsed?.refund)
      ) {
        return sanitizeLegalDocsContent(parsed);
      }
    }
  } catch {
    // Ignore JSON error
  }
  return DEFAULT_LEGAL_DOCS;
}

export function subscribeLegalDocs(
  onData: (docs: LegalDocsContent) => void
): Unsubscribe {
  onData(getLocalLegalDocs());

  return onSnapshot(
    doc(db, 'appConfig', 'legal_docs'),
    (snap) => {
      if (!snap.exists()) {
        onData(getLocalLegalDocs());
        return;
      }
      const data = snap.data() as Partial<LegalDocsContent>;
      const merged: LegalDocsContent = sanitizeLegalDocsContent({
        privacy:
          Array.isArray(data.privacy) && data.privacy.length > 0
            ? data.privacy
            : DEFAULT_LEGAL_DOCS.privacy,
        terms:
          Array.isArray(data.terms) && data.terms.length > 0
            ? data.terms
            : DEFAULT_LEGAL_DOCS.terms,
        refund:
          Array.isArray(data.refund) && data.refund.length > 0
            ? data.refund
            : DEFAULT_LEGAL_DOCS.refund,
        updatedAt:
          typeof data.updatedAt === 'string'
            ? data.updatedAt
            : new Date().toISOString(),
        updatedBy:
          typeof data.updatedBy === 'string' ? data.updatedBy : SUPERUSER_EMAIL,
      });
      try {
        localStorage.setItem(LEGAL_DOCS_LOCAL_KEY, JSON.stringify(merged));
      } catch {
        // Ignore quota
      }
      onData(merged);
    },
    () => {
      onData(getLocalLegalDocs());
    }
  );
}

export async function saveLegalDocs(
  docs: LegalDocsContent,
  developerEmail: string
): Promise<void> {
  const path = 'appConfig/legal_docs';
  try {
    const cleanUpdatedBy =
      clampString((developerEmail || '').trim().toLowerCase(), 200) || SUPERUSER_EMAIL;
    const sanitizedDocs = sanitizeLegalDocsContent(docs);
    const cleanPayload: LegalDocsContent = {
      privacy: (sanitizedDocs.privacy || []).map((s, idx) => ({
        id: s.id || `priv-${idx + 1}`,
        title: clampString(s.title || '', 200),
        body: (s.body || []).map((b) => clampString(b || '', 2000)),
      })),
      terms: (sanitizedDocs.terms || []).map((s, idx) => ({
        id: s.id || `terms-${idx + 1}`,
        title: clampString(s.title || '', 200),
        body: (s.body || []).map((b) => clampString(b || '', 2000)),
      })),
      refund: (sanitizedDocs.refund || []).map((s, idx) => ({
        id: s.id || `ref-${idx + 1}`,
        title: clampString(s.title || '', 200),
        body: (s.body || []).map((b) => clampString(b || '', 2000)),
      })),
      updatedAt: new Date().toISOString(),
      updatedBy: cleanUpdatedBy,
    };
    try {
      localStorage.setItem(LEGAL_DOCS_LOCAL_KEY, JSON.stringify(cleanPayload));
    } catch {
      // Ignore
    }
    await setDoc(doc(db, 'appConfig', 'legal_docs'), {
      ...cleanPayload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetLegalDocs(developerEmail: string): Promise<void> {
  await saveLegalDocs(DEFAULT_LEGAL_DOCS, developerEmail);
}

const OFFICIAL_GUIDE_LOCAL_KEY = 'kasbon_official_guide_v2';

function resolveFirestoreTimestampIso(raw: unknown): string {
  if (typeof raw === 'string') return raw;
  if (
    raw &&
    typeof raw === 'object' &&
    'toDate' in raw &&
    typeof (raw as { toDate?: unknown }).toDate === 'function'
  ) {
    try {
      return ((raw as { toDate: () => Date }).toDate()).toISOString();
    } catch {
      return '';
    }
  }
  return '';
}

export function getLocalOfficialGuideConfig(): OfficialGuideConfig {
  try {
    const raw = localStorage.getItem(OFFICIAL_GUIDE_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<OfficialGuideConfig>;
      return normalizeOfficialGuideConfig(parsed);
    }
  } catch {
    // Ignore local storage errors
  }
  return normalizeOfficialGuideConfig(DEFAULT_OFFICIAL_GUIDE);
}

export function subscribeOfficialGuideConfig(
  onData: (config: OfficialGuideConfig) => void
): Unsubscribe {
  onData(getLocalOfficialGuideConfig());

  return onSnapshot(
    doc(db, 'appConfig', 'official_guide'),
    (snap) => {
      if (!snap.exists()) {
        onData(getLocalOfficialGuideConfig());
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const normalized = normalizeOfficialGuideConfig({
        introNote: typeof data.introNote === 'string' ? data.introNote : undefined,
        chapters: Array.isArray(data.chapters)
          ? (data.chapters as OfficialGuideConfig['chapters'])
          : undefined,
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : SUPERUSER_EMAIL,
        updatedAt: resolveFirestoreTimestampIso(data.updatedAt) || new Date().toISOString(),
      });
      try {
        localStorage.setItem(OFFICIAL_GUIDE_LOCAL_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore quota errors
      }
      onData(normalized);
    },
    () => {
      onData(getLocalOfficialGuideConfig());
    }
  );
}

export async function saveOfficialGuideConfig(
  input: OfficialGuideConfig,
  developerEmail: string
): Promise<OfficialGuideConfig> {
  const path = 'appConfig/official_guide';
  try {
    const cleanUpdatedBy =
      clampString((developerEmail || '').trim().toLowerCase(), 200) || SUPERUSER_EMAIL;
    const normalized = normalizeOfficialGuideConfig({
      ...input,
      updatedBy: cleanUpdatedBy.length >= 3 ? cleanUpdatedBy : SUPERUSER_EMAIL,
      updatedAt: new Date().toISOString(),
    });
    const payloadToWrite = {
      introNote: normalized.introNote,
      chapters: normalized.chapters.map((ch) => ({
        id: ch.id,
        number: ch.number,
        title: ch.title,
        badge: ch.badge,
        summary: ch.summary,
        steps: [...ch.steps],
        proTip: ch.proTip,
      })),
      updatedBy: normalized.updatedBy,
      updatedAt: serverTimestamp(),
    };
    try {
      localStorage.setItem(OFFICIAL_GUIDE_LOCAL_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors
    }
    await setDoc(doc(db, 'appConfig', 'official_guide'), payloadToWrite);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function resetOfficialGuideConfig(
  developerEmail: string
): Promise<OfficialGuideConfig> {
  return await saveOfficialGuideConfig(DEFAULT_OFFICIAL_GUIDE, developerEmail);
}

const FEATURE_STATUS_LOCAL_KEY = 'kasbon_feature_status_v1';

export function getLocalFeatureStatusConfig(): FeatureStatusConfig {
  try {
    const raw = localStorage.getItem(FEATURE_STATUS_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<FeatureStatusConfig>;
      return normalizeFeatureStatusConfig(parsed);
    }
  } catch {
    // Ignore local storage errors
  }
  return normalizeFeatureStatusConfig(DEFAULT_FEATURE_STATUS_CONFIG);
}

export function subscribeFeatureStatusConfig(
  onData: (config: FeatureStatusConfig) => void
): Unsubscribe {
  onData(getLocalFeatureStatusConfig());

  return onSnapshot(
    doc(db, 'appConfig', 'feature_status'),
    (snap) => {
      if (!snap.exists()) {
        onData(normalizeFeatureStatusConfig(DEFAULT_FEATURE_STATUS_CONFIG));
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const normalized = normalizeFeatureStatusConfig({
        aiAdvisorMaintenance: Boolean(data.aiAdvisorMaintenance),
        aiAdvisorNote: typeof data.aiAdvisorNote === 'string' ? data.aiAdvisorNote : undefined,
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : SUPERUSER_EMAIL,
        updatedAt: resolveFirestoreTimestampIso(data.updatedAt) || new Date().toISOString(),
      });
      try {
        localStorage.setItem(FEATURE_STATUS_LOCAL_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore quota errors
      }
      onData(normalized);
    },
    () => {
      onData(getLocalFeatureStatusConfig());
    }
  );
}

export async function saveFeatureStatusConfig(
  input: Pick<FeatureStatusConfig, 'aiAdvisorMaintenance' | 'aiAdvisorNote'>,
  developerEmail: string
): Promise<FeatureStatusConfig> {
  const path = 'appConfig/feature_status';
  try {
    const cleanUpdatedBy =
      clampString((developerEmail || '').trim().toLowerCase(), 200) || SUPERUSER_EMAIL;
    const normalized = normalizeFeatureStatusConfig({
      aiAdvisorMaintenance: input.aiAdvisorMaintenance,
      aiAdvisorNote: input.aiAdvisorNote,
      updatedBy: cleanUpdatedBy.length >= 3 ? cleanUpdatedBy : SUPERUSER_EMAIL,
      updatedAt: new Date().toISOString(),
    });
    const payloadToWrite = {
      aiAdvisorMaintenance: normalized.aiAdvisorMaintenance,
      aiAdvisorNote: normalized.aiAdvisorNote,
      updatedBy: normalized.updatedBy,
      updatedAt: serverTimestamp(),
    };
    try {
      localStorage.setItem(FEATURE_STATUS_LOCAL_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors
    }
    await setDoc(doc(db, 'appConfig', 'feature_status'), payloadToWrite);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const ABOUT_APP_LOCAL_KEY = 'kasbon_about_app_v2';
const ABOUT_APP_UPDATED_EVENT = 'kasbon:about-app-updated';

export function getLocalAboutAppConfig(): AboutAppConfig {
  try {
    const raw = localStorage.getItem(ABOUT_APP_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AboutAppConfig>;
      return mergeNewerBuiltInReleases(normalizeAboutAppConfig(parsed));
    }
  } catch {
    // Ignore local storage errors
  }
  return normalizeAboutAppConfig(DEFAULT_ABOUT_APP_CONFIG);
}

export function subscribeAboutAppConfig(
  onData: (config: AboutAppConfig) => void
): Unsubscribe {
  onData(getLocalAboutAppConfig());

  const handleLocalEvent = (event: Event) => {
    const detail = (event as CustomEvent<AboutAppConfig>).detail;
    if (detail && Array.isArray(detail.releases)) {
      onData(detail);
    } else {
      onData(getLocalAboutAppConfig());
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(ABOUT_APP_UPDATED_EVENT, handleLocalEvent);
  }

  const unsubSnapshot = onSnapshot(
    doc(db, 'appConfig', 'about_app'),
    (snap) => {
      if (!snap.exists()) {
        onData(normalizeAboutAppConfig(DEFAULT_ABOUT_APP_CONFIG));
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const hasCustomReleases = Array.isArray(data.releases) && data.releases.length > 0;
      const baseNormalized = normalizeAboutAppConfig({
        tagline: typeof data.tagline === 'string' ? data.tagline : undefined,
        description: typeof data.description === 'string' ? data.description : undefined,
        features: Array.isArray(data.features) ? (data.features as string[]) : undefined,
        releases: hasCustomReleases
          ? (data.releases as AboutAppConfig['releases'])
          : undefined,
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : SUPERUSER_EMAIL,
        updatedAt: resolveFirestoreTimestampIso(data.updatedAt) || new Date().toISOString(),
      });
      const normalized = hasCustomReleases
        ? baseNormalized
        : mergeNewerBuiltInReleases(baseNormalized);
      try {
        localStorage.setItem(ABOUT_APP_LOCAL_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore quota errors
      }
      onData(normalized);
    },
    () => {
      onData(getLocalAboutAppConfig());
    }
  );

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(ABOUT_APP_UPDATED_EVENT, handleLocalEvent);
    }
    unsubSnapshot();
  };
}

export async function saveAboutAppConfig(
  input: Pick<AboutAppConfig, 'tagline' | 'description' | 'features' | 'releases'>,
  developerEmail: string
): Promise<AboutAppConfig> {
  const path = 'appConfig/about_app';
  try {
    const cleanUpdatedBy =
      clampString((developerEmail || '').trim().toLowerCase(), 200) || SUPERUSER_EMAIL;
    const normalized = normalizeAboutAppConfig({
      tagline: input.tagline,
      description: input.description,
      features: input.features,
      releases: input.releases,
      updatedBy: cleanUpdatedBy.length >= 3 ? cleanUpdatedBy : SUPERUSER_EMAIL,
      updatedAt: new Date().toISOString(),
    });
    const payloadToWrite = {
      tagline: normalized.tagline,
      description: normalized.description,
      features: normalized.features,
      releases: normalized.releases.map((rel) => ({
        version: rel.version,
        date: rel.date,
        type: rel.type,
        summary: rel.summary,
        highlights: rel.highlights,
      })),
      updatedBy: normalized.updatedBy,
      updatedAt: serverTimestamp(),
    };
    try {
      localStorage.setItem(ABOUT_APP_LOCAL_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors
    }
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<AboutAppConfig>(ABOUT_APP_UPDATED_EVENT, { detail: normalized }));
    }
    await setDoc(doc(db, 'appConfig', 'about_app'), payloadToWrite);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

const DEV_SUPPORT_LOCAL_KEY = 'kasbon_dev_support_v1';

export function getLocalDevSupportConfig(): DevSupportConfig {
  try {
    const raw = localStorage.getItem(DEV_SUPPORT_LOCAL_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<DevSupportConfig>;
      return normalizeDevSupportConfig(parsed);
    }
  } catch {
    // Ignore local storage errors
  }
  return normalizeDevSupportConfig(DEFAULT_DEV_SUPPORT_CONFIG);
}

export function subscribeDevSupportConfig(
  onData: (config: DevSupportConfig) => void
): Unsubscribe {
  onData(getLocalDevSupportConfig());

  return onSnapshot(
    doc(db, 'appConfig', 'dev_support'),
    (snap) => {
      if (!snap.exists()) {
        onData(normalizeDevSupportConfig(DEFAULT_DEV_SUPPORT_CONFIG));
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      const normalized = normalizeDevSupportConfig({
        studioName: typeof data.studioName === 'string' ? data.studioName : undefined,
        studioSubtitle: typeof data.studioSubtitle === 'string' ? data.studioSubtitle : undefined,
        appTitle: typeof data.appTitle === 'string' ? data.appTitle : undefined,
        appDescription: typeof data.appDescription === 'string' ? data.appDescription : undefined,
        ctaLabel: typeof data.ctaLabel === 'string' ? data.ctaLabel : undefined,
        ctaUrl: typeof data.ctaUrl === 'string' ? data.ctaUrl : undefined,
        privacyLabel: typeof data.privacyLabel === 'string' ? data.privacyLabel : undefined,
        supportEmail: typeof data.supportEmail === 'string' ? data.supportEmail : undefined,
        copyrightText: typeof data.copyrightText === 'string' ? data.copyrightText : undefined,
        updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : SUPERUSER_EMAIL,
        updatedAt: resolveFirestoreTimestampIso(data.updatedAt) || new Date().toISOString(),
      });
      try {
        localStorage.setItem(DEV_SUPPORT_LOCAL_KEY, JSON.stringify(normalized));
      } catch {
        // Ignore quota errors
      }
      onData(normalized);
    },
    () => {
      onData(getLocalDevSupportConfig());
    }
  );
}

export async function saveDevSupportConfig(
  input: Omit<DevSupportConfig, 'updatedBy' | 'updatedAt'>,
  developerEmail: string
): Promise<DevSupportConfig> {
  const path = 'appConfig/dev_support';
  try {
    const cleanUpdatedBy =
      clampString((developerEmail || '').trim().toLowerCase(), 200) || SUPERUSER_EMAIL;
    const normalized = normalizeDevSupportConfig({
      ...input,
      updatedBy: cleanUpdatedBy.length >= 3 ? cleanUpdatedBy : SUPERUSER_EMAIL,
      updatedAt: new Date().toISOString(),
    });
    const payloadToWrite = {
      studioName: normalized.studioName,
      studioSubtitle: normalized.studioSubtitle,
      appTitle: normalized.appTitle,
      appDescription: normalized.appDescription,
      ctaLabel: normalized.ctaLabel,
      ctaUrl: normalized.ctaUrl,
      privacyLabel: normalized.privacyLabel,
      supportEmail: normalized.supportEmail,
      copyrightText: normalized.copyrightText,
      updatedBy: normalized.updatedBy,
      updatedAt: serverTimestamp(),
    };
    try {
      localStorage.setItem(DEV_SUPPORT_LOCAL_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore quota errors
    }
    await setDoc(doc(db, 'appConfig', 'dev_support'), payloadToWrite);
    return normalized;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

function resolveFirestoreTimestampMs(raw: unknown): number {
  const iso = resolveFirestoreTimestampIso(raw);
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function subscribeAppReviews(
  onData: (reviews: AppReview[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'appReviews';
  const q = query(collection(db, path), where('isPublic', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items: AppReview[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const createdAtMs = resolveFirestoreTimestampMs(data.createdAt) || Date.now();
        const updatedAtMs = resolveFirestoreTimestampMs(data.updatedAt) || createdAtMs;
        return {
          id: d.id,
          authorUid: typeof data.authorUid === 'string' ? data.authorUid : d.id,
          authorName:
            typeof data.authorName === 'string' && data.authorName.trim()
              ? data.authorName.trim()
              : 'Pengguna CENDANA',
          rating: Math.min(5, Math.max(1, Math.round(Number(data.rating) || 5))),
          title: typeof data.title === 'string' ? data.title : '',
          comment: typeof data.comment === 'string' ? data.comment : '',
          isPublic: data.isPublic !== false,
          createdAtMs,
          updatedAtMs,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAppReviewVotes(
  onData: (votes: AppReviewVote[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const path = 'appReviewVotes';
  const q = query(collection(db, path), where('isHelpful', '==', true));
  return onSnapshot(
    q,
    (snap) => {
      const items: AppReviewVote[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          reviewId: typeof data.reviewId === 'string' ? data.reviewId : '',
          voterUid: typeof data.voterUid === 'string' ? data.voterUid : '',
          isHelpful: data.isHelpful === true,
        };
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function upsertAppReviewDoc(
  uid: string,
  payload: {
    authorName: string;
    rating: number;
    title: string;
    comment: string;
  }
): Promise<void> {
  const path = `appReviews/${uid}`;
  const ref = doc(db, 'appReviews', uid);
  try {
    const cleanAuthorName = clampString((payload.authorName || '').trim(), 80) || 'Pengguna CENDANA';
    const cleanTitle = clampString((payload.title || '').trim(), 80);
    const cleanComment = clampString((payload.comment || '').trim(), 600);
    const cleanRating = Math.min(5, Math.max(1, Math.round(Number(payload.rating) || 5)));

    if (!cleanTitle || !cleanComment) {
      throw new Error('Judul dan komentar review wajib diisi.');
    }

    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        authorName: cleanAuthorName,
        rating: cleanRating,
        title: cleanTitle,
        comment: cleanComment,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        authorUid: uid,
        authorName: cleanAuthorName,
        rating: cleanRating,
        title: cleanTitle,
        comment: cleanComment,
        isPublic: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteAppReviewDoc(reviewId: string): Promise<void> {
  const path = `appReviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'appReviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function toggleHelpfulReviewVoteDoc(
  reviewId: string,
  voterUid: string,
  currentlyHelpful: boolean
): Promise<void> {
  const voteId = `${reviewId}_${voterUid}`;
  const path = `appReviewVotes/${voteId}`;
  const ref = doc(db, 'appReviewVotes', voteId);
  try {
    if (currentlyHelpful) {
      await deleteDoc(ref);
    } else {
      await setDoc(ref, {
        reviewId,
        voterUid,
        isHelpful: true,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createDeveloperNotificationDoc(
  draft: DeveloperNotificationDraft
): Promise<boolean> {
  const safeId = sanitizeNotificationIdSegment(draft.id, 128);
  if (!safeId) return false;
  try {
    const ref = doc(db, 'devNotifications', safeId);
    await setDoc(ref, {
      type: draft.type,
      title: clampNotificationText(draft.title, 120) || 'Notifikasi CENDANA',
      message: clampNotificationText(draft.message, 360) || 'Aktivitas pengguna baru.',
      actorUid: draft.actorUid ? sanitizeNotificationIdSegment(draft.actorUid, 128) : '',
      actorEmail: clampNotificationText(draft.actorEmail.toLowerCase(), 200),
      actorName: clampNotificationText(draft.actorName, 100),
      planCycle: draft.planCycle || '',
      amount: Math.max(0, Math.min(100_000_000, Math.round(draft.amount || 0))),
      orderId: clampNotificationText(draft.orderId, 80),
      paymentMethod: clampNotificationText(draft.paymentMethod, 40),
      isRead: false,
      createdAt: serverTimestamp(),
    });
    return true;
  } catch {
    // Non-fatal: deterministic doc may already exist (reg_<uid>) or user may be offline
    return false;
  }
}

export function subscribeDeveloperNotifications(
  onData: (items: DeveloperNotification[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const q = query(
    collection(db, 'devNotifications'),
    orderBy('createdAt', 'desc'),
    limit(60)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items: DeveloperNotification[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const rawType = data.type;
        const type: DeveloperNotification['type'] =
          rawType === 'subscription_paid' || rawType === 'subscription_checkout'
            ? rawType
            : 'email_register';
        const rawCycle = data.planCycle;
        const planCycle: DeveloperNotification['planCycle'] =
          rawCycle === 'monthly' || rawCycle === 'yearly' || rawCycle === 'lifetime'
            ? rawCycle
            : '';
        return {
          id: d.id,
          type,
          title: typeof data.title === 'string' ? data.title : 'Notifikasi Baru',
          message: typeof data.message === 'string' ? data.message : '',
          actorUid: typeof data.actorUid === 'string' ? data.actorUid : '',
          actorEmail: typeof data.actorEmail === 'string' ? data.actorEmail : '',
          actorName: typeof data.actorName === 'string' ? data.actorName : '',
          planCycle,
          amount: typeof data.amount === 'number' && Number.isFinite(data.amount) ? data.amount : 0,
          orderId: typeof data.orderId === 'string' ? data.orderId : '',
          paymentMethod: typeof data.paymentMethod === 'string' ? data.paymentMethod : '',
          isRead: data.isRead === true,
          createdAtMs: resolveFirestoreTimestampMs(data.createdAt) || Date.now(),
          source: 'firestore',
          createdAt: data.createdAt,
          readAt: data.readAt,
        };
      });
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function markDeveloperNotificationReadDoc(id: string): Promise<void> {
  if (!id) return;
  try {
    await updateDoc(doc(db, 'devNotifications', id), {
      isRead: true,
      readAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal if doc only exists on server store
  }
}

export async function markAllDeveloperNotificationsReadDocs(ids: string[]): Promise<void> {
  const cleanIds = ids.filter(Boolean).slice(0, 100);
  if (cleanIds.length === 0) return;
  try {
    const batch = writeBatch(db);
    for (const id of cleanIds) {
      batch.update(doc(db, 'devNotifications', id), {
        isRead: true,
        readAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch {
    await Promise.allSettled(cleanIds.map((id) => markDeveloperNotificationReadDoc(id)));
  }
}

export async function deleteDeveloperNotificationDoc(id: string): Promise<void> {
  if (!id) return;
  try {
    await deleteDoc(doc(db, 'devNotifications', id));
  } catch {
    // Non-fatal if doc only exists on server store
  }
}

export function subscribeFeatureUpdates(
  isSuperuser: boolean,
  onData: (items: FeatureUpdateItem[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const baseCol = collection(db, 'featureUpdates');
  // Non-superusers MUST query strictly where status == 'verified' to satisfy Firestore security rules
  const q = isSuperuser
    ? query(baseCol, limit(50))
    : query(baseCol, where('status', '==', 'verified'), limit(50));

  return onSnapshot(
    q,
    (snap) => {
      const items: FeatureUpdateItem[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const rawHighlights = Array.isArray(data.highlights)
          ? data.highlights
              .filter((h): h is string => typeof h === 'string' && h.trim().length > 0)
              .slice(0, 10)
          : [];
        const status: FeatureUpdateItem['status'] =
          data.status === 'verified' ? 'verified' : 'pending';
        const createdAtMs = resolveFirestoreTimestampMs(data.createdAt) || Date.now();
        const verifiedAtMs =
          status === 'verified'
            ? resolveFirestoreTimestampMs(data.verifiedAt) ||
              resolveFirestoreTimestampMs(data.updatedAt) ||
              createdAtMs
            : 0;

        return {
          id: d.id,
          version: typeof data.version === 'string' ? data.version : 'v2.6',
          title: typeof data.title === 'string' ? data.title : 'Pembaruan Fitur CENDANA',
          summary: typeof data.summary === 'string' ? data.summary : '',
          highlights: rawHighlights,
          releaseDate: typeof data.releaseDate === 'string' ? data.releaseDate : '',
          status,
          createdBy: typeof data.createdBy === 'string' ? data.createdBy : 'FOUNDER',
          verifiedBy: typeof data.verifiedBy === 'string' ? data.verifiedBy : '',
          createdAtMs,
          verifiedAtMs,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
          verifiedAt: data.verifiedAt,
        };
      });
      onData(items);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export interface FeatureUpdateWriteInput {
  id?: string;
  version: string;
  title: string;
  summary: string;
  highlights: string[];
  releaseDate: string;
  status: 'pending' | 'verified';
  verifiedBy?: string;
}

export async function saveFeatureUpdateDoc(input: FeatureUpdateWriteInput): Promise<string> {
  const safeId = sanitizeFeatureUpdateId(input.id || `upd_${Date.now()}`);
  const path = `featureUpdates/${safeId}`;
  const ref = doc(db, 'featureUpdates', safeId);

  const cleanVersion = clampString(input.version, 30) || 'v2.0.1';
  const cleanTitle = clampString(input.title, 120) || 'Pembaruan Fitur CENDANA';
  const cleanSummary = clampString(input.summary, 400) || cleanTitle;
  const cleanHighlights = input.highlights
    .map((h) => clampString(h, 240))
    .filter(Boolean)
    .slice(0, 10);
  const cleanReleaseDate = clampString(input.releaseDate, 20);
  const isVerified = input.status === 'verified';
  const cleanVerifiedBy = isVerified
    ? clampString(input.verifiedBy || 'FOUNDER', 100) || 'FOUNDER'
    : '';

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      const updatePayload: Record<string, unknown> = {
        version: cleanVersion,
        title: cleanTitle,
        summary: cleanSummary,
        highlights: cleanHighlights,
        releaseDate: cleanReleaseDate,
        status: isVerified ? 'verified' : 'pending',
        verifiedBy: cleanVerifiedBy,
        updatedAt: serverTimestamp(),
      };
      if (isVerified) {
        updatePayload.verifiedAt = serverTimestamp();
      }
      await updateDoc(ref, updatePayload);
    } else {
      const createPayload: Record<string, unknown> = {
        version: cleanVersion,
        title: cleanTitle,
        summary: cleanSummary,
        highlights: cleanHighlights,
        releaseDate: cleanReleaseDate,
        status: isVerified ? 'verified' : 'pending',
        createdBy: 'FOUNDER',
        verifiedBy: cleanVerifiedBy,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (isVerified) {
        createPayload.verifiedAt = serverTimestamp();
      }
      await setDoc(ref, createPayload);
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFeatureUpdateDoc(updateId: string): Promise<void> {
  if (!updateId) return;
  const path = `featureUpdates/${updateId}`;
  try {
    await deleteDoc(doc(db, 'featureUpdates', updateId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CloudDebtRecord {
  id: string;
  title: string;
  creditor: string;
  totalAmount: number;
  remainingAmount: number;
  dueDate: string;
  type: 'utang_saya' | 'piutang';
  status: 'active' | 'lunas';
  note: string;
}

export function subscribeUserDebts(
  uid: string,
  onData: (items: CloudDebtRecord[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/debts`;
  return onSnapshot(
    query(collection(db, path), where('ownerId', '==', uid)),
    (snap) => {
      const list: CloudDebtRecord[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            title: typeof data.title === 'string' ? data.title : 'Pinjaman',
            creditor: typeof data.creditor === 'string' ? data.creditor : 'Lainnya',
            totalAmount: Math.max(0, Math.round(Number(data.totalAmount) || 0)),
            remainingAmount: Math.max(0, Math.round(Number(data.remainingAmount) || 0)),
            dueDate: typeof data.dueDate === 'string' ? data.dueDate : '',
            type: data.type === 'piutang' ? ('piutang' as const) : ('utang_saya' as const),
            status: data.status === 'lunas' ? ('lunas' as const) : ('active' as const),
            note: typeof data.note === 'string' ? data.note : '',
            _ts: resolveFirestoreTimestampMs(data.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts || b.id.localeCompare(a.id))
        .map(({ _ts: _ignored, ...rest }) => rest);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveUserDebtDoc(
  uid: string,
  debt: Omit<CloudDebtRecord, 'id'> & { id?: string }
): Promise<string> {
  const safeId = debt.id
    ? sanitizeFeatureUpdateId(debt.id)
    : generateSafeId('debt');
  const path = `users/${uid}/debts/${safeId}`;
  const ref = doc(db, `users/${uid}/debts`, safeId);
  const totalAmount = Math.max(0, Math.min(1_000_000_000_000, Math.round(debt.totalAmount || 0)));
  const remainingAmount = Math.max(
    0,
    Math.min(1_000_000_000_000, Math.round(debt.remainingAmount || 0))
  );
  const fields = {
    title: clampString(debt.title, 80) || 'Pinjaman',
    creditor: clampString(debt.creditor, 60) || 'Lainnya',
    totalAmount,
    remainingAmount,
    dueDate: clampString(debt.dueDate, 20),
    type: debt.type === 'piutang' ? 'piutang' : 'utang_saya',
    status: debt.status === 'lunas' || remainingAmount <= 0 ? 'lunas' : 'active',
    note: clampString(debt.note, 300),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserDebtDoc(uid: string, debtId: string): Promise<void> {
  const path = `users/${uid}/debts/${debtId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/debts`, debtId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export interface CloudInvestmentRecord {
  id: string;
  name: string;
  category: 'Emas' | 'Reksadana' | 'Saham' | 'Kripto' | 'Deposito' | 'Properti' | 'Lainnya';
  initialCapital: number;
  currentValue: number;
  date: string;
  note: string;
  colorTheme: Wallet['colorTheme'];
}

const VALID_INV_CATEGORIES = new Set<CloudInvestmentRecord['category']>([
  'Emas',
  'Reksadana',
  'Saham',
  'Kripto',
  'Deposito',
  'Properti',
  'Lainnya',
]);

export function subscribeUserInvestments(
  uid: string,
  onData: (items: CloudInvestmentRecord[]) => void,
  onError?: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/investments`;
  return onSnapshot(
    query(collection(db, path), where('ownerId', '==', uid)),
    (snap) => {
      const list: CloudInvestmentRecord[] = snap.docs
        .map((d) => {
          const data = d.data() as Record<string, unknown>;
          const rawCat = typeof data.category === 'string' ? data.category : 'Lainnya';
          const category = VALID_INV_CATEGORIES.has(rawCat as CloudInvestmentRecord['category'])
            ? (rawCat as CloudInvestmentRecord['category'])
            : 'Lainnya';
          const rawTheme = typeof data.colorTheme === 'string' ? data.colorTheme : 'forest';
          const colorTheme = (
            ['gold', 'teal', 'tan', 'forest', 'terracotta', 'slate'].includes(rawTheme)
              ? rawTheme
              : 'forest'
          ) as Wallet['colorTheme'];
          return {
            id: d.id,
            name: typeof data.name === 'string' ? data.name : 'Investasi',
            category,
            initialCapital: Math.max(0, Math.round(Number(data.initialCapital) || 0)),
            currentValue: Math.max(0, Math.round(Number(data.currentValue) || 0)),
            date: typeof data.date === 'string' ? data.date : '',
            note: typeof data.note === 'string' ? data.note : '',
            colorTheme,
            _ts: resolveFirestoreTimestampMs(data.createdAt),
          };
        })
        .sort((a, b) => b._ts - a._ts || b.id.localeCompare(a.id))
        .map(({ _ts: _ignored, ...rest }) => rest);
      onData(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function saveUserInvestmentDoc(
  uid: string,
  inv: Omit<CloudInvestmentRecord, 'id'> & { id?: string }
): Promise<string> {
  const safeId = inv.id
    ? sanitizeFeatureUpdateId(inv.id)
    : generateSafeId('inv');
  const path = `users/${uid}/investments/${safeId}`;
  const ref = doc(db, `users/${uid}/investments`, safeId);
  const category = VALID_INV_CATEGORIES.has(inv.category) ? inv.category : 'Lainnya';
  const fields = {
    name: clampString(inv.name, 80) || 'Investasi',
    category,
    initialCapital: Math.max(0, Math.min(1_000_000_000_000, Math.round(inv.initialCapital || 0))),
    currentValue: Math.max(0, Math.min(1_000_000_000_000, Math.round(inv.currentValue || 0))),
    date: clampString(inv.date, 20),
    note: clampString(inv.note, 300),
    colorTheme: inv.colorTheme || 'forest',
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        ...fields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return safeId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserInvestmentDoc(uid: string, investmentId: string): Promise<void> {
  const path = `users/${uid}/investments/${investmentId}`;
  try {
    await deleteDoc(doc(db, `users/${uid}/investments`, investmentId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}







