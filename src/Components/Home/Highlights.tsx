import { ArrowRight, CalendarClock, CreditCard, MapPinned, Store } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import carImg from "../../assets/images/carCard.jpg";
import bikeImg from "../../assets/images/bikeCard.jpg";
import heavyImg from "../../assets/images/heavyCard.jpg";

const STEPS = [
  { icon: MapPinned, title: "1. Pick a center", text: "Choose a nearby wash center with prices and hours up front." },
  { icon: CalendarClock, title: "2. Choose your slot", text: "Pick your vehicle, services, and an available time slot." },
  { icon: CreditCard, title: "3. Book & arrive", text: "Pay online securely and drive straight in at your time." },
];

const VEHICLES = [
  { label: "Cars & SUVs", text: "Foam wash, interior vacuum, polish and detailing.", img: carImg },
  { label: "Bikes & Scooters", text: "Quick wash, chain clean and shine for two-wheelers.", img: bikeImg },
  { label: "Heavy Vehicles", text: "High-pressure wash for trucks, buses and vans.", img: heavyImg },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-16 bg-[#f6f8fb] py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold tracking-wider text-brand-600 uppercase">How it works</p>
          <h2 className="mt-2 text-2xl font-extrabold text-slate-900 sm:text-3xl">Three simple steps</h2>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-soft transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-600 to-accent-500 text-white shadow-glow">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
              <p className="mt-1.5 text-sm text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function VehicleTypes() {
  const navigate = useNavigate();
  return (
    <section className="border-t border-slate-100 bg-white py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold tracking-wider text-brand-600 uppercase">Vehicles</p>
            <h2 className="mt-1.5 text-2xl font-extrabold text-slate-900 sm:text-3xl">Care for every ride</h2>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate("/services")} rightIcon={<ArrowRight className="h-4 w-4" />}>
            Explore services
          </Button>
        </div>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {VEHICLES.map((v) => (
            <button
              key={v.label}
              type="button"
              onClick={() => navigate("/services")}
              className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white text-left transition hover:border-brand-300 hover:shadow-soft"
            >
              <div className="flex h-40 items-center justify-center bg-slate-50">
                <img src={v.img} alt={v.label} className="h-32 object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
              </div>
              <div className="p-5">
                <h3 className="text-base font-bold text-slate-900">{v.label}</h3>
                <p className="mt-1 text-sm text-slate-500">{v.text}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function OwnerCta() {
  const navigate = useNavigate();
  return (
    <section className="bg-slate-50 py-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-6 relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-800 via-brand-700 to-brand-900 p-8 text-white shadow-lift sm:flex-row sm:items-center sm:p-10">
          <div className="max-w-xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-wide text-accent-300 uppercase">
              <Store className="h-3.5 w-3.5" /> For wash center owners
            </span>
            <h2 className="mt-2 text-2xl font-extrabold text-white sm:text-3xl">List your wash center</h2>
            <p className="mt-2 text-sm text-brand-100 sm:text-base">
              Set your services, working hours, and vehicle slot capacity to start accepting online bookings.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Button variant="accent" onClick={() => navigate("/owner/register")} rightIcon={<ArrowRight className="h-4 w-4" />}>
              Get started
            </Button>
            <Button variant="ghost" className="border border-white/20 text-white hover:bg-white/10 hover:text-white" onClick={() => navigate("/owner/login")}>
              Owner sign in
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
