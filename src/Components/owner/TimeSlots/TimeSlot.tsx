import { useState, useEffect, useCallback } from "react";
import { Save, Sunrise, Sunset, Info, CalendarClock, Clock, Car, Bike, Truck } from "lucide-react";
import { useNavigate } from "react-router-dom";
import OwnerLayout from "../Layout/OwnerLayout";
import { getmyshops, getShopWorkingHours, updateShopSlotCapacity } from "../../../Api/Service";
import { getAvailbleSlots } from "../../../Api/Shop";
import Axios from "../../../Axios/Axios";
import Button from "../../ui/Button";
import { Alert, PageLoader, Panel } from "../../ui/Feedback";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const VEHICLES = ["Car", "Bike", "Heavy Vehicle"] as const;
type VehicleType = (typeof VEHICLES)[number];

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const to12h = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${period}`;
};

export default function OwnerTimeSlots() {
  const navigate = useNavigate();
  const [shopId, setShopId] = useState<string | null>(null);
  const [openTime, setOpenTime] = useState("09:00");
  const [closeTime, setCloseTime] = useState("17:00");
  const [saved, setSaved] = useState(false);
  const [capacitySaved, setCapacitySaved] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [savingCapacity, setSavingCapacity] = useState(false);
  const [error, setError] = useState("");
  const [slotCapacity, setSlotCapacity] = useState<Record<VehicleType, number>>({
    Car: 1,
    Bike: 1,
    "Heavy Vehicle": 1,
  });
  const [slotDate, setSlotDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [slotVehicle, setSlotVehicle] = useState<VehicleType>("Car");
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<{ morning: any[]; afternoon: any[] }>({
    morning: [],
    afternoon: [],
  });

  const loadAvailableSlots = useCallback(async (sId: string, dateStr: string, vehicleType: VehicleType) => {
    try {
      setSlotsLoading(true);
      const res = await getAvailbleSlots(sId, dateStr, vehicleType);
      const schedule = res?.data?.availableSlots?.schedule;
      if (schedule?.slots) {
        setAvailableSlots({
          morning: schedule.slots.morning || [],
          afternoon: schedule.slots.afternoon || [],
        });
      } else {
        setAvailableSlots({ morning: [], afternoon: [] });
      }
    } catch {
      setAvailableSlots({ morning: [], afternoon: [] });
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    const fetchShopAndHours = async () => {
      try {
        const shopRes = await getmyshops();
        if (shopRes.success && shopRes.data) {
          const sId = shopRes.data._id;
          setShopId(sId);
          if (shopRes.data.slotCapacity) {
            setSlotCapacity({
              Car: Number(shopRes.data.slotCapacity.Car ?? 1),
              Bike: Number(shopRes.data.slotCapacity.Bike ?? 1),
              "Heavy Vehicle": Number(shopRes.data.slotCapacity["Heavy Vehicle"] ?? 1),
            });
          }
          loadAvailableSlots(sId, slotDate, slotVehicle);
          try {
            const hoursRes = await getShopWorkingHours(sId);
            if (hoursRes.success && hoursRes.result?.days?.length > 0) {
              const monday = hoursRes.result.days.find((d: any) => d.day === 1) || hoursRes.result.days[0];
              const formatMinToTime = (mins: number) =>
                `${Math.floor(mins / 60).toString().padStart(2, "0")}:${(mins % 60).toString().padStart(2, "0")}`;
              if (monday?.open) setOpenTime(formatMinToTime(monday.open));
              if (monday?.close) setCloseTime(formatMinToTime(monday.close));
            }
          } catch {
            console.log("No working hours set yet for this shop");
          }
        } else {
          setError("You need to add a shop first.");
        }
      } catch {
        setError("Failed to load shop. Please try again.");
      } finally {
        setInitialLoading(false);
      }
    };
    fetchShopAndHours();
  }, [loadAvailableSlots, slotDate, slotVehicle]);

  const invalidRange = toMinutes(closeTime) <= toMinutes(openTime);
  const durationMins = Math.max(toMinutes(closeTime) - toMinutes(openTime), 0);
  const slotCount = Math.floor(durationMins / 30);

  const submitTimeSlots = async () => {
    if (!shopId) {
      setError("No shop found to assign hours to.");
      return;
    }
    if (invalidRange) {
      setError("Closing time must be after opening time.");
      return;
    }

    setLoading(true);
    setError("");
    setSaved(false);

    try {
      const days = Array.from({ length: 7 }, (_, i) => ({
        day: i,
        isClosed: false,
        open: openTime,
        close: closeTime,
        breaks: [],
      }));

      const response = await Axios.post("/shop/workingHours/addWorkingHours", { shopId, days });
      if (response.data.success) {
        setSaved(true);
        loadAvailableSlots(shopId, slotDate, slotVehicle);
      } else {
        setError(response.data.message || "Failed to save hours.");
      }
    } catch (err: any) {
      console.error(err);
      setError("Error saving working hours.");
    } finally {
      setLoading(false);
    }
  };

  const saveCapacity = async () => {
    if (!shopId) return;
    setSavingCapacity(true);
    setError("");
    setCapacitySaved(false);
    try {
      const res = await updateShopSlotCapacity(slotCapacity);
      if (res?.success) {
        setCapacitySaved(true);
        loadAvailableSlots(shopId, slotDate, slotVehicle);
      } else {
        setError(res?.message || "Failed to save slot capacity.");
      }
    } catch (err: any) {
      setError(err.response?.data?.message || "Error saving slot capacity.");
    } finally {
      setSavingCapacity(false);
    }
  };

  if (initialLoading) {
    return (
      <OwnerLayout title="Working hours & slots">
        <PageLoader label="Loading your schedule…" />
      </OwnerLayout>
    );
  }

  return (
    <OwnerLayout title="Working hours & slots" subtitle="Set working hours and how many vehicles can wash at the same time">
      <div className="mx-auto max-w-4xl space-y-6">
        {saved && <Alert tone="success" onClose={() => setSaved(false)}>Working hours saved. New slots are now open for booking.</Alert>}
        {capacitySaved && <Alert tone="success" onClose={() => setCapacitySaved(false)}>Slot capacity updated. Customers can now book up to your configured limits per time slot.</Alert>}
        {error && (
          <Alert tone="error" onClose={() => setError("")}>
            {error}{" "}
            {!shopId && (
              <button onClick={() => navigate("/owner/addShop")} className="font-semibold underline">
                Add your shop
              </button>
            )}
          </Alert>
        )}

        {/* Concurrent wash capacity per time slot */}
        <Panel
          title="Concurrent wash capacity"
          subtitle="Set how many Bikes, Cars, and Heavy Vehicles can be washed at the same time (once a slot is full, it automatically hides for customers)"
          icon={<Car />}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            {[
              { key: "Bike" as VehicleType, label: "Bikes at a time", icon: <Bike className="h-5 w-5" />, tone: "bg-accent-50 text-accent-600" },
              { key: "Car" as VehicleType, label: "Cars at a time", icon: <Car className="h-5 w-5" />, tone: "bg-brand-50 text-brand-600" },
              { key: "Heavy Vehicle" as VehicleType, label: "Heavy vehicles at a time", icon: <Truck className="h-5 w-5" />, tone: "bg-amber-50 text-amber-600" },
            ].map(({ key, label, icon, tone }) => (
              <label key={key} className="block rounded-2xl border-2 border-slate-200 p-4 transition focus-within:border-brand-500">
                <div className="flex items-center gap-2.5">
                  <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone}`}>{icon}</span>
                  <span className="text-sm font-semibold text-slate-700">{label}</span>
                </div>
                <input
                  type="number"
                  min={0}
                  max={50}
                  value={slotCapacity[key]}
                  onChange={(e) => {
                    const val = Math.max(0, parseInt(e.target.value || "0", 10) || 0);
                    setSlotCapacity((prev) => ({ ...prev, [key]: val }));
                  }}
                  className="mt-3 w-full bg-transparent text-2xl font-extrabold text-slate-900 outline-none"
                />
                <p className="mt-1 text-xs text-slate-400">
                  {slotCapacity[key] === 0 ? "Disabled for this vehicle" : `${slotCapacity[key]} booking${slotCapacity[key] > 1 ? "s" : ""} per time slot`}
                </p>
              </label>
            ))}
          </div>

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <Button onClick={saveCapacity} loading={savingCapacity} disabled={!shopId} leftIcon={<Save className="h-4 w-4" />}>
              {savingCapacity ? "Saving…" : "Save capacity"}
            </Button>
          </div>
        </Panel>

        {/* Working Hours */}
        <Panel title="Daily schedule" subtitle="Applied to all 7 days of the week" icon={<CalendarClock />}>
          <div className="grid gap-4 sm:grid-cols-2">
            <TimeCard icon={<Sunrise />} label="Opens at" value={openTime} onChange={setOpenTime} accent="bg-amber-50 text-amber-600" />
            <TimeCard icon={<Sunset />} label="Closes at" value={closeTime} onChange={setCloseTime} accent="bg-indigo-50 text-indigo-600" invalid={invalidRange} />
          </div>

          {/* Visual preview */}
          <div className="mt-6 rounded-2xl bg-slate-50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-slate-700">Weekly preview</p>
              {!invalidRange && (
                <p className="text-xs text-slate-500">
                  {Math.floor(durationMins / 60)}h {durationMins % 60 ? `${durationMins % 60}m ` : ""}open · up to {slotCount} half-hour slots per day
                </p>
              )}
            </div>
            <div className="mt-4 grid grid-cols-7 gap-2">
              {DAYS.map((d) => (
                <div key={d} className="text-center">
                  <p className="text-xs font-semibold text-slate-500">{d}</p>
                  <div className={`mt-2 rounded-lg px-1 py-3 text-[10px] leading-tight font-semibold sm:text-xs ${invalidRange ? "bg-red-50 text-red-500" : "bg-brand-600 text-white"}`}>
                    {invalidRange ? "—" : (
                      <>
                        {to12h(openTime)}
                        <br />
                        {to12h(closeTime)}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex flex-col-reverse gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-start gap-2 text-xs text-slate-500">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              Customers see 30-minute slots inside these hours.
            </p>
            <Button onClick={submitTimeSlots} loading={loading} disabled={!shopId || invalidRange} leftIcon={<Save className="h-4 w-4" />}>
              {loading ? "Saving…" : "Save hours"}
            </Button>
          </div>
        </Panel>

        {/* Live Available Slots Preview */}
        {shopId && (
          <Panel
            title="Available slots"
            subtitle="Live bookable slots (full slots are automatically hidden)"
            icon={<Clock />}
            action={
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={slotVehicle}
                  onChange={(e) => setSlotVehicle(e.target.value as VehicleType)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500"
                >
                  {VEHICLES.map((v) => (
                    <option key={v} value={v}>{v}</option>
                  ))}
                </select>
                <input
                  type="date"
                  value={slotDate}
                  onChange={(e) => setSlotDate(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-brand-500"
                />
              </div>
            }
          >
            {slotsLoading ? (
              <p className="py-6 text-center text-sm text-slate-500">Loading available slots…</p>
            ) : availableSlots.morning.length === 0 && availableSlots.afternoon.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-500">
                No slots available for {slotVehicle} on this date. Check working hours and capacity above.
              </p>
            ) : (
              <div className="space-y-4">
                {availableSlots.morning.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">Morning</p>
                    <div className="flex flex-wrap gap-2">
                      {availableSlots.morning.map((s: any, idx: number) => (
                        <span
                          key={`m-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          {s.time}
                          <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">
                            {s.availableSlots} left
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                {availableSlots.afternoon.length > 0 && (
                  <div>
                    <p className="mb-2 text-xs font-semibold tracking-wide text-slate-400 uppercase">Afternoon & Evening</p>
                    <div className="flex flex-wrap gap-2">
                      {availableSlots.afternoon.map((s: any, idx: number) => (
                        <span
                          key={`a-${idx}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
                        >
                          {s.time}
                          <span className="rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-700">
                            {s.availableSlots} left
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </Panel>
        )}
      </div>
    </OwnerLayout>
  );
}

function TimeCard({ icon, label, value, onChange, accent, invalid }: { icon: React.ReactNode; label: string; value: string; onChange: (v: string) => void; accent: string; invalid?: boolean }) {
  return (
    <label className={`block cursor-pointer rounded-2xl border-2 p-5 transition focus-within:border-brand-500 ${invalid ? "border-red-200" : "border-slate-200 hover:border-slate-300"}`}>
      <div className="flex items-center gap-3">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl [&>svg]:h-5 [&>svg]:w-5 ${accent}`}>{icon}</span>
        <span className="text-sm font-semibold text-slate-600">{label}</span>
      </div>
      <input
        type="time"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-4 w-full bg-transparent text-3xl font-extrabold text-slate-900 outline-none"
      />
      {invalid && <p className="mt-1 text-xs font-medium text-red-600">Must be after opening time</p>}
    </label>
  );
}
