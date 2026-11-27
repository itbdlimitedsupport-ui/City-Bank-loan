import type { LoanSettings } from '../types/loan';

export const BOOTSTRAP_ADMIN_EMAIL = 'itbdlimitedsupport@gmail.com';

export const DEFAULT_LOAN_SETTINGS: LoanSettings = {
  annualInterestRate: 12,
  minLoanAmount: 10000,
  maxLoanAmount: 30000,
  minApplicationFee: 600,
  maxApplicationFee: 1000,
  allowedTenures: [3, 6, 12],
  bkashFeeNumber: '01700000000',
  nagadFeeNumber: '01700000000',
};

export const LOAN_PURPOSES = [
  'ব্যক্তিগত প্রয়োজন',
  'ব্যবসা সম্প্রসারণ',
  'জরুরি চিকিৎসা',
  'শিক্ষা ও টিউশন',
  'কৃষি ও খামার',
  'বাড়ি মেরামত',
];
