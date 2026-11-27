import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Copy,
  FileCheck2,
  Loader2,
  Receipt,
  ShieldCheck,
  Smartphone,
  Upload,
} from 'lucide-react';
import { useAppStore } from '../context/AppStore';
import { LOAN_PURPOSES } from '../data/loanConfig';
import type { LoanApplication } from '../types/loan';
import { calculateLoanEmi, formatBdt, isValidBdPhone } from '../utils/finance';

interface LoanWizardProps {
  onCompleteNavigateLoans: () => void;
  onOpenAdmin: () => void;
}

const STEPS = [
  { id: 1, title: 'পরিমাণ ও মেয়াদ', short: 'পরিমাণ' },
  { id: 2, title: 'ডকুমেন্ট ও নমিনি', short: 'ডকুমেন্ট' },
  { id: 3, title: 'আবেদন ফি ও জমা', short: 'আবেদন ফি' },
];

export function LoanWizard({ onCompleteNavigateLoans, onOpenAdmin }: LoanWizardProps) {
  const { currentUser, isAdmin, settings, submitLoanApplication } = useAppStore();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedLoan, setSubmittedLoan] = useState<LoanApplication | null>(null);
  const [copiedNumber, setCopiedNumber] = useState(false);

  // Step 1: Amount & Tenure (Collateral-free ৳10,000 - ৳30,000)
  const [amount, setAmount] = useState(() =>
    Math.min(Math.max(15000, settings.minLoanAmount), settings.maxLoanAmount)
  );
  const [tenureMonths, setTenureMonths] = useState<number>(settings.allowedTenures[1] ?? 6);
  const [purpose, setPurpose] = useState(LOAN_PURPOSES[0]);

  // Step 2: Real Documents (local previews only; only filenames stored in Firestore) & Nominee
  const [nidFrontName, setNidFrontName] = useState('');
  const [nidFrontPreview, setNidFrontPreview] = useState('');
  const [nidBackName, setNidBackName] = useState('');
  const [nidBackPreview, setNidBackPreview] = useState('');
  const [selfieName, setSelfieName] = useState('');
  const [selfiePreview, setSelfiePreview] = useState('');

  const [nomineeName, setNomineeName] = useState('');
  const [nomineeRelation, setNomineeRelation] = useState('স্ত্রী / স্বামী');
  const [nomineePhone, setNomineePhone] = useState('');

  // Step 3: Application Fee Payment (৳600 - ৳1,000) & Confirm
  const [feePaymentMethod, setFeePaymentMethod] = useState<'bkash' | 'nagad'>('bkash');
  const [feeSenderPhone, setFeeSenderPhone] = useState(currentUser?.phone || '');
  const [feeTrxId, setFeeTrxId] = useState('');
  const [confirmed, setConfirmed] = useState(false);

  const presetAmounts = useMemo(() => {
    const min = settings.minLoanAmount;
    const max = settings.maxLoanAmount;
    if (max <= min) return [min];
    const stepVal = Math.max(1000, Math.round((max - min) / 4 / 1000) * 1000);
    const list: number[] = [];
    for (let v = min; v <= max && list.length < 5; v += stepVal) {
      list.push(v);
    }
    if (list[list.length - 1] !== max) {
      list[list.length - 1] = max;
    }
    return Array.from(new Set(list));
  }, [settings.minLoanAmount, settings.maxLoanAmount]);

  const emi = useMemo(
    () => calculateLoanEmi(amount, tenureMonths, settings),
    [amount, tenureMonths, settings]
  );

  if (!currentUser) return null;

  const merchantNumber =
    feePaymentMethod === 'bkash' ? settings.bkashFeeNumber : settings.nagadFeeNumber;

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    onName: (name: string) => void,
    onPreview: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('ফাইলের সাইজ সর্বোচ্চ ৫ MB হতে হবে।');
      return;
    }
    setError('');
    onName(file.name);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onPreview(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      onPreview('');
    }
  };

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(merchantNumber);
      setCopiedNumber(true);
      setTimeout(() => setCopiedNumber(false), 1800);
    } catch {
      // Clipboard blocked in iframe; user can still read number directly
    }
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (amount < settings.minLoanAmount || amount > settings.maxLoanAmount) {
        setError(
          `লোনের পরিমাণ ${formatBdt(settings.minLoanAmount)} থেকে ${formatBdt(settings.maxLoanAmount)} এর মধ্যে হতে হবে।`
        );
        return;
      }
      if (!purpose) {
        setError('লোনের কারণ নির্বাচন করুন।');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (!nidFrontName || !nidBackName || !selfieName) {
        setError('জাতীয় পরিচয়পত্রের সামনের ও পেছনের ছবি এবং আপনার সেলফি আপলোড করুন।');
        return;
      }
      if (!nomineeName.trim()) {
        setError('নমিনি বা জরুরি যোগাযোগের ব্যক্তির নাম লিখুন।');
        return;
      }
      if (!isValidBdPhone(nomineePhone)) {
        setError('নমিনির সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (01XXXXXXXXX)।');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmit = async () => {
    setError('');
    const cleanSender = feeSenderPhone.replace(/[\s-]/g, '');
    if (!isValidBdPhone(cleanSender)) {
      setError('আবেদন ফি যে নম্বর থেকে পাঠিয়েছেন সেই সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন।');
      return;
    }
    if (feeTrxId.trim().length < 4) {
      setError('আবেদন ফি পেমেন্টের সঠিক Transaction ID (TrxID) লিখুন।');
      return;
    }
    if (!confirmed) {
      setError('আবেদন জমা দিতে শর্তাবলীতে সম্মতি দিন।');
      return;
    }

    setSubmitting(true);
    const res = await submitLoanApplication({
      amount,
      tenureMonths,
      purpose,
      feePaymentMethod,
      feeSenderPhone: cleanSender,
      feeTrxId: feeTrxId.trim(),
      nidFrontName,
      nidBackName,
      selfieName,
      nomineeName: nomineeName.trim(),
      nomineeRelation: nomineeRelation.trim() || 'পরিবার',
      nomineePhone: nomineePhone.replace(/[\s-]/g, ''),
    });
    setSubmitting(false);

    if (!res.ok || !res.loan) {
      setError(res.error || 'আবেদন জমা দেওয়া যায়নি। আবার চেষ্টা করুন।');
      return;
    }
    setSubmittedLoan(res.loan);
  };

  if (submittedLoan) {
    return (
      <section className="rounded-[24px] bg-white p-6 sm:p-8 shadow-[0_8px_28px_rgba(15,23,42,0.06)] border border-slate-100 text-center max-w-2xl mx-auto">
        <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900">লোন আবেদন সফলভাবে জমা হয়েছে!</h2>
        <p className="text-sm text-slate-500 mt-2 max-w-md mx-auto leading-relaxed">
          আপনার জামানতবিহীন লোন আবেদন এবং আবেদন ফি পেমেন্ট তথ্য আমাদের Firebase ডেটাবেসে সংরক্ষিত হয়েছে। যাচাই সম্পন্ন হলেই অনুমোদিত টাকা ওয়ালেটে যুক্ত হবে।
        </p>

        <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200/80 max-w-md mx-auto text-left space-y-2.5 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-500">ট্র্যাকিং নম্বর</span>
            <span data-testid="loan-tracking-id" className="font-mono-num font-bold text-[#C8102E]">
              {submittedLoan.trackingId}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">লোনের পরিমাণ</span>
            <span className="font-mono-num font-bold text-slate-900">
              {formatBdt(submittedLoan.amount)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">আবেদন ফি (পরিশোধিত)</span>
            <span className="font-mono-num font-bold text-emerald-700">
              {formatBdt(submittedLoan.applicationFee)}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">TrxID</span>
            <span className="font-mono-num font-semibold text-slate-800">
              {submittedLoan.feeTrxId}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-500">মাসিক কিস্তি</span>
            <span className="font-mono-num font-bold text-slate-900">
              {formatBdt(submittedLoan.monthlyInstallment)} × {submittedLoan.tenureMonths} মাস
            </span>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
          <button
            type="button"
            onClick={onCompleteNavigateLoans}
            className="min-h-[48px] px-6 rounded-xl brand-button-gradient text-white font-semibold text-sm shadow-md"
          >
            আমার লোন দেখুন
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[48px] px-6 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm"
            >
              অ্যাডমিন প্যানেলে অনুমোদন করুন
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-4">
      {/* Header & Progress Bar */}
      <div className="rounded-[20px] bg-white p-4 sm:p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-[#C8102E] font-display font-bold flex items-center justify-center shrink-0">
              {currentUser.fullName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-slate-500">
                জামানতবিহীন সহজ লোন · আবেদনকারী
              </div>
              <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                {currentUser.fullName}{' '}
                <span className="font-mono-num text-xs text-slate-400">
                  ({currentUser.memberId})
                </span>
              </div>
            </div>
          </div>
          <div className="text-xs font-mono-num font-bold px-2.5 py-1 rounded-lg bg-rose-50 text-[#C8102E] shrink-0">
            ধাপ {step}/3
          </div>
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 gap-2">
          {STEPS.map((s) => {
            const done = step > s.id;
            const active = step === s.id;
            return (
              <div key={s.id} className="space-y-1.5">
                <div
                  className={`h-1.5 rounded-full transition-colors ${
                    done
                      ? 'bg-emerald-500'
                      : active
                        ? 'brand-button-gradient'
                        : 'bg-slate-100'
                  }`}
                />
                <div
                  className={`text-[11px] sm:text-xs font-semibold truncate ${
                    active ? 'text-[#D90452]' : done ? 'text-emerald-700' : 'text-slate-400'
                  }`}
                >
                  {s.id}. {s.short}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-8 rounded-[20px] bg-white p-5 sm:p-6 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium"
            >
              {error}
            </div>
          )}

          {/* STEP 1: Amount, Tenure & Purpose */}
          {step === 1 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  লোনের পরিমাণ ও মেয়াদ নির্বাচন করুন
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  কোনো জামানত ছাড়াই {formatBdt(settings.minLoanAmount)} থেকে{' '}
                  {formatBdt(settings.maxLoanAmount)} পর্যন্ত সহজ লোন আবেদন করুন।
                </p>
              </div>

              {/* Amount Slider + Numeric Input */}
              <div className="p-4 rounded-2xl bg-slate-50/80 border border-slate-100 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="loan-amount-input" className="text-sm font-bold text-slate-800">
                    লোনের পরিমাণ *
                  </label>
                  <div className="flex items-center bg-white border border-slate-200 rounded-xl px-3 py-1.5">
                    <span className="font-mono-num text-sm font-bold text-[#C8102E] mr-1">৳</span>
                    <input
                      id="loan-amount-input"
                      type="number"
                      min={settings.minLoanAmount}
                      max={settings.maxLoanAmount}
                      step={1000}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      className="w-24 font-mono-num text-right text-base font-bold text-slate-900 focus:outline-none"
                    />
                  </div>
                </div>

                <input
                  type="range"
                  aria-label="লোনের পরিমাণ স্লাইডার"
                  min={settings.minLoanAmount}
                  max={settings.maxLoanAmount}
                  step={1000}
                  value={Math.min(
                    Math.max(amount, settings.minLoanAmount),
                    settings.maxLoanAmount
                  )}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  className="w-full accent-[#D90452] h-2 bg-slate-200 rounded-lg cursor-pointer"
                />

                <div className="flex justify-between text-[11px] font-mono-num text-slate-400">
                  <span>{formatBdt(settings.minLoanAmount)}</span>
                  <span>{formatBdt(settings.maxLoanAmount)}</span>
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  {presetAmounts.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAmount(preset)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono-num font-bold transition-all ${
                        amount === preset
                          ? 'bg-[#D90452] text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:border-rose-300'
                      }`}
                    >
                      {formatBdt(preset)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Application Fee Preview Banner */}
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 flex items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <Receipt className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-amber-950">
                      আবেদন প্রসেসিং ফি (জামানত লাগবে না)
                    </div>
                    <p className="text-[11px] text-amber-900/80 mt-0.5">
                      {formatBdt(settings.minLoanAmount)}–{formatBdt(settings.maxLoanAmount)} লোনের জন্য আবেদন ফি{' '}
                      <span className="font-mono-num font-bold">
                        {formatBdt(settings.minApplicationFee)} – {formatBdt(settings.maxApplicationFee)}
                      </span>
                      ।
                    </p>
                  </div>
                </div>
                <div
                  data-testid="live-application-fee"
                  className="font-mono-num text-lg font-bold text-[#C8102E] shrink-0"
                >
                  {formatBdt(emi.applicationFee)}
                </div>
              </div>

              {/* Tenure Selector */}
              <div>
                <label className="block text-sm font-bold text-slate-800 mb-2">
                  পরিশোধের মেয়াদ (মাস) *
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {settings.allowedTenures.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setTenureMonths(m)}
                      className={`min-h-[48px] rounded-xl border-[1.5px] font-bold text-sm transition-all ${
                        tenureMonths === m
                          ? 'border-[#D90452] bg-rose-50/60 text-[#C8102E]'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {m} মাস
                    </button>
                  ))}
                </div>
              </div>

              {/* Loan Purpose */}
              <div>
                <label
                  htmlFor="loan-purpose"
                  className="block text-sm font-bold text-slate-800 mb-2"
                >
                  লোনের কারণ *
                </label>
                <select
                  id="loan-purpose"
                  value={purpose}
                  onChange={(e) => setPurpose(e.target.value)}
                  className="w-full min-h-[48px] px-4 rounded-xl border border-slate-300 bg-white text-sm font-medium text-slate-900 focus:border-[#E11D48] focus:outline-none"
                >
                  {LOAN_PURPOSES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* STEP 2: Required Documents & Nominee (Real File Uploads Only) */}
          {step === 2 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">প্রয়োজনীয় ডকুমেন্ট ও নমিনি</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  কোনো জামানতের প্রয়োজন নেই — শুধুমাত্র জাতীয় পরিচয়পত্র, আপনার সেলফি ও একজন নমিনির তথ্য দিন।
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  {
                    id: 'nid-front',
                    label: 'এনআইডি (সামনের দিক) *',
                    name: nidFrontName,
                    preview: nidFrontPreview,
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                      handleFileUpload(e, setNidFrontName, setNidFrontPreview),
                  },
                  {
                    id: 'nid-back',
                    label: 'এনআইডি (পেছনের দিক) *',
                    name: nidBackName,
                    preview: nidBackPreview,
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                      handleFileUpload(e, setNidBackName, setNidBackPreview),
                  },
                  {
                    id: 'selfie-photo',
                    label: 'পাসপোর্ট ছবি / সেলফি *',
                    name: selfieName,
                    preview: selfiePreview,
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
                      handleFileUpload(e, setSelfieName, setSelfiePreview),
                  },
                ].map((docItem) => (
                  <label
                    key={docItem.id}
                    htmlFor={docItem.id}
                    className={`cursor-pointer p-3.5 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center text-center min-h-[144px] transition-colors ${
                      docItem.name
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : 'border-slate-200 hover:border-rose-300 bg-slate-50/50'
                    }`}
                  >
                    {docItem.preview ? (
                      <img
                        src={docItem.preview}
                        alt={docItem.label}
                        className="w-16 h-12 object-cover rounded-lg mb-2 border border-emerald-200"
                      />
                    ) : docItem.name ? (
                      <FileCheck2 className="w-7 h-7 text-emerald-600 mb-1.5" />
                    ) : (
                      <Upload className="w-6 h-6 text-slate-400 mb-1.5" />
                    )}
                    <span className="text-xs font-bold text-slate-800">{docItem.label}</span>
                    <span className="text-[11px] text-slate-500 mt-1 truncate max-w-full px-1">
                      {docItem.name || 'ছবি বা PDF আপলোড করুন'}
                    </span>
                    <input
                      id={docItem.id}
                      type="file"
                      accept="image/*,.pdf"
                      className="hidden"
                      onChange={docItem.onChange}
                    />
                  </label>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  জরুরি যোগাযোগ / নমিনির তথ্য *
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="nom-name"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      নমিনির নাম *
                    </label>
                    <input
                      id="nom-name"
                      type="text"
                      value={nomineeName}
                      onChange={(e) => setNomineeName(e.target.value)}
                      placeholder="পূর্ণ নাম লিখুন"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nom-rel"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      সম্পর্ক
                    </label>
                    <input
                      id="nom-rel"
                      type="text"
                      value={nomineeRelation}
                      onChange={(e) => setNomineeRelation(e.target.value)}
                      placeholder="স্ত্রী / বাবা / ভাই"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="nom-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      মোবাইল নম্বর *
                    </label>
                    <input
                      id="nom-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      value={nomineePhone}
                      onChange={(e) =>
                        setNomineePhone(e.target.value.replace(/\D/g, '').slice(0, 11))
                      }
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#E11D48] focus:outline-none text-sm font-mono-num"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Application Fee Payment & Final Review */}
          {step === 3 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  আবেদন ফি পরিশোধ ও চূড়ান্ত যাচাই
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  আবেদন প্রক্রিয়াকরণের জন্য নিচের নম্বরে আবেদন ফি পাঠিয়ে প্রেরক নম্বর ও Transaction ID (TrxID) লিখুন।
                </p>
              </div>

              {/* Fee Payment Box */}
              <div className="p-4 sm:p-5 rounded-2xl bg-rose-50/50 border border-rose-200/80 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-800">প্রদেয় আবেদন ফি</span>
                  <span className="font-mono-num text-2xl font-bold text-[#C8102E]">
                    {formatBdt(emi.applicationFee)}
                  </span>
                </div>

                {/* Method Toggle */}
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: 'bkash' as const, label: 'বিকাশ (bKash)', sub: 'Send Money / Payment' },
                    { id: 'nagad' as const, label: 'নগদ (Nagad)', sub: 'Send Money / Payment' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setFeePaymentMethod(m.id)}
                      className={`p-3 rounded-xl border-[1.5px] text-left flex items-center gap-2.5 transition-all ${
                        feePaymentMethod === m.id
                          ? 'border-[#D90452] bg-white shadow-xs'
                          : 'border-rose-200/70 bg-white/60 hover:bg-white'
                      }`}
                    >
                      <Smartphone className="w-5 h-5 text-[#D90452] shrink-0" />
                      <div>
                        <div className="text-sm font-bold text-slate-900">{m.label}</div>
                        <div className="text-[11px] text-slate-500">{m.sub}</div>
                      </div>
                    </button>
                  ))}
                </div>

                {/* Merchant Receiver Number */}
                <div className="p-3.5 rounded-xl bg-white border border-rose-100 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-slate-500">
                      {feePaymentMethod === 'bkash' ? 'বিকাশ' : 'নগদ'} রিসিভার নম্বর
                    </div>
                    <div className="font-mono-num text-base font-bold text-slate-900 mt-0.5">
                      {merchantNumber}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyNumber()}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-[#C8102E] text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>{copiedNumber ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                  </button>
                </div>

                {/* Sender Phone & TrxID */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="fee-sender"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      প্রেরকের মোবাইল নম্বর *
                    </label>
                    <input
                      id="fee-sender"
                      type="tel"
                      inputMode="numeric"
                      maxLength={11}
                      value={feeSenderPhone}
                      onChange={(e) =>
                        setFeeSenderPhone(e.target.value.replace(/\D/g, '').slice(0, 11))
                      }
                      placeholder="01XXXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:border-[#E11D48] focus:outline-none text-sm font-mono-num"
                      required
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="fee-trxid"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Transaction ID (TrxID) *
                    </label>
                    <input
                      id="fee-trxid"
                      type="text"
                      value={feeTrxId}
                      onChange={(e) => setFeeTrxId(e.target.value.toUpperCase())}
                      placeholder="যেমন: BKA89X72LM"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white focus:border-[#E11D48] focus:outline-none text-sm font-mono-num"
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Application Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="text-xs font-bold text-[#C8102E] uppercase tracking-wider">
                    লোনের তথ্য
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">মূল পরিমাণ</span>
                    <span className="font-mono-num font-bold">{formatBdt(emi.principal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">মেয়াদ ও সুদ</span>
                    <span className="font-mono-num font-semibold">
                      {tenureMonths} মাস ({emi.annualInterestRate}%)
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">মাসিক কিস্তি</span>
                    <span className="font-mono-num font-bold text-[#C8102E]">
                      {formatBdt(emi.monthlyInstallment)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">মোট পরিশোধযোগ্য</span>
                    <span className="font-mono-num font-bold">{formatBdt(emi.totalPayable)}</span>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-2">
                  <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                    ডকুমেন্ট ও নমিনি
                  </div>
                  <div className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5">
                    <BadgeCheck className="w-4 h-4 shrink-0" />
                    <span>জামানত প্রয়োজন নেই (Collateral-Free)</span>
                  </div>
                  <div className="text-xs text-slate-600 truncate">
                    ডকুমেন্ট: {nidFrontName}, {nidBackName}, {selfieName}
                  </div>
                  <div className="text-xs text-slate-600">
                    নমিনি: <strong className="text-slate-800">{nomineeName}</strong> (
                    {nomineeRelation}) · <span className="font-mono-num">{nomineePhone}</span>
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(e) => setConfirmed(e.target.checked)}
                  className="w-4 h-4 mt-0.5 rounded border-slate-300 accent-[#D90452]"
                />
                <span className="text-xs text-slate-700 leading-relaxed">
                  আমি নিশ্চিত করছি যে প্রদত্ত এনআইডি, নমিনি এবং আবেদন ফি পেমেন্টের TrxID সঠিক। অনুমোদনের পর নির্ধারিত কিস্তি যথাসময়ে পরিশোধে সম্মত আছি।
                </span>
              </label>
            </div>
          )}

          {/* Wizard Navigation Footer */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError('');
                  setStep((s) => s - 1);
                }}
                disabled={submitting}
                className="min-h-[48px] px-4 sm:px-5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>পূর্ববর্তী</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="min-h-[48px] px-6 rounded-xl brand-button-gradient text-white font-semibold text-sm shadow-[0_8px_20px_rgba(217,4,82,0.22)] inline-flex items-center gap-2"
              >
                <span>পরবর্তী ধাপে যান</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSubmit()}
                disabled={submitting}
                className="min-h-[48px] px-7 rounded-xl brand-button-gradient text-white font-semibold text-sm shadow-[0_8px_20px_rgba(217,4,82,0.25)] disabled:opacity-60 inline-flex items-center gap-2"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>জমা হচ্ছে...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>আবেদন জমা দিন</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Live EMI & Application Fee Calculator Sidebar */}
        <aside className="xl:col-span-4 rounded-[20px] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.05)] border border-slate-100 space-y-4 xl:sticky xl:top-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">কিস্তি ও ফি হিসাব</h3>
            <span className="text-[11px] font-mono-num font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-[#C8102E]">
              {emi.annualInterestRate}% বার্ষিক
            </span>
          </div>

          <div className="p-4 rounded-2xl brand-hero-gradient text-white">
            <div className="text-xs text-rose-100">আনুমানিক মাসিক কিস্তি (EMI)</div>
            <div data-testid="live-emi-value" className="font-mono-num text-3xl font-bold mt-1">
              {formatBdt(emi.monthlyInstallment)}
            </div>
            <div className="text-[11px] text-rose-100/90 mt-1">
              {tenureMonths} টি মাসিক কিস্তিতে পরিশোধযোগ্য
            </div>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">মূল লোনের পরিমাণ</span>
              <span className="font-mono-num font-bold text-slate-900">
                {formatBdt(emi.principal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">মোট সার্ভিস চার্জ / সুদ</span>
              <span className="font-mono-num font-semibold text-slate-700">
                {formatBdt(emi.totalInterest)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">মোট পরিশোধযোগ্য</span>
              <span className="font-mono-num font-bold text-slate-900">
                {formatBdt(emi.totalPayable)}
              </span>
            </div>
            <div className="pt-2.5 border-t border-slate-100 flex justify-between">
              <span className="text-slate-600 font-semibold">আবেদন ফি (বিকাশ/নগদ)</span>
              <span className="font-mono-num font-bold text-[#C8102E]">
                {formatBdt(emi.applicationFee)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-700 font-semibold">সম্ভাব্য প্রাপ্তি (ওয়ালেটে)</span>
              <span className="font-mono-num font-bold text-emerald-700">
                {formatBdt(emi.netDisbursement)}
              </span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100 text-[11px] text-emerald-900 leading-relaxed">
            <strong>জামানতবিহীন সুবিধা:</strong> এই লোনের জন্য কোনো সোনা, জমি বা গাড়ির জামানত লাগবে না। আবেদন ফি যাচাই ও অনুমোদনের পর সম্পূর্ণ লোন ব্যালেন্সে যুক্ত হবে।
          </div>
        </aside>
      </div>
    </div>
  );
}
