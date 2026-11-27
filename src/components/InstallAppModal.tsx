import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptNative: boolean;
  onTriggerNativeInstall: () => void;
}

export function InstallAppModal({
  isOpen,
  onClose,
  canPromptNative,
  onTriggerNativeInstall,
}: InstallAppModalProps) {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[24px] p-6 shadow-2xl border border-slate-100">
        <div className="w-10 h-1.5 rounded-full bg-slate-200 mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/logo_98e3b626.png"
              alt="City Bank Loan"
              className="w-12 h-12 rounded-2xl border border-slate-100 p-1.5 bg-rose-50/40 object-contain"
            />
            <div>
              <h2 id="pwa-modal-title" className="text-lg font-bold text-slate-900">
                City Bank Loan অ্যাপ ইনস্টল
              </h2>
              <p className="text-xs text-slate-500">হোম স্ক্রিন থেকে ১ ট্যাপে সরাসরি ব্যবহার করুন</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
              <Smartphone className="w-4 h-4 text-[#D90452]" />
              <span>Android (Chrome ব্রাউজার)</span>
            </div>
            <ol className="text-xs text-slate-600 space-y-1 list-decimal list-inside leading-relaxed">
              <li>ব্রাউজারের উপরের ডানদিকে মেনু (⋮) আইকনে ট্যাপ করুন।</li>
              <li><strong>“Install app”</strong> অথবা <strong>“Add to Home screen”</strong> সিলেক্ট করুন।</li>
              <li>নিশ্চিত করতে <strong>Install</strong> বাটনে ট্যাপ করুন।</li>
            </ol>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-800 mb-1.5">
              <Share className="w-4 h-4 text-[#D90452]" />
              <span>iPhone / iPad (Safari)</span>
            </div>
            <ol className="text-xs text-slate-600 space-y-1 list-decimal list-inside leading-relaxed">
              <li>নিচের <strong>Share</strong> আইকনে ট্যাপ করুন।</li>
              <li>নিচে স্ক্রল করে <strong>“Add to Home Screen”</strong> সিলেক্ট করুন।</li>
              <li>উপরে ডানদিকে <strong>Add</strong> ট্যাপ করলেই আইকন যুক্ত হবে।</li>
            </ol>
          </div>
        </div>

        <div className="mt-5 flex gap-2.5">
          {canPromptNative ? (
            <button
              type="button"
              onClick={onTriggerNativeInstall}
              className="flex-1 min-h-[46px] rounded-xl brand-button-gradient text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4" />
              <span>সরাসরি ইনস্টল করুন</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="flex-1 min-h-[46px] rounded-xl brand-button-gradient text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>বুঝেছি</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
