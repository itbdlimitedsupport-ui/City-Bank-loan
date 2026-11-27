import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { BOOTSTRAP_ADMIN_EMAIL, DEFAULT_LOAN_SETTINGS } from '../data/loanConfig';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import type {
  CashOutMethod,
  LoanApplication,
  LoanSettings,
  LoanStatus,
  ServiceId,
  TransactionRecord,
  UserProfile,
} from '../types/loan';
import {
  buildInstallmentSchedule,
  calculateLoanEmi,
  computeInstallmentPayment,
  generateLoanTrackingId,
  generateMemberId,
  isValidBdNid,
  isValidBdPhone,
  validateCashOutRequest,
} from '../utils/finance';

interface CompleteRegistrationInput {
  fullName: string;
  phone: string;
  nidNumber: string;
  address: string;
  occupation: string;
}

interface SubmitLoanInput {
  amount: number;
  tenureMonths: number;
  purpose: string;
  feePaymentMethod: 'bkash' | 'nagad';
  feeSenderPhone: string;
  feeTrxId: string;
  nidFrontName: string;
  nidBackName: string;
  selfieName: string;
  nomineeName: string;
  nomineeRelation: string;
  nomineePhone: string;
}

interface AppContextValue {
  authLoading: boolean;
  firebaseUser: FirebaseUser | null;
  currentUser: UserProfile | null;
  needsRegistration: boolean;
  isAdmin: boolean;
  settings: LoanSettings;
  userLoans: LoanApplication[];
  userTransactions: TransactionRecord[];
  allLoans: LoanApplication[];
  allTransactions: TransactionRecord[];
  allUsers: UserProfile[];
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  completeRegistration: (input: CompleteRegistrationInput) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (
    updates: Pick<UserProfile, 'fullName' | 'phone' | 'nidNumber' | 'address' | 'occupation'>
  ) => Promise<{ ok: boolean; error?: string }>;
  toggleFavorite: (serviceId: ServiceId) => Promise<void>;
  submitLoanApplication: (
    input: SubmitLoanInput
  ) => Promise<{ ok: boolean; loan?: LoanApplication; error?: string }>;
  payInstallment: (
    loanId: string,
    method: 'wallet' | 'bkash' | 'nagad'
  ) => Promise<{ ok: boolean; error?: string }>;
  submitCashOut: (params: {
    amount: number;
    method: CashOutMethod;
    receiverAccount: string;
    bankName?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  // Admin actions
  adminUpdateLoanVerification: (
    loanId: string,
    field: 'feeVerified' | 'documentsVerified',
    verified: boolean
  ) => Promise<void>;
  adminUpdateLoanStatus: (
    loanId: string,
    nextStatus: LoanStatus,
    reviewerNote?: string
  ) => Promise<void>;
  adminUpdateCashOutStatus: (txId: string, nextStatus: 'success' | 'cancelled') => Promise<void>;
  adminVerifyUserKyc: (userId: string, kycStatus: 'verified' | 'pending') => Promise<void>;
  adminUpdateSettings: (nextSettings: Omit<LoanSettings, 'updatedAt'>) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function mapUserDoc(data: Record<string, unknown>): UserProfile {
  return {
    uid: String(data.uid || ''),
    memberId: String(data.memberId || '#10000'),
    fullName: String(data.fullName || ''),
    email: String(data.email || ''),
    phone: String(data.phone || ''),
    nidNumber: String(data.nidNumber || ''),
    address: String(data.address || ''),
    occupation: String(data.occupation || ''),
    kycStatus: (data.kycStatus as UserProfile['kycStatus']) || 'pending',
    balance: Number(data.balance ?? 0),
    favorites: Array.isArray(data.favorites) ? (data.favorites as ServiceId[]) : [],
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function mapLoanDoc(data: Record<string, unknown>): LoanApplication {
  return {
    id: String(data.id || ''),
    trackingId: String(data.trackingId || ''),
    userId: String(data.userId || ''),
    applicantName: String(data.applicantName || ''),
    applicantMemberId: String(data.applicantMemberId || ''),
    applicantPhone: String(data.applicantPhone || ''),
    amount: Number(data.amount ?? 0),
    tenureMonths: Number(data.tenureMonths ?? 6),
    purpose: String(data.purpose || ''),
    annualInterestRate: Number(data.annualInterestRate ?? 12),
    applicationFee: Number(data.applicationFee ?? 600),
    feePaymentMethod: (data.feePaymentMethod as 'bkash' | 'nagad') || 'bkash',
    feeSenderPhone: String(data.feeSenderPhone || ''),
    feeTrxId: String(data.feeTrxId || ''),
    feeVerified: Boolean(data.feeVerified),
    monthlyInstallment: Number(data.monthlyInstallment ?? 0),
    totalPayable: Number(data.totalPayable ?? 0),
    netDisbursement: Number(data.netDisbursement ?? 0),
    status: (data.status as LoanStatus) || 'pending',
    nidFrontName: String(data.nidFrontName || ''),
    nidBackName: String(data.nidBackName || ''),
    selfieName: String(data.selfieName || ''),
    nomineeName: String(data.nomineeName || ''),
    nomineeRelation: String(data.nomineeRelation || ''),
    nomineePhone: String(data.nomineePhone || ''),
    documentsVerified: Boolean(data.documentsVerified),
    installments: Array.isArray(data.installments) ? data.installments : [],
    paidInstallmentsCount: Number(data.paidInstallmentsCount ?? 0),
    remainingBalance: Number(data.remainingBalance ?? 0),
    reviewerNote: String(data.reviewerNote || ''),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

function mapTxDoc(data: Record<string, unknown>): TransactionRecord {
  return {
    id: String(data.id || ''),
    referenceId: String(data.referenceId || ''),
    userId: String(data.userId || ''),
    userName: String(data.userName || ''),
    userPhone: String(data.userPhone || ''),
    type: (data.type as TransactionRecord['type']) || 'fee',
    titleBn: String(data.titleBn || ''),
    subtitleBn: String(data.subtitleBn || ''),
    amount: Number(data.amount ?? 0),
    status: (data.status as TransactionRecord['status']) || 'pending',
    method: (data.method as TransactionRecord['method']) || 'system',
    receiverAccount: String(data.receiverAccount || ''),
    bankName: String(data.bankName || ''),
    relatedLoanId: String(data.relatedLoanId || ''),
    createdAt: tsToIso(data.createdAt),
  };
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [settings, setSettings] = useState<LoanSettings>(DEFAULT_LOAN_SETTINGS);

  const [userLoans, setUserLoans] = useState<LoanApplication[]>([]);
  const [userTransactions, setUserTransactions] = useState<TransactionRecord[]>([]);

  // Admin collections (populated only when isAdmin is true)
  const [allLoans, setAllLoans] = useState<LoanApplication[]>([]);
  const [allTransactions, setAllTransactions] = useState<TransactionRecord[]>([]);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);

  // 1. Track Firebase Auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (!fbUser) {
        setCurrentUser(null);
        setIsAdmin(false);
        setProfileLoaded(true);
        setUserLoans([]);
        setUserTransactions([]);
        setAllLoans([]);
        setAllTransactions([]);
        setAllUsers([]);
        setAuthLoading(false);
        return;
      }

      // Check admin status
      const bootstrapMatch =
        Boolean(fbUser.emailVerified) &&
        fbUser.email?.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
      if (bootstrapMatch) {
        setIsAdmin(true);
      } else {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', fbUser.uid));
          setIsAdmin(adminSnap.exists());
        } catch {
          setIsAdmin(false);
        }
      }
      setAuthLoading(false);
    });

    return () => unsub();
  }, []);

  // 2. Subscribe to user profile & global settings once authenticated
  useEffect(() => {
    if (!firebaseUser) return;
    setProfileLoaded(false);

    const userRef = doc(db, 'users', firebaseUser.uid);
    const unsubUser = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          setCurrentUser(mapUserDoc(snap.data() as Record<string, unknown>));
        } else {
          setCurrentUser(null);
        }
        setProfileLoaded(true);
      },
      (err) => {
        setProfileLoaded(true);
        handleFirestoreError(err, OperationType.GET, `users/${firebaseUser.uid}`);
      }
    );

    const settingsRef = doc(db, 'settings', 'loanConfig');
    const unsubSettings = onSnapshot(
      settingsRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data() as Record<string, unknown>;
          setSettings({
            annualInterestRate: Number(d.annualInterestRate ?? DEFAULT_LOAN_SETTINGS.annualInterestRate),
            minLoanAmount: Number(d.minLoanAmount ?? DEFAULT_LOAN_SETTINGS.minLoanAmount),
            maxLoanAmount: Number(d.maxLoanAmount ?? DEFAULT_LOAN_SETTINGS.maxLoanAmount),
            minApplicationFee: Number(d.minApplicationFee ?? DEFAULT_LOAN_SETTINGS.minApplicationFee),
            maxApplicationFee: Number(d.maxApplicationFee ?? DEFAULT_LOAN_SETTINGS.maxApplicationFee),
            allowedTenures: Array.isArray(d.allowedTenures)
              ? (d.allowedTenures as number[])
              : DEFAULT_LOAN_SETTINGS.allowedTenures,
            bkashFeeNumber: String(d.bkashFeeNumber || DEFAULT_LOAN_SETTINGS.bkashFeeNumber),
            nagadFeeNumber: String(d.nagadFeeNumber || DEFAULT_LOAN_SETTINGS.nagadFeeNumber),
            updatedAt: tsToIso(d.updatedAt),
          });
        } else {
          setSettings(DEFAULT_LOAN_SETTINGS);
        }
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, 'settings/loanConfig');
      }
    );

    return () => {
      unsubUser();
      unsubSettings();
    };
  }, [firebaseUser]);

  // 3. Subscribe to current user's loans & transactions (strictly scoped by userId == uid)
  useEffect(() => {
    if (!firebaseUser || !currentUser) {
      setUserLoans([]);
      setUserTransactions([]);
      return;
    }

    const loansQ = query(collection(db, 'loans'), where('userId', '==', firebaseUser.uid));
    const unsubLoans = onSnapshot(
      loansQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapLoanDoc(d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setUserLoans(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'loans')
    );

    const txQ = query(collection(db, 'transactions'), where('userId', '==', firebaseUser.uid));
    const unsubTx = onSnapshot(
      txQ,
      (snap) => {
        const list = snap.docs
          .map((d) => mapTxDoc(d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setUserTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    return () => {
      unsubLoans();
      unsubTx();
    };
  }, [firebaseUser, currentUser?.uid]);

  // 4. Subscribe to all collections when authenticated user is Admin
  useEffect(() => {
    if (!firebaseUser || !isAdmin) {
      setAllLoans([]);
      setAllTransactions([]);
      setAllUsers([]);
      return;
    }

    const unsubAllLoans = onSnapshot(
      collection(db, 'loans'),
      (snap) => {
        const list = snap.docs
          .map((d) => mapLoanDoc(d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setAllLoans(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'loans')
    );

    const unsubAllTx = onSnapshot(
      collection(db, 'transactions'),
      (snap) => {
        const list = snap.docs
          .map((d) => mapTxDoc(d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setAllTransactions(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'transactions')
    );

    const unsubAllUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        const list = snap.docs
          .map((d) => mapUserDoc(d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setAllUsers(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    return () => {
      unsubAllLoans();
      unsubAllTx();
      unsubAllUsers();
    };
  }, [firebaseUser, isAdmin]);

  const signInWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) {
        return { ok: false, error: 'লগইন পপআপ বন্ধ করা হয়েছে। আবার চেষ্টা করুন।' };
      }
      return { ok: false, error: 'Google লগইন ব্যর্থ হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।' };
    }
  };

  const completeRegistration = async (input: CompleteRegistrationInput) => {
    if (!firebaseUser) return { ok: false, error: 'প্রথমে Google অ্যাকাউন্ট দিয়ে সাইন-ইন করুন।' };
    const cleanPhone = input.phone.replace(/[\s-]/g, '');
    const cleanNid = input.nidNumber.replace(/[\s-]/g, '');
    if (input.fullName.trim().length < 2) {
      return { ok: false, error: 'আপনার পূর্ণ নাম লিখুন।' };
    }
    if (!isValidBdPhone(cleanPhone)) {
      return { ok: false, error: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)।' };
    }
    if (!isValidBdNid(cleanNid)) {
      return { ok: false, error: 'সঠিক ১০, ১৩ অথবা ১৭ সংখ্যার এনআইডি নম্বর দিন।' };
    }
    if (input.occupation.trim().length < 2 || input.address.trim().length < 2) {
      return { ok: false, error: 'পেশা এবং বর্তমান ঠিকানা লিখুন।' };
    }

    const userPath = `users/${firebaseUser.uid}`;
    try {
      await setDoc(doc(db, 'users', firebaseUser.uid), {
        uid: firebaseUser.uid,
        memberId: generateMemberId(firebaseUser.uid),
        fullName: input.fullName.trim().slice(0, 100),
        email: (firebaseUser.email || 'user@citybankloan.bd').slice(0, 150),
        phone: cleanPhone,
        nidNumber: cleanNid,
        address: input.address.trim().slice(0, 250),
        occupation: input.occupation.trim().slice(0, 100),
        kycStatus: 'pending',
        balance: 0,
        favorites: ['apply'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, userPath);
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const updateProfile = async (
    updates: Pick<UserProfile, 'fullName' | 'phone' | 'nidNumber' | 'address' | 'occupation'>
  ) => {
    if (!firebaseUser || !currentUser) return { ok: false, error: 'লগইন করা নেই।' };
    const cleanPhone = updates.phone.replace(/[\s-]/g, '');
    const cleanNid = updates.nidNumber.replace(/[\s-]/g, '');
    if (updates.fullName.trim().length < 2) return { ok: false, error: 'সঠিক পূর্ণ নাম লিখুন।' };
    if (!isValidBdPhone(cleanPhone)) return { ok: false, error: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।' };
    if (!isValidBdNid(cleanNid)) return { ok: false, error: 'সঠিক এনআইডি নম্বর দিন।' };

    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        fullName: updates.fullName.trim().slice(0, 100),
        phone: cleanPhone,
        nidNumber: cleanNid,
        address: updates.address.trim().slice(0, 250),
        occupation: updates.occupation.trim().slice(0, 100),
        updatedAt: serverTimestamp(),
      });
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const toggleFavorite = async (serviceId: ServiceId) => {
    if (!firebaseUser || !currentUser) return;
    const exists = currentUser.favorites.includes(serviceId);
    const nextFavorites = exists
      ? currentUser.favorites.filter((id) => id !== serviceId)
      : [...currentUser.favorites, serviceId].slice(0, 3);
    const path = `users/${firebaseUser.uid}`;
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        favorites: nextFavorites,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const submitLoanApplication = async (input: SubmitLoanInput) => {
    if (!firebaseUser || !currentUser) {
      return { ok: false, error: 'অনুগ্রহ করে প্রথমে রেজিস্ট্রেশন ও লগইন করুন।' };
    }

    const nowIso = new Date().toISOString();
    const emi = calculateLoanEmi(input.amount, input.tenureMonths, settings);
    const loanId = `loan_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const txId = `tx_fee_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const trackingId = generateLoanTrackingId();
    const installments = buildInstallmentSchedule(
      input.tenureMonths,
      emi.monthlyInstallment,
      nowIso
    );

    const loanPayload = {
      id: loanId,
      trackingId,
      userId: firebaseUser.uid,
      applicantName: currentUser.fullName.slice(0, 100),
      applicantMemberId: currentUser.memberId,
      applicantPhone: currentUser.phone,
      amount: input.amount,
      tenureMonths: input.tenureMonths,
      purpose: input.purpose.slice(0, 100),
      annualInterestRate: settings.annualInterestRate,
      applicationFee: emi.applicationFee,
      feePaymentMethod: input.feePaymentMethod,
      feeSenderPhone: input.feeSenderPhone.replace(/[\s-]/g, ''),
      feeTrxId: input.feeTrxId.trim().slice(0, 40),
      feeVerified: false,
      monthlyInstallment: emi.monthlyInstallment,
      totalPayable: emi.totalPayable,
      netDisbursement: emi.netDisbursement,
      status: 'pending' as const,
      nidFrontName: input.nidFrontName.slice(0, 150),
      nidBackName: input.nidBackName.slice(0, 150),
      selfieName: input.selfieName.slice(0, 150),
      nomineeName: input.nomineeName.trim().slice(0, 100),
      nomineeRelation: input.nomineeRelation.trim().slice(0, 60),
      nomineePhone: input.nomineePhone.replace(/[\s-]/g, ''),
      documentsVerified: false,
      installments,
      paidInstallmentsCount: 0,
      remainingBalance: emi.totalPayable,
      reviewerNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const feeReceiver =
      input.feePaymentMethod === 'bkash' ? settings.bkashFeeNumber : settings.nagadFeeNumber;
    const methodBn = input.feePaymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ';

    const txPayload = {
      id: txId,
      referenceId: input.feeTrxId.trim().slice(0, 40),
      userId: firebaseUser.uid,
      userName: currentUser.fullName.slice(0, 100),
      userPhone: currentUser.phone,
      type: 'fee' as const,
      titleBn: `লোন আবেদন ফি (${trackingId})`,
      subtitleBn: `${methodBn} · প্রেরক: ${input.feeSenderPhone} · TrxID: ${input.feeTrxId.trim()}`,
      amount: emi.applicationFee,
      status: 'pending' as const,
      method: input.feePaymentMethod,
      receiverAccount: feeReceiver.slice(0, 80),
      bankName: '',
      relatedLoanId: loanId,
      createdAt: serverTimestamp(),
    };

    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'loans', loanId), loanPayload);
      batch.set(doc(db, 'transactions', txId), txPayload);
      await batch.commit();

      return {
        ok: true,
        loan: {
          ...loanPayload,
          createdAt: nowIso,
          updatedAt: nowIso,
        },
      };
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `loans/${loanId}`);
    }
  };

  const payInstallment = async (loanId: string, method: 'wallet' | 'bkash' | 'nagad') => {
    if (!firebaseUser || !currentUser) return { ok: false, error: 'লগইন করা নেই।' };
    const loan = userLoans.find((l) => l.id === loanId);
    if (!loan) return { ok: false, error: 'লোন খুঁজে পাওয়া যায়নি।' };

    const nowIso = new Date().toISOString();
    const res = computeInstallmentPayment({
      loan,
      user: currentUser,
      paymentMethod: method,
      nowIso,
    });

    if (
      res.error ||
      !res.nextInstallments ||
      res.newPaidCount === undefined ||
      res.newRemaining === undefined ||
      !res.nextStatus ||
      res.nextUserBalance === undefined ||
      !res.installmentNumber ||
      !res.installmentAmount
    ) {
      return { ok: false, error: res.error || 'কিস্তি পরিশোধ করা যায়নি।' };
    }

    const txId = `tx_emi_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'loans', loanId), {
        installments: res.nextInstallments,
        paidInstallmentsCount: res.newPaidCount,
        remainingBalance: res.newRemaining,
        status: res.nextStatus,
        updatedAt: serverTimestamp(),
      });

      if (method === 'wallet') {
        batch.update(doc(db, 'users', firebaseUser.uid), {
          balance: res.nextUserBalance,
          updatedAt: serverTimestamp(),
        });
      }

      batch.set(doc(db, 'transactions', txId), {
        id: txId,
        referenceId: `EMI-${loan.trackingId.slice(-5)}-${res.installmentNumber}`,
        userId: firebaseUser.uid,
        userName: currentUser.fullName.slice(0, 100),
        userPhone: currentUser.phone,
        type: 'installment',
        titleBn: `কিস্তি #${res.installmentNumber} পরিশোধ (${loan.trackingId})`,
        subtitleBn: `মাধ্যম: ${res.methodLabel}`,
        amount: res.installmentAmount,
        status: 'success',
        method,
        receiverAccount: '',
        bankName: '',
        relatedLoanId: loan.id,
        createdAt: serverTimestamp(),
      });

      await batch.commit();
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `loans/${loanId}`);
    }
  };

  const submitCashOut = async (params: {
    amount: number;
    method: CashOutMethod;
    receiverAccount: string;
    bankName?: string;
  }) => {
    if (!firebaseUser || !currentUser) return { ok: false, error: 'লগইন করা নেই।' };
    const check = validateCashOutRequest({
      user: currentUser,
      amount: params.amount,
      method: params.method,
      receiverAccount: params.receiverAccount,
      bankName: params.bankName,
    });
    if (check.error || check.nextUserBalance === undefined) {
      return { ok: false, error: check.error || 'ক্যাশ আউট অনুরোধ ব্যর্থ হয়েছে।' };
    }

    const txId = `tx_co_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'users', firebaseUser.uid), {
        balance: check.nextUserBalance,
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'transactions', txId), {
        id: txId,
        referenceId: `CO-${Math.floor(100000 + Math.random() * 899999)}`,
        userId: firebaseUser.uid,
        userName: currentUser.fullName.slice(0, 100),
        userPhone: currentUser.phone,
        type: 'cashout',
        titleBn: `ক্যাশ আউট — ${check.methodBn}`,
        subtitleBn: `প্রাপক: ${params.receiverAccount.trim()}`,
        amount: params.amount,
        status: 'pending',
        method: params.method,
        receiverAccount: params.receiverAccount.trim().slice(0, 80),
        bankName: (params.bankName || '').trim().slice(0, 100),
        relatedLoanId: '',
        createdAt: serverTimestamp(),
      });
      await batch.commit();
      return { ok: true };
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `transactions/${txId}`);
    }
  };

  // --- Admin Mutations ---

  const adminUpdateLoanVerification = async (
    loanId: string,
    field: 'feeVerified' | 'documentsVerified',
    verified: boolean
  ) => {
    if (!isAdmin) return;
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'loans', loanId), {
        [field]: verified,
        updatedAt: serverTimestamp(),
      });

      if (field === 'feeVerified') {
        const feeTx = allTransactions.find(
          (t) => t.relatedLoanId === loanId && t.type === 'fee'
        );
        if (feeTx) {
          batch.update(doc(db, 'transactions', feeTx.id), {
            status: verified ? 'success' : 'pending',
          });
        }
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `loans/${loanId}`);
    }
  };

  const adminUpdateLoanStatus = async (
    loanId: string,
    nextStatus: LoanStatus,
    reviewerNote?: string
  ) => {
    if (!isAdmin) return;
    const loan = allLoans.find((l) => l.id === loanId);
    if (!loan) return;
    const owner = allUsers.find((u) => u.uid === loan.userId);
    if (!owner) return;

    const wasDisbursed = loan.status === 'disbursed' || loan.status === 'paid';
    const becomingDisbursed = nextStatus === 'disbursed' && !wasDisbursed;

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'loans', loanId), {
        status: nextStatus,
        reviewerNote: (reviewerNote !== undefined ? reviewerNote : loan.reviewerNote).slice(0, 300),
        updatedAt: serverTimestamp(),
      });

      const feeTx = allTransactions.find((t) => t.relatedLoanId === loanId && t.type === 'fee');
      if (feeTx) {
        if (nextStatus === 'approved' || nextStatus === 'disbursed') {
          batch.update(doc(db, 'transactions', feeTx.id), { status: 'success' });
        } else if (nextStatus === 'rejected') {
          batch.update(doc(db, 'transactions', feeTx.id), { status: 'cancelled' });
        }
      }

      if (becomingDisbursed) {
        const newBal = Number((owner.balance + loan.netDisbursement).toFixed(2));
        batch.update(doc(db, 'users', owner.uid), {
          balance: newBal,
          updatedAt: serverTimestamp(),
        });

        const disbTxId = `tx_disb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        batch.set(doc(db, 'transactions', disbTxId), {
          id: disbTxId,
          referenceId: `DISB-${loan.trackingId.replace('LN-', '')}`,
          userId: owner.uid,
          userName: owner.fullName.slice(0, 100),
          userPhone: owner.phone,
          type: 'disbursement',
          titleBn: `লোন বিতরণ (${loan.trackingId})`,
          subtitleBn: 'অনুমোদিত লোন আপনার ওয়ালেটে জমা হয়েছে',
          amount: loan.netDisbursement,
          status: 'success',
          method: 'wallet',
          receiverAccount: owner.phone,
          bankName: '',
          relatedLoanId: loan.id,
          createdAt: serverTimestamp(),
        });
      }

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `loans/${loanId}`);
    }
  };

  const adminUpdateCashOutStatus = async (txId: string, nextStatus: 'success' | 'cancelled') => {
    if (!isAdmin) return;
    const tx = allTransactions.find((t) => t.id === txId);
    if (!tx || tx.type !== 'cashout' || tx.status === nextStatus) return;

    const shouldRefund = nextStatus === 'cancelled' && tx.status === 'pending';
    const owner = allUsers.find((u) => u.uid === tx.userId);

    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'transactions', txId), { status: nextStatus });
      if (shouldRefund && owner) {
        batch.update(doc(db, 'users', owner.uid), {
          balance: Number((owner.balance + tx.amount).toFixed(2)),
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `transactions/${txId}`);
    }
  };

  const adminVerifyUserKyc = async (userId: string, kycStatus: 'verified' | 'pending') => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'users', userId), {
        kycStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${userId}`);
    }
  };

  const adminUpdateSettings = async (nextSettings: Omit<LoanSettings, 'updatedAt'>) => {
    if (!isAdmin) return;
    try {
      await setDoc(doc(db, 'settings', 'loanConfig'), {
        ...nextSettings,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'settings/loanConfig');
    }
  };

  const needsRegistration = useMemo(
    () => Boolean(firebaseUser && profileLoaded && !currentUser),
    [firebaseUser, profileLoaded, currentUser]
  );

  const value: AppContextValue = {
    authLoading: authLoading || (Boolean(firebaseUser) && !profileLoaded),
    firebaseUser,
    currentUser,
    needsRegistration,
    isAdmin,
    settings,
    userLoans,
    userTransactions,
    allLoans,
    allTransactions,
    allUsers,
    signInWithGoogle,
    completeRegistration,
    logout,
    updateProfile,
    toggleFavorite,
    submitLoanApplication,
    payInstallment,
    submitCashOut,
    adminUpdateLoanVerification,
    adminUpdateLoanStatus,
    adminUpdateCashOutStatus,
    adminVerifyUserKyc,
    adminUpdateSettings,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppStore(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppStore must be used inside AppStoreProvider');
  return ctx;
}
