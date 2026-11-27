import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CreditCard,
  Receipt,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import type { TransactionStatus, TransactionType } from '../types/loan';
import { formatBdt, TX_STATUS_META } from '../utils/finance';

export function TransactionsView() {
  const { userTransactions } = useAppStore();
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | TransactionStatus>('all');

  const totals = useMemo(() => {
    const approvedCashOut = userTransactions
      .filter((t) => t.type === 'cashout' && t.status === 'success')
      .reduce((acc, t) => acc + t.amount, 0);
    const approvedInstallments = userTransactions
      .filter((t) => t.type === 'installment' && t.status === 'success')
      .reduce((acc, t) => acc + t.amount, 0);
    return { approvedCashOut, approvedInstallments };
  }, [userTransactions]);

  const countsByType = useMemo(() => {
    const map: Record<'all' | TransactionType, number> = {
      all: userTransactions.length,
      disbursement: 0,
      installment: 0,
      cashout: 0,
      fee: 0,
    };
    for (const tx of userTransactions) {
      map[tx.type] += 1;
    }
    return map;
  }, [userTransactions]);

  const filtered = useMemo(
    () =>
      userTransactions.filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
        return true;
      }),
    [userTransactions, typeFilter, statusFilter]
  );

  const typeTabs: { id: 'all' | TransactionType; label: string }[] = [
    { id: 'all', label: 'সব' },
    { id: 'cashout', label: 'ক্যাশ আউট' },
    { id: 'installment', label: 'কিস্তি জমা' },
    { id: 'disbursement', label: 'লোন বিতরণ' },
    { id: 'fee', label: 'আবেদন ফি' },
  ];

  const renderTxIcon = (type: TransactionType) => {
    switch (type) {
      case 'disbursement':
        return (
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        );
      case 'cashout':
        return (
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-[#D90452] flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        );
      case 'installment':
        return (
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
        );
    }
  };

  return (
    <div className="space-y-4">
      {/* Header Card (matches Screenshot 7) */}
      <div className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 flex items-center gap-3.5">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#D90452] flex items-center justify-center shrink-0">
          <ArrowLeftRight className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-900">লেনদেন</h2>
          <p className="text-xs text-slate-500">আপনার ক্যাশ আউট, কিস্তি ও লোন বিতরণের হিসাব</p>
        </div>
      </div>

      {/* 2 Summary Cards side-by-side (matches Screenshot 7) */}
      <div className="grid grid-cols-2 gap-3.5">
        <div className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100">
          <div className="text-xs sm:text-sm text-slate-500 font-medium">মোট ক্যাশ আউট</div>
          <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#1A1D26] mt-1.5">
            {formatBdt(totals.approvedCashOut, true)}
          </div>
        </div>
        <div className="rounded-[20px] bg-rose-50/40 p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.04)] border border-rose-100">
          <div className="text-xs sm:text-sm text-slate-600 font-medium">মোট কিস্তি পরিশোধ</div>
          <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#C8102E] mt-1.5">
            {formatBdt(totals.approvedInstallments, true)}
          </div>
        </div>
      </div>
      <p className="text-xs text-slate-500 px-1">
        মোট হিসাবে শুধু অনুমোদিত ও সফল লেনদেন অন্তর্ভুক্ত।
      </p>

      {/* Filterable Ledger Card */}
      <section className="rounded-[20px] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 overflow-hidden">
        {/* Category Tabs */}
        <div className="flex items-center overflow-x-auto border-b border-slate-100 px-2">
          {typeTabs.map((tab) => {
            const active = typeFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTypeFilter(tab.id)}
                className={`relative min-h-[50px] px-3.5 flex items-center gap-1.5 text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 transition-colors ${
                  active ? 'text-[#D90452]' : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`font-mono-num text-[11px] px-1.5 py-0.5 rounded-full ${
                    active ? 'bg-rose-50 text-[#D90452]' : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {countsByType[tab.id]}
                </span>
                {active && (
                  <span className="absolute bottom-0 left-2 right-2 h-[3px] rounded-t-full bg-[#D90452]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Status Segmented Filter */}
        <div className="px-4 py-3 bg-slate-50/60 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs text-slate-500 font-medium">অবস্থা অনুযায়ী ফিল্টার:</span>
          <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200/80">
            {(
              [
                { id: 'all', label: 'সব' },
                { id: 'success', label: 'সফল' },
                { id: 'pending', label: 'অপেক্ষমাণ' },
                { id: 'cancelled', label: 'বাতিল' },
              ] as const
            ).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setStatusFilter(st.id)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  statusFilter === st.id
                    ? 'bg-[#D90452] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {st.label}
              </button>
            ))}
          </div>
        </div>

        {/* Transaction List */}
        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <ArrowLeftRight className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-slate-700">কোনো লেনদেন পাওয়া যায়নি</p>
            <p className="text-xs text-slate-500 mt-1">
              অন্য ক্যাটাগরি বা স্ট্যাটাস সিলেক্ট করে দেখতে পারেন।
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((tx) => {
              const st = TX_STATUS_META[tx.status];
              const isCredit = tx.type === 'disbursement';
              return (
                <div
                  key={tx.id}
                  className="p-4 sm:px-5 flex items-center justify-between gap-3 hover:bg-slate-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {renderTxIcon(tx.type)}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">{tx.titleBn}</div>
                      <div className="text-xs text-slate-500 mt-0.5 truncate">{tx.subtitleBn}</div>
                      <div className="text-[11px] text-slate-400 font-mono-num mt-0.5">
                        {tx.referenceId} · {tx.createdAt.slice(0, 10)}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className={`font-mono-num text-sm sm:text-base font-bold ${
                        isCredit ? 'text-emerald-700' : 'text-slate-900'
                      }`}
                    >
                      {isCredit ? '+' : ''}
                      {formatBdt(tx.amount, tx.type === 'cashout')}
                    </div>
                    <span
                      className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-md ${st.bgClass} ${st.textClass}`}
                    >
                      {st.labelBn}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
