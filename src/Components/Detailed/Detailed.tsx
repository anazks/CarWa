import { useState, useEffect, useMemo, useCallback, useRef, type ReactNode } from "react"
import {
  MapPin, Clock, Phone, ArrowLeft, CalendarDays, CheckCircle2, Globe, Crown, X, Car, Bike, Truck,
  Building2, Home as HomeIcon, Repeat, ShieldCheck, Sunrise, Sun, Lock, Check, Image as ImageIcon, Search,
} from "lucide-react"
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet"
import { useParams, useNavigate } from "react-router-dom"
import { getShopDetails, getShopServices, getAvailbleSlots } from '../../Api/Shop'
import { createBooking, createOrder, verifyPayment } from '../../Api/Booking'
import { CATEGORY_LABEL, priceFor, shopCategories, subTypeLabel, type Category, type VehicleCategory } from '../../utils/vehiclePricing'
import { useAuth } from '../../Context/UserContext'
import Button from "../ui/Button"
import { Badge, EmptyState, PageLoader } from "../ui/Feedback"

import "leaflet/dist/leaflet.css"

// Constants
const DEFAULT_VEHICLE_TYPES = ["Car", "Bike", "Heavy Vehicle"] as const
const DEFAULT_TIME_SLOTS = {
  morning: [
    { time: "9:00 AM", availableSlots: 5 },
    { time: "10:00 AM", availableSlots: 4 },
    { time: "11:00 AM", availableSlots: 3 },
  ],
  afternoon: [
    { time: "12:00 PM", availableSlots: 6 },
    { time: "2:00 PM", availableSlots: 4 },
    { time: "4:00 PM", availableSlots: 2 },
  ],
} as const
const DEFAULT_PICK_DROP = false
const DEFAULT_WASH_HOME = false
const SLOT_BOOKING_AMOUNT = 50

const VEHICLE_ICONS: Record<string, typeof Car> = { Car, Bike, "Heavy Vehicle": Truck }

// Types
type ShopService = { _id: string; name: string; time: number; vehicleType: string[]; raw: any }
type SelectedService = { id: string; name: string; price: number; duration: number }
type TimeSlot = { time: string; availableSlots: number }
type TimeSlots = { morning: readonly TimeSlot[]; afternoon: readonly TimeSlot[] }
type FreeSlot = { from: string; to: string }
type PaymentOption = 'slot' | 'full'
type ServiceType = "center" | "pickDrop" | "home"
type RazorpayResponse = {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

// Declare Razorpay type
declare global {
  interface Window {
    Razorpay: any;
  }
}

const SERVICE_TYPE_LABEL: Record<ServiceType, string> = { center: "At center", pickDrop: "Pick & drop", home: "At home" }

const todayISO = () => {
  const d = new Date()
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset())
  return d.toISOString().split("T")[0]
}

const prettyDate = (iso: string) =>
  iso ? new Date(iso + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : ""

/* ============================== Sub-components ============================== */

const NotFound = ({ onBack }: { onBack: () => void }) => (
  <div className="mx-auto max-w-lg px-4 py-20">
    <EmptyState
      icon={<Search />}
      title="We couldn't find this wash center"
      description="It may have been removed or the link is incorrect."
      action={<Button onClick={onBack}>Back to centers</Button>}
    />
  </div>
)

const ShopHero = ({ center, onBack }: { center: any; onBack: () => void }) => {
  const primaryImage = center.media?.[0]?.url || center.ProfileImage

  return (
    <section className="border-b border-slate-200/80 bg-white">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 transition hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" /> Back to centers
        </button>

        <div className="mt-5 flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {center.IsPremium && (
                <Badge tone="premium" icon={<Crown />}>Premium partner</Badge>
              )}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Verified center
              </span>
            </div>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
              {center.ShopName}
            </h1>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500">
              <span className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-brand-600" />
                {center.ExactLocation}, {center.City}
              </span>
              {center.Timing && (
                <span className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-brand-600" />
                  {center.Timing}
                </span>
              )}
              {center.Mobile && (
                <a href={`tel:${center.Mobile}`} className="flex items-center gap-1.5 hover:text-brand-600">
                  <Phone className="h-4 w-4 text-brand-600" />
                  {center.Mobile}
                </a>
              )}
            </div>
          </div>

          {primaryImage && (
            <div className="h-28 w-full shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 md:h-28 md:w-44">
              <img
                src={primaryImage}
                alt={center.ShopName}
                className="h-full w-full object-cover"
                onError={(e) => { e.currentTarget.style.display = 'none' }}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

const InfoTile = ({ icon: Icon, label, children }: { icon: any; label: string; children: ReactNode }) => (
  <div className="flex items-start gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-600 shadow-sm">
      <Icon className="h-5 w-5" />
    </span>
    <div className="min-w-0">
      <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
      <div className="mt-0.5 truncate text-sm font-semibold text-slate-800">{children}</div>
    </div>
  </div>
)

const ShopInfo = ({ center }: { center: any }) => (
  <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
    <h2 className="text-lg font-bold">About this center</h2>
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      <InfoTile icon={MapPin} label="Address">{center.ExactLocation}, {center.City}</InfoTile>
      <InfoTile icon={Clock} label="Opening hours">{center.Timing || "—"}</InfoTile>
      <InfoTile icon={Phone} label="Contact">
        {center.Mobile ? <a href={`tel:${center.Mobile}`} className="hover:text-brand-600">{center.Mobile}</a> : "—"}
      </InfoTile>
      {center.website && (
        <InfoTile icon={Globe} label="Website">
          <a
            href={center.website.startsWith("http") ? center.website : `https://${center.website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-600 hover:underline"
          >
            Visit website
          </a>
        </InfoTile>
      )}
    </div>
  </div>
)

const Gallery = ({ media }: { media: any[] }) => {
  if (!media || media.length <= 1) return null
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-soft">
      <h2 className="flex items-center gap-2 text-lg font-bold"><ImageIcon className="h-5 w-5 text-brand-600" />Gallery</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {media.slice(1, 5).map((item, index) => (
          <div key={item._id || index} className="group relative aspect-square overflow-hidden rounded-xl bg-slate-100">
            <img src={item.url} alt={item.title || 'Gallery image'} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
            {item.title && (
              <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/70 to-transparent p-2.5 opacity-0 transition-opacity group-hover:opacity-100">
                <p className="text-xs font-semibold text-white">{item.title}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

const ShopMap = ({ center }: { center: any }) => {
  const lat = center.ExactLocationCoord?.coordinates?.[1] || 0
  const lng = center.ExactLocationCoord?.coordinates?.[0] || 0

  if (!center.ExactLocationCoord || (lat === 0 && lng === 0)) return null

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
      <div className="flex items-center justify-between p-6 pb-4">
        <h2 className="text-lg font-bold">Location</h2>
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className="text-sm font-semibold text-brand-600 hover:text-brand-700"
        >
          Get directions →
        </a>
      </div>
      <div className="relative z-0 h-72">
        <MapContainer center={[lat, lng]} zoom={15} className="h-full w-full" scrollWheelZoom={false}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Marker position={[lat, lng]}>
            <Popup>{center.ShopName}</Popup>
          </Marker>
        </MapContainer>
      </div>
    </div>
  )
}

const Step = ({ n, title, done, children, hint }: { n: number; title: string; done?: boolean; children: ReactNode; hint?: string }) => (
  <div className="border-b border-slate-100 px-5 py-5 last:border-b-0 sm:px-6">
    <div className="mb-3.5 flex items-center gap-3">
      <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition ${done ? "bg-emerald-500 text-white" : "bg-slate-900 text-white"}`}>
        {done ? <Check className="h-4 w-4" /> : n}
      </span>
      <h3 className="text-[15px] font-bold">{title}</h3>
      {hint && <span className="ml-auto text-xs font-medium text-slate-400">{hint}</span>}
    </div>
    {children}
  </div>
)

const VehicleSelector = ({ categories, vehicle, subType, onChange, onSubTypeChange, fromPrice }: {
  categories: VehicleCategory[];
  vehicle: string;
  subType: string;
  onChange: (v: string) => void;
  onSubTypeChange: (s: string) => void;
  fromPrice: (category: string, subType: string) => number | null;
}) => {
  const current = categories.find((c) => c.category === vehicle)
  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${categories.length >= 3 ? "grid-cols-3" : categories.length === 2 ? "grid-cols-2" : "grid-cols-1"}`}>
        {categories.map(({ category: v }) => {
          const Icon = VEHICLE_ICONS[v]
          const active = vehicle === v
          return (
            <button
              key={v}
              onClick={() => onChange(v)}
              className={`flex flex-col items-center gap-1.5 rounded-xl border-2 px-2 py-3 text-xs font-semibold transition ${
                active ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-600 hover:border-slate-300"
              }`}
            >
              <Icon className="h-5 w-5" />
              {v === "Heavy Vehicle" ? "Heavy" : v}
            </button>
          )
        })}
      </div>

      {current && current.subTypes.length > 0 && (
        <div>
          <p className="mb-2 text-xs font-semibold text-slate-600">
            Which {CATEGORY_LABEL[current.category as Category].toLowerCase()} do you have?
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {current.subTypes.map((st) => {
              const active = subType === st.name
              const from = fromPrice(current.category, st.name)
              return (
                <button
                  key={st.name}
                  onClick={() => onSubTypeChange(st.name)}
                  className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 text-left transition ${
                    active ? "border-brand-600 bg-brand-50" : "border-slate-200 hover:border-slate-300"
                  }`}
                >
                  <span className="min-w-0">
                    <span className={`block truncate text-sm font-semibold ${active ? "text-brand-700" : "text-slate-800"}`}>{st.name}</span>
                    {st.note && <span className="block text-xs text-slate-500">{st.note}</span>}
                  </span>
                  {from !== null && <span className="shrink-0 text-xs font-semibold text-slate-500">from ₹{from}</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

const ServicesList = ({ services: availableServices, selectedServices, onToggle, vehicle, subType, needsSubType }: {
  services: ShopService[];
  selectedServices: SelectedService[];
  onToggle: (service: SelectedService) => void;
  vehicle: string;
  subType: string;
  needsSubType: boolean
}) => {
  const filtered = useMemo(() =>
    availableServices
      .map((s) => ({ ...s, price: priceFor(s.raw, vehicle, subType) }))
      .filter((s): s is ShopService & { price: number } => s.price !== null),
  [availableServices, vehicle, subType])

  if (needsSubType) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-500">
        Pick your {vehicle === "Heavy Vehicle" ? "vehicle" : vehicle.toLowerCase()} type above to see prices.
      </div>
    )
  }

  if (filtered.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 py-6 text-center text-sm text-slate-500">
        No services offered for {vehicle.toLowerCase()} yet.
      </div>
    )
  }

  return (
    <div className="no-scrollbar max-h-72 space-y-2 overflow-y-auto">
      {filtered.map((s) => {
        const selected = selectedServices.some(ss => ss.id === s._id)
        return (
          <label
            key={s._id}
            className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 p-3.5 transition ${
              selected ? "border-brand-600 bg-brand-50/60" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <input
              type="checkbox"
              checked={selected}
              onChange={() => onToggle({ id: s._id, name: s.name, price: s.price, duration: s.time })}
              className="sr-only"
            />
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2 transition ${selected ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 bg-white"}`}>
              {selected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><Clock className="h-3 w-3" />{s.time} min</p>
            </div>
            <span className="text-sm font-bold text-slate-900">₹{s.price}</span>
          </label>
        )
      })}
    </div>
  )
}

const DateTimePicker = ({
  date,
  time,
  onDateChange,
  onTimeChange,
  timeSlots,
  loadingSlots,
  servicesSelected
}: {
  date: string;
  time: string;
  onDateChange: (d: string) => void;
  onTimeChange: (t: string) => void;
  timeSlots: TimeSlots;
  loadingSlots: boolean;
  servicesSelected: boolean
}) => (
  <div className="space-y-4">
    <div className="relative">
      <CalendarDays className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        type="date"
        value={date}
        min={todayISO()}
        onChange={(e) => onDateChange(e.target.value)}
        className="h-11 w-full rounded-xl border border-slate-200 pr-3 pl-10 text-sm font-medium text-slate-900 outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
      />
    </div>

    {loadingSlots ? (
      <div className="grid grid-cols-3 gap-2">
        {Array.from({ length: 6 }).map((_, i) => <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-100" />)}
      </div>
    ) : date && servicesSelected ? (
      <div className="space-y-4">
        {(['morning', 'afternoon'] as const).map((period) => {
          const periodSlots = timeSlots[period]
          const PeriodIcon = period === "morning" ? Sunrise : Sun
          return (
            <div key={period}>
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-400 uppercase">
                <PeriodIcon className="h-3.5 w-3.5" />
                {period === "morning" ? "Morning" : "Afternoon & evening"}
              </p>
              {!periodSlots || periodSlots.length === 0 ? (
                <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">No slots available</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {periodSlots.map((slot) => {
                    const full = slot.availableSlots === 0
                    const active = time === slot.time
                    return (
                      <button
                        key={slot.time}
                        onClick={() => onTimeChange(slot.time)}
                        disabled={full}
                        className={`flex flex-col items-center justify-center rounded-xl border px-2 py-2 text-center transition ${
                          active
                            ? "border-brand-600 bg-brand-600 text-white shadow-sm"
                            : full
                              ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through"
                              : "border-slate-200 text-slate-700 hover:border-brand-400 hover:bg-brand-50/40"
                        }`}
                      >
                        <span className="text-xs font-bold">{slot.time}</span>
                        <span className={`text-[10px] ${active ? "text-brand-100" : "text-slate-400"}`}>
                          {slot.availableSlots} left
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    ) : (
      <p className="rounded-xl bg-slate-50 px-4 py-3 text-xs text-slate-500">
        {servicesSelected ? "Pick a date to see open time slots." : "Select at least one service, then pick a date to see open time slots."}
      </p>
    )}
  </div>
)

const ServiceTypeSelector = ({ type, pickAndDrop, washAtHome, onChange }: {
  type: ServiceType;
  pickAndDrop: boolean;
  washAtHome: boolean;
  onChange: (t: ServiceType) => void
}) => {
  const options = [
    { key: "center" as const, label: "At center", sub: "Drive in to the facility", icon: Building2, show: true },
    { key: "pickDrop" as const, label: "Pick & drop", sub: "We collect and return", icon: Repeat, show: pickAndDrop },
    { key: "home" as const, label: "At home", sub: "We come to you", icon: HomeIcon, show: washAtHome },
  ].filter(o => o.show)

  return (
    <div className="grid gap-2">
      {options.map(({ key, label, sub, icon: Icon }) => {
        const active = type === key
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            className={`flex items-center gap-3 rounded-xl border-2 p-3 text-left transition ${
              active ? "border-brand-600 bg-brand-50/60" : "border-slate-200 hover:border-slate-300"
            }`}
          >
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${active ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500"}`}>
              <Icon className="h-4 w-4" />
            </span>
            <div className="flex-1">
              <p className="text-sm font-semibold text-slate-900">{label}</p>
              <p className="text-xs text-slate-500">{sub}</p>
            </div>
            {active && <CheckCircle2 className="h-5 w-5 text-brand-600" />}
          </button>
        )
      })}
    </div>
  )
}

const SummaryRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-start justify-between gap-4 text-sm">
    <span className="text-slate-500">{label}</span>
    <span className="text-right font-semibold text-slate-900">{value}</span>
  </div>
)

// Confirmation Modal
const ConfirmationModal = ({
  isOpen,
  onClose,
  onConfirm,
  center,
  vehicle,
  selectedServices,
  date,
  time,
  serviceType,
  totalPrice,
  totalTime,
  paymentOption,
  onPaymentOptionChange
}: {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  center: any;
  vehicle: string;
  selectedServices: SelectedService[];
  date: string;
  time: string;
  serviceType: ServiceType;
  totalPrice: number;
  totalTime: number;
  paymentOption: PaymentOption;
  onPaymentOptionChange: (option: PaymentOption) => void;
}) => {
  if (!isOpen) return null

  // Only the advance is paid online; the balance is paid at the center.
  const slotAmount = Math.min(SLOT_BOOKING_AMOUNT, totalPrice)
  const selectedAmount = slotAmount
  const remaining = Math.max(totalPrice - slotAmount, 0)

  const payOptions: { key: PaymentOption; title: string; sub: string; amount: number }[] = [
    {
      key: "slot",
      title: "Advance to reserve your slot",
      sub: remaining > 0 ? `Pay the balance of ₹${remaining} at the center` : "Nothing more to pay at the center",
      amount: slotAmount,
    },
  ]

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-950/60 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white shadow-2xl animate-fade-up sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-100 bg-white/95 px-6 py-4 backdrop-blur">
          <div>
            <h2 id="confirm-title" className="text-lg font-bold">Review & pay</h2>
            <p className="text-xs text-slate-500">{center.ShopName}</p>
          </div>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="space-y-3 rounded-2xl bg-slate-50 p-4">
            <SummaryRow label="When" value={`${prettyDate(date)} · ${time}`} />
            <SummaryRow label="Vehicle" value={vehicle} />
            <SummaryRow label="Service type" value={SERVICE_TYPE_LABEL[serviceType]} />
            <SummaryRow label="Duration" value={`${totalTime} min`} />
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">Services</p>
            <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
              {selectedServices.map((s) => (
                <li key={s.id} className="flex items-center justify-between px-4 py-3 text-sm">
                  <span className="font-medium text-slate-700">{s.name}</span>
                  <span className="font-semibold text-slate-900">₹{s.price}</span>
                </li>
              ))}
              <li className="flex items-center justify-between bg-slate-50/60 px-4 py-3 text-sm">
                <span className="font-bold text-slate-900">Total</span>
                <span className="font-bold text-slate-900">₹{totalPrice}</span>
              </li>
            </ul>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">Payment</p>
            <div className="grid gap-2">
              {payOptions.map((o) => {
                const active = paymentOption === o.key
                return (
                  <label
                    key={o.key}
                    className={`cursor-pointer rounded-2xl border-2 p-4 transition ${active ? "border-brand-600 bg-brand-50/60" : "border-slate-200 hover:border-slate-300"}`}
                  >
                    <input type="radio" name="payment" value={o.key} checked={active} onChange={() => onPaymentOptionChange(o.key)} className="sr-only" />
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-slate-900">{o.title}</span>
                      <span className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${active ? "border-brand-600" : "border-slate-300"}`}>
                        {active && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{o.sub}</p>
                    <p className="mt-3 text-xl font-extrabold text-slate-900">₹{o.amount}</p>
                  </label>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-brand-100 bg-brand-50 px-4 py-3">
            <div>
              <p className="text-xs font-medium text-brand-700">Pay now</p>
              <p className="text-2xl font-extrabold text-brand-900">₹{selectedAmount}</p>
            </div>
            {remaining > 0 && (
              <div className="text-right">
                <p className="text-xs font-medium text-slate-500">Due at center</p>
                <p className="text-base font-bold text-slate-700">₹{remaining}</p>
              </div>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 flex gap-3 border-t border-slate-100 bg-white px-6 py-4">
          <Button variant="outline" onClick={onClose} className="flex-1">Back</Button>
          <Button onClick={onConfirm} className="flex-[2]" leftIcon={<Lock className="h-4 w-4" />}>
            Pay ₹{selectedAmount}
          </Button>
        </div>
      </div>
    </div>
  )
}

export default function Detailed() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { token, user } = useAuth()
  const [center, setCenter] = useState<any>(null)
  const [shopServicesRaw, setShopServicesRaw] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [showConfirmModal, setShowConfirmModal] = useState(false)
  const [vehicle, setVehicle] = useState<string>(DEFAULT_VEHICLE_TYPES[0])
  const [vehicleSubType, setVehicleSubType] = useState<string>("")
  const [services, setServices] = useState<SelectedService[]>([])
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [serviceType, setServiceType] = useState<"center" | "pickDrop" | "home">("center")
  const [timeSlots, setTimeSlots] = useState<TimeSlots>(DEFAULT_TIME_SLOTS)
  const [paymentOption, setPaymentOption] = useState<PaymentOption>('slot')
  const [processingPayment, setProcessingPayment] = useState(false)
  const razorpayLoaded = useRef(false)
  
  const userId = useMemo(() => user?._id || user?.id || localStorage.getItem('userId') || 'temp-user-id', [user])
  const email = useMemo(() => user?.email || localStorage.getItem('email') || 'customer@example.com', [user])
  const userName = useMemo(() => user?.firstName || localStorage.getItem('name') || 'Customer', [user])
  const userPhone = useMemo(() => (user as any)?.mobileNo || localStorage.getItem('phone') || '9999999999', [user])

  // Derived values
  const pickAndDrop = useMemo(() => !!(center?.pickAndDrop || DEFAULT_PICK_DROP), [center])
  const washAtHome = useMemo(() => !!(center?.washAtHome || DEFAULT_WASH_HOME), [center])
  const canBook = useMemo(() => !!(services.length > 0 && date && time), [services, date, time])
  const servicesSelected = useMemo(() => services.length > 0, [services])

  // Load Razorpay script
  useEffect(() => {
    if (razorpayLoaded.current) return

    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => {
      console.log('Razorpay script loaded successfully')
      razorpayLoaded.current = true
    }
    script.onerror = () => {
      console.error('Failed to load Razorpay script')
    }
    document.body.appendChild(script)

    return () => {
      if (document.body.contains(script)) {
        document.body.removeChild(script)
      }
    }
  }, [])

  // Function to generate TimeSlots from API schedule
  const generateTimeSlots = useCallback((schedule: any): TimeSlots => {
    if (!schedule?.freeSlots || !Array.isArray(schedule.freeSlots)) {
      console.warn("Invalid schedule or no free slots provided")
      return DEFAULT_TIME_SLOTS
    }

    const parseTime = (timeStr: string): number => {
      const [hours, minutes] = timeStr.split(':').map(Number)
      return hours * 60 + minutes
    }

    const formatTime = (minutes: number): string => {
      let hours = Math.floor(minutes / 60)
      const mins = (minutes % 60).toString().padStart(2, '0')
      const period = hours >= 12 ? 'PM' : 'AM'
      hours = hours % 12 || 12
      return `${hours}:${mins} ${period}`
    }

    interface TempSlot extends TimeSlot { minutes: number }
    const morning: TempSlot[] = []
    const afternoon: TempSlot[] = []

    schedule.freeSlots.forEach((freeSlot: FreeSlot) => {
      let currentMin = parseTime(freeSlot.from)
      const endMin = parseTime(freeSlot.to)

      while (currentMin + 30 <= endMin) {
        const slotTime = formatTime(currentMin)
        const availableSlots = 4
        const slot: TempSlot = { time: slotTime, availableSlots, minutes: currentMin }

        if (currentMin < 12 * 60) {
          morning.push(slot)
        } else {
          afternoon.push(slot)
        }

        currentMin += 30
      }
    })

    const sortedMorning = morning.sort((a, b) => a.minutes - b.minutes).map(({ time, availableSlots }) => ({ time, availableSlots }))
    const sortedAfternoon = afternoon.sort((a, b) => a.minutes - b.minutes).map(({ time, availableSlots }) => ({ time, availableSlots }))

    return { morning: sortedMorning, afternoon: sortedAfternoon }
  }, [])

  // Fetch shop data
  const fetchData = useCallback(async () => {
    if (!id) return
    try {
      setLoading(true)
      const [detailsRes, servicesRes] = await Promise.all([
        getShopDetails(id).catch(err => { console.error("Shop details error:", err); return null }),
        getShopServices(id).catch(err => { console.error("Shop services error:", err); return null })
      ])
      if (detailsRes?.data) setCenter(detailsRes.data[0])
      if (servicesRes?.data) setShopServicesRaw(servicesRes.data)
    } catch (err) {
      console.error("Fetch error:", err)
    } finally {
      setLoading(false)
    }
  }, [id])

  // Fetch available slots
  const fetchAvailableSlots = useCallback(async (shopId: string, bookingDate: string, selectedVehicle: string) => {
    if (!shopId || !bookingDate) return
    try {
      setLoadingSlots(true)
      const response = await getAvailbleSlots(shopId, bookingDate, selectedVehicle)
      if (response?.data?.success && response.data.availableSlots?.success === true) {
        const schedule = response.data.availableSlots.schedule
        if (schedule?.slots) {
          setTimeSlots({
            morning: schedule.slots.morning || [],
            afternoon: schedule.slots.afternoon || [],
          })
          return
        }
        if (schedule?.freeSlots?.length > 0) {
          const generatedSlots = generateTimeSlots(schedule)
          setTimeSlots(generatedSlots)
          return
        }
      }
      setTimeSlots({ morning: [], afternoon: [] })
    } catch (error) {
      console.error("Error fetching available slots:", error)
      setTimeSlots(DEFAULT_TIME_SLOTS)
    } finally {
      setLoadingSlots(false)
    }
  }, [generateTimeSlots])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  // Fetch slots when date, vehicle, or services change
  useEffect(() => {
    if (center?._id && date && services.length > 0) {
      fetchAvailableSlots(center._id, date, vehicle)
    } else {
      setTimeSlots(DEFAULT_TIME_SLOTS)
    }
  }, [center, date, vehicle, services.length, fetchAvailableSlots])

  // Process shop services
  const shopServices = useMemo((): ShopService[] => 
    shopServicesRaw.map(s => ({
      _id: s._id,
      name: s.ServiceName,
      time: Number(s.duration) || 30,
      vehicleType: Array.isArray(s.vehicleType) && s.vehicleType.length > 0 
        ? s.vehicleType 
        : [...DEFAULT_VEHICLE_TYPES],
      raw: s
    })), 
  [shopServicesRaw])

  // Vehicle categories this center accepts (all three for older shops)
  const vehicleCategories = useMemo(() => {
    const enabled = shopCategories(center).filter((c) => c.enabled)
    return enabled.length > 0 ? enabled : shopCategories(null)
  }, [center])
  const currentCategory = useMemo(() => vehicleCategories.find((c) => c.category === vehicle), [vehicleCategories, vehicle])
  const needsSubType = !!currentCategory && currentCategory.subTypes.length > 0 && !vehicleSubType
  const vehicleLabel = useMemo(() => {
    const st = currentCategory?.subTypes.find((x) => x.name === vehicleSubType)
    return st ? `${vehicle} · ${subTypeLabel(st)}` : vehicle
  }, [currentCategory, vehicle, vehicleSubType])
  const fromPrice = useCallback((category: string, subType: string) => {
    const prices = shopServices
      .map((s) => priceFor(s.raw, category, subType))
      .filter((p): p is number => p !== null)
    return prices.length > 0 ? Math.min(...prices) : null
  }, [shopServices])

  // Calculate totals
  const totals = useMemo(() => {
    const totalPrice = services.reduce((sum, s) => sum + s.price, 0)
    const totalTime = services.reduce((sum, s) => sum + s.duration, 0)
    return { totalPrice, totalTime }
  }, [services])

  // Reset form when center changes
  useEffect(() => {
    if (center) {
      const firstEnabled = shopCategories(center).find((c) => c.enabled)
      setVehicle(firstEnabled?.category || DEFAULT_VEHICLE_TYPES[0])
      setVehicleSubType("")
      setServices([])
      setDate("")
      setTime("")
      setServiceType("center")
      setTimeSlots(DEFAULT_TIME_SLOTS)
      setPaymentOption('slot')
    }
  }, [center])

  // Toggle service selection
  const toggleService = useCallback((service: SelectedService) => {
    setServices((prev) => 
      prev.some((s) => s.id === service.id) 
        ? prev.filter((s) => s.id !== service.id)
        : [...prev, service]
    )
  }, [])

  // Change vehicle type
  const handleVehicleChange = useCallback((newVehicle: string) => {
    setVehicle(newVehicle)
    setVehicleSubType("")
    setServices([])
  }, [])

  // Prices depend on the sub-type, so selected services are cleared when it changes
  const handleSubTypeChange = useCallback((next: string) => {
    setVehicleSubType(next)
    setServices([])
  }, [])


  // Parse time to minutes
  const parseTimeToMinutes = useCallback((timeStr: string): number => {
    const [timePart, period] = timeStr.split(' ')
    let [hours, minutes] = timePart.split(':').map(Number)
    if (period === 'PM' && hours !== 12) hours += 12
    if (period === 'AM' && hours === 12) hours = 0
    return hours * 60 + minutes
  }, [])

  // Close confirmation modal
  const closeConfirmModal = useCallback(() => {
    setShowConfirmModal(false)
  }, [])

  // Open confirmation modal
  const openConfirmModal = useCallback(() => {
    if (!token) {
      alert('Please sign in to book a slot.')
      navigate('/login')
      return
    }
    if (canBook && center) {
      setShowConfirmModal(true)
    }
  }, [canBook, center, navigate, token])

  // Main booking handler - NEW FLOW: Create booking first
  const handleBook = useCallback(async () => {
    if (!token) {
      alert('Please sign in to book a slot.')
      navigate('/login')
      return
    }
    if (!canBook || !center || services.length === 0 || processingPayment) {
      return
    }

    // Check if Razorpay is loaded
    if (!razorpayLoaded.current) {
      alert('Payment system is still loading. Please try again in a moment.')
      return
    }

    if (!window.Razorpay) {
      alert('Payment system is not available. Please refresh the page and try again.')
      return
    }

    setProcessingPayment(true)
    closeConfirmModal()

    try {
      // Calculate start and end times
      const startMinutes = parseTimeToMinutes(time)
      const startDate = new Date(date)
      startDate.setHours(Math.floor(startMinutes / 60), startMinutes % 60, 0, 0)
      const endDate = new Date(startDate)
      endDate.setMinutes(endDate.getMinutes() + totals.totalTime)

      // Calculate payment amounts
      // Advance only: ₹50 (or the total if the wash costs less); the rest is paid at the center
      const amountToPay = Math.min(SLOT_BOOKING_AMOUNT, totals.totalPrice)
      const remainingAmount = Math.max(totals.totalPrice - amountToPay, 0)
      
      // Step 1: First create the booking with pending status
      const bookingData = {
        userId,
        shopId: center._id,
        serviceIds: services.map(s => s.id),
        services: services.map(s => ({
          id: s.id,
          name: s.name,
          price: s.price,
          duration: s.duration
        })),
        bookingDate: date,
        timeSlot: {
          startingTime: startDate.toISOString(),
          endingTime: endDate.toISOString()
        },
        totalPrice: totals.totalPrice,
        totalDuration: totals.totalTime,
        paymentType: 'full', // Use 'full' for now, backend can handle partial later
        amountToPay,
        remainingAmount,
        currency: "INR",
        serviceType,
        vehicle,
        vehicleSubType,
        status: 'pending', // Initial status
        originalPaymentOption: paymentOption // Keep original for reference
      }

      console.log("Creating booking first with data:", bookingData)
      
      // Create booking and keep the booking ID
      const bookingResponse = await createBooking(bookingData)
      console.log("Booking creation response:", bookingResponse)
     if (bookingResponse?.status !== 200 || !bookingResponse.data?.success) {
        throw new Error('Failed to create booking. Please try again.')
      }

      const bookingId = bookingResponse.data.BookingStatus._id;
      console.log("Booking created with ID:", bookingId)

      // Step 2: Create Razorpay order (backend multiplies amount by 100 to convert INR to paise)
      const orderData = {
        amount: amountToPay,
        currency: "INR",
        receipt: `booking-${bookingId}`,
        notes: {
          bookingId, // Include booking ID in notes
          userId,
          shopId: center._id,
          vehicle,
          services: services.map(s => ({ id: s.id, name: s.name })),
          bookingDate: date,
          timeSlot: { startingTime: startDate.toISOString(), endingTime: endDate.toISOString() },
          serviceType,
          paymentType: 'full',
          remainingAmount,
          totalPrice: totals.totalPrice,
          totalTime: totals.totalTime,
          originalPaymentOption: paymentOption
        }
      }

      console.log("Creating Razorpay order with data:", orderData)
      const orderResponse = await createOrder(orderData)
      
      if (!orderResponse?.data?.id) {
        // If order creation fails, we might want to update booking status to failed
        throw new Error('Failed to create payment order')
      }

      const razorpayOrderId = orderResponse.data.id
      const razorpayKey = orderResponse.data.key_id || import.meta.env.VITE_RAZORPAY_KEY_ID || "rzp_test_UAFjx642l5SmEk"
      console.log("Created Razorpay order:", razorpayOrderId)

      // Step 3: Initialize Razorpay payment
      const options = {
        key: razorpayKey,
        amount: amountToPay * 100,
        currency: "INR",
        name: center.ShopName,
        description: `Booking #${bookingId} - ${vehicle} services`,
        order_id: razorpayOrderId,
        prefill: {
          name: userName,
          email,
          contact: userPhone,
        },
        theme: {
          color: "#154f92",
        },
        handler: async (response: RazorpayResponse) => {
          console.log("Payment successful, verifying...", response)
          
          // Step 4: Verify payment with booking ID
          const verifyData = {
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
            email,
            amount: amountToPay,
            currency: "INR",
            bookingId, // Pass the booking ID to verification
            paymentType: 'full',
            remainingAmount,
            totalPrice: totals.totalPrice,
            originalPaymentOption: paymentOption
          }
          
          console.log("Verifying payment with data:", verifyData)
          
          try {
            const verifyResponse = await verifyPayment(verifyData)
            console.log("Verification response:", verifyResponse)
            
            if (verifyResponse?.status !== 200 || !verifyResponse.data?.success) {
              throw new Error('Payment verification failed')
            }

            // Payment successful and verified
            alert(`🎉 Payment Verified & Booking Confirmed!\nBooking ID: ${bookingId}\nThank you for choosing us!`)
            
            // Reset form
            setServices([])
            setDate("")
            setTime("")
            navigate('/history')
          } catch (error: any) {
            console.error('Verification error:', error)
            alert(`Payment succeeded but verification failed: ${error.message || 'Unknown error'}\nBooking ID: ${bookingId}\nPlease contact support.`)
          } finally {
            setProcessingPayment(false)
          }
        },
        modal: {
          ondismiss: () => {
            console.log('Payment dismissed by user')
            // Optional: Update booking status to cancelled if user dismisses
            setProcessingPayment(false)
          }
        }
      }

      // Step 5: Open Razorpay checkout
      const rzp = new window.Razorpay(options)
      rzp.on('payment.failed', (response: any) => {
        console.error('Payment failed:', response)
        alert(`Payment failed for Booking ID: ${bookingId}\nError: ${response.error?.description || 'Unknown error'}`)
        // Optional: Update booking status to payment_failed
        setProcessingPayment(false)
      })
      
      rzp.open()
    } catch (error: any) {
      console.error('Booking process error:', error)
      alert(`Error: ${error.message || 'Booking process failed'}`)
      setProcessingPayment(false)
    }
  }, [
    canBook, center, services, date, time, serviceType, totals, 
    paymentOption, vehicle, vehicleSubType, userId, email, userName, userPhone,
    parseTimeToMinutes, navigate, processingPayment, closeConfirmModal
  ])


  // Loading state
  if (loading) return <PageLoader label="Loading wash center…" />
  if (!center) return <NotFound onBack={() => navigate("/#nearby")} />

  const steps = {
    vehicle: !needsSubType,
    services: services.length > 0,
    datetime: !!(date && time),
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28 lg:pb-16">
      {processingPayment && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm">
          <div className="mx-4 w-full max-w-sm rounded-3xl bg-white p-8 text-center shadow-2xl animate-fade-up">
            <div className="relative mx-auto mb-5 h-14 w-14">
              <div className="absolute inset-0 rounded-full border-4 border-brand-100" />
              <div className="absolute inset-0 animate-spin rounded-full border-4 border-transparent border-t-brand-600" />
            </div>
            <p className="text-lg font-bold text-slate-900">Processing payment…</p>
            <p className="mt-1.5 text-sm text-slate-500">Complete the payment in the Razorpay window. Don't close this tab.</p>
          </div>
        </div>
      )}

      <ShopHero center={center} onBack={() => navigate(-1)} />

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: shop details */}
          <div className="space-y-6 lg:col-span-7">
            <ShopInfo center={center} />
            <Gallery media={center.media || []} />
            <ShopMap center={center} />
          </div>

          {/* Right: booking panel */}
          <aside className="lg:col-span-5">
            <div className="space-y-4 lg:sticky lg:top-20">
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-soft">
                <div className="border-b border-slate-100 bg-slate-50/70 px-6 py-4">
                  <h2 className="text-lg font-bold text-slate-900">Book your slot</h2>
                  <p className="text-xs text-slate-500">Select vehicle, services, and an open time slot</p>
                </div>

                <Step n={1} title="Vehicle type" done={steps.vehicle}>
                  <VehicleSelector
                    categories={vehicleCategories}
                    vehicle={vehicle}
                    subType={vehicleSubType}
                    onChange={handleVehicleChange}
                    onSubTypeChange={handleSubTypeChange}
                    fromPrice={fromPrice}
                  />
                </Step>

                <Step n={2} title="Services" done={steps.services} hint={services.length ? `${services.length} selected` : undefined}>
                  <ServicesList
                    services={shopServices}
                    selectedServices={services}
                    onToggle={toggleService}
                    vehicle={vehicle}
                    subType={vehicleSubType}
                    needsSubType={needsSubType}
                  />
                </Step>

                <Step n={3} title="Date & time" done={steps.datetime}>
                  <DateTimePicker
                    date={date}
                    time={time}
                    onDateChange={setDate}
                    onTimeChange={setTime}
                    timeSlots={timeSlots}
                    loadingSlots={loadingSlots}
                    servicesSelected={servicesSelected}
                  />
                </Step>

                {(pickAndDrop || washAtHome) && (
                  <Step n={4} title="Where" done>
                    <ServiceTypeSelector
                      type={serviceType}
                      pickAndDrop={pickAndDrop}
                      washAtHome={washAtHome}
                      onChange={setServiceType}
                    />
                  </Step>
                )}

                {/* Summary (desktop) */}
                <div className="hidden space-y-3 bg-slate-50/70 px-6 py-5 lg:block">
                  <SummaryRow label="Total duration" value={totals.totalTime ? `${totals.totalTime} min` : "—"} />
                  {date && time && <SummaryRow label="Appointment" value={`${prettyDate(date)} · ${time}`} />}
                  <div className="flex items-end justify-between pt-1">
                    <span className="text-sm font-semibold text-slate-700">Total</span>
                    <span className="text-2xl font-extrabold text-slate-900">₹{totals.totalPrice}</span>
                  </div>
                  <Button size="lg" fullWidth disabled={!canBook} onClick={openConfirmModal}>
                    {canBook ? "Continue to payment" : "Select service, date & time"}
                  </Button>
                  <p className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
                    <ShieldCheck className="h-3.5 w-3.5" /> Secure payment via Razorpay · Reserve from ₹{SLOT_BOOKING_AMOUNT}
                  </p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Sticky checkout bar (mobile) */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_-12px_rgba(15,23,42,0.25)] backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-slate-500">
              {services.length ? `${services.length} service${services.length > 1 ? "s" : ""} · ${totals.totalTime} min` : "No services selected"}
            </p>
            <p className="text-xl font-extrabold text-slate-900">₹{totals.totalPrice}</p>
          </div>
          <Button size="lg" disabled={!canBook} onClick={openConfirmModal}>
            {canBook ? "Continue" : "Select slot"}
          </Button>
        </div>
      </div>

      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={closeConfirmModal}
        onConfirm={handleBook}
        center={center}
        vehicle={vehicleLabel}
        selectedServices={services}
        date={date}
        time={time}
        serviceType={serviceType}
        totalPrice={totals.totalPrice}
        totalTime={totals.totalTime}
        paymentOption={paymentOption}
        onPaymentOptionChange={setPaymentOption}
      />
    </div>
  )
}
