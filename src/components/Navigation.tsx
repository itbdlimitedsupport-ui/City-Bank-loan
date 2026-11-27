import {
  ArrowLeftRight,
  Download,
  Home,
  Landmark,
  Plus,
  ShieldCheck,
  User,
  Wallet,
} from 'lucide-react';
import type { NavTab } from '../types/loan';

interface NavigationProps {
  activeTab: NavTab;
  isAdmin: boolean;
  isAdminMode: boolean;
  onSelectTab: (tab: NavTab) => void;
  onToggleAdmin: () => void;
  onOpenInstall: () => void;
  pendingLoanCount: number;
}

export function MobileBottomNav({
  activeTab,
  isAdminMode,
  onSelectTab,
}: Pick<NavigationProps, 'activeTab' | 'isAdminMode' | 'onSelectTab'>) {
  const navBtn = (tab: NavTab, label: string, Icon: typeof Home) => {
    const isActive = !isAdminMode && activeTab === tab;
    return (
      <button
        type="button"
        onClick={() => onSelectTab(tab)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center min-h-[52px] pt-1 pb-0.5 transition-colors ${
          isActive ? 'text-[#D90452] font-semibold' : 'text-slate-500 hover:text-slate-800'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute top-0 w-7 h-[3px] rounded-full bg-[#D90452]"
          />
        )}
        <Icon className="w-[22px] h-[22px]" strokeWidth={isActive ? 2.3 : 1.9} />
        <span className="text-[11px] leading-tight mt-1 whitespace-nowrap">{label}</span>
      </button>
    );
  };

  return (
    <nav
      aria-label="প্রধান নেভিগেশন"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-6px_24px_rgba(15,23,42,0.06)]"
    >
      <div className="max-w-lg mx-auto grid grid-cols-5 items-end h-[66px] px-2 pb-1">
        {navBtn('home', 'হোম', Home)}
        {navBtn('loans', 'আমার লোন', Landmark)}

        {/* Center Highlighted + আবেদন FAB */}
        <div className="flex flex-col items-center justify-end -mt-6">
          <button
            type="button"
            onClick={() => onSelectTab('apply')}
            aria-label="নতুন লোন আবেদন করুন"
            className="w-[54px] h-[54px] rounded-full brand-fab-gradient text-white flex items-center justify-center shadow-[0_8px_20px_rgba(217,4,82,0.38)] ring-4 ring-white active:scale-95 transition-transform"
          >
            <Plus className="w-7 h-7" strokeWidth={2.6} />
          </button>
          <span
            className={`text-[11px] leading-tight mt-1 font-semibold whitespace-nowrap ${
              !isAdminMode && activeTab === 'apply' ? 'text-[#D90452]' : 'text-[#BE123C]'
            }`}
          >
            আবেদন
          </span>
        </div>

        {navBtn('transactions', 'লেনদেন', ArrowLeftRight)}
        {navBtn('profile', 'প্রোফাইল', User)}
      </div>
    </nav>
  );
}

export function DesktopSidebar({
  activeTab,
  isAdmin,
  isAdminMode,
  onSelectTab,
  onToggleAdmin,
  onOpenInstall,
  pendingLoanCount,
}: NavigationProps) {
  const items: { id: NavTab; label: string; sub: string; icon: typeof Home }[] = [
    { id: 'home', label: 'হোম ড্যাশবোর্ড', sub: 'সেবাসমূহ ও ব্যালেন্স', icon: Home },
    { id: 'apply', label: 'লোন আবেদন', sub: 'জামানতবিহীন সহজ লোন', icon: Plus },
    { id: 'loans', label: 'আমার লোন', sub: 'কিস্তি ও পরিশোধ', icon: Landmark },
    { id: 'cashout', label: 'ক্যাশ আউট', sub: 'বিকাশ, নগদ, ব্যাংক', icon: Wallet },
    { id: 'transactions', label: 'লেনদেন', sub: 'সকল হিসাব ও ইতিহাস', icon: ArrowLeftRight },
    { id: 'profile', label: 'প্রোফাইল', sub: 'তথ্য ও KYC স্ট্যাটাস', icon: User },
  ];

  return (
    <aside
      aria-label="ডেস্কটপ মেনু"
      className="hidden lg:flex flex-col w-[272px] shrink-0 bg-white border-r border-slate-200/80 min-h-screen sticky top-0 h-screen p-5 justify-between"
    >
      <div>
        <div className="flex items-center gap-3 px-2 pb-5 mb-5 border-b border-slate-100">
          <img
            src="/assets/aistudio/logo_98e3b626.png"
            alt="City Bank Loan"
            className="w-10 h-10 object-contain shrink-0"
          />
          <div>
            <div className="font-display font-bold text-lg text-[#1A1D26] leading-tight">
              City Bank Loan
            </div>
            <div className="text-xs text-slate-500">জামানতবিহীন ডিজিটাল লোন</div>
          </div>
        </div>

        <nav className="space-y-1.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = !isAdminMode && activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-2xl text-left transition-all ${
                  active
                    ? 'bg-rose-50 text-[#C8102E] font-semibold'
                    : item.id === 'apply'
                      ? 'brand-button-gradient text-white shadow-[0_6px_16px_rgba(217,4,82,0.22)] hover:opacity-95'
                      : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-[#D90452] text-white'
                      : item.id === 'apply'
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <Icon className="w-[18px] h-[18px]" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm leading-tight truncate">{item.label}</div>
                  <div
                    className={`text-[11px] truncate mt-0.5 ${
                      item.id === 'apply' && !active ? 'text-rose-100' : 'text-slate-500'
                    }`}
                  >
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        {isAdmin && (
          <div className="mt-5 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={onToggleAdmin}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-3 rounded-2xl text-sm font-semibold transition-all ${
                isAdminMode
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200/80'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>অ্যাডমিন প্যানেল</span>
              </span>
              {pendingLoanCount > 0 && (
                <span
                  className={`text-xs font-mono-num px-2 py-0.5 rounded-md ${
                    isAdminMode ? 'bg-rose-500 text-white' : 'bg-white text-[#C8102E]'
                  }`}
                >
                  {pendingLoanCount}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="space-y-2 pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onOpenInstall}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#B90E2E] text-white text-sm font-semibold hover:bg-[#9E0B26] transition-colors"
        >
          <Download className="w-4 h-4" />
          <span>অ্যাপ ইনস্টল করুন</span>
        </button>

        <p className="text-[11px] text-center text-slate-400 pt-1">
          © 2026 City Bank Loan · সর্বস্বত্ব সংরক্ষিত।
        </p>
      </div>
    </aside>
  );
}
