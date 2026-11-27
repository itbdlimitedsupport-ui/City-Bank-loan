import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || 'একটি অপ্রত্যাশিত ত্রুটি ঘটেছে।',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    let friendlyText = 'সার্ভারের সাথে সংযোগে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।';
    if (this.state.message.includes('Quota exceeded')) {
      friendlyText = 'দৈনিক ডেটাবেস কোটা শেষ হয়েছে। আগামীকাল পুনরায় চেষ্টা করুন।';
    } else if (this.state.message.includes('Missing or insufficient permissions')) {
      friendlyText = 'এই তথ্য দেখার বা পরিবর্তনের অনুমতি নেই। অনুগ্রহ করে পুনরায় লগইন করুন।';
    }

    return (
      <div className="min-h-screen bg-[#F4F5F7] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-[24px] p-6 shadow-xl border border-slate-100 text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-[#D90452] flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">দুঃখিত, একটি সমস্যা হয়েছে</h1>
          <p className="text-sm text-slate-600 mt-2 leading-relaxed">{friendlyText}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 min-h-[46px] px-6 rounded-xl brand-button-gradient text-white font-semibold text-sm inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>পেজ রিলোড করুন</span>
          </button>
        </div>
      </div>
    );
  }
}
