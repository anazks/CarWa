import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck, CalendarDays, IndianRupee, Clock, Plus, Sparkles, ArrowRight, Store } from "lucide-react";
import OwnerLayout from "../Layout/OwnerLayout";
import Button from "../../ui/Button";
import { Alert, Badge, PageLoader, Panel } from "../../ui/Feedback";
import { useAuth } from "../../../Context/UserContext";
import { getMyShopBookings, getmyshops } from "../../../Api/Service";

const STATUS_TONE: Record<string, "warning" | "info" | "success" | "danger"> = {
  pending: "warning",
  confirmed: "info",
  completed: "success",
  cancelled: "danger",
};

export default function OwnerDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [shop, setShop] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        setError("");
        const [shopRes, bookingsRes] = await Promise.all([
          getmyshops().catch(() => null),
          getMyShopBookings(1, 50).catch(() => null),
        ]);
        if (shopRes?.success && shopRes.data) {
          setShop(shopRes.data);
        }
        if (bookingsRes?.success && Array.isArray(bookingsRes.data)) {
          setBookings(bookingsRes.data);
        }
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const todayKey = new Date().toDateString();
    const todayCount = bookings.filter((b) => {
      const d = new Date(b.timeSlot?.startingTime || b.bookingDate);
      return !isNaN(d.getTime()) && d.toDateString() === todayKey;
    }).length;

    const totalRevenue = bookings.reduce((sum, b) => {
      if (b.bookingStatus === "cancelled") return sum;
      return sum + Number(b.amountPaid || b.totalPrice || 0);
    }, 0);

    const activeCount = bookings.filter(
      (b) => b.bookingStatus === "pending" || b.bookingStatus === "confirmed"
    ).length;

    return [
      { icon: CalendarCheck, label: "Total bookings", value: String(bookings.length), tone: "bg-brand-50 text-brand-600" },
      { icon: CalendarDays, label: "Today", value: String(todayCount), tone: "bg-accent-50 text-accent-600" },
      { icon: IndianRupee, label: "Revenue", value: `₹${totalRevenue.toLocaleString("en-IN")}`, tone: "bg-emerald-50 text-emerald-600" },
      { icon: Clock, label: "Active", value: String(activeCount), tone: "bg-amber-50 text-amber-600" },
    ];
  }, [bookings]);

  const recentBookings = bookings.slice(0, 5);

  if (loading) {
    return (
      <OwnerLayout title="Dashboard" subtitle="Overview of your wash center">
        <PageLoader label="Loading dashboard…" />
      </OwnerLayout>
    );
  }

  return (
    <OwnerLayout
      title="Dashboard"
      subtitle={shop?.ShopName ? `${shop.ShopName} · ${shop.City || ""}` : "Overview of your wash center"}
      actions={
        <Button size="sm" onClick={() => navigate("/owner/services")} leftIcon={<Plus className="h-4 w-4" />}>
          <span className="hidden sm:inline">Add service</span>
          <span className="sm:hidden">Add</span>
        </Button>
      }
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {error && <Alert tone="error" onClose={() => setError("")}>{error}</Alert>}

        {!shop && (
          <Alert tone="info">
            You haven't added your wash center yet.{" "}
            <button onClick={() => navigate("/owner/addShop")} className="font-semibold underline">
              Create your wash center
            </button>{" "}
            to start receiving bookings.
          </Alert>
        )}

        {/* Simple Welcome Banner */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 via-brand-600 to-accent-500 p-6 text-white sm:p-8">
          <div className="bg-grid absolute inset-0 opacity-40" />
          <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-medium text-brand-100">{greeting},</p>
              <h2 className="mt-1 text-2xl font-extrabold text-white sm:text-3xl">
                {user?.firstName || "Partner"} {shop?.ShopName ? `· ${shop.ShopName}` : ""}
              </h2>
              <p className="mt-2 max-w-lg text-sm text-brand-100">
                Manage your shop's bookings, services, working hours, and available slots from one place.
              </p>
            </div>
            <Button
              variant="dark"
              className="bg-white/15 backdrop-blur hover:bg-white/25"
              onClick={() => navigate("/owner/bookings")}
              rightIcon={<ArrowRight className="h-4 w-4" />}
            >
              View all bookings
            </Button>
          </div>
        </div>

        {/* Real DB Stats */}
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {stats.map(({ icon: Icon, label, value, tone }) => (
            <div key={label} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-soft">
              <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-4 text-sm font-medium text-slate-500">{label}</p>
              <p className="mt-0.5 text-2xl font-extrabold text-slate-900">{value}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: Sparkles, t: "Add & manage services", d: "Set service prices & duration", to: "/owner/services" },
            { icon: Clock, t: "Working hours & slots", d: "Set hours & check available slots", to: "/owner/timeslots" },
            { icon: Store, t: "Shop bookings", d: "View & update customer bookings", to: "/owner/bookings" },
          ].map(({ icon: Icon, t, d, to }) => (
            <button
              key={t}
              onClick={() => navigate(to)}
              className="group flex items-center gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 text-left shadow-soft transition hover:border-brand-200 hover:shadow-lift"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-600 transition group-hover:bg-brand-600 group-hover:text-white">
                <Icon className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="font-bold text-slate-900">{t}</p>
                <p className="text-sm text-slate-500">{d}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-1 group-hover:text-brand-600" />
            </button>
          ))}
        </div>

        {/* Recent Bookings for Logged-In Shop */}
        <Panel
          title="Recent bookings"
          subtitle="Bookings made by customers for your shop"
          icon={<CalendarCheck />}
          action={
            <Button variant="outline" size="sm" onClick={() => navigate("/owner/bookings")}>
              View all
            </Button>
          }
        >
          {recentBookings.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No bookings for your wash center yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentBookings.map((b) => {
                const customerName =
                  b.guest?.name || `${b.userId?.firstName || ""} ${b.userId?.lastName || ""}`.trim() || "Customer";
                const serviceText =
                  Array.isArray(b.services) && b.services.length > 0
                    ? b.services.map((s: any) => s.name).filter(Boolean).join(", ")
                    : "Wash service";
                const d = new Date(b.timeSlot?.startingTime || b.bookingDate);
                const when = !isNaN(d.getTime())
                  ? `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} · ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}`
                  : "—";
                const status = b.bookingStatus || "pending";

                return (
                  <div key={b._id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                    <div>
                      <p className="font-semibold text-slate-900">{customerName}</p>
                      <p className="text-xs text-slate-500">
                        {serviceText} · {when}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-900">
                        ₹{b.totalPrice ?? b.amountPaid ?? 0}
                      </span>
                      <Badge tone={STATUS_TONE[status] || "info"}>{status}</Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </OwnerLayout>
  );
}
