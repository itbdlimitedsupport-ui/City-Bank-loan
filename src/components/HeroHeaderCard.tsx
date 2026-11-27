import { LogOut, ShieldCheck, Wallet } from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import { formatBdt } from '../utils/finance';

interface HeroHeaderCardProps {
  isAdminMode: boolean;
  onToggleAdmin: () => void;
  onOpenCashOut: () => void;
  onOpenProfile: () => void;
}

export function HeroHeaderCard({
  isAdminMode,
  onToggleAdmin,
  onOpenCashOut,
  onOpenProfile,
}: HeroHeaderCardProps) {
  const { currentUser, isAdmin, logout } = useAppStore();
  if (!currentUser) return null;

  const initial = currentUser.fullName.trim().charAt(0).toUpperCase() || 'U';

  return (
    <section
      aria-label="অ্যাকাউন্ট সারসংক্ষেপ"
      className="relative overflow-hidden rounded-[22px] bg-white shadow-[0_6px_24px_rgba(15,23,42,0.06)] border border-slate-100"
    >
      {/* Top gradient hairline accent */}
      <div className="h-[3px] w-full brand-top-accent" />

      <div className="p-3.5 sm:p-5">
        {/* Top Bar Row */}
        <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src="/assets/aistudio/logo_98e3b626.png"
              alt="City Bank Loan Logo"
              className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 lg:hidden"
            />
            <div className="min-w-0">
              <div className="font-display font-bold text-[16px] sm:text-[19px] leading-tight text-[#1A1D26] tracking-tight whitespace-nowrap">
                City Bank Loan
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 leading-snug whitespace-nowrap">
                আপনার স্বপ্নের পথে
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={onToggleAdmin}
                aria-pressed={isAdminMode}
                className={`min-h-[38px] sm:min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition-all whitespace-nowrap shrink-0 ${
                  isAdminMode
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-rose-50 text-[#BE123C] hover:bg-rose-100'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                <span className="sm:hidden">{isAdminMode ? 'গ্রাহক' : 'অ্যাডমিন'}</span>
                <span className="hidden sm:inline">{isAdminMode ? 'গ্রাহক ভিউ' : 'অ্যাডমিন ভিউ'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenProfile}
              aria-label="প্রোফাইল দেখুন"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-rose-50 text-[#BE123C] font-display font-bold text-sm sm:text-base flex items-center justify-center hover:bg-rose-100 transition-colors shrink-0"
            >
              {initial}
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              aria-label="লগআউট করুন"
              title="লগআউট"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-full text-slate-500 hover:text-[#D90452] hover:bg-slate-100 flex items-center justify-center transition-colors shrink-0"
            >
              <LogOut className="w-[18px] h-[18px] sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Hero Crimson-to-Coral Gradient Card */}
        <div className="brand-hero-gradient rounded-[20px] p-4 sm:p-5 text-white shadow-[0_10px_28px_rgba(217,4,82,0.24)] relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-12 w-44 h-44 rounded-full bg-white/10 blur-2xl"
          />

          <div className="relative flex flex-row items-center justify-between gap-2.5 sm:gap-4">
            <div className="min-w-0">
              <p className="text-[11px] sm:text-[13px] text-rose-100 font-medium">
                আবারও স্বাগতম
              </p>
              <h1 className="font-display text-[17px] sm:text-2xl font-bold tracking-tight mt-0.5 truncate">
                {currentUser.fullName}
              </h1>
              <div className="mt-2 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-lg bg-white/20 backdrop-blur-xs text-[11px] sm:text-xs font-mono-num font-semibold tracking-wide text-white">
                  ID {currentUser.memberId}
                </span>
                <span className="hidden sm:inline text-xs text-rose-100/90">
                  {currentUser.kycStatus === 'verified' ? 'KYC যাচাইকৃত' : 'KYC পর্যালোচনাধীন'}
                </span>
              </div>
            </div>

            {/* White Wallet Inset Card */}
            <button
              type="button"
              onClick={onOpenCashOut}
              aria-label="আপনার ব্যালেন্স — ক্যাশ আউট করতে ক্লিক করুন"
              className="text-left bg-white text-[#1A1D26] rounded-2xl px-3 py-2.5 sm:px-4 sm:py-3 sm:min-w-[200px] shadow-[0_6px_18px_rgba(120,0,40,0.16)] hover:shadow-[0_8px_22px_rgba(120,0,40,0.24)] active:scale-[0.99] transition-all flex items-center gap-2 sm:gap-3 shrink-0"
            >
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-rose-50 text-[#D90452] flex items-center justify-center shrink-0">
                <Wallet className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] sm:text-[11px] font-medium text-slate-500 whitespace-nowrap">
                  আপনার ব্যালেন্স
                </div>
                <div
                  data-testid="wallet-balance"
                  className="font-mono-num text-[14px] sm:text-xl font-bold text-[#C8102E] leading-tight mt-0.5 whitespace-nowrap"
                >
                  {formatBdt(currentUser.balance, true)}
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
