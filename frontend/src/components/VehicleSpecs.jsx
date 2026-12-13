import { CalendarCheck, ClipboardCheck, Factory, Fuel, Globe2, Leaf, Palette, Scale, Settings2 } from "lucide-react";
import { FUELS } from "../utils/status";
import { decodeVin } from "../utils/history";
import { formatDate } from "../utils/format";
import { emissionClass, inspectionStatus, inspectionValidUntil } from "../utils/compliance";

const TONES = {
  neutral: { box: "bg-slate-50 ring-slate-200", icon: "text-slate-400" },
  warn: { box: "bg-amber-50 ring-amber-200", icon: "text-amber-600" },
  bad: { box: "bg-rose-50 ring-rose-200", icon: "text-rose-600" },
  good: { box: "bg-emerald-50 ring-emerald-200", icon: "text-emerald-600" },
};

function Spec({ icon: Icon, label, value, tone = "neutral", hint }) {
  if (!value) return null;
  const t = TONES[tone];
  return (
    <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ring-inset ${t.box}`} title={hint}>
      <Icon className={`size-4 shrink-0 ${t.icon}`} />
      <span className="text-slate-500">{label}</span>
      <span className="ml-auto truncate font-semibold text-ink-900">{value}</span>
    </div>
  );
}

const INSPECTION = {
  valid: { tone: "good", text: (d) => `E vlefshme deri ${d}` },
  expiring: { tone: "warn", text: (d) => `Skadon më ${d}` },
  expired: { tone: "bad", text: (d) => `Ka skaduar më ${d}` },
  none: { tone: "warn", text: () => "Nuk ka të dhëna" },
};

/** Të dhënat teknike të veturës, çka tregon VIN-i dhe përputhshmëria (compliance) për rregullatorin */
export default function VehicleSpecs({ product }) {
  const vin = decodeVin(product.code);
  const yearMismatch = vin?.modelYear && Math.abs(vin.modelYear - product.year) > 1;

  const euro = emissionClass(product.year, product.fuel);
  const validUntil = inspectionValidUntil(product.events);
  const insp = INSPECTION[inspectionStatus(validUntil)];
  const validText = insp.text(validUntil ? formatDate(validUntil, { dateStyle: "medium" }) : "");

  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <Spec icon={Fuel} label="Karburanti" value={FUELS[product.fuel]} />
        <Spec icon={Settings2} label="Motori" value={product.engine} />
        <Spec icon={Palette} label="Ngjyra" value={product.color} />
        <Spec icon={Factory} label="Prodhuar në" value={product.origin} />
        <Spec icon={Globe2} label="Prodhuesi sipas VIN" value={vin?.country ? `${vin.country} (${vin.wmi})` : null} />
        <Spec
          icon={CalendarCheck}
          label="Viti sipas VIN"
          value={vin?.modelYear ? `${vin.modelYear}${yearMismatch ? " ≠ " + product.year : " ✓"}` : null}
          tone={yearMismatch ? "warn" : "neutral"}
        />
      </div>

      <div>
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <Scale className="size-3.5" /> Përputhshmëria (për policinë, doganën dhe kontrollin teknik)
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          <Spec
            icon={Leaf}
            label="Klasa e emisioneve"
            value={euro}
            tone={euro === "Euro 6" || euro === "Zero emisione" ? "good" : euro === "Euro 5" ? "neutral" : "warn"}
            hint="E vlerësuar sipas vitit të prodhimit (datat kur BE-ja e bëri të detyrueshme)"
          />
          <Spec icon={ClipboardCheck} label="Kontrolli teknik" value={validText} tone={insp.tone} hint="12 muaj nga kontrolli i fundit në historik" />
        </div>
      </div>
    </div>
  );
}