import { useEffect, useState, type ReactNode } from "react";
import { Plus, Trash2, Store, MapPin, Phone, Clock, Globe, Image as ImageIcon, Crown, Crosshair, Check } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { addnewShop } from "../../../Api/Service";
import { useAuth } from "../../../Context/UserContext";
import OwnerLayout from "../Layout/OwnerLayout";
import Button from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Alert } from "../../ui/Feedback";

interface MediaItem {
  url: string;
  title: string;
  description?: string;
}

export default function AddShop() {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Form states
  const [profileImage, setProfileImage] = useState<string>("");
  const [shopName, setShopName] = useState<string>("");
  const [city, setCity] = useState<string>("");
  const [exactLocation, setExactLocation] = useState<string>("");
  const [latitude, setLatitude] = useState<number>(10.0123); // Default Kochi
  const [longitude, setLongitude] = useState<number>(76.2123);
  const [mobile, setMobile] = useState<string>("");
  const [timing, setTiming] = useState<string>("");
  const [website, setWebsite] = useState<string>("");
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [isPremium, setIsPremium] = useState<boolean>(false);
  const [premiumStartDate, setPremiumStartDate] = useState<string>("");
  const [premiumEndDate, setPremiumEndDate] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [success, setSuccess] = useState<string>("");

  const addMedia = () => setMedia([...media, { url: "", title: "", description: "" }]);
  const updateMedia = (index: number, field: keyof MediaItem, value: string) => {
    const updated = [...media];
    updated[index] = { ...updated[index], [field]: value };
    setMedia(updated);
  };
  const removeMedia = (index: number) => setMedia(media.filter((_, i) => i !== index));

  function LocationMarker() {
    useMapEvents({
      click: (e) => {
        setLatitude(e.latlng.lat);
        setLongitude(e.latlng.lng);
      },
    });
    return latitude && longitude ? <Marker position={[latitude, longitude]} /> : null;
  }

  const handleSubmit = async () => {
    if (!shopName || !city || !exactLocation || !mobile || !timing || !website) {
      setError("Please fill in all required fields.");
      return;
    }
    if (mobile.length !== 10 || !/^\d{10}$/.test(mobile)) {
      setError("Mobile must be a valid 10-digit number.");
      return;
    }
    if (!/^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/.test(website)) {
      setError("Please enter a valid website URL.");
      return;
    }
    if (media.some((m) => !m.url || !m.title)) {
      setError("Every gallery item needs a URL and a title.");
      return;
    }
    if (isPremium && (!premiumStartDate || !premiumEndDate)) {
      setError("Premium start and end dates are required when premium is enabled.");
      return;
    }

    setLoading(true);
    setError("");
    setSuccess("");
    try {
      const shopData = {
        ProfileImage: profileImage || undefined,
        ShopName: shopName.trim(),
        City: city.trim(),
        ExactLocation: exactLocation.trim(),
        ExactLocationCoord: { type: "Point", coordinates: [longitude, latitude] },
        Mobile: Number(mobile),
        Timing: timing.trim(),
        website: website.trim(),
        media: media.length > 0 ? media : undefined,
        ShopOwnerId: user?.id,
        IsPremium: isPremium,
        ...(isPremium && {
          PremiumStartDate: new Date(premiumStartDate),
          PremiumEndDate: new Date(premiumEndDate),
        }),
      };

      const response = await addnewShop(shopData);
      if (response.success) {
        setSuccess("Shop created! Next, set your working hours…");
        setTimeout(() => navigate("/owner/timeslots"), 1500);
      } else {
        throw new Error(response.message || "Failed to add shop.");
      }
    } catch (err: any) {
      console.error("Add Shop error:", err);
      setError(err.response?.data?.message || err.message || "Failed to add shop. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setProfileImage("");
    setShopName("");
    setCity("");
    setExactLocation("");
    setLatitude(10.0123);
    setLongitude(76.2123);
    setMobile("");
    setTiming("");
    setWebsite("");
    setMedia([]);
    setIsPremium(false);
    setPremiumStartDate("");
    setPremiumEndDate("");
    setError("");
    setSuccess("");
  };

  const [recenter, setRecenter] = useState<[number, number] | null>(null);
  const locateMe = () => {
    navigator.geolocation?.getCurrentPosition((pos) => {
      setLatitude(pos.coords.latitude);
      setLongitude(pos.coords.longitude);
      setRecenter([pos.coords.latitude, pos.coords.longitude]);
    });
  };

  const requiredFilled = !!(shopName && city && exactLocation && mobile && timing && website);

  return (
    <OwnerLayout title="Shop setup" subtitle="Tell customers about your wash center">
      <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          <Section n={1} icon={<Store />} title="Basic details" subtitle="How your center appears to customers">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Input label="Shop name" required value={shopName} onChange={(e) => setShopName(e.target.value)} placeholder="Sparkle Auto Spa" icon={<Store />} />
              </div>
              <Input label="Mobile number" required type="tel" value={mobile} onChange={(e) => setMobile(e.target.value.replace(/\D/g, ""))} placeholder="9876543210" maxLength={10} icon={<Phone />} />
              <Input label="Operating hours" required value={timing} onChange={(e) => setTiming(e.target.value)} placeholder="9:00 AM – 6:00 PM" icon={<Clock />} />
              <Input label="Website" required type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yourwash.com" icon={<Globe />} />
              <Input label="Cover image URL" type="url" value={profileImage} onChange={(e) => setProfileImage(e.target.value)} placeholder="https://…/cover.jpg" icon={<ImageIcon />} hint="Optional, shown on your listing card" />
            </div>
          </Section>

          <Section n={2} icon={<MapPin />} title="Location" subtitle="Helps nearby customers find you">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="City" required value={city} onChange={(e) => setCity(e.target.value)} placeholder="Kochi" />
              <Input label="Street / landmark" required value={exactLocation} onChange={(e) => setExactLocation(e.target.value)} placeholder="MG Road, near Lulu Mall" />
            </div>
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-sm font-medium text-slate-700">Pin your exact location</p>
                <button type="button" onClick={locateMe} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700">
                  <Crosshair className="h-3.5 w-3.5" /> Use my location
                </button>
              </div>
              <div className="relative z-0 overflow-hidden rounded-xl border border-slate-200">
                <MapContainer center={[latitude, longitude]} zoom={13} style={{ height: 300, width: "100%" }}>
                  <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
                  <LocationMarker />
                  <Recenter to={recenter} />
                </MapContainer>
              </div>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                Click on the map to move the pin · {latitude.toFixed(5)}, {longitude.toFixed(5)}
              </p>
            </div>
          </Section>

          <Section n={3} icon={<ImageIcon />} title="Gallery" subtitle="Optional photos of your facility and work">
            <div className="space-y-3">
              {media.map((item, index) => (
                <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Photo {index + 1}</p>
                    <button type="button" onClick={() => removeMedia(index)} className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-red-600">
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Input type="url" value={item.url} onChange={(e) => updateMedia(index, "url", e.target.value)} placeholder="Image URL" />
                    <Input value={item.title} onChange={(e) => updateMedia(index, "title", e.target.value)} placeholder="Caption" />
                    <div className="sm:col-span-2">
                      <Input value={item.description || ""} onChange={(e) => updateMedia(index, "description", e.target.value)} placeholder="Description (optional)" />
                    </div>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addMedia}
                className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 py-4 text-sm font-semibold text-slate-500 transition hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700"
              >
                <Plus className="h-4 w-4" /> Add photo
              </button>
            </div>
          </Section>

          <Section n={4} icon={<Crown />} title="Premium listing" subtitle="Appear with a Premium badge in search results">
            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-slate-200 p-4">
              <div>
                <p className="text-sm font-semibold text-slate-900">Enable premium listing</p>
                <p className="text-xs text-slate-500">Highlight your center to nearby customers</p>
              </div>
              <span className="relative inline-flex">
                <input type="checkbox" className="peer sr-only" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} />
                <span className="h-6 w-11 rounded-full bg-slate-200 transition peer-checked:bg-brand-600" />
                <span className="absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
              </span>
            </label>
            {isPremium && (
              <div className="mt-4 grid gap-4 sm:grid-cols-2 animate-fade-up">
                <Input label="Start date" type="date" value={premiumStartDate} onChange={(e) => setPremiumStartDate(e.target.value)} />
                <Input label="End date" type="date" value={premiumEndDate} onChange={(e) => setPremiumEndDate(e.target.value)} />
              </div>
            )}
          </Section>
        </div>

        {/* Sticky summary */}
        <aside>
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
              <div className="relative h-36 bg-gradient-to-br from-brand-100 to-accent-50">
                {profileImage ? (
                  <img src={profileImage} alt="" className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
                ) : (
                  <div className="flex h-full items-center justify-center text-brand-300"><Store className="h-10 w-10" /></div>
                )}
                {isPremium && <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-400 to-orange-400 px-2.5 py-1 text-xs font-semibold text-white"><Crown className="h-3.5 w-3.5" />Premium</span>}
              </div>
              <div className="p-4">
                <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Listing preview</p>
                <p className="mt-1 truncate font-bold text-slate-900">{shopName || "Your shop name"}</p>
                <p className="mt-0.5 truncate text-sm text-slate-500">{[exactLocation, city].filter(Boolean).join(", ") || "Address"}</p>
                {timing && <p className="mt-1 text-xs text-slate-500">{timing}</p>}
              </div>
            </div>

            {error && <Alert tone="error" onClose={() => setError("")}>{error}</Alert>}
            {success && <Alert tone="success">{success}</Alert>}

            <Button size="lg" fullWidth onClick={handleSubmit} loading={loading} disabled={!requiredFilled}>
              {loading ? "Creating shop…" : "Create shop"}
            </Button>
            <div className="flex justify-between text-xs">
              <button onClick={() => navigate("/owner")} className="font-semibold text-slate-500 hover:text-slate-800">Back to dashboard</button>
              <button onClick={resetForm} className="font-semibold text-slate-400 hover:text-red-600">Reset form</button>
            </div>
          </div>
        </aside>
      </div>
    </OwnerLayout>
  );
}

function Recenter({ to }: { to: [number, number] | null }) {
  const map = useMap();
  useEffect(() => {
    if (to) map.setView(to, 16);
  }, [to, map]);
  return null;
}

function Section({ n, icon, title, subtitle, children }: { n: number; icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white shadow-soft">
      <header className="flex items-center gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <span className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600 [&>svg]:h-5 [&>svg]:w-5">
          {icon}
          <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-slate-900 text-[10px] font-bold text-white">{n}</span>
        </span>
        <div>
          <h2 className="text-base font-bold">{title}</h2>
          <p className="text-sm text-slate-500">{subtitle}</p>
        </div>
      </header>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}
