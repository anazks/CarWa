import { useNavigate } from "react-router-dom";
import { ArrowRight, Clock, MapPin, ShieldCheck, Zap } from "lucide-react";
import Button from "../ui/Button";

const TRUST = [
  { icon: Zap, label: "Live slot availability" },
  { icon: ShieldCheck, label: "Razorpay secured" },
  { icon: Clock, label: "Zero waiting" },
];

function Banner() {
  const navigate = useNavigate();
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <section className="border-b border-slate-200/80 bg-gradient-to-b from-brand-50/70 via-white to-white">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center sm:px-6 sm:py-24 lg:px-8">
        <span className="inline-flex items-center gap-2 rounded-full bg-brand-100/70 px-3.5 py-1 text-xs font-semibold text-brand-800">
          Book your wash online · Skip the queue
        </span>

        <h1 className="mt-5 text-4xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
          A spotless ride,{" "}
          <span className="text-brand-600">on your schedule.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-xl text-base leading-relaxed text-slate-500 sm:text-lg">
          Find nearby wash centers, check live slot availability for your car, bike, or heavy vehicle, and book in seconds.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button size="lg" onClick={() => scrollTo("nearby")} leftIcon={<MapPin className="h-4 w-4" />}>
            Find washes near me
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => navigate("/services")}
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            View services
          </Button>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-slate-600">
          {TRUST.map(({ icon: Icon, label }) => (
            <div key={label} className="flex items-center gap-2 font-medium">
              <Icon className="h-4 w-4 text-brand-600" />
              <span>{label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Banner;
