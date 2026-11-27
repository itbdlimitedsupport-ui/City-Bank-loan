import React, { useState } from 'react';
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import type { CashOutMethod } from '../types/loan';
import { formatBdt, TX_STATUS_META } from '../utils/finance';

interface CashOutViewProps {
  onBack: () => void;
  onViewTransactions: () => void;
}

export function CashOutView({ onBack, onViewTransactions }: CashOutViewProps) {
  const { currentUser, userTransactions, submitCashOut } = useAppStore();
  const [method, setMethod] = useState<CashOutMethod>('bkash');
  const [receiverAccount, setReceiverAccount] = useState(currentUser?.phone || '');
  const [bankName, setBankName] = useState('City Bank PLC');
  const [amountStr, setAmountStr] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!currentUser) return null;

  const recentCashOuts = userTransactions.filter((t) => t.type === 'cashout').slice(0, 4);

  const handleQuickPercent = (pct: number) => {
    const val = Math.floor((currentUser.balance * pct) / 100);
    setAmountStr(val > 0 ? String(val) : '');
    setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const numericAmount = Number(amountStr);
    setSubmitting(true);
    const res = await submitCashOut({
      amount: numericAmount,
      method,
      receiverAccount: receiverAccount.trim(),
      bankName: method === 'bank' ? bankName.trim() : undefined,
    });
    setSubmitting(false);

    if (!res.ok) {
      setError(res.error || 'ক্যাশ আউট ব্যর্থ হয়েছে।');
      return;
    }

    setSuccessMsg(
      `${formatBdt(numericAmount)} ক্যাশ আউট অনুরোধ সফলভাবে জমা হয়েছে! অ্যাডমিন অনুমোদনের পর টাকা পৌঁছে যাবে।`
    );
    setAmountStr('');
  };

  return (
    <div className="space-y-4">
      {/* Header Card */}
      <div className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="হোমে ফিরুন"
            className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 flex items-center justify-center shrink-0"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg font-bold text-slate-900">ক্যাশ আউট</h2>
            <p className="text-xs text-slate-500">
              অনুমোদিত লোন ব্যালেন্স বিকাশ, নগদ বা ব্যাংকে উত্তোলন করুন
            </p>
          </div>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[11px] text-slate-500">উত্তোলনযোগ্য</div>
          <div className="font-mono-num text-base sm:text-lg font-bold text-[#C8102E]">
            {formatBdt(currentUser.balance, true)}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Withdrawal Form */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-7 rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-5"
        >
          {error && (
            <div role="alert" className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">{successMsg}</p>
                <button
                  type="button"
                  onClick={onViewTransactions}
                  className="mt-1.5 text-xs font-bold text-emerald-700 underline"
                >
                  লেনদেন ইতিহাসে দেখুন
                </button>
              </div>
            </div>
          )}

          {/* Method Selection */}
          <div>
            <div className="text-sm font-bold text-slate-800 mb-2.5">উত্তোলনের মাধ্যম নির্বাচন করুন</div>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { id: 'bkash' as const, label: 'বিকাশ', sub: 'bKash', icon: Smartphone, color: 'text-[#E2136E] bg-pink-50' },
                { id: 'nagad' as const, label: 'নগদ', sub: 'Nagad', icon: Smartphone, color: 'text-[#F15A22] bg-orange-50' },
                { id: 'bank' as const, label: 'ব্যাংক', sub: 'Bank Transfer', icon: Building2, color: 'text-blue-700 bg-blue-50' },
              ].map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setMethod(m.id);
                      setError('');
                      if (m.id === 'bank' && receiverAccount === currentUser.phone) {
                        setReceiverAccount('');
                      } else if (m.id !== 'bank' && !receiverAccount) {
                        setReceiverAccount(currentUser.phone);
                      }
                    }}
                    className={`p-3.5 rounded-2xl border-[1.5px] text-left transition-all ${
                      active
                        ? 'border-[#D90452] bg-rose-50/40 shadow-xs'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-xl ${m.color} flex items-center justify-center mb-2`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="font-bold text-sm text-slate-900">{m.label}</div>
                    <div className="text-[11px] text-slate-500">{m.sub}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {method === 'bank' && (
            <div>
              <label htmlFor="cashout-bank" className="block text-sm font-semibold text-slate-800 mb-1.5">
                ব্যাংকের নাম
              </label>
              <input
                id="cashout-bank"
                type="text"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="যেমন: City Bank PLC / Dutch-Bangla Bank"
                className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                required
              />
            </div>
          )}

          <div>
            <label htmlFor="cashout-receiver" className="block text-sm font-semibold text-slate-800 mb-1.5">
              {method === 'bank' ? 'ব্যাংক অ্যাকাউন্ট নম্বর' : `${method === 'bkash' ? 'বিকাশ' : 'নগদ'} পার্সোনাল নম্বর`}
            </label>
            <input
              id="cashout-receiver"
              type="text"
              inputMode={method === 'bank' ? 'text' : 'numeric'}
              value={receiverAccount}
              onChange={(e) =>
                setReceiverAccount(
                  method === 'bank' ? e.target.value : e.target.value.replace(/\D/g, '').slice(0, 11)
                )
              }
              placeholder={method === 'bank' ? 'অ্যাকাউন্ট নম্বর লিখুন' : '01XXXXXXXXX'}
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none font-mono-num text-sm"
              required
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="cashout-amount" className="text-sm font-semibold text-slate-800">
                ক্যাশ আউটের পরিমাণ (৳)
              </label>
              <span className="text-xs text-slate-500">সর্বনিম্ন ৳৫০০</span>
            </div>
            <input
              id="cashout-amount"
              type="number"
              min={500}
              max={Math.floor(currentUser.balance)}
              value={amountStr}
              onChange={(e) => {
                setAmountStr(e.target.value);
                setError('');
              }}
              placeholder="পরিমাণ লিখুন (যেমন: 5000)"
              className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none font-mono-num text-base font-bold text-slate-900"
              required
            />

            <div className="flex items-center gap-2 mt-2.5 flex-wrap">
              {[
                { label: '২৫%', pct: 25 },
                { label: '৫০%', pct: 50 },
                { label: '১০০% (সব)', pct: 100 },
              ].map((q) => (
                <button
                  key={q.pct}
                  type="button"
                  onClick={() => handleQuickPercent(q.pct)}
                  disabled={currentUser.balance < 500}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-[#C8102E] text-xs font-semibold text-slate-700 disabled:opacity-40 transition-colors"
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={currentUser.balance < 500 || submitting}
            className="w-full min-h-[50px] rounded-xl brand-button-gradient text-white font-semibold text-base shadow-[0_8px_20px_rgba(217,4,82,0.24)] disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>প্রসেসিং হচ্ছে...</span>
              </>
            ) : (
              <>
                <Wallet className="w-5 h-5" />
                <span>ক্যাশ আউট অনুরোধ জমা দিন</span>
              </>
            )}
          </button>
        </form>

        {/* Recent Cash-Outs Sidebar */}
        <div className="xl:col-span-5 rounded-[20px] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <h3 className="text-sm font-bold text-slate-800 mb-3.5">সাম্প্রতিক ক্যাশ আউট</h3>
          {recentCashOuts.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              এখনো কোনো ক্যাশ আউট অনুরোধ করা হয়নি।
            </p>
          ) : (
            <div className="space-y-3">
              {recentCashOuts.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-100 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">{tx.titleBn}</div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">
                      {tx.subtitleBn} · <span className="font-mono-num">{tx.createdAt.slice(0, 10)}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-sm font-bold text-slate-900">
                      {formatBdt(tx.amount, true)}
                    </div>
                    <span
                      className={`inline-block mt-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                        TX_STATUS_META[tx.status].bgClass
                      } ${TX_STATUS_META[tx.status].textClass}`}
                    >
                      {TX_STATUS_META[tx.status].labelBn}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
