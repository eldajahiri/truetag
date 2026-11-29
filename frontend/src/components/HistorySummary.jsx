import { AlertTriangle, CheckCircle2, Gauge, History, ShieldAlert, Sparkles, Users, Wrench } from "lucide-react";
import { getCategory } from "../utils/status";
import { analyzeHistory, formatKm } from "../utils/history";

const TONES = {
  neutral: "bg-slate-50 ring-slate-200 text-ink-900",
  good: "bg-emerald-50 ring-emerald-200 text-emerald-800",
  warn: "bg-amber-50 ring-amber-200 text-amber-900",
  danger: "bg-rose-50 ring-rose-200 text-rose-800",
};
const COLS = { 3: "lg:grid-cols-3", 4: "lg:grid-cols-4", 5: "lg:grid-cols-5" };

/** Raporti i shkurtër: gjendja, pronarët, kilometrazhi, aksidentet, serviset + paralajmërimet */
export default function HistorySummary({ product }) {
  const cat = getCategory(product.category);
  const a = analyzeHistory(product);

  const tiles = [
    { label: "Gjendja", value: a.used ? "E përdorur" : "E re", icon: a.used ? History : Sparkles, tone: "neutral" },
    { label: "Pronarë", value: a.owners === 0 ? "Asnjë ende" : a.owners, icon: Users, tone: "neutral" },
    cat.hasMileage && {
      label: "Kilometrazhi",
      value: formatKm(a.lastKm),
      icon: Gauge,
      tone: a.rollbacks.length ? "danger" : "neutral",
      sub: a.rollbacks.length ? "I manipuluar!" : null,
    },
    cat.tracksAccidents && {
      label: "Aksidente",
      value: a.accidents === 0 ? "Asnjë" : a.accidents,
      icon: AlertTriangle,
      tone: a.severeAccidents ? "danger" : a.accidents ? "warn" : "good",
      sub: a.severeAccidents ? `${a.severeAccidents} i rëndë` : null,
    },
    { label: "Servise / riparime", value: a.services, icon: Wrench, tone: "neutral" },
  ].filter(Boolean);

  return (
    <div className="space-y-4">
      <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${COLS[tiles.length]}`}>
        {tiles.map(({ label, value, icon: Icon, tone, sub }) => (
          <div key={label} className={`rounded-xl p-4 ring-1 ring-inset ${TONES[tone]}`}>
            <p className="flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide opacity-70">
              <Icon className="size-3.5" /> {label}
            </p>
            <p className="mt-1.5 text-xl font-bold tabular-nums">{value}</p>
            {sub && <p className="mt-0.5 text-xs font-semibold">{sub}</p>}
          </div>
        ))}
      </div>

      {a.warnings.length > 0 ? (
        <div className="rounded-xl bg-rose-50 p-4 ring-1 ring-inset ring-rose-200">
          <p className="flex items-center gap-2 text-sm font-semibold text-rose-800">
            <ShieldAlert className="size-5" /> Kujdes – u gjetën probleme në historik
          </p>
          <ul className="mt-2 list-disc space-y-1 pl-9 text-sm text-rose-800">
            {a.warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </div>
      ) : (
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-sm font-medium text-emerald-800 ring-1 ring-inset ring-emerald-200">
          <CheckCircle2 className="size-5" /> Asnjë problem nuk u gjet në historik.
        </p>
      )}
    </div>
  );
}