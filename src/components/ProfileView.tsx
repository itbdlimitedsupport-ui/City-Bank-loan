import React, { useState } from 'react';
import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  Headphones,
  Landmark,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  User,
  Wallet,
  X,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import { formatBdt } from '../utils/finance';

interface ProfileViewProps {
  onOpenAdmin: () => void;
}

export function ProfileView({ onOpenAdmin }: ProfileViewProps) {
  const { currentUser, isAdmin, userLoans, updateProfile, logout } = useAppStore();
  const [editOpen, setEditOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Editable Profile State
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [nidNumber, setNidNumber] = useState(currentUser?.nidNumber || '');
  const [occupation, setOccupation] = useState(currentUser?.occupation || '');
  const [address, setAddress] = useState(currentUser?.address || '');

  if (!currentUser) return null;

  const activeLoansCount = userLoans.filter(
    (l) => l.status === 'disbursed' || l.status === 'approved' || l.status === 'pending'
  ).length;
  const paidLoansCount = userLoans.filter((l) => l.status === 'paid').length;

  const handleOpenEdit = () => {
    setFullName(currentUser.fullName);
    setPhone(currentUser.phone);
    setNidNumber(currentUser.nidNumber);
    setOccupation(currentUser.occupation);
    setAddress(currentUser.address);
    setErrorMsg('');
    setEditOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    const res = await updateProfile({
      fullName: fullName.trim(),
      phone: phone.replace(/\D/g, ''),
      nidNumber: nidNumber.replace(/\D/g, ''),
      occupation: occupation.trim(),
      address: address.trim(),
    });
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'তথ্য সংরক্ষণ করা যায়নি।');
      return;
    }

    setEditOpen(false);
    setStatusMsg('আপনার ব্যক্তিগত তথ্য সফলভাবে আপডেট হয়েছে।');
  };

  return (
    <div className="space-y-4">
      {statusMsg && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-medium flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{statusMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setStatusMsg('')}
            aria-label="বার্তা বন্ধ করুন"
            className="text-emerald-700"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Identity Card */}
      <section className="rounded-[22px] bg-white shadow-[0_6px_22px_rgba(15,23,42,0.06)] border border-slate-100 overflow-hidden">
        <div className="h-[3px] w-full brand-top-accent" />
        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-16 h-16 rounded-2xl brand-fab-gradient text-white font-display text-2xl font-bold flex items-center justify-center shadow-md shrink-0">
                {currentUser.fullName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <h2 className="font-display text-xl font-bold text-slate-900 truncate">
                  {currentUser.fullName}
                </h2>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs font-mono-num text-slate-500">
                    সদস্য {currentUser.memberId}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                    সক্রিয়
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                  <span
                    className={`inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                      currentUser.kycStatus === 'verified'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {currentUser.kycStatus === 'verified' ? 'KYC যাচাইকৃত' : 'KYC যাচাই অপেক্ষমাণ'}
                  </span>
                  {isAdmin && (
                    <span className="inline-block text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-slate-900 text-white">
                      অ্যাডমিন অ্যাকাউন্ট
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleOpenEdit}
              aria-label="প্রোফাইল সম্পাদনা করুন"
              className="w-10 h-10 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 flex items-center justify-center shrink-0"
            >
              <Pencil className="w-4 h-4" />
            </button>
          </div>

          <div className="mt-4 p-3.5 rounded-2xl bg-rose-50/40 border border-rose-100/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
              <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <span>আপনার ব্যালেন্স</span>
            </div>
            <span className="font-mono-num text-lg font-bold text-[#C8102E]">
              {formatBdt(currentUser.balance, true)}
            </span>
          </div>
        </div>
      </section>

      {/* Personal Info & Loan Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        <section className="lg:col-span-7 rounded-[20px] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#D90452] flex items-center justify-center">
                <User className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">ব্যক্তিগত তথ্য</h3>
            </div>
            <button
              type="button"
              onClick={handleOpenEdit}
              className="text-xs font-semibold text-[#C8102E] hover:underline"
            >
              সম্পাদনা করুন
            </button>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            {[
              { icon: Mail, label: 'ইমেইল (Google)', value: currentUser.email, mono: false },
              {
                icon: Phone,
                label: 'মোবাইল নম্বর',
                value: `+88 ${currentUser.phone}`,
                mono: true,
              },
              {
                icon: CreditCard,
                label: 'জাতীয় পরিচয়পত্র (NID)',
                value: currentUser.nidNumber || 'যোগ করা হয়নি',
                mono: true,
              },
              {
                icon: Briefcase,
                label: 'পেশা',
                value: currentUser.occupation || 'যোগ করা হয়নি',
                mono: false,
              },
              {
                icon: MapPin,
                label: 'বর্তমান ঠিকানা',
                value: currentUser.address || 'যোগ করা হয়নি',
                mono: false,
              },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div
                  key={row.label}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <span className="flex items-center gap-2 text-slate-500 shrink-0">
                    <Icon className="w-4 h-4 text-slate-400" />
                    <span>{row.label}</span>
                  </span>
                  <span
                    className={`font-semibold text-slate-900 text-right truncate ${
                      row.mono ? 'font-mono-num' : ''
                    }`}
                  >
                    {row.value}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Right Column: Loan Stats + Support & Actions */}
        <div className="lg:col-span-5 space-y-4">
          <section className="rounded-[20px] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100">
            <div className="flex items-center gap-2.5 mb-3.5">
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Landmark className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">লোন পরিসংখ্যান</h3>
                <p className="text-xs text-slate-500">আপনার অ্যাকাউন্টের সারসংক্ষেপ</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-100">
                <div className="text-xs text-slate-500">চলমান / আবেদনকৃত</div>
                <div className="font-mono-num text-2xl font-bold text-[#C8102E] mt-1">
                  {activeLoansCount}
                </div>
              </div>
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-100">
                <div className="text-xs text-emerald-800">পরিশোধিত লোন</div>
                <div className="font-mono-num text-2xl font-bold text-emerald-700 mt-1">
                  {paidLoansCount}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-[20px] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-900 mb-2">সহায়তা ও অ্যাকাউন্ট</h3>

            {isAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="w-full min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold flex items-center justify-between transition-colors"
              >
                <span className="flex items-center gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-rose-400" />
                  <span>অ্যাডমিন প্যানেল খুলুন</span>
                </span>
                <span className="text-xs text-slate-300">অনুমোদন ও সেটিংস</span>
              </button>
            )}

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center gap-3">
              <Headphones className="w-5 h-5 text-[#D90452] shrink-0" />
              <div className="text-xs">
                <div className="font-bold text-slate-800">২৪/৭ হেল্পলাইন</div>
                <div className="text-slate-500 font-mono-num">
                  16234 · support@citybankloan.bd
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="w-full min-h-[44px] px-4 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#C8102E] text-sm font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>লগআউট করুন</span>
            </button>
          </section>
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-profile-title"
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <form
            onSubmit={handleSaveProfile}
            className="w-full sm:max-w-md bg-white rounded-t-[28px] sm:rounded-[24px] p-6 shadow-2xl border border-slate-100 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 id="edit-profile-title" className="text-lg font-bold text-slate-900">
                ব্যক্তিগত তথ্য সম্পাদনা
              </h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="বন্ধ করুন"
                className="w-9 h-9 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">পূর্ণ নাম</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  মোবাইল নম্বর
                </label>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm font-mono-num"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  এনআইডি (NID)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={17}
                  value={nidNumber}
                  onChange={(e) => setNidNumber(e.target.value.replace(/\D/g, '').slice(0, 17))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm font-mono-num"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">পেশা</label>
              <input
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                বর্তমান ঠিকানা
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                required
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[46px] rounded-xl brand-button-gradient text-white font-semibold text-sm disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>সংরক্ষণ হচ্ছে...</span>
                </>
              ) : (
                <span>তথ্য সংরক্ষণ করুন</span>
              )}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
