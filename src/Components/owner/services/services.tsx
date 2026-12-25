import { useState, useEffect, useMemo } from "react";
import { Plus, Trash2, Save, Clock, Car, Bike, Truck, Sparkles, CheckCircle2, Pencil, X, AlertCircle } from "lucide-react";
import OwnerLayout from "../Layout/OwnerLayout";
import {
  AddService,
  getmyshops,
  getShopServices,
  deleteService as deleteServiceApi,
  editService as editServiceApi,
  getVehicleCategories,
  updateVehicleCategories,
} from "../../../Api/Service";
import { useAuth } from "../../../Context/UserContext";
import Button from "../../ui/Button";
import { Alert, Badge, EmptyState, PageLoader } from "../../ui/Feedback";
import VehicleCategoriesPanel from "./VehicleCategoriesPanel";
import {
  CATEGORIES,
  CATEGORY_LABEL,
  priceFor,
  shopCategories,
  type Category,
  type ServicePrice,
  type VehicleCategory,
} from "../../../utils/vehiclePricing";

interface Service {
  _id?: string;
  id: number;
  name: string;
  durationValue: string;
  durationUnit: "min" | "hr";
  vehicleType: string[];
  // "Category|SubType" -> price typed by the owner. Missing key = not touched yet.
  prices: Record<string, string>;
  raw?: any; // the saved service, used to show its current prices
  editing?: boolean;
  original?: Service; // snapshot to restore on cancel
}

type Notice = { tone: "success" | "error" | "info"; text: string } | null;

const VEHICLE_ICONS: Record<Category, typeof Car> = { Car, Bike, "Heavy Vehicle": Truck };
const PLURAL: Record<Category, string> = { Car: "cars", Bike: "bikes", "Heavy Vehicle": "heavy vehicles" };

const priceKey = (category: string, subType = "") => `${category}|${subType}`;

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

const isPrice = (val: string) => val.trim() !== "" && !isNaN(Number(val)) && Number(val) >= 0;

const isUnsaved = (s: Service) => s._id === undefined || s._id === null || s._id === "";

const newId = () => Math.floor(Date.now() + Math.random() * 1000);

// The price shown in a box: what the owner typed, else what the saved service charges today.
function priceValue(svc: Service, category: string, subType: string): string {
  const key = priceKey(category, subType);
  if (svc.prices[key] !== undefined) return svc.prices[key];
  if (!svc.raw) return "";
  const p = priceFor(svc.raw, category, subType);
  return p === null ? "" : String(p);
}

// One price box per type; a category without types gets one box for the whole category.
const rowsFor = (c: VehicleCategory) => (c.subTypes.length > 0 ? c.subTypes : [{ name: "", note: "" }]);

export default function OwnerServices() {
  const { user } = useAuth();
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<VehicleCategory[]>(shopCategories(null));
  const [savingCategories, setSavingCategories] = useState(false);
  const [shopId, setShopId] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [showErrors, setShowErrors] = useState<Record<number, boolean>>({});
  // Inline "add a type" box inside a service card: key "serviceId|Category"
  const [addingType, setAddingType] = useState<{ key: string; name: string } | null>(null);

  const enabledCategories = useMemo(() => categories.filter((c) => c.enabled), [categories]);

  const mapApiService = (s: any): Service => ({
    _id: s._id,
    id: newId(),
    name: s.ServiceName,
    durationValue: s.duration >= 60 ? String(s.duration / 60) : String(s.duration),
    durationUnit: s.duration >= 60 ? "hr" : "min",
    vehicleType: s.vehicleType ?? [...CATEGORIES],
    prices: {},
    raw: s,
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
          setCategories(shopCategories(shopRes.data));
          await fetchServices(sId);
          try {
            const catRes = await getVehicleCategories();
            if (catRes?.success && Array.isArray(catRes.data)) setCategories(shopCategories({ vehicleCategories: catRes.data }));
          } catch {
            /* keep categories from the shop document */
          }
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

  // Save vehicle categories/types right away (used by the panel and the "+ Add type" buttons).
  const saveCategories = async (next: VehicleCategory[]): Promise<boolean> => {
    const previous = categories;
    setCategories(next);
    setSavingCategories(true);
    try {
      const res = await updateVehicleCategories(next);
      if (res?.success && Array.isArray(res.data)) {
        setCategories(shopCategories({ vehicleCategories: res.data }));
        return true;
      }
      throw new Error(res?.message || "Couldn't save vehicle types.");
    } catch (err: any) {
      setCategories(previous);
      setNotice({ tone: "error", text: err?.response?.data?.message || err?.message || "Couldn't save vehicle types. Please try again." });
      return false;
    } finally {
      setSavingCategories(false);
    }
  };

  const addTypeFromService = async (category: Category, name: string) => {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return;
    const cat = categories.find((c) => c.category === category);
    if (cat?.subTypes.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      setNotice({ tone: "info", text: `"${clean}" is already one of your ${CATEGORY_LABEL[category].toLowerCase()} types.` });
      return;
    }
    const ok = await saveCategories(
      categories.map((c) => (c.category === category ? { ...c, subTypes: [...c.subTypes, { name: clean, note: "" }] } : c))
    );
    if (ok) {
      setAddingType(null);
      setNotice({ tone: "success", text: `Added "${clean}". Set its price in each service that offers it.` });
    }
  };

  const addService = () => {
    setServices((prev) => [
      ...prev,
      {
        id: newId(),
        name: "",
        durationValue: "",
        durationUnit: "min",
        vehicleType: enabledCategories.map((c) => c.category),
        prices: {},
      },
    ]);
    setTimeout(() => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" }), 50);
  };

  const updateService = (id: number, field: keyof Service, value: any) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const updatePrice = (id: number, key: string, value: string) => {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, prices: { ...s.prices, [key]: value } } : s)));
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

  const startEdit = (id: number) =>
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, editing: true, original: { ...s, prices: { ...s.prices } } } : s)));

  const cancelEdit = (id: number) => {
    setShowErrors((p) => ({ ...p, [id]: false }));
    setServices((prev) => prev.map((s) => (s.id === id && s.original ? { ...s.original, editing: false, original: undefined } : s)));
  };

  // Every type of every vehicle the service covers needs a price.
  const missingPrices = (svc: Service) => {
    const missing: string[] = [];
    for (const c of enabledCategories) {
      if (!svc.vehicleType.includes(c.category)) continue;
      for (const st of rowsFor(c)) {
        if (!isPrice(priceValue(svc, c.category, st.name))) missing.push(st.name || CATEGORY_LABEL[c.category]);
      }
    }
    return missing;
  };

  const buildPrices = (svc: Service): ServicePrice[] => {
    const out: ServicePrice[] = [];
    for (const c of enabledCategories) {
      if (!svc.vehicleType.includes(c.category)) continue;
      for (const st of rowsFor(c)) {
        const v = priceValue(svc, c.category, st.name);
        if (isPrice(v)) out.push({ category: c.category, subType: st.name, price: Number(v) });
      }
    }
    return out;
  };

  const validate = (svc: Service): string | null => {
    const label = svc.name.trim() ? `"${svc.name.trim()}"` : "the new service";
    if (!svc.name.trim()) return "Give every service a name.";
    if (!isValidDuration(svc.durationValue)) return `Set a duration greater than 0 for ${label}.`;
    if (!svc.vehicleType.some((v) => enabledCategories.some((c) => c.category === v))) return `Choose at least one vehicle for ${label}.`;
    const missing = missingPrices(svc);
    if (missing.length > 0) return `Set a price for ${missing.join(", ")} in ${label}.`;
    return null;
  };

  const toPayload = (svc: Service) => {
    const prices = buildPrices(svc);
    return {
      ServiceName: svc.name.trim(),
      // Kept for older screens that only read one price: the lowest ("from") price.
      Rate: String(prices.length ? Math.min(...prices.map((p) => p.price)) : 0),
      duration: svc.durationUnit === "hr" ? Number(svc.durationValue) * 60 : Number(svc.durationValue),
      vehicleType: svc.vehicleType.filter((v) => enabledCategories.some((c) => c.category === v)),
      prices,
    };
  };

  const saveEdit = async (svc: Service) => {
    const problem = validate(svc);
    if (problem) {
      setShowErrors((p) => ({ ...p, [svc.id]: true }));
      setNotice({ tone: "error", text: problem });
      return;
    }
    setSavingId(svc.id);
    try {
      const res = await editServiceApi(svc._id as string, toPayload(svc));
      if (res?.success && res.service) {
        setServices((prev) => prev.map((s) => (s.id === svc.id ? { ...mapApiService(res.service), id: s.id } : s)));
        setShowErrors((p) => ({ ...p, [svc.id]: false }));
        setNotice({ tone: "success", text: `"${svc.name}" updated.` });
      } else {
        setNotice({ tone: "error", text: "Couldn't update the service. Please try again." });
      }
    } catch (err) {
      console.error("Edit service error:", err);
      setNotice({ tone: "error", text: "Couldn't update the service. Please try again." });
    } finally {
      setSavingId(null);
    }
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

    for (const svc of newServices) {
      const problem = validate(svc);
      if (problem) {
        setShowErrors((p) => ({ ...p, [svc.id]: true }));
        setNotice({ tone: "error", text: problem });
        return;
      }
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
      try {
        const res = await AddService({ ...toPayload(svc), shopId, shoperId: ownerId });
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
      subtitle="Set what you offer and what each type of vehicle pays"
      actions={
        <Button size="sm" onClick={addService} leftIcon={<Plus className="h-4 w-4" />}>
          Add service
        </Button>
      }
    >
      <div className="mx-auto max-w-5xl space-y-5 pb-24">
        {notice && <Alert tone={notice.tone} onClose={() => setNotice(null)}>{notice.text}</Alert>}

        <VehicleCategoriesPanel value={categories} saving={savingCategories} onSave={saveCategories} />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <h2 className="text-lg font-extrabold text-slate-900">Your services</h2>
          {services.length > 0 && (
            <div className="flex flex-wrap gap-2 text-sm">
              <Badge tone="success" icon={<CheckCircle2 />}>{liveCount} live</Badge>
              {draftCount > 0 && <Badge tone="warning">{draftCount} unsaved</Badge>}
            </div>
          )}
        </div>

        {services.length === 0 && (
          <EmptyState
            icon={<Sparkles />}
            title="No services yet"
            description="Add your first service and set a price for each type of vehicle."
            action={<Button onClick={addService} leftIcon={<Plus className="h-4 w-4" />}>Add your first service</Button>}
          />
        )}

        {services.map((service) => {
          const live = !isUnsaved(service);
          const locked = live && !service.editing;
          const errorsOn = !!showErrors[service.id];
          const covered = enabledCategories.filter((c) => service.vehicleType.includes(c.category));
          const missing = !locked ? missingPrices(service) : [];
          return (
            <div
              key={service.id}
              className={`overflow-hidden rounded-2xl border bg-white shadow-soft transition ${
                !live ? "border-amber-300 ring-4 ring-amber-100" : service.editing ? "border-brand-300 ring-4 ring-brand-100" : "border-slate-200/80"
              }`}
            >
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
                <div className="flex items-center gap-2">
                  {!live ? <Badge tone="warning">New · unsaved</Badge> : service.editing ? <Badge tone="info">Editing</Badge> : <Badge tone="success">Live</Badge>}
                  {live && <span className="text-sm font-bold text-slate-900">{service.name}</span>}
                </div>
                <div className="flex items-center gap-1">
                  {live && !service.editing && (
                    <button
                      onClick={() => startEdit(service.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-brand-50 hover:text-brand-700"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit prices
                    </button>
                  )}
                  {service.editing && (
                    <>
                      <button
                        onClick={() => cancelEdit(service.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-slate-100"
                      >
                        <X className="h-3.5 w-3.5" /> Cancel
                      </button>
                      <Button size="sm" onClick={() => saveEdit(service)} loading={savingId === service.id} leftIcon={<Save className="h-3.5 w-3.5" />}>
                        Save changes
                      </Button>
                    </>
                  )}
                  {!service.editing && (
                    <button
                      onClick={() => handleDelete(service)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {live ? "Delete" : "Discard"}
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-4 p-5 md:grid-cols-[2fr_1.2fr]">
                <FieldBox label="Service name">
                  <input
                    placeholder="e.g. Express foam wash"
                    value={service.name}
                    disabled={locked}
                    onChange={(e) => updateService(service.id, "name", e.target.value)}
                    className="h-11 w-full rounded-xl border border-slate-200 px-3.5 text-sm font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-500/10 disabled:bg-slate-50 disabled:text-slate-600"
                  />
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

                <div className="md:col-span-2">
                  <p className="mb-2 text-sm font-medium text-slate-700">Which vehicles get this service?</p>
                  <div className="flex flex-wrap gap-2">
                    {enabledCategories.map(({ category }) => {
                      const Icon = VEHICLE_ICONS[category];
                      const active = service.vehicleType.includes(category);
                      return (
                        <label
                          key={category}
                          className={`inline-flex items-center gap-2 rounded-xl border-2 px-3.5 py-2 text-sm font-semibold transition ${
                            active ? "border-brand-600 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500"
                          } ${locked ? "cursor-default" : "cursor-pointer hover:border-brand-300"}`}
                        >
                          <input type="checkbox" checked={active} disabled={locked} onChange={() => toggleVehicleType(service.id, category)} className="sr-only" />
                          <Icon className="h-4 w-4" />
                          {CATEGORY_LABEL[category]}
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Price for each vehicle type */}
                {covered.length > 0 && (
                  <div className="md:col-span-2">
                    <p className="mb-3 text-sm font-medium text-slate-700">Price for each vehicle type</p>
                    <div className="space-y-3">
                      {covered.map((c) => {
                        const Icon = VEHICLE_ICONS[c.category];
                        const addKey = `${service.id}|${c.category}`;
                        const adding = addingType?.key === addKey;
                        return (
                          <div key={c.category} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                            <p className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 uppercase">
                              <Icon className="h-3.5 w-3.5" /> {CATEGORY_LABEL[c.category]}
                            </p>
                            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                              {rowsFor(c).map((st) => {
                                const value = priceValue(service, c.category, st.name);
                                const bad = !locked && errorsOn && !isPrice(value);
                                return (
                                  <label key={st.name || "all"} className="block">
                                    <span className="mb-1 block text-xs font-medium text-slate-600">
                                      {st.name ? st.name : `All ${PLURAL[c.category]}`}
                                      {st.note ? <span className="text-slate-400"> · {st.note}</span> : null}
                                    </span>
                                    <PriceInput
                                      value={value}
                                      disabled={locked}
                                      invalid={bad}
                                      placeholder="Set price"
                                      onChange={(v) => updatePrice(service.id, priceKey(c.category, st.name), v)}
                                    />
                                  </label>
                                );
                              })}
                            </div>

                            {/* Add a type without leaving the service */}
                            {!locked && (
                              <div className="mt-2.5">
                                {adding ? (
                                  <form
                                    className="flex gap-1.5"
                                    onSubmit={(e) => {
                                      e.preventDefault();
                                      addTypeFromService(c.category, addingType?.name || "");
                                    }}
                                  >
                                    <input
                                      autoFocus
                                      value={addingType?.name || ""}
                                      onChange={(e) => setAddingType({ key: addKey, name: e.target.value })}
                                      placeholder={c.category === "Bike" ? "e.g. Royal Enfield" : c.category === "Car" ? "e.g. SUV 7-seater" : "e.g. Lorry"}
                                      maxLength={40}
                                      className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm outline-none focus:border-brand-500"
                                    />
                                    <Button type="submit" size="sm" loading={savingCategories} disabled={!(addingType?.name || "").trim()}>
                                      Add
                                    </Button>
                                    <button type="button" onClick={() => setAddingType(null)} className="rounded-lg px-2 text-xs font-semibold text-slate-500 hover:bg-slate-100">
                                      Cancel
                                    </button>
                                  </form>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setAddingType({ key: addKey, name: "" })}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                                  >
                                    <Plus className="h-3.5 w-3.5" /> Add {CATEGORY_LABEL[c.category].toLowerCase()} type
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                    {!locked && errorsOn && missing.length > 0 && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-red-600">
                        <AlertCircle className="h-3.5 w-3.5" /> Set a price for: {missing.join(", ")}
                      </p>
                    )}
                    {locked && missingPrices(service).length > 0 && (
                      <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                        <AlertCircle className="h-3.5 w-3.5" /> No price yet for {missingPrices(service).join(", ")}. Customers can't book those types until you click "Edit prices".
                      </p>
                    )}
                  </div>
                )}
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

function PriceInput({
  value,
  onChange,
  disabled,
  placeholder,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  disabled?: boolean;
  placeholder?: string;
  invalid?: boolean;
}) {
  return (
    <div
      className={`flex h-10 items-center rounded-xl border bg-white px-3.5 focus-within:ring-4 has-[:disabled]:bg-slate-50 ${
        invalid ? "border-red-400 focus-within:border-red-500 focus-within:ring-red-500/10" : "border-slate-200 focus-within:border-brand-500 focus-within:ring-brand-500/10"
      }`}
    >
      <span className="mr-1.5 text-sm font-semibold text-slate-400">₹</span>
      <input
        type="number"
        min={0}
        placeholder={placeholder}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={invalid || undefined}
        className="w-full bg-transparent text-sm font-medium outline-none placeholder:text-slate-300 disabled:text-slate-600"
      />
    </div>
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
