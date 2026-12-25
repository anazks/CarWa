import { useState, useEffect, useMemo } from "react";
import { Clock, Check, X, CalendarDays, CalendarPlus, Receipt, Timer, Wallet, Hash, RotateCcw } from "lucide-react";
import { getBookingHistory } from "../../Api/Booking";
import { useNavigate } from "react-router-dom";
import Button from "../ui/Button";
import { Alert, Badge, EmptyState, Skeleton } from "../ui/Feedback";
import { useAuth } from "../../Context/UserContext";
import AdvanceReceipt from "./AdvanceReceipt";

interface Booking {
  _id: string;
  shopId: { _id?: string; ShopName?: string } | string | null;
  washerName: string;
  bookingDate: string;
  startTime?: string;
  endTime?: string;
  timeSlot?: {
    startingTime?: string;
    endingTime?: string;
  };
  services: Array<{
    name: string;
    price: number;
    duration: number;
  }>;
  totalPrice: number;
  bookingStatus: "pending" | "confirmed" | "cancelled" | "completed";
  paymentStatus: "unpaid" | "paid" | "partial" | "refunded";
  amountPaid: number;
  timeSlotName?: string;
  timeSlotStart?: string;
  timeSlotEnd?: string;
  bookingTimestamp?: string;
  createdAt?: string;
  remainingAmount?: number;
  paymentId?: string;
  vehicle?: string;
  vehicleSubType?: string;
}

const shopNameOf = (b: Booking) =>
  b.shopId && typeof b.shopId === "object" && b.shopId.ShopName ? b.shopId.ShopName : "";

type DisplayStatus = Booking["bookingStatus"] | "upcoming";
type Filter = "all" | "upcoming" | "completed" | "cancelled";

const STATUS_META: Record<string, { tone: "success" | "danger" | "warning" | "info" | "neutral"; icon: React.ReactNode; label: string }> = {
  completed: { tone: "success", icon: <Check />, label: "Completed" },
  confirmed: { tone: "info", icon: <Check />, label: "Confirmed" },
  cancelled: { tone: "danger", icon: <X />, label: "Cancelled" },
  pending: { tone: "warning", icon: <Clock />, label: "Pending" },
  upcoming: { tone: "info", icon: <Clock />, label: "Upcoming" },
};

const PAYMENT_META: Record<string, { tone: "success" | "info" | "danger" | "neutral"; label: string }> = {
  paid: { tone: "success", label: "Paid" },
  partial: { tone: "info", label: "Partially paid" },
  unpaid: { tone: "danger", label: "Unpaid" },
  refunded: { tone: "neutral", label: "Refunded" },
};

const formatDate = (dateString?: string) => {
  if (!dateString) return "—";
  const d = new Date(dateString);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleDateString("en-IN", { weekday: "short", year: "numeric", month: "short", day: "numeric" });
};

const formatTime = (dateString?: string) => {
  if (!dateString) return "—";
  const d = new Date(dateString);
  return isNaN(d.getTime())
    ? "—"
    : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const formatTimeSlot = (startTime?: string, endTime?: string) => {
  const start = formatTime(startTime);
  const end = formatTime(endTime);
  if (start === "—" && end === "—") return "—";
  if (end === "—") return start;
  return `${start} – ${end}`;
};

const getSlotStart = (b: Booking) => b.timeSlot?.startingTime || b.startTime || b.timeSlotStart;
const getSlotEnd = (b: Booking) => b.timeSlot?.endingTime || b.endTime || b.timeSlotEnd;

export default function History() {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [receiptFor, setReceiptFor] = useState<Booking | null>(null);
  const { user } = useAuth();
  const customer = {
    name: `${user?.firstName || ""} ${user?.lastName || ""}`.trim() || localStorage.getItem("name") || "",
    email: user?.email || localStorage.getItem("email") || "",
  };

  useEffect(() => {
    fetchBookingHistory();
  }, []);

  const fetchBookingHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getBookingHistory();
      if (response.status === 200 && response.data?.success) {
        setBookings(response.data.bookings || []);
      } else {
        setError("Failed to fetch booking history");
      }
    } catch (err: any) {
      console.error("Error fetching booking history:", err);
      setError(err.message || "An error occurred while fetching bookings");
    } finally {
      setLoading(false);
    }
  };

  const getDisplayStatus = (booking: Booking): DisplayStatus => {
    const slotStart = getSlotStart(booking);
    if (booking.bookingStatus === "pending" && slotStart && new Date(slotStart) > new Date()) return "upcoming";
    return booking.bookingStatus;
  };

  // Newest first
  const sortedBookings = useMemo(() => {
    return [...bookings].sort((a, b) => {
      const dateA = a.bookingTimestamp || a.createdAt || getSlotStart(a) || a.bookingDate;
      const dateB = b.bookingTimestamp || b.createdAt || getSlotStart(b) || b.bookingDate;
      return new Date(dateB).getTime() - new Date(dateA).getTime();
    });
  }, [bookings]);

  const counts = useMemo(() => {
    const c = { all: bookings.length, upcoming: 0, completed: 0, cancelled: 0 };
    bookings.forEach((b) => {
      const s = getDisplayStatus(b);
      if (s === "upcoming" || s === "pending" || s === "confirmed") c.upcoming++;
      else if (s === "completed") c.completed++;
      else if (s === "cancelled") c.cancelled++;
    });
    return c;
  }, [bookings]);

  const visible = useMemo(() => {
    if (filter === "all") return sortedBookings;
    return sortedBookings.filter((b) => {
      const s = getDisplayStatus(b);
      if (filter === "upcoming") return s === "upcoming" || s === "pending" || s === "confirmed";
      return s === filter;
    });
  }, [sortedBookings, filter]);

  const handleBookNow = () => navigate("/#nearby");

  const handleViewReceipt = (booking: Booking) => setReceiptFor(booking);

  const handleCancel = (bookingId: string) => {
    // TODO: implement cancellation
    console.log("Cancel booking:", bookingId);
  };

  const handleReschedule = (bookingId: string) => {
    // TODO: implement rescheduling
    console.log("Reschedule booking:", bookingId);
  };

  const getTotalDuration = (services: Booking["services"]) => services.reduce((total, s) => total + s.duration, 0);

  const FILTERS: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "upcoming", label: "Upcoming" },
    { key: "completed", label: "Completed" },
    { key: "cancelled", label: "Cancelled" },
  ];

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 py-10 sm:py-14">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-extrabold">My bookings</h1>
            <p className="mt-1 text-slate-500">Track upcoming washes and revisit past ones.</p>
          </div>
          <Button onClick={handleBookNow} leftIcon={<CalendarPlus className="h-4 w-4" />}>
            New booking
          </Button>
        </div>

        {/* Filters */}
        {!loading && bookings.length > 0 && (
          <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${
                  filter === f.key ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300"
                }`}
              >
                {f.label}
                <span className={`rounded-full px-1.5 text-xs ${filter === f.key ? "bg-white/20" : "bg-slate-100 text-slate-500"}`}>{counts[f.key]}</span>
              </button>
            ))}
          </div>
        )}

        <div className="mt-6 space-y-4">
          {error && (
            <Alert tone="error">
              <div className="flex items-center justify-between gap-4">
                <span>{error}</span>
                <button onClick={fetchBookingHistory} className="inline-flex items-center gap-1 font-semibold underline-offset-2 hover:underline">
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </button>
              </div>
            </Alert>
          )}

          {loading &&
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6">
                <div className="flex justify-between">
                  <Skeleton className="h-5 w-48" />
                  <Skeleton className="h-6 w-24 rounded-full" />
                </div>
                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                  <Skeleton className="h-10" />
                </div>
              </div>
            ))}

          {!loading && bookings.length === 0 && !error && (
            <EmptyState
              icon={<CalendarDays />}
              title="No bookings yet"
              description="When you book a wash, it'll show up here so you can keep track of it."
              action={<Button onClick={handleBookNow} leftIcon={<CalendarPlus className="h-4 w-4" />}>Book your first wash</Button>}
            />
          )}

          {!loading && bookings.length > 0 && visible.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
              No {filter} bookings.
            </div>
          )}

          {!loading &&
            visible.map((booking) => {
              const displayStatus = getDisplayStatus(booking);
              const status = STATUS_META[displayStatus] ?? STATUS_META.pending;
              const payment = PAYMENT_META[booking.paymentStatus] ?? PAYMENT_META.unpaid;
              const totalDuration = getTotalDuration(booking.services);
              const bookingTime = booking.bookingTimestamp || booking.createdAt;
              const isActive = displayStatus === "upcoming" || displayStatus === "pending";
              const slotStart = getSlotStart(booking);
              const slotEnd = getSlotEnd(booking);
              const startDate = new Date(slotStart || booking.bookingDate);

              return (
                <article key={booking._id} className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition hover:shadow-lift">
                  <div className="flex flex-col gap-5 p-5 sm:flex-row sm:p-6">
                    {/* Date block */}
                    <div className={`flex h-20 w-20 shrink-0 flex-col items-center justify-center rounded-2xl ${isActive ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-700"}`}>
                      <span className="text-xs font-semibold uppercase opacity-80">{startDate.toLocaleDateString("en-IN", { month: "short" })}</span>
                      <span className="text-2xl leading-none font-extrabold">{startDate.getDate()}</span>
                      <span className="mt-0.5 text-[11px] opacity-80">{startDate.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <h2 className="truncate text-lg font-bold">{shopNameOf(booking) || booking.washerName || "Car wash booking"}</h2>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1"><Hash className="h-3 w-3" />{booking._id.slice(-8).toUpperCase()}</span>
                            {bookingTime && <span>Booked {formatDate(bookingTime)}, {formatTime(bookingTime)}</span>}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={status.tone} icon={status.icon}>{status.label}</Badge>
                          <Badge tone={payment.tone}>{payment.label}</Badge>
                        </div>
                      </div>

                      <div className="mt-5 grid gap-4 sm:grid-cols-3">
                        <Detail icon={<CalendarDays />} label="Date" value={formatDate(booking.bookingDate)} />
                        <Detail icon={<Clock />} label="Time slot" value={formatTimeSlot(slotStart, slotEnd)} sub={booking.timeSlotName} />
                        <Detail icon={<Timer />} label="Duration" value={`${totalDuration} min`} />
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {booking.services.map((s, i) => (
                          <span key={i} className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                            {s.name} · ₹{s.price}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <footer className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/60 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                    <div className="flex items-center gap-6 text-sm">
                      <div className="flex items-center gap-2">
                        <Wallet className="h-4 w-4 text-slate-400" />
                        <span className="text-slate-500">Total</span>
                        <span className="text-base font-extrabold text-slate-900">₹{booking.totalPrice}</span>
                      </div>
                      {booking.amountPaid > 0 && <span className="font-semibold text-emerald-700">Advance paid ₹{booking.amountPaid}</span>}
                      {Math.max((booking.totalPrice || 0) - (booking.amountPaid || 0), 0) > 0 && (
                        <span className="font-semibold text-amber-600">
                          Balance ₹{Math.max((booking.totalPrice || 0) - (booking.amountPaid || 0), 0)} at center
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {isActive && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => handleReschedule(booking._id)}>Reschedule</Button>
                          <Button size="sm" variant="danger" onClick={() => handleCancel(booking._id)}>Cancel</Button>
                        </>
                      )}
                      {booking.amountPaid > 0 ? (
                        <Button size="sm" variant="secondary" onClick={() => handleViewReceipt(booking)} leftIcon={<Receipt className="h-4 w-4" />}>
                          View receipt
                        </Button>
                      ) : (
                        <span className="inline-flex h-9 items-center text-xs font-medium text-slate-400">No payment yet</span>
                      )}
                    </div>
                  </footer>
                </article>
              );
            })}
        </div>
      </div>

      {receiptFor && <AdvanceReceipt booking={receiptFor} customer={customer} onClose={() => setReceiptFor(null)} />}
    </div>
  );
}

function Detail({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string; sub?: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5 text-slate-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-800">{value}</p>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
    </div>
  );
}
