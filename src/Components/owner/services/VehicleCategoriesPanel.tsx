import { useState } from "react";
import { Bike, Car, Check, Loader2, Plus, Trash2, Truck, CarFront, Lightbulb } from "lucide-react";
import { Panel } from "../../ui/Feedback";
import {
  CATEGORY_LABEL,
  SUBTYPE_PRESETS,
  type Category,
  type VehicleCategory,
} from "../../../utils/vehiclePricing";

const ICONS: Record<Category, typeof Car> = { Car, Bike, "Heavy Vehicle": Truck };

const EXAMPLES: Record<Category, string> = {
  Bike: "e.g. Scooter ₹120, Royal Enfield ₹250",
  Car: "e.g. Hatchback ₹400, SUV 7-seater ₹600",
  "Heavy Vehicle": "e.g. Pickup ₹700, Lorry ₹1500",
};

const PLURAL: Record<Category, string> = { Car: "cars", Bike: "bikes", "Heavy Vehicle": "heavy vehicles" };

// Every change is saved straight away through onSave (no separate save button).
export default function VehicleCategoriesPanel({
  value,
  saving,
  onSave,
}: {
  value: VehicleCategory[];
  saving: boolean;
  onSave: (next: VehicleCategory[]) => Promise<boolean>;
}) {
  const [newName, setNewName] = useState<Record<string, string>>({});
  const [newNote, setNewNote] = useState<Record<string, string>>({});
  const [justSaved, setJustSaved] = useState(false);

  const commit = async (next: VehicleCategory[]) => {
    const ok = await onSave(next);
    if (ok) {
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 2000);
    }
    return ok;
  };

  const update = (category: Category, fn: (c: VehicleCategory) => VehicleCategory) =>
    commit(value.map((c) => (c.category === category ? fn(c) : c)));

  const toggle = (c: VehicleCategory) => {
    if (c.enabled && value.filter((x) => x.enabled).length === 1) {
      window.alert("You need to accept at least one type of vehicle.");
      return;
    }
    update(c.category, (x) => ({ ...x, enabled: !x.enabled }));
  };

  const addType = async (category: Category, name: string, note = "") => {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return;
    const cat = value.find((c) => c.category === category);
    if (cat?.subTypes.some((s) => s.name.toLowerCase() === clean.toLowerCase())) {
      window.alert(`"${clean}" is already in your ${CATEGORY_LABEL[category].toLowerCase()} types.`);
      return;
    }
    const ok = await update(category, (c) => ({ ...c, subTypes: [...c.subTypes, { name: clean, note: note.trim() }] }));
    if (ok) {
      setNewName((p) => ({ ...p, [category]: "" }));
      setNewNote((p) => ({ ...p, [category]: "" }));
    }
  };

  const removeType = (category: Category, name: string) => {
    const ok = window.confirm(
      `Remove "${name}"?\n\nCustomers won't be able to choose it any more, and its prices will be removed from your services the next time you save them.`
    );
    if (!ok) return;
    update(category, (c) => ({ ...c, subTypes: c.subTypes.filter((s) => s.name !== name) }));
  };

  return (
    <Panel
      title="Vehicles you wash"
      subtitle="Choose which vehicles customers can book, and split them into types when prices differ."
      icon={<CarFront />}
      action={
        <span className="flex h-9 items-center gap-1.5 text-xs font-semibold text-slate-500" aria-live="polite">
          {saving ? (
            <><Loader2 className="h-3.5 w-3.5 animate-spin" /> Saving…</>
          ) : justSaved ? (
            <><Check className="h-3.5 w-3.5 text-emerald-600" /> Saved</>
          ) : null}
        </span>
      }
    >
      {/* How it works */}
      <div className="mb-5 flex gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-amber-900">
        <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <ol className="list-decimal space-y-1 pl-4">
          <li><b>Switch on</b> each vehicle you wash.</li>
          <li>
            <b>Add types</b> when they cost different amounts, like <i>Scooter</i> and <i>Royal Enfield</i> under Bike, or{" "}
            <i>5-seater</i> and <i>7-seater</i> under Car.
          </li>
          <li><b>Set a price for each type</b> in every service below. Customers pick their type and pay that price.</li>
        </ol>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {value.map((c) => {
          const Icon = ICONS[c.category];
          const label = CATEGORY_LABEL[c.category];
          const suggestions = SUBTYPE_PRESETS[c.category].filter(
            (p) => !c.subTypes.some((s) => s.name.toLowerCase() === p.name.toLowerCase())
          );
          return (
            <div
              key={c.category}
              className={`flex flex-col rounded-2xl border-2 p-4 transition ${c.enabled ? "border-brand-200 bg-white" : "border-slate-200 bg-slate-50"}`}
            >
              {/* Header + switch */}
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2.5">
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${c.enabled ? "bg-brand-600 text-white" : "bg-slate-200 text-slate-500"}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-bold text-slate-900">{label}</span>
                    <span className={`block text-xs font-medium ${c.enabled ? "text-emerald-600" : "text-slate-400"}`}>
                      {c.enabled ? "Accepted" : "Not accepted"}
                    </span>
                  </span>
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={c.enabled}
                  aria-label={`Accept ${PLURAL[c.category]}`}
                  disabled={saving}
                  onClick={() => toggle(c)}
                  className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60 ${c.enabled ? "bg-brand-600" : "bg-slate-300"}`}
                >
                  <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${c.enabled ? "left-6" : "left-1"}`} />
                </button>
              </div>

              {!c.enabled ? (
                <p className="mt-4 text-sm text-slate-500">Customers can't book {PLURAL[c.category]}. Switch on to accept them.</p>
              ) : (
                <div className="mt-4 flex flex-1 flex-col gap-3">
                  <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">
                    {label} types {c.subTypes.length > 0 && <span className="text-slate-400">({c.subTypes.length})</span>}
                  </p>

                  {c.subTypes.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 px-3 py-3 text-xs text-slate-500">
                      No types yet, so every {label.toLowerCase()} is the same price. Add types if prices differ ({EXAMPLES[c.category]}).
                    </p>
                  ) : (
                    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200">
                      {c.subTypes.map((s) => (
                        <li key={s.name} className="flex items-center gap-2 bg-white px-3 py-2">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-semibold text-slate-800">{s.name}</span>
                            {s.note && <span className="block truncate text-xs text-slate-400">{s.note}</span>}
                          </span>
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => removeType(c.category, s.name)}
                            className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                            aria-label={`Remove ${s.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  {suggestions.length > 0 && (
                    <div>
                      <p className="mb-1.5 text-xs font-medium text-slate-500">Quick add:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {suggestions.map((p) => (
                          <button
                            key={p.name}
                            type="button"
                            disabled={saving}
                            onClick={() => addType(c.category, p.name, p.note)}
                            className="inline-flex items-center gap-1 rounded-lg border border-dashed border-brand-300 bg-brand-50/40 px-2 py-1 text-xs font-semibold text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
                          >
                            <Plus className="h-3 w-3" /> {p.name}
                            {p.note && <span className="font-medium text-brand-500/80">· {p.note}</span>}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <form
                    className="mt-auto space-y-1.5 border-t border-slate-100 pt-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      addType(c.category, newName[c.category] || "", newNote[c.category] || "");
                    }}
                  >
                    <p className="text-xs font-medium text-slate-500">Add your own type</p>
                    <div className="flex gap-1.5">
                      <input
                        value={newName[c.category] || ""}
                        onChange={(e) => setNewName((p) => ({ ...p, [c.category]: e.target.value }))}
                        placeholder={c.category === "Bike" ? "Type name, e.g. KTM" : c.category === "Car" ? "Type name, e.g. Luxury" : "Type name, e.g. Tractor"}
                        maxLength={40}
                        className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10"
                      />
                      <input
                        value={newNote[c.category] || ""}
                        onChange={(e) => setNewNote((p) => ({ ...p, [c.category]: e.target.value }))}
                        placeholder={c.category === "Car" ? "Seats" : "Note"}
                        maxLength={40}
                        className="h-9 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/10"
                      />
                      <button
                        type="submit"
                        disabled={saving || !(newName[c.category] || "").trim()}
                        className="inline-flex h-9 items-center gap-1 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white transition hover:bg-slate-700 disabled:bg-slate-300"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add
                      </button>
                    </div>
                  </form>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
