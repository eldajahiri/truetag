import { Factory, Fuel, Globe2, Palette, Settings2, CalendarCheck } from "lucide-react";
import { FUELS } from "../utils/status";
import { decodeVin } from "../utils/history";

function Spec({ icon: Icon, label, value, warn }) {
  if (!value) return null;
  return (
    <div className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ring-1 ring-inset ${warn ? "bg-amber-50 ring-amber-200" : "bg-slate-50 ring-slate-200"}`}>
      <Icon className={`size-4 shrink-0 ${warn ? "text-amber-600" : "text-slate-400"}`} />
      <span className="text-slate-500">{label}</span>
      <span className="ml-auto truncate font-semibold text-ink-900">{value}</span>
    </div>
  );
}

/** Të dhënat teknike të veturës + çka tregon VIN-i */
export default function VehicleSpecs({ product }) {
  const vin = decodeVin(product.code);
  const yearMismatch = vin?.modelYear && Math.abs(vin.modelYear - product.year) > 1;
  return (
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
        warn={yearMismatch}
      />
    </div>
  );
}