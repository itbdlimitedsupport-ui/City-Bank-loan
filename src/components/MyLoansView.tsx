import { useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Landmark,
  Loader2,
  Plus,
  Receipt,
  X,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import type { LoanApplication } from '../types/loan';
import { formatBdt, LOAN_STATUS_META } from '../utils/finance';

interface MyLoansViewProps {
  onApplyNew: () => void;
}

export function MyLoansView({ onApplyNew }: MyLoansViewProps) {
  const { currentUser, userLoans, payInstallment } = useAppStore();
  const [expandedLoanId, setExpandedLoanId] = useState<string | null>(null);
  const [payingLoan, setPayingLoan] = useState<LoanApplication | null>(null);
  const [payMethod, setPayMethod] = useState<'bkash' | 'nagad' | 'wallet'>('bkash');
  const [payError, setPayError] = useState('');
  const [paying, setPaying] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  if (!currentUser) return null;

  const handleConfirmPayment = async () => {
    if (!payingLoan) return;
    setPayError('');
    setPaying(true);
    const res = await payInstallment(payingLoan.id, payMethod);
    setPaying(false);
    if (!res.ok) {
      setPayError(res.error || 'কিস্তি পরিশোধ করা যায়নি।');
      return;
    }
    setToastMsg(`${payingLoan.trackingId} লোনের কিস্তি সফলভাবে পরিশোধ হয়েছে!`);
    setPayingLoan(null);
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#D90452] flex items-center justify-center shrink-0">
            <Landmark className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900">আমার লোন</h2>
            <p className="text-xs text-slate-500 truncate">
              আপনার আবেদন, ফি স্ট্যাটাস ও কিস্তি পরিশোধের হিসাব
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onApplyNew}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-rose-50 hover:bg-rose-100 text-[#C8102E] text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>নতুন আবেদন</span>
        </button>
      </div>

      {toastMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{toastMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            aria-label="বার্তা বন্ধ করুন"
            className="text-emerald-700 hover:text-emerald-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Clean Empty State */}
      {userLoans.length === 0 ? (
        <div className="rounded-[24px] bg-white p-8 sm:p-12 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 text-center">
          <div className="w-16 h-16 rounded-2xl bg-rose-50/70 text-rose-300 flex items-center justify-center mx-auto mb-4">
            <Landmark className="w-8 h-8" />
          </div>
          <h3 className="text-xl font-bold text-slate-900">এখনও কোনো লোন আবেদন নেই</h3>
          <p className="text-sm text-slate-500 max-w-sm mx-auto mt-2 leading-relaxed">
            কোনো জামানত ছাড়াই নতুন লোন আবেদন করুন। আবেদন করার পর তার অবস্থা ও পরিশোধের বিস্তারিত এখানে দেখতে পাবেন।
          </p>
          <button
            type="button"
            onClick={onApplyNew}
            className="mt-6 min-h-[48px] px-8 rounded-xl brand-button-gradient text-white font-semibold text-sm shadow-[0_8px_20px_rgba(217,4,82,0.25)]"
          >
            লোন আবেদন করুন
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {userLoans.map((loan) => {
            const meta = LOAN_STATUS_META[loan.status];
            const progressPct = Math.round((loan.paidInstallmentsCount / loan.tenureMonths) * 100);
            const nextDue = loan.installments.find((i) => i.status !== 'paid');
            const isExpanded = expandedLoanId === loan.id;

            return (
              <article
                key={loan.id}
                className="rounded-[20px] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 overflow-hidden"
              >
                <div className="p-4 sm:p-5 space-y-4">
                  {/* Top row */}
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono-num text-sm font-bold text-slate-900">
                          {loan.trackingId}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${meta.bgClass} ${meta.textClass}`}
                        >
                          {meta.labelBn} ({meta.labelEn})
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        কারণ: {loan.purpose} · আবেদন তারিখ:{' '}
                        <span className="font-mono-num">{loan.createdAt.slice(0, 10)}</span>
                      </p>
                    </div>

                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">লোনের পরিমাণ</div>
                      <div className="font-mono-num text-xl font-bold text-[#1A1D26]">
                        {formatBdt(loan.amount)}
                      </div>
                    </div>
                  </div>

                  {/* Key Metrics Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    <div className="p-3 rounded-xl bg-slate-50">
                      <div className="text-[11px] text-slate-500">মাসিক কিস্তি</div>
                      <div className="font-mono-num text-sm font-bold text-[#C8102E] mt-0.5">
                        {formatBdt(loan.monthlyInstallment)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50">
                      <div className="text-[11px] text-slate-500">বকেয়া ব্যালেন্স</div>
                      <div className="font-mono-num text-sm font-bold text-slate-900 mt-0.5">
                        {formatBdt(loan.remainingBalance)}
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50">
                      <div className="text-[11px] text-slate-500">পরিশোধিত কিস্তি</div>
                      <div className="font-mono-num text-sm font-bold text-slate-900 mt-0.5">
                        {loan.paidInstallmentsCount} / {loan.tenureMonths} টি
                      </div>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-50">
                      <div className="text-[11px] text-slate-500">পরবর্তী তারিখ</div>
                      <div className="font-mono-num text-sm font-bold text-slate-900 mt-0.5">
                        {nextDue ? nextDue.dueDate : 'সম্পন্ন'}
                      </div>
                    </div>
                  </div>

                  {/* Repayment Progress Bar */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 mb-1.5">
                      <span>পরিশোধ অগ্রগতি</span>
                      <span className="font-mono-num font-semibold text-slate-700">
                        {progressPct}%
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full brand-button-gradient transition-all duration-300"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Application Fee Verification Strip */}
                  <div className="p-3.5 rounded-2xl bg-slate-50/80 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Receipt
                        className={`w-5 h-5 shrink-0 mt-0.5 ${
                          loan.feeVerified ? 'text-emerald-600' : 'text-amber-500'
                        }`}
                      />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800">
                          আবেদন ফি: <span className="font-mono-num">{formatBdt(loan.applicationFee)}</span> (
                          {loan.feePaymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ'})
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          TrxID: <span className="font-mono-num font-semibold">{loan.feeTrxId}</span> · প্রেরক:{' '}
                          <span className="font-mono-num">{loan.feeSenderPhone}</span>
                        </div>
                      </div>
                    </div>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-md self-start sm:self-center shrink-0 ${
                        loan.feeVerified
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {loan.feeVerified ? 'ফি যাচাইকৃত' : 'ফি যাচাই অপেক্ষমাণ'}
                    </span>
                  </div>

                  {loan.reviewerNote && (
                    <div className="text-xs text-slate-600 bg-blue-50/50 border border-blue-100 rounded-xl px-3.5 py-2.5">
                      <strong className="text-slate-800">রিভিউ মন্তব্য:</strong> {loan.reviewerNote}
                    </div>
                  )}

                  {/* Actions Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setExpandedLoanId(isExpanded ? null : loan.id)}
                      className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                    >
                      <Calendar className="w-4 h-4 text-slate-500" />
                      <span>কিস্তির সময়সূচি ({loan.tenureMonths})</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {loan.status === 'disbursed' && nextDue && (
                      <button
                        type="button"
                        onClick={() => {
                          setPayError('');
                          setPayingLoan(loan);
                        }}
                        className="min-h-[42px] px-5 py-2 rounded-xl brand-button-gradient text-white text-xs sm:text-sm font-semibold shadow-sm inline-flex items-center gap-1.5"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>কিস্তি পরিশোধ করুন ({formatBdt(nextDue.amount)})</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Expandable Installment Schedule */}
                {isExpanded && (
                  <div className="border-t border-slate-100 bg-slate-50/50 p-4 sm:p-5">
                    <div className="text-xs font-bold text-slate-700 mb-3">মাসিক কিস্তির তালিকা</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {loan.installments.map((inst) => (
                        <div
                          key={inst.number}
                          className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                            inst.status === 'paid'
                              ? 'bg-emerald-50/50 border-emerald-200/70'
                              : 'bg-white border-slate-200/80'
                          }`}
                        >
                          <div>
                            <div className="font-bold text-slate-800">কিস্তি #{inst.number}</div>
                            <div className="font-mono-num text-[11px] text-slate-500">
                              {inst.status === 'paid'
                                ? `পরিশোধ: ${inst.paidAt}`
                                : `শেষ তারিখ: ${inst.dueDate}`}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-mono-num font-bold text-slate-900">
                              {formatBdt(inst.amount)}
                            </div>
                            <div
                              className={`text-[10px] font-semibold ${
                                inst.status === 'paid' ? 'text-emerald-700' : 'text-slate-500'
                              }`}
                            >
                              {inst.status === 'paid'
                                ? `পরিশোধিত (${inst.paymentMethod})`
                                : 'বাকি'}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Pay Installment Modal */}
      {payingLoan && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-emi-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[24px] p-6 shadow-2xl border border-slate-100">
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 id="pay-emi-title" className="text-lg font-bold text-slate-900">
                  কিস্তি পরিশোধ করুন
                </h3>
                <p className="text-xs text-slate-500 font-mono-num">
                  {payingLoan.trackingId} · কিস্তি #{payingLoan.paidInstallmentsCount + 1}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPayingLoan(null)}
                aria-label="বন্ধ করুন"
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-100 flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-slate-700">পরিশোধযোগ্য কিস্তি</span>
              <span className="font-mono-num text-xl font-bold text-[#C8102E]">
                {formatBdt(payingLoan.monthlyInstallment)}
              </span>
            </div>

            {payError && (
              <div
                role="alert"
                className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
              >
                {payError}
              </div>
            )}

            <div className="space-y-2.5 mb-5">
              <div className="text-xs font-bold text-slate-700">পেমেন্ট মাধ্যম নির্বাচন করুন</div>
              {[
                { id: 'bkash' as const, label: 'বিকাশ (bKash)', sub: 'তাৎক্ষণিক পেমেন্ট' },
                { id: 'nagad' as const, label: 'নগদ (Nagad)', sub: 'তাৎক্ষণিক পেমেন্ট' },
                {
                  id: 'wallet' as const,
                  label: 'ওয়ালেট ব্যালেন্স',
                  sub: `বর্তমান ব্যালেন্স: ${formatBdt(currentUser.balance, true)}`,
                },
              ].map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setPayMethod(m.id);
                    setPayError('');
                  }}
                  className={`w-full p-3.5 rounded-xl border-[1.5px] text-left flex items-center justify-between transition-all ${
                    payMethod === m.id
                      ? 'border-[#D90452] bg-rose-50/40'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{m.label}</div>
                    <div className="text-xs text-slate-500">{m.sub}</div>
                  </div>
                  <div
                    className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                      payMethod === m.id ? 'border-[#D90452]' : 'border-slate-300'
                    }`}
                  >
                    {payMethod === m.id && (
                      <div className="w-2.5 h-2.5 rounded-full bg-[#D90452]" />
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setPayingLoan(null)}
                disabled={paying}
                className="flex-1 min-h-[46px] rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPayment()}
                disabled={paying}
                className="flex-1 min-h-[46px] rounded-xl brand-button-gradient text-white font-semibold text-sm disabled:opacity-60 inline-flex items-center justify-center gap-1.5"
              >
                {paying ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>প্রসেসিং...</span>
                  </>
                ) : (
                  <span>পরিশোধ নিশ্চিত করুন</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
