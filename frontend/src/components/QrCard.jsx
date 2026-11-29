import { useId } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { Download, ExternalLink } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "./ui";
import { useToast } from "../context/ToastContext";

export default function QrCard({ code }) {
  const toast = useToast();
  const id = useId().replace(/:/g, "");
  const url = `${window.location.origin}/verify/${encodeURIComponent(code)}`;

  function download() {
    try {
      const canvas = document.getElementById(`qr-${id}`);
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `TrueTag-${code}.png`;
      a.click();
    } catch {
      toast.error("Shkarkimi dështoi", "Provoni përsëri ose bëni screenshot.");
    }
  }

  return (
    <section className="card p-5">
      <h2 className="font-bold">Kodi QR</h2>
      <p className="mt-1 text-sm text-slate-600">Ngjiteni në paketim – klienti e skanon dhe e verifikon menjëherë.</p>
      <div className="mt-4 flex justify-center rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
        <QRCodeCanvas id={`qr-${id}`} value={url} size={176} marginSize={2} level="M" fgColor="#0d1628" className="rounded-lg" />
      </div>
      <p className="mt-2 text-center font-mono text-xs text-slate-500">{code}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" size="sm" icon={Download} onClick={download}>
          Shkarko
        </Button>
        <Link
          to={`/verify/${encodeURIComponent(code)}`}
          className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-1.5 text-sm font-semibold text-slate-600 ring-1 ring-inset ring-slate-300 transition hover:bg-slate-50"
        >
          <ExternalLink className="size-4" /> Faqja publike
        </Link>
      </div>
    </section>
  );
}