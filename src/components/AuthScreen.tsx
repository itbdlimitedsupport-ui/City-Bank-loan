import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import { isValidBdNid, isValidBdPhone } from '../utils/finance';

interface AuthScreenProps {
  onOpenInstall: () => void;
}

export function AuthScreen({ onOpenInstall }: AuthScreenProps) {
  const { firebaseUser, needsRegistration, signInWithGoogle, completeRegistration, logout } =
    useAppStore();

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Mandatory Registration Form for newly signed-in users
  const [fullName, setFullName] = useState(firebaseUser?.displayName || '');
  const [phone, setPhone] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [occupation, setOccupation] = useState('');
  const [address, setAddress] = useState('');

  const handleGoogleAuth = async () => {
    setError('');
    setSubmitting(true);
    try {
      const res = await signInWithGoogle();
      if (!res.ok && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteRegistration = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('আপনার পূর্ণ নাম লিখুন।');
      return;
    }
    if (!isValidBdPhone(phone)) {
      setError('সঠিক ১১ সংখ্যার বাংলাদেশি মোবাইল নম্বর দিন (01XXXXXXXXX)।');
      return;
    }
    if (!isValidBdNid(nidNumber)) {
      setError('সঠিক ১০, ১৩ অথবা ১৭ সংখ্যার এনআইডি (NID) নম্বর দিন।');
      return;
    }
    if (occupation.trim().length < 2 || address.trim().length < 2) {
      setError('আপনার পেশা এবং বর্তমান ঠিকানা লিখুন।');
      return;
    }

    setSubmitting(true);
    try {
      const res = await completeRegistration({
        fullName,
        phone,
        nidNumber,
        occupation,
        address,
      });
      if (!res.ok && res.error) {
        setError(res.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F5F7] lg:flex lg:items-center lg:justify-center lg:p-8">
      <div className="w-full min-h-screen lg:min-h-0 lg:max-w-5xl bg-white lg:rounded-[28px] lg:shadow-[0_20px_60px_rgba(15,23,42,0.09)] lg:border lg:border-slate-200/70 lg:grid lg:grid-cols-12 overflow-hidden flex flex-col">
        {/* Desktop Left Brand Panel */}
        <div className="hidden lg:flex lg:col-span-5 brand-hero-gradient text-white p-10 flex-col justify-between relative overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute -bottom-24 -right-24 w-72 h-72 rounded-full bg-amber-300/20 blur-3xl"
          />
          <div className="relative">
            <div className="inline-flex items-center gap-3 bg-white/15 backdrop-blur-sm px-4 py-2.5 rounded-2xl mb-8">
              <img
                src="/assets/aistudio/logo_98e3b626.png"
                alt="City Bank Loan"
                className="w-9 h-9 object-contain"
              />
              <span className="font-display font-bold text-lg tracking-tight">City Bank Loan</span>
            </div>

            <h2 className="text-3xl font-bold leading-snug tracking-tight">
              জামানতবিহীন সহজ ও দ্রুত লোন সেবা
            </h2>
            <p className="mt-4 text-rose-100 text-[15px] leading-relaxed">
              কোনো জামানত ছাড়াই ৳১০,০০০ থেকে ৳৩০,০০০ পর্যন্ত লোন আবেদন, কিস্তি ও ক্যাশ আউট—সব সেবা এক জায়গায়।
            </p>

            <div className="mt-8 space-y-4">
              {[
                {
                  title: 'কোনো জামানতের প্রয়োজন নেই',
                  desc: 'শুধুমাত্র এনআইডি ও ন্যূনতম আবেদন ফি (৳৬০০–৳১,০০০) দিয়েই আবেদন করুন।',
                },
                {
                  title: 'বিকাশ, নগদ ও ব্যাংকে ক্যাশ আউট',
                  desc: 'লোন অনুমোদনের পর ওয়ালেট ব্যালেন্স যেকোনো সময় উত্তোলন করুন।',
                },
                {
                  title: 'নিরাপদ ক্লাউড ডেটাবেস',
                  desc: 'আপনার অ্যাকাউন্ট, আবেদন ও লেনদেন রিয়েল-টাইম Firebase-এ নিরাপদে সংরক্ষিত থাকে।',
                },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-amber-200 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-sm">{item.title}</div>
                    <div className="text-xs text-rose-100/85 mt-0.5 leading-relaxed">{item.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative pt-8 border-t border-white/15 text-xs text-rose-100/90 flex items-center justify-between">
            <span>© 2026 City Bank Loan</span>
            <span>জামানতবিহীন ডিজিটাল লোন</span>
          </div>
        </div>

        {/* Right / Mobile Main Auth Column */}
        <div className="lg:col-span-7 flex flex-col flex-1 justify-between bg-white">
          {/* Mobile Top Header Strip */}
          <div className="lg:hidden bg-gradient-to-r from-[#FFF1F5] via-[#FFF6F2] to-[#FFFBEB] px-5 py-4 border-b border-rose-100/70 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/assets/aistudio/logo_98e3b626.png"
                alt="City Bank Loan"
                className="w-10 h-10 object-contain"
              />
              <span className="font-display font-bold text-xl text-[#1A1D26] tracking-tight">
                City Bank Loan
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenInstall}
              className="px-3.5 py-2 rounded-full bg-[#B90E2E] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>অ্যাপ ইনস্টল</span>
            </button>
          </div>

          <div className="px-5 py-7 sm:px-10 sm:py-10 max-w-lg w-full mx-auto flex-1 flex flex-col justify-center">
            {needsRegistration && firebaseUser ? (
              /* Step 2: Mandatory Profile Registration Form after Google Auth */
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-bold text-[#C8102E] bg-rose-50 px-3 py-1 rounded-lg">
                    নতুন একাউন্ট রেজিস্ট্রেশন
                  </span>
                  <button
                    type="button"
                    onClick={logout}
                    className="text-xs font-semibold text-slate-500 hover:text-rose-700 inline-flex items-center gap-1"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>অন্য অ্যাকাউন্ট</span>
                  </button>
                </div>

                <h1 className="text-2xl sm:text-[28px] font-bold text-[#1A1D26] leading-tight">
                  রেজিস্ট্রেশন সম্পন্ন করুন
                </h1>
                <p className="text-slate-500 text-sm mt-1">
                  <span className="font-mono-num text-slate-700">{firebaseUser.email}</span> দিয়ে যুক্ত হয়েছেন। ড্যাশবোর্ডে প্রবেশ করতে নিচের তথ্যগুলো পূরণ করুন।
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
                  >
                    {error}
                  </div>
                )}

                <form onSubmit={handleCompleteRegistration} className="mt-5 space-y-4">
                  <div>
                    <label htmlFor="reg-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      পূর্ণ নাম (এনআইডি অনুযায়ী) <span className="text-[#D90452]">*</span>
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="আপনার পূর্ণ নাম লিখুন"
                      className="w-full px-4 py-3 rounded-xl border-[1.5px] border-slate-300 focus:border-[#E11D48] focus:ring-4 focus:ring-rose-500/10 focus:outline-none text-[15px]"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-phone" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      মোবাইল নম্বর <span className="text-[#D90452]">*</span>
                    </label>
                    <div className="flex items-stretch rounded-xl border-[1.5px] border-slate-300 focus-within:border-[#E11D48] focus-within:ring-4 focus-within:ring-rose-500/10 overflow-hidden">
                      <span className="px-4 flex items-center text-slate-600 font-mono-num font-semibold text-sm bg-slate-50 border-r border-slate-200">
                        +88
                      </span>
                      <input
                        id="reg-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={11}
                        value={phone}
                        onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="01XXXXXXXXX"
                        className="flex-1 px-4 py-3 font-mono-num text-[15px] focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label htmlFor="reg-nid" className="block text-sm font-semibold text-slate-800 mb-1.5">
                        এনআইডি নম্বর (NID) <span className="text-[#D90452]">*</span>
                      </label>
                      <input
                        id="reg-nid"
                        type="text"
                        inputMode="numeric"
                        value={nidNumber}
                        onChange={(e) => setNidNumber(e.target.value.replace(/\D/g, '').slice(0, 17))}
                        placeholder="১০, ১৩ বা ১৭ সংখ্যার NID"
                        className="w-full px-3.5 py-3 rounded-xl border-[1.5px] border-slate-300 focus:border-[#E11D48] focus:outline-none font-mono-num text-sm"
                        required
                      />
                    </div>

                    <div>
                      <label htmlFor="reg-occ" className="block text-sm font-semibold text-slate-800 mb-1.5">
                        পেশা <span className="text-[#D90452]">*</span>
                      </label>
                      <input
                        id="reg-occ"
                        type="text"
                        value={occupation}
                        onChange={(e) => setOccupation(e.target.value)}
                        placeholder="যেমন: চাকরি / ব্যবসা"
                        className="w-full px-3.5 py-3 rounded-xl border-[1.5px] border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-addr" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      বর্তমান ঠিকানা <span className="text-[#D90452]">*</span>
                    </label>
                    <input
                      id="reg-addr"
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="বাসা/রোড, থানা, জেলা"
                      className="w-full px-4 py-3 rounded-xl border-[1.5px] border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[52px] rounded-xl brand-button-gradient text-white font-semibold text-base flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(217,4,82,0.26)] disabled:opacity-60"
                  >
                    <UserCheck className="w-5 h-5" />
                    <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'রেজিস্ট্রেশন সম্পন্ন করুন'}</span>
                  </button>
                </form>
              </div>
            ) : (
              /* Step 1: Firebase Sign-In / Registration Gate (Zero Demo Data) */
              <div>
                <h1 className="text-[28px] sm:text-[32px] font-bold text-[#1A1D26] leading-tight">
                  লগইন ও রেজিস্ট্রেশন
                </h1>
                <p className="text-slate-500 text-sm sm:text-[15px] mt-1.5 leading-relaxed">
                  নতুন একাউন্ট রেজিস্ট্রেশন করতে অথবা আপনার নিবন্ধিত একাউন্টে প্রবেশ করতে Google দিয়ে সাইন-ইন করুন।
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
                  >
                    {error}
                  </div>
                )}

                <div className="mt-6 p-5 rounded-2xl bg-rose-50/40 border border-rose-100 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>লোনের সীমা (জামানতবিহীন)</span>
                    <span className="font-mono-num text-[#C8102E] font-bold">৳১০,০০০ – ৳৩০,০০০</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>আবেদন ফি (বিকাশ / নগদ)</span>
                    <span className="font-mono-num text-slate-900 font-bold">৳৬০০ – ৳১,০০০</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                    <span>জামানত / বন্ধক</span>
                    <span className="text-emerald-700 font-bold">প্রয়োজন নেই</span>
                  </div>
                </div>

                <div className="mt-6 space-y-3">
                  <button
                    type="button"
                    onClick={handleGoogleAuth}
                    disabled={submitting}
                    className="w-full min-h-[54px] px-5 rounded-xl brand-button-gradient text-white font-semibold text-base shadow-[0_8px_22px_rgba(217,4,82,0.28)] hover:opacity-95 active:scale-[0.99] transition-all flex items-center justify-center gap-3 disabled:opacity-60"
                  >
                    <svg className="w-5 h-5 bg-white rounded-full p-0.5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                      />
                      <path
                        fill="#34A853"
                        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                      />
                    </svg>
                    <span>
                      {submitting ? 'যাচাই হচ্ছে...' : 'Google দিয়ে লগইন / রেজিস্ট্রেশন করুন'}
                    </span>
                  </button>

                  <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      নতুন ব্যবহারকারীদের প্রথমবার সাইন-ইনের পর মোবাইল নম্বর (+88) ও এনআইডি দিয়ে রেজিস্ট্রেশন সম্পন্ন করতে হবে।
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <footer className="px-6 py-4 border-t border-slate-100 text-center text-xs text-slate-500">
            <span>© 2026 </span>
            <span className="font-semibold text-[#C8102E]">City Bank Loan</span>
            <span className="mx-1.5">·</span>
            <span>সর্বস্বত্ব সংরক্ষিত।</span>
          </footer>
        </div>
      </div>
    </div>
  );
}
