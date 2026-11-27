export type LoanStatus =
  | 'pending'     // পর্যালোচনাধীন
  | 'approved'    // অনুমোদিত
  | 'disbursed'   // বিতরণকৃত
  | 'rejected'    // প্রত্যাখ্যাত
  | 'paid';       // পরিশোধিত

export type TransactionType =
  | 'disbursement' // লোন বিতরণ
  | 'installment'  // কিস্তি জমা
  | 'cashout'      // ক্যাশ আউট
  | 'fee';         // আবেদন ফি

export type TransactionStatus =
  | 'success'      // সফল
  | 'pending'      // অপেক্ষমাণ
  | 'cancelled';   // বাতিল

export type CashOutMethod = 'bkash' | 'nagad' | 'bank';

export type NavTab = 'home' | 'loans' | 'apply' | 'transactions' | 'profile' | 'cashout';

export type ServiceId = 'apply' | 'cashout' | 'loans';

export interface UserProfile {
  uid: string;
  memberId: string; // e.g. #1042
  fullName: string;
  email: string;
  phone: string; // 11-digit BD format 01XXXXXXXXX
  nidNumber: string;
  address: string;
  occupation: string;
  kycStatus: 'verified' | 'pending' | 'unverified';
  balance: number;
  favorites: ServiceId[];
  createdAt: string;
  updatedAt: string;
}

export interface InstallmentItem {
  number: number;
  dueDate: string;
  amount: number;
  status: 'paid' | 'upcoming' | 'overdue';
  paidAt?: string;
  paymentMethod?: string;
}

export interface LoanApplication {
  id: string;
  trackingId: string; // e.g., LN-2026-1042
  userId: string;
  applicantName: string;
  applicantMemberId: string;
  applicantPhone: string;
  amount: number;
  tenureMonths: number;
  purpose: string;
  annualInterestRate: number;
  applicationFee: number; // ৳600 - ৳1,000 for ৳10,000 - ৳30,000 loans
  feePaymentMethod: 'bkash' | 'nagad';
  feeSenderPhone: string;
  feeTrxId: string;
  feeVerified: boolean;
  monthlyInstallment: number;
  totalPayable: number;
  netDisbursement: number;
  status: LoanStatus;
  nidFrontName: string;
  nidBackName: string;
  selfieName: string;
  nomineeName: string;
  nomineeRelation: string;
  nomineePhone: string;
  documentsVerified: boolean;
  installments: InstallmentItem[];
  paidInstallmentsCount: number;
  remainingBalance: number;
  reviewerNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface TransactionRecord {
  id: string;
  referenceId: string;
  userId: string;
  userName: string;
  userPhone: string;
  type: TransactionType;
  titleBn: string;
  subtitleBn: string;
  amount: number;
  status: TransactionStatus;
  method: CashOutMethod | 'wallet' | 'system';
  receiverAccount: string;
  bankName: string;
  relatedLoanId: string;
  createdAt: string;
}

export interface LoanSettings {
  annualInterestRate: number; // e.g. 12%
  minLoanAmount: number; // 10000
  maxLoanAmount: number; // 30000
  minApplicationFee: number; // 600 (above 500)
  maxApplicationFee: number; // 1000
  allowedTenures: number[]; // [3, 6, 12]
  bkashFeeNumber: string;
  nagadFeeNumber: string;
  updatedAt?: string;
}
