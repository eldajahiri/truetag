import { CATEGORIES, EVENT_TYPES, eventTypesFor, getCategory } from "./status";
import { analyzeHistory, formatKm, maxKmUntil } from "./history";
import { formatDate } from "./format";

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,30}[A-Z0-9]$/;
const NAME_RE = /^\p{L}[\p{L}' -]*$/u; // vetëm shkronja (edhe ë, ç), hapësirë, vizë, apostrof

export const normalizeCode = (raw = "") => raw.trim().toUpperCase();

const isBlank = (v) => !v || !String(v).trim();

/* ───────── Fjalëkalimi ───────── */

export const PASSWORD_RULES = [
  { key: "length", label: "Të paktën 8 karaktere", test: (p) => p.length >= 8 },
  { key: "upper", label: "Një shkronjë e madhe (A–Z)", test: (p) => /\p{Lu}/u.test(p) },
  { key: "lower", label: "Një shkronjë e vogël (a–z)", test: (p) => /\p{Ll}/u.test(p) },
  { key: "number", label: "Një numër (0–9)", test: (p) => /\d/.test(p) },
  { key: "symbol", label: "Një simbol (p.sh. ! @ # $ %)", test: (p) => /[^\p{L}\d\s]/u.test(p) },
];

const PASSWORD_MESSAGES = {
  length: "Fjalëkalimi duhet të ketë të paktën 8 karaktere.",
  upper: "Fjalëkalimi duhet të ketë të paktën një shkronjë të madhe (A–Z).",
  lower: "Fjalëkalimi duhet të ketë të paktën një shkronjë të vogël (a–z).",
  number: "Fjalëkalimi duhet të ketë të paktën një numër (0–9).",
  symbol: "Fjalëkalimi duhet të ketë të paktën një simbol (p.sh. ! @ # $ %).",
};

export function passwordStrength(password = "") {
  if (!password) return { score: 0, label: "", color: "" };
  const passed = PASSWORD_RULES.filter((r) => r.test(password)).length;
  let score = passed <= 2 ? 1 : passed === 3 ? 2 : passed === 4 ? 3 : 4;
  if (password.length < 8) score = Math.min(score, 1);
  const levels = [
    { label: "", color: "" },
    { label: "I dobët", color: "bg-rose-500" },
    { label: "Mesatar", color: "bg-amber-500" },
    { label: "I mirë", color: "bg-lime-500" },
    { label: password.length >= 12 ? "Shumë i fortë" : "I fortë", color: "bg-emerald-500" },
  ];
  return { score, ...levels[score] };
}

function validateNewPassword(password, { firstName = "", lastName = "", email = "" } = {}) {
  if (isBlank(password)) return "Fjalëkalimi është i detyrueshëm.";
  if (/\s/.test(password)) return "Fjalëkalimi nuk duhet të ketë hapësira.";
  if (password.length > 64) return "Fjalëkalimi nuk mund të kalojë 64 karaktere.";
  const failed = PASSWORD_RULES.find((r) => !r.test(password));
  if (failed) return PASSWORD_MESSAGES[failed.key];
  const lower = password.toLowerCase();
  const personal = [firstName, lastName, email.split("@")[0]]
    .map((s) => s.trim().toLowerCase())
    .filter((s) => s.length >= 3);
  if (personal.some((s) => lower.includes(s))) return "Fjalëkalimi nuk duhet të përmbajë emrin, mbiemrin ose email-in.";
  return "";
}

/* ───────── Kyçja dhe regjistrimi ───────── */

function validateEmail(raw) {
  const em = raw.trim();
  if (!em) return "Email-i është i detyrueshëm.";
  if (em.length > 100) return "Email-i është shumë i gjatë.";
  if (!EMAIL_RE.test(em)) return "Formati i email-it nuk është i saktë (p.sh. emri@domain.com).";
  return "";
}

function validateName(raw, label) {
  const v = raw.trim();
  if (!v) return `${label} është i detyrueshëm.`;
  if (v.length < 2) return `${label} duhet të ketë të paktën 2 shkronja.`;
  if (v.length > 30) return `${label} nuk mund të kalojë 30 shkronja.`;
  if (!NAME_RE.test(v)) return `${label} mund të përmbajë vetëm shkronja.`;
  return "";
}

export function validateLogin({ email, password }) {
  const errors = {};
  const emailErr = validateEmail(email);
  if (emailErr) errors.email = emailErr;

  if (isBlank(password)) errors.password = "Fjalëkalimi nuk mund të jetë bosh.";
  else if (password.length < 8) errors.password = "Fjalëkalimi duhet të ketë të paktën 8 karaktere.";
  return errors;
}

export function validateRegister(values) {
  const errors = {};
  const fn = validateName(values.firstName, "Emri");
  if (fn) errors.firstName = fn;
  const ln = validateName(values.lastName, "Mbiemri");
  if (ln) errors.lastName = ln;
  const em = validateEmail(values.email);
  if (em) errors.email = em;
  const pw = validateNewPassword(values.password, values);
  if (pw) errors.password = pw;

  if (isBlank(values.confirmPassword)) errors.confirmPassword = "Ju lutem konfirmoni fjalëkalimin.";
  else if (values.confirmPassword !== values.password) errors.confirmPassword = "Fjalëkalimet nuk përputhen.";

  if (!values.terms) errors.terms = "Duhet të pranoni kushtet e përdorimit për të vazhduar.";
  return errors;
}

/* ───────── Produktet ───────── */

const VIN_RE = /^[A-HJ-NPR-Z0-9]{17}$/;

/** "2026-11-28" sipas orës lokale – për fushat e datës */
export function todayStr() {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

/** "" → null, "125000" → 125000, "12.500" → NaN */
const toInt = (v) => {
  const s = String(v ?? "").trim();
  if (!s) return null;
  return /^\d+$/.test(s) ? Number(s) : NaN;
};

/** Pa kategori = kërkimi publik (pranon VIN ose numër serik) */
export function validateCode(raw, category) {
  const code = normalizeCode(raw);
  if (category === "car") {
    if (!code) return "Numri i shasisë (VIN) është i detyrueshëm.";
    if (/\s/.test(code)) return "VIN nuk duhet të ketë hapësira.";
    if (code.length !== 17) return `VIN duhet të ketë saktësisht 17 karaktere (keni shkruar ${code.length}).`;
    if (/[IOQ]/.test(code)) return "VIN nuk përmban kurrë shkronjat I, O dhe Q – kontrolloni mos janë numrat 1 dhe 0.";
    if (!VIN_RE.test(code)) return "VIN përmban vetëm shkronja dhe numra.";
    return "";
  }
  const label = category ? "Numri serik" : "Kodi";
  if (!code) return category ? "Numri serik është i detyrueshëm." : "Shkruani VIN-in ose numrin serik.";
  if (/\s/.test(code)) return `${label} nuk duhet të ketë hapësira.`;
  if (code.length < 4 || code.length > 32) return `${label} duhet të ketë 4–32 karaktere.`;
  if (!CODE_RE.test(code)) return "Lejohen vetëm shkronja (A–Z), numra dhe vizë (-), jo në fillim/fund.";
  return "";
}

function validateKm(raw, cat) {
  const km = toInt(raw);
  if (km === null) return { km, error: "" };
  if (Number.isNaN(km)) return { km, error: "Shkruani vetëm numra, pa pika ose presje (p.sh. 125000)." };
  if (km > cat.maxKm) return { km, error: `Kilometrazhi duket i pasaktë (maksimumi ${formatKm(cat.maxKm)}).` };
  return { km, error: "" };
}

export function validateProduct(values) {
  const errors = {};
  const currentYear = new Date().getFullYear();
  const cat = CATEGORIES[values.category];
  if (!cat) errors.category = "Zgjidhni kategorinë e produktit.";

  const brand = values.brand.trim();
  if (!brand) errors.brand = "Marka është e detyrueshme.";
  else if (brand.length < 2) errors.brand = "Marka duhet të ketë të paktën 2 karaktere.";
  else if (brand.length > 30) errors.brand = "Marka nuk mund të kalojë 30 karaktere.";

  const model = values.model.trim();
  if (!model) errors.model = "Modeli është i detyrueshëm.";
  else if (model.length > 40) errors.model = "Modeli nuk mund të kalojë 40 karaktere.";

  const y = String(values.year).trim();
  if (!y) errors.year = "Viti i prodhimit është i detyrueshëm.";
  else if (!/^\d{4}$/.test(y)) errors.year = "Shkruani vitin me 4 shifra (p.sh. 2019).";
  else if (+y < 1950 || +y > currentYear) errors.year = `Viti duhet të jetë ndërmjet 1950 dhe ${currentYear}.`;

  const codeErr = validateCode(values.code, values.category);
  if (codeErr) errors.code = codeErr;

  if (!values.origin.trim()) errors.origin = "Vendi i prodhimit është i detyrueshëm.";
  if (!["new", "used"].includes(values.condition)) errors.condition = "Zgjidhni gjendjen: e re apo e përdorur.";

  if (cat?.hasMileage) {
    const { km, error } = validateKm(values.mileage, cat);
    if (error) errors.mileage = error;
    else if (km === null && values.condition === "used" && values.category === "car")
      errors.mileage = "Për një veturë të përdorur kilometrazhi është i detyrueshëm.";
    else if (km !== null && values.condition === "new" && km > cat.newKmLimit)
      errors.mileage = `Një ${cat.label.toLowerCase()} e re nuk duhet të ketë më shumë se ${formatKm(cat.newKmLimit)}.`;
  }

  if (values.note && values.note.length > 200) errors.note = "Shënimi nuk mund të kalojë 200 karaktere.";
  return errors;
}

export function validateEvent(values, product) {
  const errors = {};
  const cat = getCategory(product.category);
  const type = EVENT_TYPES[values.type];

  if (!type || !eventTypesFor(product.category).includes(values.type)) {
    errors.type = "Zgjidhni një lloj ngjarjeje të vlefshëm.";
  } else if (values.type === "verified" && analyzeHistory(product).rollbacks.length) {
    errors.type = "Ky produkt ka kilometrazh të manipuluar – nuk mund të verifikohet.";
  }

  if (!values.date) errors.date = "Data është e detyrueshme.";
  else if (Number.isNaN(new Date(values.date).getTime())) errors.date = "Data nuk është e vlefshme.";
  else if (values.date > todayStr()) errors.date = "Data nuk mund të jetë në të ardhmen.";
  else if (+values.date.slice(0, 4) < product.year)
    errors.date = `Data nuk mund të jetë para vitit të prodhimit (${product.year}).`;

  const loc = values.location.trim();
  if (!loc) errors.location = "Vendndodhja është e detyrueshme.";
  else if (loc.length < 2) errors.location = "Shkruani një vendndodhje të vlefshme.";

  if (cat.hasMileage && values.type !== "flagged") {
    const { km, error } = validateKm(values.mileage, cat);
    if (error) errors.mileage = error;
    else if (km === null && type?.mileageRequired?.includes(product.category))
      errors.mileage = "Kilometrazhi është i detyrueshëm për këtë lloj ngjarjeje.";
    else if (km !== null && !errors.date) {
      const prev = maxKmUntil(product, `${values.date}T23:59:59`);
      if (prev && km < prev.mileage) {
        errors.mileage = `Nuk mund të jetë më pak se leximi i mëparshëm: ${formatKm(prev.mileage)} (${formatDate(prev.at, {
          dateStyle: "medium",
        })}).`;
      }
    }
  }

  if (values.type === "accident") {
    if (!values.severity) errors.severity = "Zgjidhni sa i rëndë ishte aksidenti.";
    if (!values.note.trim()) errors.note = "Përshkruani shkurt dëmin (p.sh. goditje në derën e majtë).";
  }
  if (values.type === "flagged" && !values.note.trim()) errors.note = "Shpjegoni pse produkti është i dyshimtë.";
  if (values.note && values.note.length > 200) errors.note = "Shënimi nuk mund të kalojë 200 karaktere.";
  return errors;
}

/** Gjeneron VIN provë për vetura ose numër serik për të tjerat */
export function generateCode(category, brand = "", year = new Date().getFullYear()) {
  if (category === "car") {
    const chars = "ABCDEFGHJKLMNPRSTUVWXYZ0123456789";
    return Array.from({ length: 17 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  }
  const prefix =
    brand
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^A-Za-z]/g, "")
      .slice(0, 3)
      .toUpperCase() || "PRD";
  const rnd = String(Math.floor(Math.random() * 10000)).padStart(4, "0");
  return `SN-${prefix.padEnd(3, "X")}-${/^\d{4}$/.test(String(year)) ? year : new Date().getFullYear()}-${rnd}`;
}

export const hasErrors = (errors) => Object.values(errors).some(Boolean);