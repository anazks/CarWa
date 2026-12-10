import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Car, Bike, Truck, Search, MapPin, ArrowUpRight, Sparkles, RotateCcw } from "lucide-react";
import { getAllAddedServices } from "../../Api/Shop";
import Button from "../ui/Button";
import { Alert, Badge, EmptyState, Skeleton } from "../ui/Feedback";

interface AddedService {
  _id: string;
  ServiceName: string;
  Rate: string | number;
  duration: number;
  shopId: string;
  vehicleType?: string[];
  shop?: {
    _id: string;
    ShopName: string;
    City?: string;
    ExactLocation?: string;
  } | null;
}

const VEHICLE_ICONS: Record<string, typeof Car> = {
  Car,
  Bike,
  "Heavy Vehicle": Truck,
};

const VEHICLE_CATEGORIES = ["All", "Car", "Bike", "Heavy Vehicle"] as const;

export default function Services() {
  const navigate = useNavigate();
  const [services, setServices] = useState<AddedService[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedVehicle, setSelectedVehicle] = useState<string>("All");
  const [searchTerm, setSearchTerm] = useState<string>("");

  const fetchServices = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await getAllAddedServices();
      if (res?.success && Array.isArray(res.service)) {
        setServices(res.service);
      } else {
        setServices([]);
      }
    } catch (err: any) {
      console.error("Failed to fetch added services:", err);
      setError(err.response?.data?.message || "Could not load services. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, []);

  const filteredServices = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return services.filter((s) => {
      const types = Array.isArray(s.vehicleType) && s.vehicleType.length > 0
        ? s.vehicleType
        : ["Car", "Bike", "Heavy Vehicle"];
      const matchesVehicle = selectedVehicle === "All" || types.includes(selectedVehicle);
      const matchesSearch =
        !q ||
        s.ServiceName?.toLowerCase().includes(q) ||
        s.shop?.ShopName?.toLowerCase().includes(q) ||
        s.shop?.City?.toLowerCase().includes(q);
      return matchesVehicle && matchesSearch;
    });
  }, [services, selectedVehicle, searchTerm]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Clean Split-Header Strip */}
      <section className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">
                <Sparkles className="h-3.5 w-3.5" />
                Live Wash Services
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
                Available services
              </h1>
              <p className="mt-2 max-w-xl text-sm text-slate-500 sm:text-base">
                Browse services added by verified wash centers and book directly with your preferred center.
              </p>
            </div>

            <div className="relative w-full lg:w-96">
              <Search className="absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search service, wash center, or city…"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pr-4 pl-11 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-500/10"
              />
            </div>
          </div>

          {/* Filter Pills + Count */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
              {VEHICLE_CATEGORIES.map((vehicle) => {
                const Icon = VEHICLE_ICONS[vehicle];
                const active = selectedVehicle === vehicle;
                return (
                  <button
                    key={vehicle}
                    onClick={() => setSelectedVehicle(vehicle)}
                    className={`flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      active
                        ? "bg-brand-600 text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    {Icon && <Icon className="h-4 w-4" />}
                    {vehicle}
                  </button>
                );
              })}
            </div>
            {!loading && (
              <span className="text-xs font-semibold text-slate-500">
                Showing {filteredServices.length} {filteredServices.length === 1 ? "service" : "services"}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-6">
            <Alert tone="error">
              <div className="flex items-center justify-between gap-4">
                <span>{error}</span>
                <button onClick={fetchServices} className="inline-flex items-center gap-1 font-semibold hover:underline">
                  <RotateCcw className="h-3.5 w-3.5" /> Retry
                </button>
              </div>
            </Alert>
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5">
                <Skeleton className="h-5 w-44" />
                <Skeleton className="mt-2 h-4 w-32" />
                <div className="mt-5 flex justify-between">
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-9 w-28 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : services.length === 0 ? (
          <EmptyState
            icon={<Sparkles />}
            title="No services added yet"
            description="Wash centers haven't added any services yet. Check back soon or explore nearby centers."
            action={<Button onClick={() => navigate("/#nearby")}>Explore centers</Button>}
          />
        ) : filteredServices.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <p className="font-semibold text-slate-700">No services match your filter</p>
            <p className="mt-1 text-sm text-slate-500">Try clearing the search or choosing another vehicle type.</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {filteredServices.map((service) => {
              const types =
                Array.isArray(service.vehicleType) && service.vehicleType.length > 0
                  ? service.vehicleType
                  : ["Car", "Bike", "Heavy Vehicle"];

              return (
                <article
                  key={service._id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-soft transition hover:border-brand-300 hover:shadow-lift"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-bold text-slate-900">{service.ServiceName}</h2>
                      {service.shop?.ShopName && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <MapPin className="h-3.5 w-3.5 text-brand-600" />
                          <span className="truncate">
                            {service.shop.ShopName}
                            {service.shop.City ? ` · ${service.shop.City}` : ""}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="shrink-0 text-right">
                      <p className="text-xl font-extrabold text-slate-900">₹{service.Rate}</p>
                      <p className="mt-0.5 flex items-center justify-end gap-1 text-xs text-slate-500">
                        <Clock className="h-3 w-3" />
                        {service.duration} min
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {types.map((v) => {
                        const VIcon = VEHICLE_ICONS[v] || Car;
                        return (
                          <Badge key={v} tone="neutral" icon={<VIcon />}>
                            {v}
                          </Badge>
                        );
                      })}
                    </div>

                    <Button
                      size="sm"
                      onClick={() => navigate(service.shopId ? `/details/${service.shopId}` : "/#nearby")}
                      rightIcon={<ArrowUpRight className="h-4 w-4" />}
                    >
                      Book now
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
