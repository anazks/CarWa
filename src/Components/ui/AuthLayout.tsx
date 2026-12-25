import type { ReactNode } from "react";
import { CheckCircle2, Star } from "lucide-react";
import Logo from "./Logo";
import { BRAND } from "../../config/brand";

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
  audience?: "customer" | "owner";
};

const COPY = {
  customer: {
    heading: "Your car deserves a spotless finish.",
    points: [
      "Live slot availability at centers near you",
      "Reserve with a small deposit, pay the rest later",
      "Track every booking in one place",
    ],
    quote: "Booked a full detail in under a minute. The slot was ready the moment I arrived.",
    author: "Arjun M., Kochi",
  },
  owner: {
    heading: "Run your wash center on autopilot.",
    points: [
      "Accept online bookings around the clock",
      "Manage services, pricing and working hours",
      "Get paid securely through Razorpay",
    ],
    quote: "Our weekend slots now fill up two days in advance. No more phone tag.",
    author: "Sparkle Auto Spa, Owner",
  },
};

export default function AuthLayout({ title, subtitle, children, footer, audience = "customer" }: AuthLayoutProps) {
  const copy = COPY[audience];

  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-ink-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_top_left,black_30%,transparent_75%)]" />
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-brand-600/40 blur-[120px]" />
        <div className="absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-accent-500/25 blur-[120px]" />

        <div className="relative">
          <Logo dark to={audience === "owner" ? "/owner/login" : "/"} subtitle={audience === "owner" ? "for Business" : undefined} />
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight text-white">{copy.heading}</h2>
          <ul className="mt-8 space-y-4">
            {copy.points.map((p) => (
              <li key={p} className="flex items-start gap-3 text-slate-300">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-accent-400" />
                {p}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative max-w-md rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur">
          <div className="mb-3 flex gap-0.5 text-amber-400">
            {Array.from({ length: 5 }).map((_, i) => (
              <Star key={i} className="h-4 w-4 fill-current" />
            ))}
          </div>
          <blockquote className="text-slate-200">“{copy.quote}”</blockquote>
          <figcaption className="mt-3 text-sm text-slate-400">{copy.author}</figcaption>
        </figure>
      </aside>

      {/* Form panel */}
      <main className="flex flex-col px-6 py-8 sm:px-10">
        <div className="lg:hidden">
          <Logo to={audience === "owner" ? "/owner/login" : "/"} />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <div className="mb-8 animate-fade-up">
            <h1 className="text-3xl font-extrabold">{title}</h1>
            <p className="mt-2 text-slate-500">{subtitle}</p>
          </div>
          <div className="animate-fade-up [animation-delay:80ms]">{children}</div>
          {footer && <div className="mt-8 text-center text-sm text-slate-500">{footer}</div>}
        </div>
        <p className="text-center text-xs text-slate-400">
          © {new Date().getFullYear()} {BRAND.name}. All rights reserved.
        </p>
      </main>
    </div>
  );
}
