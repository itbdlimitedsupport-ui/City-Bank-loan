export function LoanApplyTileIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      {/* Spark lines */}
      <path d="M16 24L11 21M48 24L53 21M18 16L15 12M46 16L49 12" stroke="#F59E0B" strokeWidth="2.4" strokeLinecap="round" />
      {/* Money bag */}
      <path
        d="M27 16C25 13 24 10 27 10H37C40 10 39 13 37 16H27Z"
        fill="#EA580C"
      />
      <rect x="26" y="15" width="12" height="3.5" rx="1.75" fill="#C2410C" />
      <path
        d="M26 18.5C19 22 17 29.5 19.5 36.5C21.2 41.2 26 42.5 32 42.5C38 42.5 42.8 41.2 44.5 36.5C47 29.5 45 22 38 18.5H26Z"
        fill="url(#bagGrad)"
      />
      {/* Taka symbol on bag */}
      <text
        x="32"
        y="35"
        textAnchor="middle"
        fill="#FFF7ED"
        fontSize="16"
        fontWeight="700"
        fontFamily="Hind Siliguri, sans-serif"
      >
        ৳
      </text>
      {/* Supportive hand */}
      <path
        d="M12 43.5C12 41.8 13.4 40.5 15.1 40.5H21.5L26 43.5H39.5C41.8 43.5 44.5 41.2 47.5 40.2C49.5 39.5 51.5 40.8 51.5 42.6C51.5 44 50.6 45.2 49.3 45.8L37.5 51.4C35.2 52.5 32.6 52.8 30.1 52.3L16 49.5C13.7 49 12 47 12 44.6V43.5Z"
        fill="url(#handGrad)"
      />
      <defs>
        <linearGradient id="bagGrad" x1="20" y1="18" x2="44" y2="42" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FBBF24" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
        <linearGradient id="handGrad" x1="12" y1="41" x2="51" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FB923C" />
          <stop offset="1" stopColor="#EA580C" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function CashOutTileIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="15" fill="url(#cashoutGrad)" />
      {/* ATM Slot */}
      <rect x="17" y="18" width="30" height="5" rx="2.5" fill="#FFFFFF" />
      <rect x="20" y="20" width="24" height="2" rx="1" fill="#B91C1C" />
      {/* Dispensed banknote with Taka */}
      <path
        d="M22 22H42V44.5L39 42.5L36 44.5L32 42.5L28 44.5L25 42.5L22 44.5V22Z"
        fill="#FFFFFF"
      />
      <circle cx="32" cy="32.5" r="7" stroke="#E11D48" strokeWidth="2" />
      <text
        x="32"
        y="36.5"
        textAnchor="middle"
        fill="#E11D48"
        fontSize="11.5"
        fontWeight="700"
        fontFamily="Hind Siliguri, sans-serif"
      >
        ৳
      </text>
      <defs>
        <linearGradient id="cashoutGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F43F5E" />
          <stop offset="1" stopColor="#DC2626" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function MyLoansTileIcon({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
      <rect x="6" y="6" width="52" height="52" rx="15" fill="url(#bankGrad)" />
      {/* Roof */}
      <path d="M32 14L49 25H15L32 14Z" fill="#FFFFFF" />
      <circle cx="32" cy="21" r="3.4" fill="#1D4ED8" />
      <text
        x="32"
        y="23.2"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="6.5"
        fontWeight="700"
      >
        ৳
      </text>
      {/* Pillars */}
      <rect x="19" y="27" width="4.5" height="16" rx="1.5" fill="#EFF6FF" />
      <rect x="29.75" y="27" width="4.5" height="16" rx="1.5" fill="#EFF6FF" />
      <rect x="40.5" y="27" width="4.5" height="16" rx="1.5" fill="#EFF6FF" />
      {/* Base */}
      <rect x="15" y="44.5" width="34" height="4.5" rx="2" fill="#FFFFFF" />
      <rect x="22" y="48.5" width="20" height="2" rx="1" fill="#FDE047" />
      <defs>
        <linearGradient id="bankGrad" x1="6" y1="6" x2="58" y2="58" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="0.5" stopColor="#2563EB" />
          <stop offset="1" stopColor="#1D4ED8" />
        </linearGradient>
      </defs>
    </svg>
  );
}
