import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { isAxiosError } from "axios";
import { lookupOwnerBooking } from "../../../Api/Service";
import Button from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Alert } from "../../ui/Feedback";

/** Finds a booking from the customer's QR code (camera) or typed booking ID. */
export default function ScanBooking({ onFound, onClose }: { onFound: (rawBooking: unknown) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const busyRef = useRef(false);
  const lastCodeRef = useRef("");
  const [cameraError, setCameraError] = useState("");
  const [error, setError] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);

  const lookup = useCallback(
    async (value: string) => {
      if (busyRef.current) return;
      busyRef.current = true;
      setLoading(true);
      setError("");
      try {
        const res = await lookupOwnerBooking(value);
        onFound(res.data);
      } catch (err) {
        setError(
          (isAxiosError(err) && err.response?.data?.message) || "Could not look up the booking. Please try again."
        );
      } finally {
        busyRef.current = false;
        setLoading(false);
      }
    },
    [onFound]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer = 0;

    const start = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("The camera needs a secure (https) page. Enter the booking ID instead.");
        return;
      }
      try {
        const [{ default: jsQR }, media] = await Promise.all([
          import("jsqr"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }),
        ]);
        stream = media;
        const video = videoRef.current;
        if (stopped || !video) {
          media.getTracks().forEach((t) => t.stop());
          return;
        }
        video.srcObject = media;
        await video.play();

        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        timer = window.setInterval(() => {
          if (!ctx || !video.videoWidth || busyRef.current) return;
          const scale = Math.min(1, 640 / video.videoWidth);
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const text = jsQR(image.data, image.width, image.height)?.data;
          // Look each code up once, not on every frame it stays in view.
          if (!text || text === lastCodeRef.current) return;
          lastCodeRef.current = text;
          if (text.startsWith("bookmywash:booking:")) lookup(text);
          else setError("That isn't a BookMyWash booking code.");
        }, 200);
      } catch (err) {
        if (stopped) return;
        const name = err instanceof DOMException ? err.name : "";
        setCameraError(
          name === "NotAllowedError"
            ? "Camera access is blocked. Allow it in your browser, or enter the booking ID."
            : "No camera available. Enter the booking ID instead."
        );
      }
    };
    start();

    return () => {
      stopped = true;
      window.clearInterval(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [lookup]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (/^#?(?:[0-9a-f]{8}|[0-9a-f]{24})$/i.test(code.trim())) lookup(code.trim());
    else setError("Enter the 8-character booking ID, for example #A1B2C3D4.");
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Find a booking">
      <button className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-label="Close" />
      <div className="relative max-h-full w-full max-w-sm space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">Find a booking</h2>
            <p className="text-sm text-slate-500">Scan the customer's QR code or enter their booking ID.</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        {cameraError ? (
          <Alert tone="info">{cameraError}</Alert>
        ) : (
          <video ref={videoRef} muted playsInline className="aspect-square w-full rounded-xl bg-slate-900 object-cover" />
        )}

        {error && <Alert tone="error">{error}</Alert>}

        <form onSubmit={submit} className="space-y-3">
          <Input label="Booking ID" value={code} onChange={(e) => setCode(e.target.value)} placeholder="#A1B2C3D4" autoComplete="off" />
          <Button type="submit" fullWidth loading={loading} disabled={!code.trim()}>
            Find booking
          </Button>
        </form>
      </div>
    </div>
  );
}
