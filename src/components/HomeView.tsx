import { useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  Info,
  LayoutGrid,
  Star,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import type { NavTab, ServiceId } from '../types/loan';
import { formatBdt, LOAN_STATUS_META, maskPhone, TX_STATUS_META } from '../utils/finance';
import { CashOutTileIcon, LoanApplyTileIcon, MyLoansTileIcon } from './ServiceIcons';

interface HomeViewProps {
  onNavigate: (tab: NavTab) => void;
}

export function HomeView({ onNavigate }: HomeViewProps) {
  const { currentUser, settings, userLoans, userTransactions, toggleFavorite } = useAppStore();
  const [serviceTab, setServiceTab] = useState<'services' | 'favorites'>('services');

  if (!currentUser) return null;

  const services: {
    id: ServiceId;
    title: string;
    subtitle: string;
    targetTab: NavTab;
    Icon: typeof LoanApplyTileIcon;
  }[] = [
    {
      id: 'apply',
      title: 'লোন আবেদন',
      subtitle: `${formatBdt(settings.minLoanAmount)}–${formatBdt(settings.maxLoanAmount)}`,
      targetTab: 'apply',
      Icon: LoanApplyTileIcon,
    },
    {
      id: 'cashout',
      title: 'ক্যাশ আউট',
      subtitle: 'বিকাশ / নগদ / ব্যাংক',
      targetTab: 'cashout',
      Icon: CashOutTileIcon,
    },
    {
      id: 'loans',
      title: 'আমার লোন',
      subtitle: 'কিস্তি ও পরিশোধ',
      targetTab: 'loans',
      Icon: MyLoansTileIcon,
    },
  ];

  const displayedServices =
    serviceTab === 'services'
      ? services
      : services.filter((s) => currentUser.favorites.includes(s.id));

  const latestTx = userTransactions[0];
  const activeDisbursedLoan = userLoans.find((l) => l.status === 'disbursed');
  const nextInstallment = activeDisbursedLoan?.installments.find((i) => i.status !== 'paid');

  return (
    <div className="space-y-4">
      {/* Info Strip Card (collateral-free tagline) */}
      <div className="rounded-[18px] bg-white px-4 py-3.5 shadow-[0_3px_14px_rgba(15,23,42,0.04)] border border-slate-100 flex items-center gap-3">
        <div className="w-9 h-9 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
          <Info className="w-5 h-5" />
        </div>
        <p className="text-[13.5px] sm:text-sm text-slate-700 font-medium leading-snug">
          জামানতবিহীন সহজ ঋণের আবেদন ({formatBdt(settings.minLoanAmount)}–{formatBdt(settings.maxLoanAmount)}), কিস্তি ও লেনদেন—সব সেবা এক জায়গায়।
        </p>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Services & Favorites Card */}
        <section
          aria-label="সেবাসমূহ"
          className="xl:col-span-7 rounded-[20px] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 overflow-hidden"
        >
          {/* Tabs: সেবাসমূহ & পছন্দের */}
          <div role="tablist" aria-label="সেবা ট্যাব" className="grid grid-cols-2 border-b border-slate-100">
            <button
              type="button"
              role="tab"
              aria-selected={serviceTab === 'services'}
              onClick={() => setServiceTab('services')}
              className={`min-h-[52px] flex items-center justify-center gap-2 text-sm sm:text-[15px] font-bold relative transition-colors ${
                serviceTab === 'services' ? 'text-[#D90452]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span>সেবাসমূহ</span>
              {serviceTab === 'services' && (
                <span className="absolute bottom-0 left-4 right-4 h-[3px] rounded-t-full bg-[#D90452]" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={serviceTab === 'favorites'}
              onClick={() => setServiceTab('favorites')}
              className={`min-h-[52px] flex items-center justify-center gap-2 text-sm sm:text-[15px] font-bold relative transition-colors ${
                serviceTab === 'favorites' ? 'text-[#D90452]' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Star className="w-4 h-4" />
              <span>পছন্দের ({currentUser.favorites.length})</span>
              {serviceTab === 'favorites' && (
                <span className="absolute bottom-0 left-4 right-4 h-[3px] rounded-t-full bg-[#D90452]" />
              )}
            </button>
          </div>

          <div className="p-4 sm:p-5">
            {displayedServices.length === 0 ? (
              <div className="py-8 text-center">
                <p className="text-sm font-medium text-slate-600">
                  এখনো কোনো সেবা পছন্দের তালিকায় যোগ করা হয়নি।
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  সেবাসমূহ ট্যাবে গিয়ে তারকা (★) আইকনে ট্যাপ করে প্রিয় সেবা সংরক্ষণ করুন।
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:gap-4">
                {displayedServices.map((svc) => {
                  const isFav = currentUser.favorites.includes(svc.id);
                  const TileIcon = svc.Icon;
                  return (
                    <div
                      key={svc.id}
                      className="relative group rounded-2xl border border-slate-100 hover:border-rose-200 bg-slate-50/40 hover:bg-rose-50/30 transition-all"
                    >
                      <button
                        type="button"
                        onClick={() => void toggleFavorite(svc.id)}
                        aria-label={
                          isFav
                            ? `${svc.title} পছন্দের তালিকা থেকে সরান`
                            : `${svc.title} পছন্দের তালিকায় যোগ করুন`
                        }
                        aria-pressed={isFav}
                        className="absolute top-1.5 right-1.5 z-10 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-amber-500 hover:bg-white/90 transition-colors"
                      >
                        <Star
                          className={`w-4 h-4 ${isFav ? 'fill-amber-400 text-amber-500' : ''}`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => onNavigate(svc.targetTab)}
                        className="w-full pt-5 pb-4 px-2 flex flex-col items-center text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D90452] rounded-2xl"
                      >
                        <div className="transform group-hover:-translate-y-0.5 transition-transform">
                          <TileIcon className="w-14 h-14 sm:w-16 sm:h-16" />
                        </div>
                        <span className="mt-2.5 text-sm sm:text-[15px] font-bold text-[#1A1D26] leading-tight">
                          {svc.title}
                        </span>
                        <span className="hidden sm:block mt-0.5 text-[11px] text-slate-500 leading-tight">
                          {svc.subtitle}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Loan Banner inside card */}
            <div className="mt-5 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-xs text-slate-500">জামানত ছাড়াই সহজ লোন</div>
                <div className="text-sm font-bold text-slate-800 mt-0.5">
                  আবেদন ফি {formatBdt(settings.minApplicationFee)}–{formatBdt(settings.maxApplicationFee)} · মোট {userLoans.length}টি আবেদন
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('apply')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#C8102E] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <span>নতুন লোন আবেদন</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Column: Recent Activity & Active Loan */}
        <div className="xl:col-span-5 space-y-4">
          <section
            aria-label="সাম্প্রতিক লেনদেন"
            className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100"
          >
            <div className="flex items-center justify-between gap-2 mb-3.5">
              <h2 className="text-sm font-bold text-slate-800">সাম্প্রতিক লেনদেন</h2>
              <button
                type="button"
                onClick={() => onNavigate('transactions')}
                className="text-xs font-semibold text-[#C8102E] hover:underline inline-flex items-center gap-0.5"
              >
                <span>সব দেখুন</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {latestTx ? (
              <div className="rounded-2xl border border-slate-100 bg-slate-50/50 p-3.5 flex items-center gap-3.5">
                <CashOutTileIcon className="w-12 h-12 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 truncate">
                      {latestTx.titleBn}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-md shrink-0 ${
                        TX_STATUS_META[latestTx.status].bgClass
                      } ${TX_STATUS_META[latestTx.status].textClass}`}
                    >
                      {TX_STATUS_META[latestTx.status].labelBn}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 flex-wrap">
                    <span>{currentUser.fullName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">
                      {maskPhone(latestTx.receiverAccount || currentUser.phone)}
                    </span>
                  </div>
                  <div className="font-mono-num text-base font-bold text-[#1A1D26] mt-1">
                    {formatBdt(latestTx.amount, true)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-200 p-4 text-center text-xs text-slate-500">
                এখনো কোনো লেনদেন হয়নি। লোন আবেদন বা ক্যাশ আউট করলে এখানে দেখতে পাবেন।
              </div>
            )}
          </section>

          <section
            aria-label="পরবর্তী কিস্তি"
            className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-slate-800">চলমান লোন ও কিস্তি</h2>
              <button
                type="button"
                onClick={() => onNavigate('loans')}
                className="text-xs font-semibold text-[#C8102E] hover:underline inline-flex items-center gap-0.5"
              >
                <span>বিস্তারিত</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeDisbursedLoan && nextInstallment ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-mono-num text-xs font-bold text-slate-500">
                      {activeDisbursedLoan.trackingId}
                    </div>
                    <div className="text-sm font-bold text-slate-900 mt-0.5">
                      পরবর্তী কিস্তি #{nextInstallment.number} — {formatBdt(nextInstallment.amount)}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      শেষ তারিখ: <span className="font-mono-num font-medium">{nextInstallment.dueDate}</span>
                    </div>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-lg ${
                      LOAN_STATUS_META[activeDisbursedLoan.status].bgClass
                    } ${LOAN_STATUS_META[activeDisbursedLoan.status].textClass}`}
                  >
                    {LOAN_STATUS_META[activeDisbursedLoan.status].labelBn}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigate('loans')}
                  className="w-full min-h-[44px] rounded-xl brand-button-gradient text-white text-sm font-semibold shadow-sm hover:opacity-95 transition-opacity"
                >
                  কিস্তি পরিশোধ করুন
                </button>
              </div>
            ) : (
              <div className="text-center py-3">
                <p className="text-xs text-slate-500">
                  বর্তমানে কোনো বকেয়া কিস্তি নেই। জামানত ছাড়াই {formatBdt(settings.minLoanAmount)}–{formatBdt(settings.maxLoanAmount)} লোনের জন্য আবেদন করুন।
                </p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
