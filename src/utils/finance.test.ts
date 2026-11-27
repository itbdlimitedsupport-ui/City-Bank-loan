import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInstallmentSchedule,
  calculateApplicationFee,
  calculateLoanEmi,
  computeInstallmentPayment,
  formatBdt,
  isValidBdNid,
  isValidBdPhone,
  validateCashOutRequest,
} from './finance';
import { DEFAULT_LOAN_SETTINGS } from '../data/loanConfig';
import type { LoanApplication, UserProfile } from '../types/loan';

const sampleUser: UserProfile = {
  uid: 'uid_test_1',
  memberId: '#12045',
  fullName: 'Test Customer',
  email: 'customer@example.com',
  phone: '01715889900',
  nidNumber: '1994261904821',
  address: 'Dhaka',
  occupation: 'Business',
  kycStatus: 'verified',
  balance: 20000,
  favorites: ['apply'],
  createdAt: '2026-11-01T08:00:00.000Z',
  updatedAt: '2026-11-01T08:00:00.000Z',
};

function makeLoan(overrides: Partial<LoanApplication> = {}): LoanApplication {
  const emi = calculateLoanEmi(20000, 6, DEFAULT_LOAN_SETTINGS);
  return {
    id: 'loan-1',
    trackingId: 'LN-2026-10420',
    userId: sampleUser.uid,
    applicantName: sampleUser.fullName,
    applicantMemberId: sampleUser.memberId,
    applicantPhone: sampleUser.phone,
    amount: 20000,
    tenureMonths: 6,
    purpose: 'ব্যক্তিগত প্রয়োজন',
    annualInterestRate: DEFAULT_LOAN_SETTINGS.annualInterestRate,
    applicationFee: emi.applicationFee,
    feePaymentMethod: 'bkash',
    feeSenderPhone: sampleUser.phone,
    feeTrxId: 'BKH928172A',
    feeVerified: true,
    monthlyInstallment: emi.monthlyInstallment,
    totalPayable: emi.totalPayable,
    netDisbursement: emi.netDisbursement,
    status: 'disbursed',
    nidFrontName: 'nid_front.jpg',
    nidBackName: 'nid_back.jpg',
    selfieName: 'selfie.jpg',
    nomineeName: 'Karim Uddin',
    nomineeRelation: 'ভাই / বোন',
    nomineePhone: '01811223344',
    documentsVerified: true,
    installments: buildInstallmentSchedule(6, emi.monthlyInstallment, '2026-11-01T00:00:00.000Z'),
    paidInstallmentsCount: 0,
    remainingBalance: emi.totalPayable,
    reviewerNote: '',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-11-01T00:00:00.000Z',
    ...overrides,
  };
}

test('calculateApplicationFee scales strictly between ৳600 and ৳1,000 for ৳10,000–৳30,000 loans', () => {
  assert.equal(calculateApplicationFee(10000, DEFAULT_LOAN_SETTINGS), 600);
  assert.equal(calculateApplicationFee(15000, DEFAULT_LOAN_SETTINGS), 700);
  assert.equal(calculateApplicationFee(20000, DEFAULT_LOAN_SETTINGS), 800);
  assert.equal(calculateApplicationFee(25000, DEFAULT_LOAN_SETTINGS), 900);
  assert.equal(calculateApplicationFee(30000, DEFAULT_LOAN_SETTINGS), 1000);
});

test('calculateLoanEmi computes reducing-balance EMI and preserves full principal disbursement', () => {
  const res = calculateLoanEmi(20000, 6, DEFAULT_LOAN_SETTINGS);
  assert.equal(res.applicationFee, 800);
  assert.equal(res.netDisbursement, 20000);
  assert.equal(res.monthlyInstallment, 3451);
  assert.equal(res.totalPayable, 3451 * 6);
});

test('isValidBdPhone and isValidBdNid enforce Bangladeshi formats', () => {
  assert.equal(isValidBdPhone('01715889900'), true);
  assert.equal(isValidBdPhone('01312345678'), true);
  assert.equal(isValidBdPhone('01112345678'), false);
  assert.equal(isValidBdNid('1234567890'), true);
  assert.equal(isValidBdNid('1994261904821'), true);
  assert.equal(isValidBdNid('12345'), false);
});

test('computeInstallmentPayment updates schedule and deducts wallet balance accurately', () => {
  const loan = makeLoan({ status: 'disbursed' });
  const res = computeInstallmentPayment({
    loan,
    user: sampleUser,
    paymentMethod: 'wallet',
    nowIso: '2026-11-27T12:00:00.000Z',
  });
  assert.equal(res.error, undefined);
  assert.equal(res.newPaidCount, 1);
  assert.equal(res.nextInstallments?.[0].status, 'paid');
  assert.equal(res.nextUserBalance, 20000 - loan.monthlyInstallment);
});

test('validateCashOutRequest rejects overdraft and invalid phones', () => {
  assert.ok(
    validateCashOutRequest({
      user: sampleUser,
      amount: 50000,
      method: 'bkash',
      receiverAccount: '01711223344',
    }).error
  );
  assert.ok(
    validateCashOutRequest({
      user: sampleUser,
      amount: 5000,
      method: 'nagad',
      receiverAccount: '12345',
    }).error
  );
  const ok = validateCashOutRequest({
    user: sampleUser,
    amount: 5000,
    method: 'bkash',
    receiverAccount: '01711223344',
  });
  assert.equal(ok.error, undefined);
  assert.equal(ok.nextUserBalance, 15000);
});

test('formatBdt formats Taka amounts cleanly', () => {
  assert.equal(formatBdt(10000), '৳10,000');
  assert.equal(formatBdt(30000, true), '৳30,000.00');
});
