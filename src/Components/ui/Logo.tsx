import { Link } from "react-router-dom";
import { BRAND } from "../../config/brand";
import { LOGO_BLUE, LOGO_NAVY, LOGO_PATHS, LOGO_VIEWBOX, MARK_VIEWBOX } from "./logoPaths";

// The logo blue is too dim on navy, so dark backgrounds get a lighter one.
const BLUE_ON_DARK = "#3d91ff";

function Pin({ blue = LOGO_BLUE }: { blue?: string }) {
  return (
    <>
      <path d={LOGO_PATHS.pin} fill={blue} />
      <path d={LOGO_PATHS.car} fill="#ffffff" />
      <path d={LOGO_PATHS.carDetails} fill={blue} />
    </>
  );
}

/** The car-in-a-pin symbol on its own. */
export function LogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox={MARK_VIEWBOX} className={className} aria-hidden="true">
      <Pin />
    </svg>
  );
}

/** The full wordmark. `dark` turns the navy letters white and lightens the blue for dark backgrounds. */
export default function Logo({ to = "/", dark = false, subtitle }: { to?: string; dark?: boolean; subtitle?: string }) {
  const blue = dark ? BLUE_ON_DARK : LOGO_BLUE;
  return (
    <Link to={to} aria-label={BRAND.name} className="inline-block shrink-0">
      <svg viewBox={LOGO_VIEWBOX} className="block h-9 w-auto" aria-hidden="true">
        <path d={LOGO_PATHS.bookMy} fill={dark ? "#ffffff" : LOGO_NAVY} fillRule="evenodd" />
        <Pin blue={blue} />
        <path d={LOGO_PATHS.wash} fill={blue} fillRule="evenodd" />
        <path d={LOGO_PATHS.splash} fill={blue} />
      </svg>
      {subtitle && <span className={`mt-0.5 block text-[11px] leading-none font-medium ${dark ? "text-slate-400" : "text-slate-500"}`}>{subtitle}</span>}
    </Link>
  );
}
