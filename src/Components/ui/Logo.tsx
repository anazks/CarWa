import { Link } from "react-router-dom";
import { BRAND } from "../../config/brand";

export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="bmw-logo" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b3463" />
          <stop offset="1" stopColor="#154f92" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#bmw-logo)" />
      <path
        d="M32 13c0 0-13.5 15-13.5 24.5a13.5 13.5 0 0 0 27 0C45.5 28 32 13 32 13z"
        fill="#ffffff"
      />
      <path
        d="M25.5 38.5a6.5 6.5 0 0 0 6.5 6.5"
        stroke="#154f92"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M47 13l1.3 3.2L51.5 17.5l-3.2 1.3L47 22l-1.3-3.2L42.5 17.5l3.2-1.3z"
        fill="#5eead4"
      />
    </svg>
  );
}

export default function Logo({ to = "/", dark = false, subtitle }: { to?: string; dark?: boolean; subtitle?: string }) {
  return (
    <Link to={to} className="flex items-center gap-2.5">
      <LogoMark />
      <div className="leading-tight">
        <span className={`block text-lg font-extrabold tracking-tight ${dark ? "text-white" : "text-slate-900"}`}>{BRAND.name}</span>
        {subtitle && <span className={`block text-[11px] font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>{subtitle}</span>}
      </div>
    </Link>
  );
}
