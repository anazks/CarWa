import { useMemo } from "react";
import qrcode from "qrcode-generator";

/** The same QR code the customer has in the app. */
export default function BookingQr({ bookingId }: { bookingId: string }) {
  const { path, count } = useMemo(() => {
    const qr = qrcode(0, "M");
    qr.addData(`bookmywash:booking:${bookingId}`);
    qr.make();
    const n = qr.getModuleCount();
    let d = "";
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) if (qr.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
    }
    return { path: d, count: n };
  }, [bookingId]);

  return (
    <svg
      viewBox={`-4 -4 ${count + 8} ${count + 8}`}
      className="h-40 w-40 rounded-xl border border-slate-200 bg-white"
      shapeRendering="crispEdges"
      role="img"
      aria-label="Booking QR code"
    >
      <path d={path} fill="#000" />
    </svg>
  );
}
