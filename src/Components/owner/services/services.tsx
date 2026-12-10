import { useState, useEffect } from "react";
import { Plus, Trash2, Save, Clock, Car, Bike, Truck, Sparkles, CheckCircle2 } from "lucide-react";
import OwnerLayout from "../Layout/OwnerLayout";
import { AddService, getmyshops, getShopServices, deleteService as deleteServiceApi } from "../../../Api/Service";
import { useAuth } from "../../../Context/UserContext";
import Button from "../../ui/Button";
import { Alert, Badge, EmptyState, PageLoader } from "../../ui/Feedback";

interface Service {
  _id?: string;
  id: number;
  name: string;
  price: string;
  durationValue: string;
  durationUnit: "min" | "hr";
  vehicleType: string[];
}

type Notice = { tone: "success" | "error" | "info"; text: string } | null;

const VEHICLES = [
  { key: "Car", icon: Car },
  { key: "Bike", icon: Bike },
  { key: "Heavy Vehicle", icon: Truck },
];

// Safely extract owner ID from whatever shape useAuth returns
function extractOwnerId(user: any): string | null {
  if (!user) return null;
  const id = user._id ?? user.id ?? user.userId ?? user.user_id ?? null;
  if (!id) console.error("[OwnerServices] Could not find owner ID. user object keys:", Object.keys(user));
  return id ? String(id) : null;
}

// Rejects 0, empty string, and non-numeric
function isValidDuration(val: string): boolean {
  const n = Number(val);
  return val.trim() !== "" && !isNaN(n) && n > 0;
}

const isUnsaved = (s: Service) => s._id === undefined || s._id === null || s._id === "";

export default function OwnerServices() {
  const { user } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [shopId, setShopId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [notice, setNotice] = useState<Notice>(null);

  const mapApiService = (s: any): Service => ({
    _id: s._id,
    id: Math.floor(Date.now() + Math.random() * 1000),
    name: s.ServiceName,
    price: String(s.Rate),
    durationValue: s.duration >= 60 ? String(s.duration / 60) : String(s.duration),
    durationUnit: s.duration >= 60 ? "hr" : "min",
    vehicleType: s.vehicleType ?? ["Car", "Bike", "Heavy Vehicle"],
  });

  const fetchServices = async (sId: string) => {
    const servicesRes = await getShopServices(sId);
    if (servicesRes?.success && servicesRes.data) setServices(servicesRes.data.map(mapApiService));
  };

  useEffect(() => {
    const init = async () => {
      try {
        setLoading(true);
        const shopRes = await getmyshops();
        if (shopRes?.success && shopRes.data) {
          const sId = shopRes.data._id;
          setShopId(sId);
          await fetchServices(sId);
        }
      } catch (error: any) {
        console.error("Initialization error:", error);
        setNotice({
          tone: "error",
          text: error.response?.status === 401 ? "Your session has expired. Please sign out and sign in again." : "Failed to load shop details. Please check your connection.",
        });
      } finally {
        setLoading(false);
      }
    };
    init();
  }, []);

  const addService = () => {
    setServices((prev) => [
      ...prev,
      { id: Math.floor(Date.now() + Math.random() * 1000), name: "", price: "", durationValue: "", durationUnit: "min", vehicleType: ["Car", "Bike", "Heavy Vehicle"] },
    ]);
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 50);
  };

  const updateService = (id: number, field: keyof Service, value: any) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const toggleVehicleType = (id: number, vehicle: string) => {
    setServices((prev) =>
      prev.map((s) => {
        if (s.id !== id) return s;
        const updated = s.vehicleType.includes(vehicle) ? s.vehicleType.filter((v) => v !== vehicle) : [...s.vehicleType, vehicle];
        return { ...s, vehicleType: updated };
      })
    );
  };

  const handleDelete = async (service: Service) => {
    if (service._id) {
      if (!window.confirm(`Delete "${service.name}"? Customers will no longer be able to book it.`)) return;
      try {
        const res = await deleteServiceApi(service._id);
        if (res.success) {
          setServices((prev) => prev.filter((s) => s.id !== service.id));
          setNotice({ tone: "success", text: `"${service.name}" was removed.` });
        } else {
          setNotice({ tone: "error", text: "Server could not delete the service. Please try again." });
        }
      } catch (error) {
        console.error("Delete error:", error);
        setNotice({ tone: "error", text: "Failed to delete service. Please try again." });
      }
    } else {
      setServices((prev) => prev.filter((s) => s.id !== service.id));
    }
  };

  const submitServices = async () => {
    if (!shopId) {
      setNotice({ tone: "error", text: "Shop not found. Please make sure you've created your shop first." });
      return;
    }

    const newServices = services.filter(isUnsaved);
    if (newServices.length === 0) {
      setNotice({ tone: "info", text: "No new services to save. Add a service first." });
      return;
    }

    const incomplete = newServices.some((s) => !s.name.trim() || !s.price.trim() || !isValidDuration(s.durationValue));
    if (incomplete) {
      setNotice({ tone: "error", text: "Please fill in name, price and a valid duration (greater than 0) for every new service." });
      return;
    }

    const ownerId = extractOwnerId(user);
    if (!ownerId) {
      setNotice({ tone: "error", text: "Session error: couldn't find your owner ID. Please sign out and sign in again." });
      return;
    }

    setSaving(true);
    setNotice(null);
    const failedNames: string[] = [];

    // Save each service individually so one failure doesn't block the rest
    for (const svc of newServices) {
      const durationMins = svc.durationUnit === "hr" ? Number(svc.durationValue) * 60 : Number(svc.durationValue);
      const payload = {
        ServiceName: svc.name.trim(),
        Rate: svc.price.trim(),
        duration: durationMins,
        shopId,
        shoperId: ownerId,
        vehicleType: svc.vehicleType,
      };

      try {
        const res = await AddService(payload);
        if (!res?.success) failedNames.push(svc.name);
      } catch (err) {
        console.error("[OwnerServices] AddService threw for:", svc.name, err);
        failedNames.push(svc.name);
      }
    }

    try {
      await fetchServices(shopId);
    } catch (err) {
      console.error("[OwnerServices] Refresh after save failed:", err);
    }

    setSaving(false);

    if (failedNames.length === 0) setNotice({ tone: "success", text: "All services saved and live for customers." });
    else if (failedNames.length < newServices.length) setNotice({ tone: "error", text: `Some services saved, but these failed: ${failedNames.join(", ")}. Please try again.` });
    else setNotice({ tone: "error", text: "Failed to save services. Please try again." });
  };

  const hasNewServices = services.some(isUnsaved);
  const liveCount = services.filter((s) => !isUnsaved(s)).length;
  const draftCount = services.length - liveCount;

  if (loading) {
    return (
      <OwnerLayout title="Services">
        <PageLoader label="Loading your services…" />
      </OwnerLayout>
    );
  }

  return (
    <OwnerLayout
      title="Services"
      subtitle="Manage what you offer and how much it costs"
      actions={
        <Button size="sm" onClick={addService} leftIcon={<Plus className="h-4 w-4" />}>
          Add service
        </Button>
      }
    >
      <div className="mx-auto max-w-5xl space-y-5 pb-24">
        {notice && <Alert tone={notice.tone} onClose={() => setNotice(null)}>{notice.text}</Alert>}

        {services.length > 0 && (
          <div className="flex flex-wrap gap-3 text-sm">
            <Badge tone="success" icon={<CheckCircle2 />}>{liveCount} live</Badge>
            {draftCount > 0 && <Badge tone="warning">{draftCount} unsaved</Badge>}
          </div>
        )}

        {services.length === 0 && (
          <EmptyState
            icon={<Sparkles />}
            title="No services yet"
            description="Add your first service so customers can start booking. You can set different prices per service."
            action={<Button onClick={addService} leftIcon={<Plus className="h-4 w-4" />}>Add your first service</Button>}
          />
        )}

        {services.map((service) => {
          const locked = !!service._id;
          return (
            <div
              key={service.id}
              className={`overflow-hidden rounded-2xl border bg-white shadow-soft transition ${locked ? "border-slate-200/80" : "border-amber-300 ring-4 ring-amber-100"}`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <div className="flex items-center gap-2">
                  {locked ? <Badge tone="success">Live</Badge> : <Badge tone="warning">New · unsaved</Badge>}
                  {locked && <span className="text-sm font-bold text-slate-900">{service.name}</span>}
                </div>
                <button
                  onClick={() => handleDelete(service)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {locked ? "Delete" : "Discard"}
                </button>
              </div>

              <div className="grid gap-4 p-5 md:grid-cols-[2fr_1fr_1.2fr]">
                <FieldBox label="Service name">
                  <input
                    placeholder="e.g. Express foam wash"
                    value={service.name}
                    disabled={locked}
                    onChange={(e) => updateService(service.id, "name", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-slate-50 disabled:text-slate-600"
                  />
                </FieldBox>

                <FieldBox label="Price">
                  <div className="flex h-11 items-center rounded-xl border border-slate-200 px-3.5 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10 has-[:disabled]:bg-slate-50">
                    <span className="mr-1.5 text-sm font-semibold text-slate-400">₹</span>
                    <input
                      type="number"
                      min={0}
                      placeholder="150"
                      value={service.price}
                      disabled={locked}
                      onChange={(e) => updateService(service.id, "price", e.target.value)}
                      className="w-full bg-transparent text-sm font-medium outline-none disabled:text-slate-600"
                    />
                  </div>
                </FieldBox>

                <FieldBox label="Duration">
                  <div className="flex gap-2">
                    <div className="flex h-11 flex-1 items-center rounded-xl border border-slate-200 px-3.5 focus-within:border-brand-500 focus-within:ring-4 focus-within:ring-brand-500/10 has-[:disabled]:bg-slate-50">
                      <Clock className="mr-2 h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        min={0}
                        placeholder="30"
                        value={service.durationValue}
                        disabled={locked}
                        onChange={(e) => updateService(service.id, "durationValue", e.target.value)}
                        className="w-full bg-transparent text-sm font-medium outline-none disabled:text-slate-600"
                      />
                    </div>
                    <select
                      value={service.durationUnit}
                      disabled={locked}
                      onChange={(e) => updateService(service.id, "durationUnit", e.target.value as "min" | "hr")}
                      className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-medium outline-none focus:border-brand-500 disabled:bg-slate-50"
                    >
                      <option value="min">min</option>
                      <option value="hr">hr</option>
                    </select>
                  </div>
                </FieldBox>

                <div className="md:col-span-3">
                  <p className="mb-2 text-sm font-medium text-slate-700">Available for</p>
                  <div className="flex flex-wrap gap-2">
                    {VEHICLES.map(({ key, icon: Icon }) => {
                      const active = service.vehicleType.includes(key);
                      return (
                        <label
                          key={key}
                          className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-sm font-semibold transition ${
                            active ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500"
                          } ${locked ? "cursor-default" : "cursor-pointer hover:border-brand-300"}`}
                        >
                          <input type="checkbox" checked={active} disabled={locked} onChange={() => toggleVehicleType(service.id, key)} className="sr-only" />
                          <Icon className="h-4 w-4" />
                          {key}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {services.length > 0 && (
          <button
            onClick={addService}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 py-5 text-sm font-semibold text-slate-500 transition hover:border-brand-400 hover:bg-brand-50/40 hover:text-brand-700"
          >
            <Plus className="h-4 w-4" /> Add another service
          </button>
        )}
      </div>

      {/* Sticky save bar */}
      {hasNewServices && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur lg:left-64">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <p className="text-sm text-slate-600">
              <span className="font-bold text-slate-900">{draftCount}</span> unsaved service{draftCount > 1 ? "s" : ""}
            </p>
            <Button onClick={submitServices} loading={saving} leftIcon={<Save className="h-4 w-4" />}>
              {saving ? "Saving…" : "Save new services"}
            </Button>
          </div>
        </div>
      )}
    </OwnerLayout>
  );
}

function FieldBox({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-slate-700">{label}</p>
      {children}
    </div>
  );
}
