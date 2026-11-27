import type {
  InstallmentItem,
  LoanApplication,
  LoanSettings,
  TransactionRecord,
  UserProfile,
} from '../types/loan';

export interface EmiBreakdown {
  principal: number;
  tenureMonths: number;
  annualInterestRate: number;
  applicationFee: number;
  monthlyInstallment: number;
  totalInterest: number;
  totalPayable: number;
  netDisbursement: number;
}

/**
 * Calculates the collateral-free loan application fee.
 * Default rule: for ৳10,000–৳30,000 loans, fee scales smoothly from ৳600 to ৳1,000
 * (strictly above ৳500 and up to ৳1,000), rounded to the nearest ৳50.
 */
export function calculateApplicationFee(
  principal: number,
  settings: Pick<
    LoanSettings,
    'minLoanAmount' | 'maxLoanAmount' | 'minApplicationFee' | 'maxApplicationFee'
  >
): number {
  const minLoan = Math.max(1000, settings.minLoanAmount);
  const maxLoan = Math.max(minLoan, settings.maxLoanAmount);
  const minFee = Math.max(0, settings.minApplicationFee);
  const maxFee = Math.max(minFee, settings.maxApplicationFee);

  if (maxLoan === minLoan) return Math.round(minFee);

  const clampedPrincipal = Math.min(Math.max(principal, minLoan), maxLoan);
  const ratio = (clampedPrincipal - minLoan) / (maxLoan - minLoan);
  const rawFee = minFee + ratio * (maxFee - minFee);
  const rounded = Math.round(rawFee / 50) * 50;
  return Math.min(maxFee, Math.max(minFee, rounded));
}

/**
 * Standard reducing-balance EMI calculation with BDT rounding.
 * Application fee is collected during application; full principal is disbursed upon approval.
 */
export function calculateLoanEmi(
  principal: number,
  tenureMonths: number,
  settings: Pick<
    LoanSettings,
    | 'annualInterestRate'
    | 'minLoanAmount'
    | 'maxLoanAmount'
    | 'minApplicationFee'
    | 'maxApplicationFee'
  >
): EmiBreakdown {
  const safePrincipal = Math.max(0, Number.isFinite(principal) ? principal : 0);
  const safeTenure = Math.max(1, Math.round(tenureMonths || 1));
  const annualRate = Math.max(0, settings.annualInterestRate);
  const monthlyRate = annualRate / 12 / 100;

  let monthlyInstallment: number;
  if (monthlyRate === 0) {
    monthlyInstallment = safePrincipal / safeTenure;
  } else {
    const factor = Math.pow(1 + monthlyRate, safeTenure);
    monthlyInstallment = (safePrincipal * monthlyRate * factor) / (factor - 1);
  }

  monthlyInstallment = Math.round(monthlyInstallment);
  const totalPayable = monthlyInstallment * safeTenure;
  const totalInterest = Math.max(0, totalPayable - safePrincipal);
  const applicationFee = calculateApplicationFee(safePrincipal, settings);
  const netDisbursement = safePrincipal;

  return {
    principal: safePrincipal,
    tenureMonths: safeTenure,
    annualInterestRate: annualRate,
    applicationFee,
    monthlyInstallment,
    totalInterest,
    totalPayable,
    netDisbursement,
  };
}

/**
 * Validates Bangladeshi 11-digit mobile numbers: 013-019 followed by 8 digits.
 */
export function isValidBdPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s-]/g, '');
  return /^01[3-9]\d{8}$/.test(cleaned);
}

/**
 * Validates NID format (10, 13, or 17 digits in Bangladesh).
 */
export function isValidBdNid(nid: string): boolean {
  const cleaned = nid.replace(/[\s-]/g, '');
  return /^(\d{10}|\d{13}|\d{17})$/.test(cleaned);
}

/**
 * Format BDT currency cleanly using South Asian grouping with ৳ symbol.
 */
export function formatBdt(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
  return `৳${formatted}`;
}

/**
 * Mask Bangladeshi phone for privacy preview (e.g. 01715******).
 */
export function maskPhone(phone: string): string {
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 5) return phone;
  return `${clean.slice(0, 5)}******`;
}

/**
 * Generate a unique Loan Tracking ID matching ^LN-[0-9]{4}-[0-9]{4,8}$.
 */
export function generateLoanTrackingId(): string {
  const year = new Date().getFullYear();
  const suffix = Math.floor(10000 + Math.random() * 89999);
  return `LN-${year}-${suffix}`;
}

/**
 * Generate a unique Member ID matching ^#[0-9]{4,8}$.
 */
export function generateMemberId(uid: string): string {
  let hash = 0;
  for (let i = 0; i < uid.length; i++) {
    hash = (hash * 31 + uid.charCodeAt(i)) % 90000;
  }
  const num = 10000 + Math.abs(hash);
  return `#${num}`;
}

/**
 * Generate monthly installment schedule starting 1 month from startDate.
 */
export function buildInstallmentSchedule(
  tenureMonths: number,
  monthlyInstallment: number,
  startDateIso: string
): InstallmentItem[] {
  const base = new Date(startDateIso);
  const items: InstallmentItem[] = [];

  for (let i = 1; i <= tenureMonths; i++) {
    const due = new Date(base);
    due.setMonth(due.getMonth() + i);
    items.push({
      number: i,
      dueDate: due.toISOString().slice(0, 10),
      amount: monthlyInstallment,
      status: 'upcoming',
    });
  }

  return items;
}

/**
 * Pure state transition: User pays the next upcoming installment of an active loan.
 */
export function computeInstallmentPayment(params: {
  loan: LoanApplication;
  user: UserProfile;
  paymentMethod: 'wallet' | 'bkash' | 'nagad';
  nowIso: string;
}): {
  error?: string;
  nextInstallments?: InstallmentItem[];
  newPaidCount?: number;
  newRemaining?: number;
  nextStatus?: 'disbursed' | 'paid';
  nextUserBalance?: number;
  installmentNumber?: number;
  installmentAmount?: number;
  methodLabel?: string;
} {
  const { loan, user, paymentMethod, nowIso } = params;

  if (loan.status !== 'disbursed') {
    return { error: 'শুধুমাত্র বিতরণকৃত লোনের কিস্তি পরিশোধ করা যাবে।' };
  }

  const nextIdx = loan.installments.findIndex((inst) => inst.status !== 'paid');
  if (nextIdx === -1) {
    return { error: 'এই লোনের সব কিস্তি ইতিমধ্যে পরিশোধ করা হয়েছে।' };
  }

  const installment = loan.installments[nextIdx];
  if (paymentMethod === 'wallet' && user.balance < installment.amount) {
    return { error: 'ওয়ালেটে পর্যাপ্ত ব্যালেন্স নেই। বিকাশ বা নগদ ব্যবহার করুন।' };
  }

  const methodLabel =
    paymentMethod === 'wallet'
      ? 'ওয়ালেট ব্যালেন্স'
      : paymentMethod === 'bkash'
        ? 'বিকাশ'
        : 'নগদ';

  const nextInstallments = loan.installments.map((item, idx) =>
    idx === nextIdx
      ? {
          ...item,
          status: 'paid' as const,
          paidAt: nowIso.slice(0, 10),
          paymentMethod: methodLabel,
        }
      : item
  );

  const newPaidCount = nextInstallments.filter((i) => i.status === 'paid').length;
  const newRemaining = Math.max(0, loan.remainingBalance - installment.amount);
  const isFullyPaid = newPaidCount >= loan.tenureMonths || newRemaining === 0;

  return {
    nextInstallments,
    newPaidCount,
    newRemaining: isFullyPaid ? 0 : newRemaining,
    nextStatus: isFullyPaid ? 'paid' : 'disbursed',
    nextUserBalance:
      paymentMethod === 'wallet'
        ? Number((user.balance - installment.amount).toFixed(2))
        : user.balance,
    installmentNumber: installment.number,
    installmentAmount: installment.amount,
    methodLabel,
  };
}

/**
 * Pure validation & calculation for Cash Out submission.
 */
export function validateCashOutRequest(params: {
  user: UserProfile;
  amount: number;
  method: 'bkash' | 'nagad' | 'bank';
  receiverAccount: string;
  bankName?: string;
}): {
  error?: string;
  nextUserBalance?: number;
  methodBn?: string;
} {
  const { user, amount, method, receiverAccount, bankName } = params;

  if (!Number.isFinite(amount) || amount < 500) {
    return { error: 'সর্বনিম্ন ক্যাশ আউট পরিমাণ ৳৫০০।' };
  }
  if (amount > user.balance) {
    return { error: 'আপনার ব্যালেন্সের চেয়ে বেশি টাকা ক্যাশ আউট করা যাবে না।' };
  }
  if ((method === 'bkash' || method === 'nagad') && !isValidBdPhone(receiverAccount)) {
    return { error: 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)।' };
  }
  if (method === 'bank' && (receiverAccount.trim().length < 6 || !bankName?.trim())) {
    return { error: 'ব্যাংকের নাম ও সঠিক অ্যাকাউন্ট নম্বর দিন।' };
  }

  const methodBn =
    method === 'bkash' ? 'বিকাশ' : method === 'nagad' ? 'নগদ' : bankName?.trim() || 'ব্যাংক ট্রান্সফার';

  return {
    nextUserBalance: Number((user.balance - amount).toFixed(2)),
    methodBn,
  };
}

export const LOAN_STATUS_META: Record<
  LoanApplication['status'],
  { labelBn: string; labelEn: string; textClass: string; bgClass: string }
> = {
  pending: {
    labelBn: 'পর্যালোচনাধীন',
    labelEn: 'Pending Review',
    textClass: 'text-amber-800',
    bgClass: 'bg-amber-50',
  },
  approved: {
    labelBn: 'অনুমোদিত',
    labelEn: 'Approved',
    textClass: 'text-blue-800',
    bgClass: 'bg-blue-50',
  },
  disbursed: {
    labelBn: 'বিতরণকৃত',
    labelEn: 'Disbursed',
    textClass: 'text-emerald-800',
    bgClass: 'bg-emerald-50',
  },
  rejected: {
    labelBn: 'প্রত্যাখ্যাত',
    labelEn: 'Rejected',
    textClass: 'text-rose-800',
    bgClass: 'bg-rose-50',
  },
  paid: {
    labelBn: 'পরিশোধিত',
    labelEn: 'Paid Off',
    textClass: 'text-slate-700',
    bgClass: 'bg-slate-100',
  },
};

export const TX_STATUS_META: Record<
  TransactionRecord['status'],
  { labelBn: string; textClass: string; bgClass: string }
> = {
  success: { labelBn: 'সফল', textClass: 'text-emerald-700', bgClass: 'bg-emerald-50' },
  pending: { labelBn: 'অপেক্ষমাণ', textClass: 'text-amber-700', bgClass: 'bg-amber-50' },
  cancelled: { labelBn: 'বাতিল', textClass: 'text-rose-700', bgClass: 'bg-rose-50' },
};
