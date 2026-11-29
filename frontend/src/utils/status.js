import {
  Car,
  Bike,
  Refrigerator,
  Package,
  Factory,
  Ship,
  KeyRound,
  Wrench,
  ClipboardCheck,
  AlertTriangle,
  Hammer,
  ShieldCheck,
  ShieldAlert,
  Clock,
} from "lucide-react";

/* ───────── Kategoritë e produkteve ───────── */
export const CATEGORIES = {
  car: {
    label: "Veturë",
    plural: "Vetura",
    icon: Car,
    hasMileage: true,
    tracksAccidents: true,
    maxKm: 2000000,
    newKmLimit: 1000,
    codeLabel: "Numri i shasisë (VIN)",
    codeHint: "17 karaktere, pa shkronjat I, O, Q – gjendet në librezë ose te xhami i përparmë.",
    codePlaceholder: "WVWZZZAUZHW123456",
    brandPlaceholder: "p.sh. Volkswagen",
    modelPlaceholder: "p.sh. Golf 7",
  },
  bike: {
    label: "Biçikletë",
    plural: "Biçikleta",
    icon: Bike,
    hasMileage: true,
    tracksAccidents: true,
    maxKm: 200000,
    newKmLimit: 50,
    codeLabel: "Numri serik i kornizës",
    codeHint: "Gjendet poshtë kornizës, te pedalet.",
    codePlaceholder: "WTU-2022-48213",
    brandPlaceholder: "p.sh. Trek",
    modelPlaceholder: "p.sh. Marlin 7",
  },
  appliance: {
    label: "Elektroshtëpiake",
    plural: "Elektroshtëpiake",
    icon: Refrigerator,
    hasMileage: false,
    tracksAccidents: false,
    codeLabel: "Numri serik",
    codeHint: "Gjendet në etiketën e pajisjes (zakonisht prapa ose brenda derës).",
    codePlaceholder: "SN-RB34-2023-0071",
    brandPlaceholder: "p.sh. Samsung",
    modelPlaceholder: "p.sh. Frigorifer RB34",
  },
  other: {
    label: "Tjetër",
    plural: "Të tjera",
    icon: Package,
    hasMileage: false,
    tracksAccidents: false,
    codeLabel: "Numri serik / kodi",
    codeHint: "Shkronja, numra dhe vizë.",
    codePlaceholder: "SN-0000-2026-001",
    brandPlaceholder: "p.sh. Apple",
    modelPlaceholder: "p.sh. iPhone 15",
  },
};
export const CATEGORY_LIST = Object.keys(CATEGORIES);
export const getCategory = (key) => CATEGORIES[key] ?? CATEGORIES.other;

/* ───────── Llojet e ngjarjeve në historik ───────── */
export const EVENT_TYPES = {
  manufactured: { label: "Prodhuar", icon: Factory, wrap: "bg-sky-100 text-sky-700" },
  imported: { label: "Importuar", icon: Ship, wrap: "bg-indigo-100 text-indigo-700" },
  sold: { label: "Ndërrim pronari", icon: KeyRound, wrap: "bg-violet-100 text-violet-700", mileageRequired: ["car"] },
  service: { label: "Servis", icon: Wrench, wrap: "bg-slate-200 text-slate-700", mileageRequired: ["car"] },
  inspection: {
    label: "Kontroll teknik",
    icon: ClipboardCheck,
    wrap: "bg-teal-100 text-teal-700",
    categories: ["car", "bike"],
    mileageRequired: ["car"],
  },
  accident: { label: "Aksident", icon: AlertTriangle, wrap: "bg-orange-100 text-orange-700", categories: ["car", "bike"] },
  repair: { label: "Riparim", icon: Hammer, wrap: "bg-amber-100 text-amber-800" },
  verified: { label: "Verifikuar", icon: ShieldCheck, wrap: "bg-emerald-100 text-emerald-700" },
  flagged: { label: "I dyshimtë", icon: ShieldAlert, wrap: "bg-rose-100 text-rose-700" },
};
export const getEventType = (key) => EVENT_TYPES[key] ?? EVENT_TYPES.service;

/** Ngjarjet që mund të shtohen për një kategori (pa "Prodhuar", që krijohet automatikisht) */
export const eventTypesFor = (category) =>
  Object.keys(EVENT_TYPES).filter(
    (k) => k !== "manufactured" && (!EVENT_TYPES[k].categories || EVENT_TYPES[k].categories.includes(category))
  );

export const SEVERITIES = {
  light: { label: "I lehtë", badge: "bg-amber-50 text-amber-800 ring-amber-600/25" },
  medium: { label: "Mesatar", badge: "bg-orange-50 text-orange-800 ring-orange-600/25" },
  severe: { label: "I rëndë", badge: "bg-rose-50 text-rose-700 ring-rose-600/25" },
};

/* ───────── Statusi i përgjithshëm i produktit ───────── */
export const STATUSES = {
  registered: {
    label: "I regjistruar",
    icon: Clock,
    badge: "bg-sky-50 text-sky-700 ring-sky-600/20",
    dot: "bg-sky-500",
  },
  verified: {
    label: "Verifikuar",
    icon: ShieldCheck,
    badge: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    dot: "bg-emerald-500",
  },
  flagged: {
    label: "I dyshimtë",
    icon: ShieldAlert,
    badge: "bg-rose-50 text-rose-700 ring-rose-600/20",
    dot: "bg-rose-500",
  },
};
export const STATUS_LIST = Object.keys(STATUSES);
export const getStatus = (key) => STATUSES[key] ?? STATUSES.registered;