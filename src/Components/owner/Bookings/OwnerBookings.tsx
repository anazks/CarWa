import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Search, CalendarDays, Clock, Car, CheckCircle2, PlayCircle } from "lucide-react";
import OwnerLayout from "../Layout/OwnerLayout";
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

function mapApiBooking(b: any): Booking {
  const first = b.userId?.firstName || "";
  const last = b.userId?.lastName || "";
  const customer = `${first} ${last}`.trim() || "Customer";
  const phone = b.userId?.mobileNo || "—";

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
    vehicle: b.vehicle || "Car",
    service: serviceNames,
    date,
    time,
    amount: Number(b.totalPrice ?? b.amountPaid ?? 0),
    paymentStatus: b.paymentStatus || "unpaid",
    status,
  };
}

export default function OwnerBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");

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
        setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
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
    const q = query.toLowerCase();
    const matchesQ =
      !q ||
      b.customer.toLowerCase().includes(q) ||
      b.phone.toLowerCase().includes(q) ||
      b.vehicle.toLowerCase().includes(q) ||
      b.service.toLowerCase().includes(q);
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
          <div className="relative lg:w-72">
            <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search customer, phone, service"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-10 text-sm outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10"
            />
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
            {/* Desktop table */}
            <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
                    <th className="px-6 py-3.5">Customer</th>
                    <th className="px-4 py-3.5">Vehicle</th>
                    <th className="px-4 py-3.5">Service</th>
                    <th className="px-4 py-3.5">Schedule</th>
                    <th className="px-4 py-3.5">Amount</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((b) => (
                    <tr key={b.id} className="transition hover:bg-slate-50/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-xs font-bold text-brand-700">
                            {b.customer[0]?.toUpperCase() || "C"}
                          </span>
                          <div>
                            <p className="font-semibold text-slate-900">{b.customer}</p>
                            <p className="text-xs text-slate-500">{b.phone}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className="rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">{b.vehicle}</span>
                      </td>
                      <td className="px-4 py-4 text-slate-700">{b.service}</td>
                      <td className="px-4 py-4">
                        <p className="font-medium text-slate-800">{b.date}</p>
                        <p className="text-xs text-slate-500">{b.time}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-900">₹{b.amount}</p>
                        <p className="text-xs capitalize text-slate-500">{b.paymentStatus}</p>
                      </td>
                      <td className="px-4 py-4">
                        <Badge tone={STATUS_TONE[b.status]}>{STATUS_LABEL[b.status]}</Badge>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <ActionButton booking={b} onAdvance={advance} loading={updatingId === b.id} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {visible.length === 0 && <p className="py-12 text-center text-sm text-slate-500">No bookings match your search.</p>}
            </div>

            {/* Mobile cards */}
            <div className="space-y-3 md:hidden">
              {visible.map((b) => (
                <div key={b.id} className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-soft">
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
                  {b.status !== "completed" && b.status !== "cancelled" && (
                    <div className="mt-4">
                      <ActionButton booking={b} onAdvance={advance} loading={updatingId === b.id} full />
                    </div>
                  )}
                </div>
              ))}
              {visible.length === 0 && <p className="rounded-2xl border border-dashed border-slate-300 bg-white py-10 text-center text-sm text-slate-500">No bookings match your search.</p>}
            </div>
          </>
        )}
      </div>
    </OwnerLayout>
  );
}

function ActionButton({
  booking,
  onAdvance,
  loading,
  full,
}: {
  booking: Booking;
  onAdvance: (b: Booking) => void;
  loading?: boolean;
  full?: boolean;
}) {
  if (booking.status === "completed") {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
        <CheckCircle2 className="h-4 w-4" /> Done
      </span>
    );
  }
  if (booking.status === "cancelled") {
    return <span className="text-xs font-medium text-slate-400">Cancelled</span>;
  }
  const starting = booking.status === "pending";
  return (
    <Button
      size="sm"
      variant={starting ? "primary" : "dark"}
      fullWidth={full}
      loading={loading}
      onClick={() => onAdvance(booking)}
      leftIcon={starting ? <PlayCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
      rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
    >
      {starting ? "Confirm" : "Mark complete"}
    </Button>
  );
}
