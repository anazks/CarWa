import { useEffect } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, Printer, X } from "lucide-react";
import { LogoMark } from "../ui/Logo";
import Button from "../ui/Button";

export type ReceiptBooking = {
  _id: string;
  shopId?: { _id?: string; ShopName?: string } | string | null;
  bookingDate?: string;
  timeSlot?: { startingTime?: string; endingTime?: string };
  services?: { name?: string; price?: number; duration?: number }[];
  totalPrice?: number;
  amountPaid?: number;
  paymentId?: string;
  vehicle?: string;
  vehicleSubType?: string;
  bookingStatus?: string;
  createdAt?: string;
  bookingTimestamp?: string;
};

const rupees = (n: number) =>
  `₹${(Math.round(n * 100) / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (raw?: string) => {
  if (!raw) return "—";
  const d = new Date(raw);
  return isNaN(d.getTime()) ? "—" : d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const fmtTime = (raw?: string) => {
  if (!raw) return "";
  const d = new Date(raw);
  return isNaN(d.getTime()) ? "" : d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true });
};

const shopName = (b: ReceiptBooking) =>
  b.shopId && typeof b.shopId === "object" && b.shopId.ShopName ? b.shopId.ShopName : "Wash center";

// Receipt for the advance paid online. Printing shows only the receipt.
export default function AdvanceReceipt({
  booking,
  customer,
  onClose,
}: {
  booking: ReceiptBooking;
  customer: { name?: string; email?: string };
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const services = Array.isArray(booking.services) ? booking.services : [];
  const total = Number(booking.totalPrice) || services.reduce((s, x) => s + (Number(x.price) || 0), 0);
  const paid = Math.max(Number(booking.amountPaid) || 0, 0);
  const balance = Math.max(total - paid, 0);
  const bookedAt = booking.createdAt || booking.bookingTimestamp;
  const slotStart = booking.timeSlot?.startingTime;
  const slotEnd = booking.timeSlot?.endingTime;
  const shortId = booking._id.slice(-8).toUpperCase();
  const paymentRef = booking.paymentId && booking.paymentId !== "not added" ? booking.paymentId : "—";
  const vehicle = [booking.vehicle || "Car", booking.vehicleSubType].filter(Boolean).join(" · ");

  const print = () => {
    const prevTitle = document.title;
    document.title = `Receipt-${shortId}`; // default file name when saving as PDF
    window.print();
    document.title = prevTitle;
  };

  // Rendered straight into <body> so printing can hide the page behind it.
  return createPortal(
    <div className="receipt-overlay fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Receipt for booking ${shortId}`}>
      <style>{`
        @media print {
          body > *:not(.receipt-overlay) { display: none !important; }
          .receipt-overlay { position: static !important; display: block !important; background: none !important; backdrop-filter: none !important; padding: 0 !important; }
          .receipt-sheet { max-height: none !important; max-width: none !important; overflow: visible !important; box-shadow: none !important; border-radius: 0 !important; }
          #advance-receipt { overflow: visible !important; padding: 0 !important; }
          .no-print { display: none !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <button className="no-print absolute inset-0 cursor-default" onClick={onClose} aria-label="Close receipt" />

      <div className="receipt-sheet relative flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        {/* Toolbar (not printed) */}
        <div className="no-print flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <p className="text-sm font-bold text-slate-900">Payment receipt</p>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={print} leftIcon={<Printer className="h-4 w-4" />}>
              Print / Save PDF
            </Button>
            <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Receipt */}
        <div id="advance-receipt" className="overflow-y-auto bg-white px-6 py-6 text-sm text-slate-700">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <LogoMark className="h-10 w-10" />
              <div>
                <p className="text-base font-extrabold text-slate-900">BookMyWash</p>
                <p className="text-xs text-slate-500">Advance payment receipt</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">Receipt no.</p>
              <p className="font-bold text-slate-900">#{shortId}</p>
              <p className="mt-1 text-xs text-slate-500">{fmtDate(bookedAt)}{fmtTime(bookedAt) ? `, ${fmtTime(bookedAt)}` : ""}</p>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <p className="font-semibold">
              Advance of {rupees(paid)} received. {balance > 0 ? `Balance ${rupees(balance)} to pay at the center.` : "Nothing more to pay."}
            </p>
          </div>

          <div className="mt-5 grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Billed to</p>
              <p className="mt-1 font-semibold text-slate-900">{customer.name || "Customer"}</p>
              {customer.email && <p className="text-xs break-all text-slate-500">{customer.email}</p>}
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Wash center</p>
              <p className="mt-1 font-semibold text-slate-900">{shopName(booking)}</p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Slot</p>
              <p className="mt-1 font-semibold text-slate-900">{fmtDate(slotStart || booking.bookingDate)}</p>
              <p className="text-xs text-slate-500">{[fmtTime(slotStart), fmtTime(slotEnd)].filter(Boolean).join(" – ") || "—"}</p>
            </div>
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">Vehicle</p>
              <p className="mt-1 font-semibold text-slate-900">{vehicle}</p>
            </div>
          </div>

          {/* Items */}
          <table className="mt-6 w-full">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold tracking-wide text-slate-400 uppercase">
                <th className="pb-2">Service</th>
                <th className="pb-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {services.length === 0 ? (
                <tr>
                  <td className="py-2.5 text-slate-500">Car wash service</td>
                  <td className="py-2.5 text-right tabular-nums">{rupees(total)}</td>
                </tr>
              ) : (
                services.map((s, i) => (
                  <tr key={i}>
                    <td className="py-2.5">
                      <span className="font-medium text-slate-800">{s.name || "Service"}</span>
                      {s.duration ? <span className="ml-1.5 text-xs text-slate-400">{s.duration} min</span> : null}
                    </td>
                    <td className="py-2.5 text-right tabular-nums">{rupees(Number(s.price) || 0)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Totals */}
          <dl className="mt-3 space-y-2 border-t border-slate-200 pt-3 tabular-nums">
            <div className="flex justify-between">
              <dt className="text-slate-500">Wash total</dt>
              <dd className="font-semibold text-slate-900">{rupees(total)}</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-emerald-50 px-3 py-2">
              <dt className="font-semibold text-emerald-800">Advance paid online</dt>
              <dd className="text-base font-extrabold text-emerald-800">{rupees(paid)}</dd>
            </div>
            <div className="flex justify-between rounded-lg bg-amber-50 px-3 py-2">
              <dt className="font-semibold text-amber-800">Balance to pay at center</dt>
              <dd className="text-base font-extrabold text-amber-800">{rupees(balance)}</dd>
            </div>
          </dl>

          <dl className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
            <div>
              <dt className="text-slate-500">Payment method</dt>
              <dd className="mt-0.5 font-semibold text-slate-800">Online (Razorpay)</dd>
            </div>
            <div>
              <dt className="text-slate-500">Booking ID</dt>
              <dd className="mt-0.5 font-mono font-semibold break-all text-slate-800">{booking._id}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-slate-500">Payment reference</dt>
              <dd className="mt-0.5 font-mono font-semibold break-all text-slate-800">{paymentRef}</dd>
            </div>
          </dl>

          <p className="mt-5 text-center text-xs text-slate-400">
            Show this receipt at the wash center. The advance reserves your slot and is adjusted against the wash total.
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
