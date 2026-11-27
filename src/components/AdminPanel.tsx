import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  FileCheck2,
  Landmark,
  Loader2,
  Receipt,
  Settings2,
  ShieldCheck,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import { formatBdt, LOAN_STATUS_META, TX_STATUS_META } from '../utils/finance';

interface AdminPanelProps {
  onExitAdmin: () => void;
}

type AdminTab = 'loans' | 'cashouts' | 'users' | 'settings';

export function AdminPanel({ onExitAdmin }: AdminPanelProps) {
  const {
    isAdmin,
    allLoans,
    allTransactions,
    allUsers,
    settings,
    adminUpdateLoanVerification,
    adminUpdateLoanStatus,
    adminUpdateCashOutStatus,
    adminVerifyUserKyc,
    adminUpdateSettings,
  } = useAppStore();

  const [tab, setTab] = useState<AdminTab>('loans');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  // Settings form state
  const [annualRate, setAnnualRate] = useState(String(settings.annualInterestRate));
  const [minLoan, setMinLoan] = useState(String(settings.minLoanAmount));
  const [maxLoan, setMaxLoan] = useState(String(settings.maxLoanAmount));
  const [minFee, setMinFee] = useState(String(settings.minApplicationFee));
  const [maxFee, setMaxFee] = useState(String(settings.maxApplicationFee));
  const [bkashFeeNumber, setBkashFeeNumber] = useState(settings.bkashFeeNumber);
  const [nagadFeeNumber, setNagadFeeNumber] = useState(settings.nagadFeeNumber);
  const [settingsSaved, setSettingsSaved] = useState('');
  const [settingsError, setSettingsError] = useState('');

  useEffect(() => {
    setAnnualRate(String(settings.annualInterestRate));
    setMinLoan(String(settings.minLoanAmount));
    setMaxLoan(String(settings.maxLoanAmount));
    setMinFee(String(settings.minApplicationFee));
    setMaxFee(String(settings.maxApplicationFee));
    setBkashFeeNumber(settings.bkashFeeNumber);
    setNagadFeeNumber(settings.nagadFeeNumber);
  }, [settings]);

  if (!isAdmin) {
    return (
      <div className="rounded-[24px] bg-white p-8 text-center border border-slate-100">
        <p className="text-sm font-semibold text-slate-700">
          এই পেজটি শুধুমাত্র অনুমোদিত অ্যাডমিনদের জন্য সংরক্ষিত।
        </p>
        <button
          type="button"
          onClick={onExitAdmin}
          className="mt-4 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
        >
          ড্যাশবোর্ডে ফিরুন
        </button>
      </div>
    );
  }

  const cashOutTxs = allTransactions.filter((t) => t.type === 'cashout');
  const pendingLoansCount = allLoans.filter((l) => l.status === 'pending').length;
  const pendingCashOutsCount = cashOutTxs.filter((t) => t.status === 'pending').length;
  const totalDisbursed = allLoans
    .filter((l) => l.status === 'disbursed' || l.status === 'paid')
    .reduce((acc, l) => acc + l.amount, 0);

  const runAction = async (id: string, fn: () => Promise<void>) => {
    setBusyId(id);
    try {
      await fn();
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSettings = async () => {
    setSettingsError('');
    setSettingsSaved('');

    const parsedRate = Number(annualRate);
    const parsedMinLoan = Number(minLoan);
    const parsedMaxLoan = Number(maxLoan);
    const parsedMinFee = Number(minFee);
    const parsedMaxFee = Number(maxFee);

    if (
      !Number.isFinite(parsedRate) ||
      parsedRate < 0 ||
      parsedRate > 50 ||
      !Number.isFinite(parsedMinLoan) ||
      parsedMinLoan < 1000 ||
      !Number.isFinite(parsedMaxLoan) ||
      parsedMaxLoan < parsedMinLoan ||
      !Number.isFinite(parsedMinFee) ||
      parsedMinFee < 0 ||
      !Number.isFinite(parsedMaxFee) ||
      parsedMaxFee < parsedMinFee
    ) {
      setSettingsError('সঠিক সংখ্যা দিন (সর্বনিম্ন লোন/ফি সর্বোচ্চের চেয়ে বেশি হতে পারবে না)।');
      return;
    }

    await runAction('settings', async () => {
      await adminUpdateSettings({
        annualInterestRate: parsedRate,
        minLoanAmount: parsedMinLoan,
        maxLoanAmount: parsedMaxLoan,
        minApplicationFee: parsedMinFee,
        maxApplicationFee: parsedMaxFee,
        allowedTenures: settings.allowedTenures,
        bkashFeeNumber: bkashFeeNumber.trim(),
        nagadFeeNumber: nagadFeeNumber.trim(),
      });
    });

    setSettingsSaved('লোন ও আবেদন ফি সেটিংস Firebase-এ সফলভাবে সংরক্ষিত হয়েছে।');
    setTimeout(() => setSettingsSaved(''), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Admin Top Header */}
      <section className="rounded-[22px] bg-slate-900 text-white p-5 sm:p-6 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg sm:text-xl font-bold">অ্যাডমিন অনুমোদন প্যানেল</h1>
                <span className="text-[11px] px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-300 font-semibold">
                  Live Firebase
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                আবেদন ফি ও ডকুমেন্ট যাচাই, লোন বিতরণ, ক্যাশ আউট ও গ্রাহক KYC পরিচালনা করুন
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitAdmin}
            className="min-h-[40px] px-3.5 rounded-xl bg-white text-slate-900 hover:bg-slate-100 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>গ্রাহক ড্যাশবোর্ডে ফিরুন</span>
          </button>
        </div>

        {/* KPI Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-slate-400">অপেক্ষমাণ লোন আবেদন</div>
            <div className="font-mono-num text-2xl font-bold text-amber-400 mt-1">
              {pendingLoansCount}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-slate-400">অপেক্ষমাণ ক্যাশ আউট</div>
            <div className="font-mono-num text-2xl font-bold text-rose-400 mt-1">
              {pendingCashOutsCount}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-slate-400">মোট বিতরণকৃত লোন</div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-emerald-400 mt-1">
              {formatBdt(totalDisbursed)}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
            <div className="text-[11px] text-slate-400">নিবন্ধিত গ্রাহক</div>
            <div className="font-mono-num text-2xl font-bold text-white mt-1">
              {allUsers.length}
            </div>
          </div>
        </div>
      </section>

      {/* Admin Sub-Navigation */}
      <div className="rounded-2xl bg-white p-1.5 shadow-xs border border-slate-100 flex overflow-x-auto gap-1">
        {(
          [
            { id: 'loans', label: `লোন ও ফি যাচাই (${allLoans.length})`, icon: Landmark },
            { id: 'cashouts', label: `ক্যাশ আউট (${cashOutTxs.length})`, icon: Wallet },
            { id: 'users', label: `গ্রাহক ও KYC (${allUsers.length})`, icon: Users },
            { id: 'settings', label: 'লোন ও ফি সেটিংস', icon: Settings2 },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`min-h-[42px] px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOAN APPLICATIONS & FEE VERIFICATION */}
      {tab === 'loans' && (
        <div className="space-y-4">
          {allLoans.length === 0 ? (
            <div className="rounded-[20px] bg-white p-10 text-center border border-slate-100 text-sm text-slate-500">
              এখনও কোনো লোন আবেদন জমা পড়েনি।
            </div>
          ) : (
            allLoans.map((loan) => {
              const meta = LOAN_STATUS_META[loan.status];
              const noteVal = noteDrafts[loan.id] ?? loan.reviewerNote ?? '';
              const isBusy = busyId === loan.id;

              return (
                <article
                  key={loan.id}
                  data-testid={`admin-loan-${loan.trackingId}`}
                  className="rounded-[20px] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono-num text-sm font-bold text-slate-900">
                          {loan.trackingId}
                        </span>
                        <span
                          className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${meta.bgClass} ${meta.textClass}`}
                        >
                          {meta.labelBn}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-slate-800 mt-1">
                        {loan.applicantName}{' '}
                        <span className="font-mono-num text-xs font-normal text-slate-500">
                          ({loan.applicantMemberId} · {loan.applicantPhone})
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        কারণ: {loan.purpose} · মেয়াদ: {loan.tenureMonths} মাস · কিস্তি:{' '}
                        <span className="font-mono-num font-semibold text-slate-800">
                          {formatBdt(loan.monthlyInstallment)}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[11px] text-slate-500">আবেদনকৃত লোন</div>
                      <div className="font-mono-num text-xl font-bold text-[#C8102E]">
                        {formatBdt(loan.amount)}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-semibold">
                        বিতরণযোগ্য: {formatBdt(loan.netDisbursement)}
                      </div>
                    </div>
                  </div>

                  {/* Fee & Documents Verification Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Receipt className="w-4 h-4 text-[#D90452] shrink-0" />
                          <span>
                            আবেদন ফি:{' '}
                            <span className="font-mono-num">
                              {formatBdt(loan.applicationFee)}
                            </span>{' '}
                            ({loan.feePaymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ'})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1">
                          TrxID:{' '}
                          <span className="font-mono-num font-bold text-slate-900">
                            {loan.feeTrxId}
                          </span>{' '}
                          · প্রেরক: <span className="font-mono-num">{loan.feeSenderPhone}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void runAction(loan.id, () =>
                            adminUpdateLoanVerification(loan.id, 'feeVerified', !loan.feeVerified)
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${
                          loan.feeVerified
                            ? 'bg-emerald-600 text-white'
                            : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                        }`}
                      >
                        {loan.feeVerified ? 'ফি যাচাইকৃত ✓' : 'ফি যাচাই করুন'}
                      </button>
                    </div>

                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <FileCheck2 className="w-4 h-4 text-blue-600 shrink-0" />
                          <span>ডকুমেন্ট ও নমিনি</span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1 truncate">
                          NID: {loan.nidFrontName} / {loan.nidBackName}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          নমিনি: {loan.nomineeName} ({loan.nomineeRelation}) ·{' '}
                          <span className="font-mono-num">{loan.nomineePhone}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void runAction(loan.id, () =>
                            adminUpdateLoanVerification(
                              loan.id,
                              'documentsVerified',
                              !loan.documentsVerified
                            )
                          )
                        }
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold shrink-0 transition-colors ${
                          loan.documentsVerified
                            ? 'bg-emerald-600 text-white'
                            : 'bg-blue-100 text-blue-900 hover:bg-blue-200'
                        }`}
                      >
                        {loan.documentsVerified ? 'ডকুমেন্ট যাচাইকৃত ✓' : 'ডকুমেন্ট যাচাই করুন'}
                      </button>
                    </div>
                  </div>

                  {/* Reviewer Note + Status Action Buttons */}
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center pt-2 border-t border-slate-100">
                    <input
                      type="text"
                      value={noteVal}
                      onChange={(e) =>
                        setNoteDrafts((prev) => ({ ...prev, [loan.id]: e.target.value }))
                      }
                      placeholder="রিভিউ মন্তব্য লিখুন (ঐচ্ছিক)..."
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:border-[#E11D48] focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      {loan.status === 'pending' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(loan.id, () =>
                              adminUpdateLoanStatus(
                                loan.id,
                                'approved',
                                noteVal || 'আবেদন ফি ও ডকুমেন্ট যাচাই সফল — লোন অনুমোদিত।'
                              )
                            )
                          }
                          className="min-h-[38px] px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>অনুমোদন করুন</span>
                        </button>
                      )}

                      {(loan.status === 'pending' || loan.status === 'approved') && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void runAction(loan.id, () =>
                              adminUpdateLoanStatus(
                                loan.id,
                                'disbursed',
                                noteVal || 'লোন অনুমোদিত ও ওয়ালেটে বিতরণ সম্পন্ন হয়েছে।'
                              )
                            )
                          }
                          className="min-h-[38px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Wallet className="w-3.5 h-3.5" />
                          )}
                          <span>বিতরণ করুন (ওয়ালেটে জমা)</span>
                        </button>
                      )}

                      {loan.status !== 'rejected' &&
                        loan.status !== 'paid' &&
                        loan.status !== 'disbursed' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void runAction(loan.id, () =>
                                adminUpdateLoanStatus(
                                  loan.id,
                                  'rejected',
                                  noteVal || 'তথ্য বা আবেদন ফি অসম্পূর্ণ থাকায় প্রত্যাখ্যাত।'
                                )
                              )
                            }
                            className="min-h-[38px] px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            <span>প্রত্যাখ্যান</span>
                          </button>
                        )}
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: CASH-OUT APPROVAL QUEUE */}
      {tab === 'cashouts' && (
        <section className="rounded-[20px] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 overflow-hidden">
          {cashOutTxs.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              এখনও কোনো ক্যাশ আউট অনুরোধ নেই।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {cashOutTxs.map((tx) => {
                const st = TX_STATUS_META[tx.status];
                const isBusy = busyId === tx.id;
                return (
                  <div
                    key={tx.id}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{tx.titleBn}</span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${st.bgClass} ${st.textClass}`}
                        >
                          {st.labelBn}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        গ্রাহক: <strong>{tx.userName}</strong> ({tx.userPhone}) · {tx.subtitleBn}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                        {tx.referenceId} · {tx.createdAt.slice(0, 10)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3">
                      <span className="font-mono-num text-base font-bold text-slate-900">
                        {formatBdt(tx.amount, true)}
                      </span>

                      {tx.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void runAction(tx.id, () =>
                                adminUpdateCashOutStatus(tx.id, 'success')
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60"
                          >
                            সফল করুন
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void runAction(tx.id, () =>
                                adminUpdateCashOutStatus(tx.id, 'cancelled')
                              )
                            }
                            className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold disabled:opacity-60"
                          >
                            বাতিল (রিফান্ড)
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: REGISTERED USERS & KYC */}
      {tab === 'users' && (
        <section className="rounded-[20px] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 overflow-hidden">
          {allUsers.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              এখনও কোনো গ্রাহক রেজিস্ট্রেশন করেননি।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {allUsers.map((u) => {
                const isBusy = busyId === u.uid;
                const verified = u.kycStatus === 'verified';
                return (
                  <div
                    key={u.uid}
                    className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900">{u.fullName}</span>
                        <span className="font-mono-num text-xs text-slate-500">
                          {u.memberId}
                        </span>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                            verified
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-amber-50 text-amber-800'
                          }`}
                        >
                          {verified ? 'KYC যাচাইকৃত' : 'KYC অপেক্ষমাণ'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 mt-1">
                        ফোন: <span className="font-mono-num">{u.phone}</span> · NID:{' '}
                        <span className="font-mono-num">{u.nidNumber}</span> · পেশা: {u.occupation}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        ঠিকানা: {u.address} · ব্যালেন্স:{' '}
                        <span className="font-mono-num font-bold text-[#C8102E]">
                          {formatBdt(u.balance, true)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() =>
                        void runAction(u.uid, () =>
                          adminVerifyUserKyc(u.uid, verified ? 'pending' : 'verified')
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors disabled:opacity-60 ${
                        verified
                          ? 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          : 'bg-emerald-600 text-white hover:bg-emerald-700'
                      }`}
                    >
                      <BadgeCheck className="w-4 h-4" />
                      <span>{verified ? 'যাচাই বাতিল করুন' : 'KYC যাচাইকৃত করুন'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: LOAN & APPLICATION FEE SETTINGS */}
      {tab === 'settings' && (
        <section className="rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-4 max-w-2xl">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              লোন সীমা, সুদ ও আবেদন ফি সেটিংস
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              এখানে পরিবর্তন করলে সকল গ্রাহকের লোন আবেদন ক্যালকুলেটরে রিয়েল-টাইম আপডেট হবে।
            </p>
          </div>

          {settingsError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {settingsError}
            </div>
          )}
          {settingsSaved && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
              {settingsSaved}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সর্বনিম্ন লোন পরিমাণ (৳)
              </label>
              <input
                type="number"
                value={minLoan}
                onChange={(e) => setMinLoan(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সর্বোচ্চ লোন পরিমাণ (৳)
              </label>
              <input
                type="number"
                value={maxLoan}
                onChange={(e) => setMaxLoan(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সর্বনিম্ন আবেদন ফি (৳)
              </label>
              <input
                type="number"
                value={minFee}
                onChange={(e) => setMinFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                সর্বোচ্চ আবেদন ফি (৳)
              </label>
              <input
                type="number"
                value={maxFee}
                onChange={(e) => setMaxFee(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বার্ষিক সার্ভিস চার্জ / সুদ (%)
              </label>
              <input
                type="number"
                step="0.5"
                value={annualRate}
                onChange={(e) => setAnnualRate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm font-bold"
              />
            </div>
            <div />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বিকাশ ফি রিসিভার নম্বর
              </label>
              <input
                type="text"
                value={bkashFeeNumber}
                onChange={(e) => setBkashFeeNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                নগদ ফি রিসিভার নম্বর
              </label>
              <input
                type="text"
                value={nagadFeeNumber}
                onChange={(e) => setNagadFeeNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono-num text-sm"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={busyId === 'settings'}
            onClick={() => void handleSaveSettings()}
            className="min-h-[44px] px-6 rounded-xl brand-button-gradient text-white font-semibold text-sm disabled:opacity-60 inline-flex items-center gap-2"
          >
            {busyId === 'settings' && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>সেটিংস সংরক্ষণ করুন</span>
          </button>
        </section>
      )}
    </div>
  );
}
