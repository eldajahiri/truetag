import {
  Car,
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

/* ───────── Automjetet (TrueTag = pasaportë digjitale vetëm për vetura) ───────── */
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
};
export const CATEGORY_LIST = Object.keys(CATEGORIES);
export const getCategory = () => CATEGORIES.car;

/** Lloji i karburantit */
export const FUELS = {
  diesel: "Dizel",
  petrol: "Benzinë",
  hybrid: "Hibrid",
  electric: "Elektrike",
  lpg: "Gaz (LPG)",
};

/* ───────── Llojet e ngjarjeve në historik ───────── */
export const EVENT_TYPES = {
  manufactured: { label: "Prodhuar", icon: Factory, wrap: "bg-sky-100 text-sky-700" },
  imported: { label: "Importuar", icon: Ship, wrap: "bg-indigo-100 text-indigo-700" },
  sold: { label: "Ndërrim pronari", icon: KeyRound, wrap: "bg-violet-100 text-violet-700", mileageRequired: true },
  service: { label: "Servis", icon: Wrench, wrap: "bg-slate-200 text-slate-700", mileageRequired: true },
  inspection: { label: "Kontroll teknik", icon: ClipboardCheck, wrap: "bg-teal-100 text-teal-700", mileageRequired: true },
  accident: { label: "Aksident", icon: AlertTriangle, wrap: "bg-orange-100 text-orange-700" },
  repair: { label: "Riparim", icon: Hammer, wrap: "bg-amber-100 text-amber-800" },
  verified: { label: "Verifikuar", icon: ShieldCheck, wrap: "bg-emerald-100 text-emerald-700" },
  flagged: { label: "I dyshimtë", icon: ShieldAlert, wrap: "bg-rose-100 text-rose-700" },
};
export const getEventType = (key) => EVENT_TYPES[key] ?? EVENT_TYPES.service;

/** Ngjarjet që mund të shtohen (pa "Prodhuar", që krijohet automatikisht) */
export const eventTypesFor = () => Object.keys(EVENT_TYPES).filter((k) => k !== "manufactured");

export const SEVERITIES = {
  light: { label: "I lehtë", badge: "bg-amber-50 text-amber-800 ring-amber-600/25" },
  medium: { label: "Mesatar", badge: "bg-orange-50 text-orange-800 ring-orange-600/25" },
  severe: { label: "I rëndë", badge: "bg-rose-50 text-rose-700 ring-rose-600/25" },
};

/* ───────── Statusi i përgjithshëm i veturës ───────── */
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