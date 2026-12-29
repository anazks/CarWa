import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, CalendarDays, Clock, Car, CheckCircle2, PlayCircle, ChevronRight, X, Phone, Mail, User, Wallet, Receipt, MapPin, Wrench, Copy, QrCode, ScanLine } from "lucide-react";
import OwnerLayout from "../Layout/OwnerLayout";
import BookingQr from "./BookingQr";
import ScanBooking from "./ScanBooking";
import Button from "../../ui/Button";
import { Alert, Badge, EmptyState, PageLoader } from "../../ui/Feedback";
import { getMyShopBookings, updateOwnerBookingStatus } from "../../../Api/Service";

/* ================= TYPES ================= */
type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

type Booking = {
  id: string;
  customer: string;
  phone: string;
  vehicle: string;
  service: string;
  date: string;
  time: string;
  amount: number;
  paymentStatus: string;
  status: BookingStatus;
  raw: any; // full booking from the API, shown in the details view
};

type Filter = "All" | BookingStatus;

const STATUS_LABEL: Record<BookingStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

const STATUS_TONE: Record<BookingStatus, "warning" | "info" | "success" | "danger"> = {
  pending: "warning",
  confirmed: "info",
  completed: "success",
  cancelled: "danger",
};

// Advance and balance from the booking itself. Older bookings may have a wrong
// remainingAmount (0 after a ₹50 advance), so the balance is total − paid.
function money(b: any) {
  const services: any[] = Array.isArray(b?.services) ? b.services : [];
  const total = Number(b?.totalPrice) || services.reduce((s, x) => s + (Number(x?.price) || 0), 0);
  const paid = Math.max(Number(b?.amountPaid) || 0, 0);
  const balance = Math.max(total - paid, 0);
  const status = b?.paymentStatus === "refunded" ? "refunded" : paid <= 0 ? "unpaid" : balance > 0 ? "partial" : "paid";
  return { total, paid, balance, status };
}

function mapApiBooking(b: any): Booking {
  const first = b.userId?.firstName || "";
  const last = b.userId?.lastName || "";
  const customer = b.guest?.name || `${first} ${last}`.trim() || "Customer";
  const phone = b.guest?.mobile || b.userId?.mobileNo || "—";

  const serviceNames = Array.isArray(b.services) && b.services.length > 0
    ? b.services.map((s: any) => s.name).filter(Boolean).join(", ")
    : "Car wash service";

  const rawStart = b.timeSlot?.startingTime || b.bookingDate;
  const startDate = rawStart ? new Date(rawStart) : null;
  const date = startDate && !isNaN(startDate.getTime())
    ? startDate.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "—";
  const time = b.timeSlot?.startingTime && startDate && !isNaN(startDate.getTime())
    ? startDate.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })
    : "—";

  const status: BookingStatus = (["pending", "confirmed", "completed", "cancelled"].includes(b.bookingStatus)
    ? b.bookingStatus
    : "pending") as BookingStatus;

  return {
    id: String(b._id),
    customer,
    phone,
    vehicle: b.vehicleSubType ? `${b.vehicle || "Car"} · ${b.vehicleSubType}` : b.vehicle || "Car",
    service: serviceNames,
    date,
    time,
    amount: money(b).total,
    paymentStatus: money(b).status,
    status,
    raw: b,
  };
}

export default function OwnerBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [detailsId, setDetailsId] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const closeScanner = useCallback(() => setScanning(false), []);
  // Open the scanned booking, adding it if it isn't among the ones loaded.
  const openFound = useCallback((raw: unknown) => {
    const found = mapApiBooking(raw);
    setBookings((prev) =>
      prev.some((b) => b.id === found.id) ? prev.map((b) => (b.id === found.id ? found : b)) : [found, ...prev]
    );
    setScanning(false);
    setDetailsId(found.id);
  }, []);
  const details = bookings.find((b) => b.id === detailsId) || null;

  // Rows and cards open the details panel on click, Enter or Space.
  const openProps = (b: Booking) => ({
    role: "button" as const,
    tabIndex: 0,
    "aria-label": `Open booking details for ${b.customer}`,
    onClick: () => setDetailsId(b.id),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.target !== e.currentTarget) return;
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        setDetailsId(b.id);
      }
    },
  });

  useEffect(() => {
    const loadBookings = async () => {
      try {
        setLoading(true);
        setError("");
        const res = await getMyShopBookings(1, 100);
        if (res?.success && Array.isArray(res.data)) {
          setBookings(res.data.map(mapApiBooking));
        } else {
          setBookings([]);
        }
      } catch (err: any) {
        console.error("Failed to load shop bookings:", err);
        setError(err.response?.data?.message || "Failed to load bookings for your wash center.");
      } finally {
        setLoading(false);
      }
    };
    loadBookings();
  }, []);

  const updateStatus = async (id: string, status: BookingStatus) => {
    try {
      setUpdatingId(id);
      setError("");
      const res = await updateOwnerBookingStatus(id, status);
      if (res?.success) {
        setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status, raw: { ...b.raw, bookingStatus: status } } : b)));
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Could not update booking status.");
    } finally {
      setUpdatingId(null);
    }
  };

  const advance = (b: Booking) =>
    updateStatus(b.id, b.status === "pending" ? "confirmed" : "completed");

  const counts = useMemo(
    () => ({
      All: bookings.length,
      pending: bookings.filter((b) => b.status === "pending").length,
      confirmed: bookings.filter((b) => b.status === "confirmed").length,
      completed: bookings.filter((b) => b.status === "completed").length,
      cancelled: bookings.filter((b) => b.status === "cancelled").length,
    }),
    [bookings]
  );

  const visible = bookings.filter((b) => {
    const q = query.trim().replace(/^#/, "").toLowerCase();
    const matchesQ =
      !q ||
      b.customer.toLowerCase().includes(q) ||
      b.phone.toLowerCase().includes(q) ||
      b.vehicle.toLowerCase().includes(q) ||
      b.service.toLowerCase().includes(q) ||
      b.id.includes(q) ||
      (b.raw.guest?.vehicleNumber || "").toLowerCase().includes(q.replace(/\s/g, ""));
    return matchesQ && (filter === "All" || b.status === filter);
  });

  if (loading) {
    return (
      <OwnerLayout title="Bookings" subtitle="Customer bookings for your wash center">
        <PageLoader label="Loading your shop bookings…" />
      </OwnerLayout>
    );
  }

  return (
    <OwnerLayout title="Bookings" subtitle="Customer bookings for your wash center">
      <div className="mx-auto max-w-7xl space-y-5">
        {error && <Alert tone="error" onClose={() => setError("")}>{error}</Alert>}

        {/* Toolbar */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {(["All", "pending", "confirmed", "completed", "cancelled"] as Filter[]).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === f ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300"
                }`}
              >
                {f === "All" ? "All" : STATUS_LABEL[f]}
                <span className={`rounded-full px-1.5 text-xs ${filter === f ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{counts[f]}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
          <Button className="h-10" onClick={() => setScanning(true)} leftIcon={<ScanLine className="h-4 w-4" />}>
            Scan QR / Booking ID
          </Button>
          <div className="relative flex-1 lg:w-72 lg:flex-none">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer, phone, service"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-10 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
            />
          </div>
          </div>
        </div>

        {bookings.length === 0 ? (
          <EmptyState
            icon={<CalendarDays />}
            title="No bookings yet"
            description="When customers book a slot at your wash center, their bookings will appear here."
          />
        ) : (
          <>
            {/* Desktop table (wide screens; the sidebar takes 256px) */}
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft xl:block">
              <table className="w-full table-fixed text-sm">
                {/* Fixed widths for the short columns; customer and vehicle share the rest. */}
                <colgroup>
                  <col />
                  <col />
                  <col className="w-[130px]" />
                  <col className="w-[160px]" />
                  <col className="w-[120px]" />
                  <col className="w-[176px]" />
                </colgroup>
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-left text-[11px] font-bold tracking-wider text-slate-500 uppercase">
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-4 py-3">Vehicle &amp; service</th>
                    <th className="px-4 py-3">Slot</th>
                    <th className="px-4 py-3">Payment</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right"><span className="inline-block w-[142px] pr-[22px] text-center">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((b) => {
                    const m = money(b.raw);
                    const [vehicleMain, vehicleType] = b.vehicle.split(" · ");
                    return (
                      <tr
                        key={b.id}
                        {...openProps(b)}
                        title="Click to view booking details"
                        className="cursor-pointer align-middle transition outline-none hover:bg-brand-50/40 focus-visible:bg-brand-50/60 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-500"
                      >
                        {/* Customer */}
                        <td className="px-5 py-3.5">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                              {b.customer[0]?.toUpperCase() || "C"}
                            </span>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-slate-900" title={b.customer}>{b.customer}</p>
                              <p className="truncate text-xs text-slate-500">{b.phone}</p>
                            </div>
                          </div>
                        </td>

                        {/* Vehicle & service */}
                        <td className="px-4 py-3.5">
                          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                              <Car className="h-3 w-3 text-slate-400" />
                              {vehicleMain}
                            </span>
                            {vehicleType && (
                              <span className="truncate rounded-md bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700" title={vehicleType}>
                                {vehicleType}
                              </span>
                            )}
                          </div>
                          <p className="mt-1.5 line-clamp-1 text-xs text-slate-600" title={b.service}>{b.service}</p>
                        </td>

                        {/* Slot */}
                        <td className="px-4 py-3.5">
                          <p className="font-semibold whitespace-nowrap text-slate-800">{b.date}</p>
                          <p className="text-xs whitespace-nowrap text-slate-500">{b.time}</p>
                        </td>

                        {/* Payment: label left, amount right, all lined up */}
                        <td className="px-4 py-3.5">
                          <dl className="space-y-0.5 text-xs tabular-nums">
                            <div className="flex justify-between gap-2">
                              <dt className="text-slate-500">Total</dt>
                              <dd className="text-sm font-bold text-slate-900">₹{Math.round(m.total)}</dd>
                            </div>
                            <div className="flex justify-between gap-2">
                              <dt className="text-slate-500">Advance</dt>
                              <dd className="font-semibold text-emerald-700">₹{Math.round(m.paid)}</dd>
                            </div>
                            <div className="flex justify-between gap-2">
                              <dt className="text-slate-500">Balance</dt>
                              <dd className={`font-semibold ${m.balance > 0 ? "text-amber-700" : "text-slate-400"}`}>
                                {m.balance > 0 ? `₹${Math.round(m.balance)}` : "Paid"}
                              </dd>
                            </div>
                          </dl>
                        </td>

                        {/* Status */}
                        <td className="px-4 py-3.5">
                          <span className="whitespace-nowrap">
                            <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <ActionButton booking={b} onAdvance={advance} loading={updatingId === b.id} compact />
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-300" aria-hidden />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {visible.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No bookings match your search.</p>}
            </div>

            {/* Mobile cards */}
            <div className="grid gap-3 md:grid-cols-2 xl:hidden">
              {visible.map((b) => (
                <div
                  key={b.id}
                  {...openProps(b)}
                  className="cursor-pointer rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft transition outline-none hover:border-brand-200 hover:shadow-md focus-visible:ring-2 focus-visible:ring-brand-500"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700">
                        {b.customer[0]?.toUpperCase() || "C"}
                      </span>
                      <div>
                        <p className="font-bold text-slate-900">{b.customer}</p>
                        <p className="text-xs text-slate-500">{b.service}</p>
                      </div>
                    </div>
                    <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-2 text-xs text-slate-600">
                    <span className="flex items-center gap-1"><Car className="h-3.5 w-3.5 text-slate-400" />{b.vehicle}</span>
                    <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5 text-slate-400" />{b.date}</span>
                    <span className="flex items-center gap-1"><Clock className="h-3.5 w-3.5 text-slate-400" />{b.time}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                    <span><span className="block text-slate-500">Total</span><b className="text-slate-900">₹{Math.round(money(b.raw).total)}</b></span>
                    <span><span className="block text-slate-500">Advance</span><b className="text-emerald-700">₹{Math.round(money(b.raw).paid)}</b></span>
                    <span><span className="block text-slate-500">Balance</span><b className={money(b.raw).balance > 0 ? "text-amber-700" : "text-slate-900"}>₹{Math.round(money(b.raw).balance)}</b></span>
                  </div>
                  <div className="mt-4 flex items-center gap-2">
                    {b.status !== "completed" && b.status !== "cancelled" && (
                      <div className="flex-1">
                        <ActionButton booking={b} onAdvance={advance} loading={updatingId === b.id} full />
                      </div>
                    )}
                    <span className="ml-auto inline-flex items-center gap-0.5 text-xs font-semibold text-brand-700">
                      Tap for details <ChevronRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              ))}
              {visible.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-500 md:col-span-2">No bookings match your search.</p>}
            </div>
          </>
        )}
      </div>

      {scanning && <ScanBooking onFound={openFound} onClose={closeScanner} />}

      {details && (
        <BookingDetails
          booking={details}
          onClose={() => setDetailsId(null)}
          onAdvance={advance}
          loading={updatingId === details.id}
        />
      )}
    </OwnerLayout>
  );
}

/* ================= DETAILS ================= */
const SERVICE_TYPE_LABEL: Record<string, string> = {
  center: "At the wash center",
  pickDrop: "Pick-up & drop",
  home: "Wash at home",
};

const PAYMENT_STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  paid: { label: "Paid in full", tone: "success" },
  partial: { label: "Partly paid", tone: "warning" },
  unpaid: { label: "Not paid", tone: "danger" },
  refunded: { label: "Refunded", tone: "neutral" },
};

const fmtDateTime = (raw?: string) => {
  if (!raw) return "—";
  const d = new Date(raw);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const fmtTime = (raw?: string) => {
  if (!raw) return "";
  const d = new Date(raw);
  return isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
};

const fmtDuration = (mins: number) => {
  if (!mins) return "—";
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return [h ? `${h} hr` : "", m ? `${m} min` : ""].filter(Boolean).join(" ");
};

const rupees = (n: unknown) => `₹${Math.round(Number(n) || 0).toLocaleString("en-IN")}`;

function BookingDetails({
  booking,
  onClose,
  onAdvance,
  loading,
}: {
  booking: Booking;
  onClose: () => void;
  onAdvance: (b: Booking) => void;
  loading?: boolean;
}) {
  const r = booking.raw || {};
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const services: any[] = Array.isArray(r.services) ? r.services : [];
  const totalDuration = Number(r.totalDuration) || services.reduce((s, x) => s + (Number(x.duration) || 0), 0);
  const { total, paid, balance: due, status: payStatus } = money(r);
  const pay = PAYMENT_STATUS[payStatus] || PAYMENT_STATUS.unpaid;
  const email = r.userId?.email;
  const phone = r.guest?.mobile || r.userId?.mobileNo;
  const washer = r.washerId?.WasherName || "Shop owner";
  const start = fmtTime(r.timeSlot?.startingTime);
  const end = fmtTime(r.timeSlot?.endingTime);
  const shortId = booking.id.slice(-8).toUpperCase();

  const copyId = async () => {
    try {
      await navigator.clipboard.writeText(booking.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard not available */
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Booking ${shortId}`}>
      <button className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={onClose} aria-label="Close details" />
      <aside className="relative flex h-full w-full max-w-md flex-col bg-white shadow-2xl animate-fade-up">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Booking</p>
            <button onClick={copyId} className="mt-0.5 inline-flex items-center gap-1.5 text-lg font-extrabold text-slate-900 hover:text-brand-700" title="Copy full booking ID">
              #{shortId}
              <Copy className="h-3.5 w-3.5 text-slate-400" />
              {copied && <span className="text-xs font-semibold text-emerald-600">Copied</span>}
            </button>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone={STATUS_TONE[booking.status]}>{STATUS_LABEL[booking.status]}</Badge>
              <Badge tone={pay.tone}>{pay.label}</Badge>
              {r.isGuest && <Badge tone="neutral">Guest</Badge>}
            </div>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
          {/* Key facts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs font-semibold text-emerald-700">Advance paid</p>
              <p className="mt-0.5 text-xl font-extrabold text-emerald-800">{rupees(paid)}</p>
              <p className="text-xs text-emerald-700/80">{paid > 0 ? `of ${rupees(total)} total` : "Not paid yet"}</p>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs font-semibold text-amber-700">Balance to pay at center</p>
              <p className="mt-0.5 text-xl font-extrabold text-amber-800">{rupees(due)}</p>
              <p className="text-xs text-amber-700/80">{due > 0 ? "Collect from the customer at the center" : "Nothing left to collect"}</p>
            </div>
            <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <p className="text-xs font-semibold text-slate-500">Booked at</p>
              <p className="mt-0.5 font-bold text-slate-900">{fmtDateTime(r.createdAt || r.bookingTimestamp)}</p>
              <p className="text-xs text-slate-500">
                Slot: {booking.date}
                {start ? `, ${start}${end ? ` – ${end}` : ""}` : ""}
              </p>
            </div>
          </div>

          {/* Customer */}
          <DetailSection icon={<User />} title="Customer">
            <p className="font-bold text-slate-900">{booking.customer}</p>
            <div className="mt-2 flex flex-col gap-1.5 text-sm">
              {phone ? (
                <a href={`tel:${phone}`} className="inline-flex items-center gap-2 font-medium text-brand-700 hover:underline">
                  <Phone className="h-4 w-4" /> {phone}
                </a>
              ) : (
                <span className="inline-flex items-center gap-2 text-slate-400"><Phone className="h-4 w-4" /> No phone number</span>
              )}
              {email ? (
                <a href={`mailto:${email}`} className="inline-flex items-center gap-2 font-medium text-brand-700 hover:underline">
                  <Mail className="h-4 w-4" /> {email}
                </a>
              ) : null}
            </div>
          </DetailSection>

          {/* Appointment */}
          <DetailSection icon={<CalendarDays />} title="Appointment">
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <Item label="Date" value={booking.date} />
              <Item label="Time" value={start && end ? `${start} – ${end}` : booking.time} />
              <Item label="Duration" value={fmtDuration(totalDuration)} />
              <Item label="Where" value={SERVICE_TYPE_LABEL[r.serviceType] || "At the wash center"} icon={<MapPin className="h-3.5 w-3.5" />} />
              <Item label="Washer" value={washer} icon={<Wrench className="h-3.5 w-3.5" />} />
              <Item label="Booked at" value={fmtDateTime(r.createdAt || r.bookingTimestamp)} />
            </dl>
          </DetailSection>

          {/* Vehicle + services */}
          <DetailSection icon={<Car />} title="Vehicle & services">
            <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-800">{r.vehicle || "Car"}</span>
              {r.vehicleSubType && <span className="rounded-md bg-brand-50 px-2 py-1 font-semibold text-brand-700">{r.vehicleSubType}</span>}
              {r.guest?.vehicleNumber && <span className="rounded-md border border-slate-300 px-2 py-1 font-mono font-bold text-slate-900">{r.guest.vehicleNumber}</span>}
            </div>
            {services.length === 0 ? (
              <p className="text-sm text-slate-500">{booking.service}</p>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {services.map((s, i) => (
                  <li key={s.id || i} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-slate-800">{s.name || "Service"}</span>
                      {s.duration ? <span className="text-xs text-slate-500">{fmtDuration(Number(s.duration))}</span> : null}
                    </span>
                    <span className="font-bold text-slate-900">{rupees(s.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </DetailSection>

          {/* Payment */}
          <DetailSection icon={<Wallet />} title="Payment">
            <div className="space-y-2 text-sm">
              <Row label="Total" value={rupees(total)} strong />
              <Row label="Advance paid (online)" value={rupees(paid)} />
              <Row label="Balance to pay at center" value={rupees(due)} highlight={due > 0} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-slate-100 pt-3 text-sm">
              <Item label="Payment type" value={paid <= 0 ? "Not paid" : due > 0 ? "Advance (slot booking)" : "Paid in full"} />
              <Item label="Currency" value={r.currency || "INR"} />
              <div className="col-span-2">
                <Item label="Payment ID" value={r.paymentId && r.paymentId !== "not added" ? r.paymentId : "—"} icon={<Receipt className="h-3.5 w-3.5" />} mono />
              </div>
            </dl>
          </DetailSection>

          <DetailSection icon={<QrCode />} title="Booking QR code">
            <BookingQr bookingId={booking.id} />
          </DetailSection>
        </div>

        {booking.status !== "completed" && booking.status !== "cancelled" && (
          <div className="border-t border-slate-100 px-5 py-4">
            <ActionButton booking={booking} onAdvance={onAdvance} loading={loading} full />
          </div>
        )}
      </aside>
    </div>
  );
}

function DetailSection({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <section>
      <h3 className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wide text-slate-500 uppercase [&>svg]:h-4 [&>svg]:w-4">
        {icon}
        {title}
      </h3>
      {children}
    </section>
  );
}

function Item({ label, value, icon, mono }: { label: string; value: string; icon?: React.ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-0.5 flex items-center gap-1.5 font-semibold text-slate-800 ${mono ? "font-mono text-xs break-all" : ""}`}>
        {icon && <span className="text-slate-400">{icon}</span>}
        {value}
      </dd>
    </div>
  );
}

function Row({ label, value, strong, highlight }: { label: string; value: string; strong?: boolean; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={strong ? "font-semibold text-slate-800" : "text-slate-600"}>{label}</span>
      <span className={`${strong ? "text-base font-extrabold text-slate-900" : "font-bold"} ${highlight ? "text-amber-700" : "text-slate-900"}`}>{value}</span>
    </div>
  );
}

function ActionButton({
  booking,
  onAdvance,
  loading,
  full,
  compact,
}: {
  booking: Booking;
  onAdvance: (b: Booking) => void;
  loading?: boolean;
  full?: boolean;
  compact?: boolean; // table: no arrow, fixed width so rows line up
}) {
  if (booking.status === "completed") {
    return (
      <span className={`inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 ${compact ? "h-9 w-[120px] shrink-0 justify-center rounded-lg bg-emerald-50" : ""}`}>
        <CheckCircle2 className="h-4 w-4" /> Done
      </span>
    );
  }
  if (booking.status === "cancelled") {
    return (
      <span className={`text-xs font-medium text-slate-400 ${compact ? "inline-flex h-9 w-[120px] shrink-0 items-center justify-center rounded-lg bg-slate-50" : ""}`}>
        Cancelled
      </span>
    );
  }
  const starting = booking.status === "pending";
  return (
    <Button
      size="sm"
      variant={starting ? "primary" : "dark"}
      fullWidth={full}
      loading={loading}
      onClick={(e) => {
        e.stopPropagation(); // don't open the details panel
        onAdvance(booking);
      }}
      onKeyDown={(e) => e.stopPropagation()}
      className={compact ? "w-[120px] shrink-0 !px-2" : undefined}
      leftIcon={starting ? <PlayCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
      rightIcon={compact ? undefined : <ArrowRight className="h-3.5 w-3.5" />}
    >
      {starting ? "Confirm" : compact ? "Complete" : "Mark complete"}
    </Button>
  );
}
