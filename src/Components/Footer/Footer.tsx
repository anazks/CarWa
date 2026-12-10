import { Link } from "react-router-dom";
import { Mail, Phone, ShieldCheck } from "lucide-react";
import Logo from "../ui/Logo";
import { BRAND } from "../../config/brand";

const COLUMNS = [
  {
    title: "Customers",
    links: [
      { label: "Find a wash", to: "/#nearby" },
      { label: "Services", to: "/services" },
      { label: "My bookings", to: "/history" },
      { label: "Create account", to: "/register" },
    ],
  },
  {
    title: "Business",
    links: [
      { label: "List your center", to: "/owner/register" },
      { label: "Owner sign in", to: "/owner/login" },
      { label: "Owner dashboard", to: "/owner" },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr] lg:px-8">
        <div className="max-w-xs">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            {BRAND.tagline}. Discover trusted wash centers nearby and reserve your slot instantly.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-4 w-4" />
            Payments secured by Razorpay
          </div>
        </div>

        {COLUMNS.map((col) => (
          <div key={col.title}>
            <h4 className="text-sm font-bold">{col.title}</h4>
            <ul className="mt-4 space-y-3">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-sm text-slate-500 transition hover:text-brand-600">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}

        <div>
          <h4 className="text-sm font-bold">Support</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-500">
            <li className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-slate-400" />
              <a href={`mailto:${BRAND.supportEmail}`} className="hover:text-brand-600">
                {BRAND.supportEmail}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-slate-400" />
              <a href={`tel:${BRAND.supportPhone.replace(/\s/g, "")}`} className="hover:text-brand-600">
                {BRAND.supportPhone}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {BRAND.name}. All rights reserved.</p>
          <p>Made for car lovers in India 🇮🇳</p>
        </div>
      </div>
    </footer>
  );
}
