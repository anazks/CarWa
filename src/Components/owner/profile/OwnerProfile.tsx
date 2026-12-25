import { useState, useEffect, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { User, Phone, Mail, MapPin, Store, Clock, Crown, Globe, Image as ImageIcon, Pencil, CalendarDays, Plus } from "lucide-react";
import OwnerLayout from "../Layout/OwnerLayout";
import { getProfileShop, getmyshops, updateShopProfile } from "../../../Api/Service";
import Button from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Alert, Badge, EmptyState, PageLoader, Panel } from "../../ui/Feedback";

/* ================= TYPES ================= */
interface OwnerInfo {
  name: string;
  shopName: string;
  phone: string;
  email: string;
  location: string;
  openTime: string;
  closeTime: string;
  closedOn: string;
}

// Shop document as returned by /shop/viewMyshop (Mongo field names are capitalised)
interface Shop {
  _id: string;
  ShopName: string;
  City: string;
  ExactLocation: string;
  ExactLocationCoord?: { type: string; coordinates: [number, number] }; // [lng, lat]
  IsPremium: boolean;
  Mobile: number | string;
  ProfileImage?: string;
  ShopOwnerId: string;
  Timing: string;
  createdAt: string;
  updatedAt: string;
  media?: any[];
  website?: string;
}

const formatDate = (d?: string) => (d ? new Date(d).toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" }) : "—");

/* ================= COMPONENT ================= */
export default function OwnerProfile() {
  const navigate = useNavigate();
  const [ownerId, setOwnerId] = useState<string>("");
  const [ownerInfo, setOwnerInfo] = useState<OwnerInfo>({
    name: "",
    shopName: "",
    phone: "",
    email: "",
    location: "",
    openTime: "09:00",
    closeTime: "19:00",
    closedOn: "Sunday",
  });
  const [shop, setShop] = useState<Shop | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saveLoading, setSaveLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  /* ================= FETCH DATA ================= */
  useEffect(() => {
    fetchOwnerProfile();
    getmyshopsfn();
  }, []);

  const getmyshopsfn = async () => {
    try {
      const res = await getmyshops();
      if (res.success) {
        setShop(res.data);
        if (res.data?.ShopName) setOwnerInfo((prev) => (prev.shopName ? prev : { ...prev, shopName: res.data.ShopName }));
      }
    } catch (err: any) {
      // 404 simply means the owner hasn't created a shop yet
      if (err.response?.status !== 404) {
        console.error("Error fetching my shop:", err);
        setError(err.message || "An error occurred while fetching shop");
      }
    }
  };

  const fetchOwnerProfile = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await getProfileShop();
      if (response.success) {
        const data = response.data;
        setOwnerId(data._id || "");
        setOwnerInfo((prev) => ({
          name: `${data.firstName || ""} ${data.lastName || ""}`.trim(),
          shopName: data.shopName || prev.shopName || "",
          phone: data.mobileNo || "",
          email: data.email || "",
          location: data.city || "",
          openTime: data.openTime || "09:00",
          closeTime: data.closeTime || "19:00",
          closedOn: data.closedOn || "Sunday",
        }));
      } else {
        setError(response.message || "Failed to fetch profile");
      }
    } catch (err: any) {
      console.error("Error fetching shop profile:", err);
      setError(err.message || "An error occurred while fetching profile");
    } finally {
      setLoading(false);
    }
  };

  /* ================= HANDLERS ================= */
  const handleOwnerChange = (field: keyof OwnerInfo, value: string) => {
    setOwnerInfo((prev) => ({ ...prev, [field]: value }));
    if (error) setError(null);
    if (success) setSuccess(null);
  };

  const handleSave = async () => {
    if (!ownerInfo.name || !ownerInfo.phone || !ownerInfo.email || !ownerInfo.location) {
      setError("Please fill in all required fields.");
      return;
    }
    if (!ownerId) {
      setError("Couldn't identify your account. Please sign in again.");
      return;
    }

    setSaveLoading(true);
    setError(null);
    setSuccess(null);
    try {
      const [firstName, ...rest] = ownerInfo.name.trim().split(/\s+/);
      const payload = {
        firstName,
        lastName: rest.join(" "),
        mobileNo: ownerInfo.phone,
        email: ownerInfo.email,
        city: ownerInfo.location,
      };
      const response = await updateShopProfile(ownerId, payload);

      if (response.success) {
        setSuccess("Profile updated successfully.");
        setIsEditing(false);
        await fetchOwnerProfile();
      } else {
        setError(response.message || "Failed to update profile");
      }
    } catch (err: any) {
      console.error("Error updating shop profile:", err);
      setError(err.response?.data?.message || err.message || "An error occurred while updating profile");
    } finally {
      setSaveLoading(false);
    }
  };

  if (loading) {
    return (
      <OwnerLayout title="Profile">
        <PageLoader label="Loading profile…" />
      </OwnerLayout>
    );
  }

  const initials = ownerInfo.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase() || "O";

  return (
    <OwnerLayout
      title="Profile"
      subtitle="Your account and shop details"
      actions={
        !isEditing && (
          <Button size="sm" variant="outline" onClick={() => setIsEditing(true)} leftIcon={<Pencil className="h-4 w-4" />}>
            Edit
          </Button>
        )
      }
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {error && <Alert tone="error" onClose={() => setError(null)}>{error}</Alert>}
        {success && <Alert tone="success" onClose={() => setSuccess(null)}>{success}</Alert>}

        <div className="grid gap-6 lg:grid-cols-[1.1fr_1fr]">
          {/* Owner card */}
          <Panel title="Owner details" subtitle="Used for account and payout communication" icon={<User />}>
            <div className="mb-6 flex items-center gap-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 text-xl font-extrabold text-white">{initials}</span>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold text-slate-900">{ownerInfo.name || "Shop owner"}</p>
                <p className="truncate text-sm text-slate-500">{ownerInfo.email}</p>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-4">
                <Input label="Full name" required icon={<User />} value={ownerInfo.name} onChange={(e) => handleOwnerChange("name", e.target.value)} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Input label="Phone" required icon={<Phone />} value={ownerInfo.phone} onChange={(e) => handleOwnerChange("phone", e.target.value)} />
                  <Input label="City" required icon={<MapPin />} value={ownerInfo.location} onChange={(e) => handleOwnerChange("location", e.target.value)} />
                </div>
                <Input label="Email" required type="email" icon={<Mail />} value={ownerInfo.email} onChange={(e) => handleOwnerChange("email", e.target.value)} />
                <div className="flex justify-end gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setIsEditing(false);
                      fetchOwnerProfile();
                    }}
                  >
                    Cancel
                  </Button>
                  <Button onClick={handleSave} loading={saveLoading}>Save changes</Button>
                </div>
              </div>
            ) : (
              <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
                <InfoRow icon={<Phone />} label="Phone" value={ownerInfo.phone} />
                <InfoRow icon={<Mail />} label="Email" value={ownerInfo.email} />
                <InfoRow icon={<MapPin />} label="City" value={ownerInfo.location} />
                <InfoRow icon={<Store />} label="Shop" value={ownerInfo.shopName || shop?.ShopName || ""} />
              </dl>
            )}
          </Panel>

          {/* Shop card */}
          {shop ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-soft">
              <div className="relative h-44 bg-gradient-to-br from-brand-100 to-accent-50">
                {shop.ProfileImage ? (
                  <img src={shop.ProfileImage} alt={shop.ShopName} className="h-full w-full object-cover" onError={(e) => (e.currentTarget.style.display = "none")} />
                ) : (
                  <div className="flex h-full items-center justify-center text-brand-300"><ImageIcon className="h-10 w-10" /></div>
                )}
                {shop.IsPremium && <Badge tone="premium" icon={<Crown />} className="absolute top-3 left-3">Premium</Badge>}
              </div>
              <div className="p-6">
                <h2 className="text-xl font-bold">{shop.ShopName}</h2>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
                  <MapPin className="h-4 w-4" />
                  {shop.ExactLocation}, {shop.City}
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  <Tile icon={<Clock />} label="Hours" value={shop.Timing} />
                  <Tile icon={<Phone />} label="Phone" value={String(shop.Mobile ?? "—")} />
                  {shop.website && (
                    <Tile
                      icon={<Globe />}
                      label="Website"
                      value={
                        <a href={shop.website.startsWith("http") ? shop.website : `https://${shop.website}`} target="_blank" rel="noopener noreferrer" className="text-brand-600 hover:underline">
                          {shop.website.replace(/^https?:\/\//, "")}
                        </a>
                      }
                    />
                  )}
                  <Tile icon={<ImageIcon />} label="Gallery" value={`${shop.media?.length ?? 0} photos`} />
                </div>

                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-100 pt-4 text-xs text-slate-400">
                  <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Created {formatDate(shop.createdAt)}</span>
                  <span>Updated {formatDate(shop.updatedAt)}</span>
                  {shop.ExactLocationCoord && (
                    <span>
                      {shop.ExactLocationCoord.coordinates[1].toFixed(4)}, {shop.ExactLocationCoord.coordinates[0].toFixed(4)}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<Store />}
              title="No shop yet"
              description="Create your shop listing so customers can find and book you."
              action={<Button onClick={() => navigate("/owner/addShop")} leftIcon={<Plus className="h-4 w-4" />}>Create shop</Button>}
            />
          )}
        </div>

        <Panel
          title="Shop timing"
          subtitle="Customers book within your working hours"
          icon={<Clock />}
          action={<Button size="sm" variant="secondary" onClick={() => navigate("/owner/timeslots")}>Manage hours</Button>}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <Tile icon={<Clock />} label="Opens" value={ownerInfo.openTime} />
            <Tile icon={<Clock />} label="Closes" value={ownerInfo.closeTime} />
            <Tile icon={<CalendarDays />} label="Closed on" value={ownerInfo.closedOn} />
          </div>
        </Panel>
      </div>
    </OwnerLayout>
  );
}

/* ================= REUSABLE COMPONENTS ================= */
function InfoRow({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-slate-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <div className="min-w-0">
        <dt className="text-xs font-medium text-slate-400">{label}</dt>
        <dd className="truncate text-sm font-semibold text-slate-800">{value || <span className="font-normal text-slate-400">Not specified</span>}</dd>
      </div>
    </div>
  );
}

function Tile({ icon, label, value }: { icon: ReactNode; label: string; value: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-brand-600 shadow-sm [&>svg]:h-4 [&>svg]:w-4">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-400">{label}</p>
        <p className="truncate text-sm font-semibold text-slate-800">{value}</p>
      </div>
    </div>
  );
}
