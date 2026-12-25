import { useCallback, useEffect, useRef, useState } from "react";
import { Clock, Navigation, Crown, MapPin, ArrowRight, LocateFixed, Car } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { getAllShops, getShopInfo } from "../../Api/Shop";
import Button from "../ui/Button";
import { Badge, EmptyState, Skeleton } from "../ui/Feedback";

type Shop = {
  _id: string;
  ShopName: string;
  ProfileImage?: string;
  Timing: string;
  City: string;
  ExactLocation: string;
  distance?: number;
  IsPremium: boolean;
  ExactLocationCoord?: { coordinates?: [number, number] };
};

// Straight-line distance in metres between two [lng, lat] points.
function distanceMeters(lng1: number, lat1: number, lng2: number, lat2: number) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

type Status = "locating" | "loading" | "ready" | "denied" | "error";

export default function Card() {
  const navigate = useNavigate();
  const location = useLocation();
  const sectionRef = useRef<HTMLElement>(null);
  const [shops, setShops] = useState<Shop[]>([]);
  const [status, setStatus] = useState<Status>("locating");
  // True when nothing was within range and we're showing every center instead.
  const [showingAll, setShowingAll] = useState(false);

  /* ================= FETCH SHOPS ================= */
  const fetchNearbyShops = async (lng: number, lat: number) => {
    setStatus("loading");
    setShowingAll(false);
    try {
      const response = await getShopInfo(lng, lat);
      setShops(response.shops || []);
      setStatus("ready");
    } catch (error: any) {
      // 404 just means "no centers within range", not a connection problem.
      if (error?.response?.status !== 404) {
        console.error("Fetch shops error:", error);
        setStatus("error");
        return;
      }
      try {
        const all = await getAllShops();
        const list: Shop[] = (Array.isArray(all?.data) ? all.data : []).map((s: Shop) => {
          const c = s.ExactLocationCoord?.coordinates;
          return c && c.length === 2 ? { ...s, distance: distanceMeters(lng, lat, c[0], c[1]) } : s;
        });
        list.sort((a, b) => (a.distance ?? Infinity) - (b.distance ?? Infinity));
        setShops(list);
        setShowingAll(list.length > 0);
        setStatus("ready");
      } catch (fallbackError) {
        console.error("Fetch all shops error:", fallbackError);
        setStatus("error");
      }
    }
  };

  /* ================= GET USER LOCATION ================= */
  const locate = useCallback(() => {
    if (!navigator.geolocation) {
      setStatus("denied");
      return;
    }
    setStatus("locating");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        fetchNearbyShops(longitude, latitude);
      },
      (error) => {
        console.error("Location error:", error);
        setStatus("denied");
      },
      { enableHighAccuracy: true }
    );
  }, []);

  useEffect(() => {
    locate();
  }, [locate]);

  /* Scroll here when arriving via "/#nearby" */
  useEffect(() => {
    if (location.hash === "#nearby") {
      sectionRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [location.hash]);

  return (
    <section id="nearby" ref={sectionRef} className="scroll-mt-16 bg-slate-50 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-bold tracking-wide text-brand-600 uppercase">Near you</p>
            <h2 className="mt-2 text-3xl font-extrabold sm:text-4xl">Wash centers around you</h2>
            <p className="mt-2 text-slate-500">Sorted by distance. Pick a center to see services and open slots.</p>
          </div>
          {status === "ready" && shops.length > 0 && (
            <p className="text-sm font-medium text-slate-500">
              {shops.length} center{shops.length > 1 ? "s" : ""} found
            </p>
          )}
        </div>

        {(status === "locating" || status === "loading") && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Skeleton className="h-48 rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-2/3" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        )}

        {status === "denied" && (
          <EmptyState
            icon={<LocateFixed />}
            title="Turn on location to see nearby centers"
            description="We use your location only to show wash centers close to you. Allow location access in your browser, then try again."
            action={<Button onClick={locate} leftIcon={<LocateFixed className="h-4 w-4" />}>Try again</Button>}
          />
        )}

        {status === "error" && (
          <EmptyState
            icon={<MapPin />}
            title="We couldn't load centers right now"
            description="Please check your connection and try again."
            action={<Button onClick={locate}>Retry</Button>}
          />
        )}

        {status === "ready" && shops.length === 0 && (
          <EmptyState
            icon={<Car />}
            title="No wash centers nearby yet"
            description="We're growing fast. Check back soon, or invite your favourite wash center to join."
          />
        )}

        {status === "ready" && showingAll && (
          <p className="mb-6 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            <MapPin className="h-4 w-4 shrink-0" />
            No centers within 20 km of you yet, so we're showing all centers, closest first.
          </p>
        )}

        {status === "ready" && shops.length > 0 && (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {shops.map((shop, i) => (
              <article
                key={shop._id}
                onClick={() => navigate(`/details/${shop._id}`)}
                className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft transition-all duration-300 hover:-translate-y-1 hover:shadow-lift animate-fade-up"
                style={{ animationDelay: `${Math.min(i, 6) * 60}ms` }}
              >
                <div className="relative h-48 overflow-hidden bg-gradient-to-br from-brand-100 to-accent-50">
                  {shop.ProfileImage ? (
                    <img
                      src={shop.ProfileImage}
                      alt={shop.ShopName}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      onError={(e) => (e.currentTarget.style.display = "none")}
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Car className="h-14 w-14 text-brand-300" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

                  {shop.IsPremium && (
                    <Badge tone="premium" icon={<Crown />} className="absolute top-3 left-3 shadow-md">
                      Premium
                    </Badge>
                  )}

                  {typeof shop.distance === "number" && (
                    <span className="absolute right-3 bottom-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-800 shadow-sm backdrop-blur">
                      <Navigation className="h-3.5 w-3.5 text-brand-600" />
                      {(shop.distance / 1000).toFixed(1)} km
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-lg leading-snug font-bold group-hover:text-brand-700">{shop.ShopName}</h3>
                  <p className="mt-1.5 flex items-start gap-1.5 text-sm text-slate-500">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span className="line-clamp-2">
                      {shop.ExactLocation}, {shop.City}
                    </span>
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm text-slate-600">
                    <Clock className="h-4 w-4 text-slate-400" />
                    {shop.Timing}
                  </p>

                  <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                    <span className="text-sm font-medium text-slate-500">View services & slots</span>
                    <span className="inline-flex items-center gap-1 text-sm font-bold text-brand-600">
                      Book now
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
