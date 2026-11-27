import { useEffect, useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AuthScreen } from './components/AuthScreen';
import { CashOutView } from './components/CashOutView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HeroHeaderCard } from './components/HeroHeaderCard';
import { HomeView } from './components/HomeView';
import { InstallAppModal } from './components/InstallAppModal';
import { LoanWizard } from './components/LoanWizard';
import { MyLoansView } from './components/MyLoansView';
import { DesktopSidebar, MobileBottomNav } from './components/Navigation';
import { ProfileView } from './components/ProfileView';
import { TransactionsView } from './components/TransactionsView';
import { AppStoreProvider, useAppStore } from './context/AppStore';
import type { NavTab } from './types/loan';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

function CityBankLoanShell() {
  const { authLoading, currentUser, isAdmin, allLoans } = useAppStore();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [isAdminMode, setIsAdminMode] = useState(false);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    if (!isAdmin && isAdminMode) {
      setIsAdminMode(false);
    }
  }, [isAdmin, isAdminMode]);

  const handleNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    setShowInstallModal(false);
  };

  const handleNavigate = (tab: NavTab) => {
    setIsAdminMode(false);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleAdmin = () => {
    if (!isAdmin) return;
    setIsAdminMode((prev) => !prev);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F4F5F7] flex flex-col items-center justify-center p-6 text-center">
        <img
          src="/assets/aistudio/logo_98e3b626.png"
          alt="City Bank Loan"
          className="w-14 h-14 object-contain mb-4"
        />
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Loader2 className="w-4 h-4 animate-spin text-[#D90452]" />
          <span>City Bank Loan লোড হচ্ছে...</span>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return (
      <>
        <AuthScreen onOpenInstall={() => setShowInstallModal(true)} />
        <InstallAppModal
          isOpen={showInstallModal}
          onClose={() => setShowInstallModal(false)}
          canPromptNative={Boolean(deferredPrompt)}
          onTriggerNativeInstall={handleNativeInstall}
        />
      </>
    );
  }

  const pendingLoanCount = isAdmin
    ? allLoans.filter((l) => l.status === 'pending').length
    : 0;

  return (
    <div className="min-h-screen bg-[#F4F5F7] flex">
      {/* Desktop Left Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        isAdmin={isAdmin}
        isAdminMode={isAdminMode}
        onSelectTab={handleNavigate}
        onToggleAdmin={handleToggleAdmin}
        onOpenInstall={() => setShowInstallModal(true)}
        pendingLoanCount={pendingLoanCount}
      />

      {/* Main Scrollable Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <main className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-32 lg:pb-10 space-y-4">
          {!isAdminMode && activeTab !== 'apply' && (
            <HeroHeaderCard
              isAdminMode={isAdminMode}
              onToggleAdmin={handleToggleAdmin}
              onOpenCashOut={() => handleNavigate('cashout')}
              onOpenProfile={() => handleNavigate('profile')}
            />
          )}

          {isAdminMode && isAdmin ? (
            <AdminPanel onExitAdmin={() => setIsAdminMode(false)} />
          ) : (
            <>
              {activeTab === 'home' && <HomeView onNavigate={handleNavigate} />}
              {activeTab === 'apply' && (
                <LoanWizard
                  onCompleteNavigateLoans={() => handleNavigate('loans')}
                  onOpenAdmin={() => {
                    if (isAdmin) setIsAdminMode(true);
                  }}
                />
              )}
              {activeTab === 'loans' && (
                <MyLoansView onApplyNew={() => handleNavigate('apply')} />
              )}
              {activeTab === 'cashout' && (
                <CashOutView
                  onBack={() => handleNavigate('home')}
                  onViewTransactions={() => handleNavigate('transactions')}
                />
              )}
              {activeTab === 'transactions' && <TransactionsView />}
              {activeTab === 'profile' && (
                <ProfileView
                  onOpenAdmin={() => {
                    if (isAdmin) setIsAdminMode(true);
                  }}
                />
              )}
            </>
          )}

          {/* Mobile subtle footer */}
          <footer className="lg:hidden pt-4 pb-2 text-center text-xs text-slate-400">
            <span>© 2026 </span>
            <span className="font-semibold text-[#C8102E]">City Bank Loan</span>
            <span className="mx-1">·</span>
            <span>সর্বস্বত্ব সংরক্ষিত।</span>
          </footer>
        </main>
      </div>

      {/* Mobile Floating "অ্যাপ ইনস্টল" Pill Button */}
      {!isAdminMode && activeTab === 'home' && (
        <button
          type="button"
          onClick={() => setShowInstallModal(true)}
          aria-label="অ্যাপ ইনস্টল গাইড খুলুন"
          className="lg:hidden fixed left-3.5 bottom-[76px] z-30 min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#B90E2E] hover:bg-[#9E0B26] text-white text-xs font-bold shadow-[0_6px_18px_rgba(185,14,46,0.34)] inline-flex items-center gap-1.5 active:scale-95 transition-transform"
        >
          <Download className="w-3.5 h-3.5" />
          <span>অ্যাপ ইনস্টল</span>
        </button>
      )}

      {/* Mobile Sticky 5-Item Bottom Navigation Bar */}
      <MobileBottomNav
        activeTab={activeTab}
        isAdminMode={isAdminMode}
        onSelectTab={handleNavigate}
      />

      {/* PWA Install Guide Modal */}
      <InstallAppModal
        isOpen={showInstallModal}
        onClose={() => setShowInstallModal(false)}
        canPromptNative={Boolean(deferredPrompt)}
        onTriggerNativeInstall={handleNativeInstall}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppStoreProvider>
        <CityBankLoanShell />
      </AppStoreProvider>
    </ErrorBoundary>
  );
}
