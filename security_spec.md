# City Bank Loan — Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **PII Isolation**: User profiles (`/users/{userId}`) contain PII (`phone`, `nidNumber`, `address`, `email`) and are readable/writable strictly by the owning verified user (`request.auth.uid == userId`) or an Admin (`isAdmin()`). No blanket reads or list queries by non-admins.
2. **No Self-Crediting Balance**: Upon registration (`/users/{userId}` create), `balance` MUST equal `0` and `kycStatus` MUST equal `'pending'`. On owner updates, a user may either edit profile fields without touching `balance`/`kycStatus`, OR strictly decrease `balance` (for cash-out or wallet EMI payment). Only an Admin may increase a user's `balance` (loan disbursement or cash-out cancellation refund) or mark `kycStatus == 'verified'`.
3. **Loan Application Integrity**: A loan application (`/loans/{loanId}`) can only be created by an authenticated, email-verified user whose `/users/{uid}` document already exists, with `status == 'pending'`, `feeVerified == false`, `documentsVerified == false`, `paidInstallmentsCount == 0`, and server timestamp `request.time`.
4. **Terminal State Locking**: Once a loan reaches `'rejected'` or `'paid'`, non-admin updates are strictly blocked. Non-admins may only increment `paidInstallmentsCount` by `+1` on their own `'disbursed'` loan.
5. **Transaction Ledger Immutability**: Transactions (`/transactions/{txId}`) cannot be deleted by anyone and cannot be modified by non-admins. Regular users cannot forge `'disbursement'` transactions.
6. **Admin Config Protection**: `/settings/{settingId}` is readable by verified signed-in users (`get` only) and writable exclusively by Admins.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Self-Minted Wallet Balance on Registration**: `create /users/u1` with `{ balance: 500000, kycStatus: 'verified' }`.
2. **Wallet Balance Inflation on Update**: `update /users/u1` by owner `u1` changing `balance` from `0` to `99999`.
3. **Shadow Role Escalation**: `create /users/u1` including ghost field `{ isAdmin: true, role: 'admin' }`.
4. **Cross-User PII Read**: `get /users/u2` authenticated as non-admin `u1`.
5. **Unverified Email Admin Spoof**: `get /loans/loan1` with `token.email == 'itbdlimitedsupport@gmail.com'` and `token.email_verified == false`.
6. **Self-Approved Loan Creation**: `create /loans/loan1` with `{ status: 'disbursed', feeVerified: true, documentsVerified: true }`.
7. **Orphaned Loan Creation**: `create /loans/loan1` by user `u3` who has not completed `/users/u3` registration.
8. **Loan Identity Spoofing**: `create /loans/loan1` by `u1` with `{ userId: 'u2' }`.
9. **Terminal State Bypass**: `update /loans/loanPaid` (where `status == 'paid'`) by owner `u1` resetting `status` to `'disbursed'`.
10. **Forged Disbursement Transaction**: `create /transactions/tx1` by non-admin `u1` with `{ type: 'disbursement', status: 'success', amount: 30000 }`.
11. **Path ID Poisoning**: `create /loans/bad$id/../../../attack` or 200-char ID.
12. **Client Timestamp Forgery**: `create /loans/loan1` with a backdated `createdAt` not equal to `request.time`.
