# KasBon Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Ownership Isolation**: All user data lives under `/users/{userId}` and its subcollections (`wallets`, `loans`, `transactions`, `categories`). Only an authenticated user with `request.auth.uid == userId` and `request.auth.token.email_verified == true` may access or modify documents in their namespace.
2. **Master Gate Parent Existence**: Subcollection document creation (`wallets`, `loans`, `transactions`, `categories`) verifies that the parent `/users/{userId}` document exists.
3. **Immutable Ownership & Timestamps**: `ownerId` / `uid` and `createdAt` can never be changed after creation. `createdAt == request.time` on create and `updatedAt == request.time` on both create and update.
4. **No Shadow Fields / Size Exhaustion**: Every collection enforces exact `hasAll` and `hasOnly` key allowlists, positive/bounded numeric amounts, and strict `.size()` limits on every string field synchronized with `firebase-blueprint.json`.
5. **Terminal State Locking on Loans**: Once a `Loan` document reaches `status == 'paid'`, subsequent updates are rejected so settled loan history cannot be tampered with.
6. **Allocated Savings Ledger Contract**: NabungYuk!! uses virtual allocation ledger types (`savings_allocate`, `savings_release`, `savings_adjust`) that allocate/release funds within existing wallets without inflating/deflating actual wallet cash or counting toward consumption expenses.
7. **Backend Free Plan Savings Quota Enforcement**: `/users/{userId}/savingsSlots/{slot_1|slot_2}` locks active savings goal capacity for non-Pro users directly in `firestore.rules`, rejecting creation or reactivation of a 3rd active goal unless the user has an active `pro` plan or frees an occupied slot.

## 2. The "Dirty Dozen" Attack Payloads (All Must Yield PERMISSION_DENIED)
1. **Cross-User Read**: User B attempts `get` on `/users/userA/loans/loan1`.
2. **Unverified Email Write**: User A with `email_verified: false` attempts to create `/users/userA/wallets/w1`.
3. **Identity Spoofing on Create**: User A creates `/users/userA/loans/loan1` with `ownerId: "userB"`.
4. **Shadow Field Injection**: User A creates a `Wallet` with extra ghost field `isAdmin: true`.
5. **ID Poisoning**: User A writes to `/users/userA/loans/bad$id!with*invalidChars`.
6. **Denial-of-Wallet Oversized Note**: User A creates a `Transaction` with a 600-character `note` (max 500).
7. **Forged Client Timestamp**: User A creates a `Loan` with `createdAt` set to a client-chosen timestamp instead of `request.time`.
8. **Immutable Field Tampering**: User A updates `Transaction` attempting to change `ownerId` or `createdAt`.
9. **Terminal State Mutation**: User A attempts to update `remainingAmount` on a `Loan` whose existing `status == "paid"`.
10. **Negative / Invalid Monetary Value**: User A creates a `Loan` with `principalAmount: -500000`.
11. **Invalid Enum Injection**: User A creates a `Loan` with `direction: "steal"` or `interestType: "compound"`.
12. **Blanket List Scraping**: User B attempts `list` on `/users/userA/transactions` without matching `request.auth.uid`.
