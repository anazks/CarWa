import { useNavigate } from "react-router-dom";
import { ArrowRight, Clock, MapPin, ShieldCheck, Sparkles, Zap } from "lucide-react";
import Button from "../ui/Button";

const TRUST = [
  { icon: Zap, label: "Live slot availability" },
  { icon: ShieldCheck, label: "Razorpay secured" },
  { icon: Clock, label: "Zero waiting" },
];

const STATS = [
  { value: "60s", label: "Average booking time" },
  { value: "24/7", label: "Online reservations" },
  { value: "3", label: "Vehicle categories" },
  { value: "100%", label: "Secure payments" },
];

function Banner() {
  const navigate = useNavigate();
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section className="relative isolate overflow-hidden bg-ink-950 text-white">
      {/* Background */}
      <div className="bg-grid absolute inset-0 -z-10 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="absolute -top-40 left-1/2 -z-10 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-brand-600/40 blur-[140px]" />
      <div className="absolute -bottom-48 -right-24 -z-10 h-96 w-96 rounded-full bg-accent-500/20 blur-[120px]" />

      <div className="mx-auto max-w-5xl px-4 pt-20 pb-14 text-center sm:px-6 sm:pt-28 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-accent-200 backdrop-blur animate-fade-up">
          <Sparkles className="h-3.5 w-3.5" />
          Book your wash online · Skip the queue
        </span>

        <h1 className="mt-6 text-4xl leading-[1.1] font-extrabold tracking-tight text-white animate-fade-up [animation-delay:60ms] sm:text-5xl lg:text-6xl">
          A spotless ride,
          <br className="hidden sm:block" /> <span className="text-gradient">on your schedule.</span>
        </h1>

        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-300 animate-fade-up [animation-delay:120ms] sm:text-lg">
          Find trusted wash centers nearby, check live slot availability for your car, bike, or heavy vehicle, and book
          in seconds.
        </p>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 animate-fade-up [animation-delay:180ms] sm:flex-row">
          <Button size="lg" variant="accent" onClick={() => scrollTo("nearby")} leftIcon={<MapPin className="h-4 w-4" />}>
            Find washes near me
          </Button>
          <Button
            size="lg"
            variant="ghost"
            className="border border-white/15 text-white hover:bg-white/10 hover:text-white"
            onClick={() => navigate("/services")}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            View services
          </Button>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-300">
          {TRUST.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2 font-medium">
              <Icon className="h-4 w-4 text-accent-400" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Stats strip */}
      <div className="border-t border-white/10 bg-white/[0.03] backdrop-blur">
        <dl className="mx-auto grid max-w-5xl grid-cols-2 divide-white/10 px-4 sm:px-6 md:grid-cols-4 md:divide-x lg:px-8">
          {STATS.map((s) => (
            <div key={s.label} className="px-4 py-6 text-center">
              <dt className="text-xs font-medium tracking-wide text-slate-400 uppercase">{s.label}</dt>
              <dd className="mt-1 text-2xl font-extrabold text-white">{s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export default Banner;
