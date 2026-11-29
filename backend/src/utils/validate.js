/**
 * Validimi në server. Kthen objekt me gabime { fusha: "mesazhi" } – bosh nëse gjithçka është në rregull.
 */
import { CATEGORIES, CONDITIONS, EVENT_TYPES, SEVERITIES, eventTypesFor } from "./constants.js";
import { findRollbacks, formatKm, maxKmUntil } from "./history.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const NAME_RE = /^\p{L}[\p{L}' -]*$/u;
const VIN_RE = /^[A-HJ-NPR-Z0-9]{17}$/;
const CODE_RE = /^[A-Z0-9][A-Z0-9-]{2,30}[A-Z0-9]$/;

export const str = (v) => (v === undefined || v === null ? "" : String(v));
export const normalizeCode = (raw = "") => str(raw).trim().toUpperCase();
export const hasErrors = (errors) => Object.values(errors).some(Boolean);
export const firstError = (errors) => Object.values(errors).find(Boolean) || "Të dhënat nuk janë të vlefshme.";
export const todayStr = () => new Date().toISOString().slice(0, 10);

const toInt = (v) => {
  const s = str(v).trim();
  if (!s) return null;
  return /^\d+$/.test(s) ? Number(s) : NaN;
};

/* ───────── Përdoruesit ───────── */

function validateName(v, label) {
  const s = str(v).trim();
  if (!s) return `${label} është i detyrueshëm.`;
  if (s.length < 2) return `${label} duhet të ketë të paktën 2 shkronja.`;
  if (s.length > 30) return `${label} nuk mund të kalojë 30 shkronja.`;
  if (!NAME_RE.test(s)) return `${label} mund të përmbajë vetëm shkronja.`;
  return "";
}

export function validateRegister({ firstName, lastName, email, password }) {
  const errors = {};
  errors.firstName = validateName(firstName, "Emri");
  errors.lastName = validateName(lastName, "Mbiemri");

  const em = str(email).trim();
  if (!em) errors.email = "Email-i është i detyrueshëm.";
  else if (em.length > 100 || !EMAIL_RE.test(em)) errors.email = "Formati i email-it nuk është i saktë.";

  const pw = str(password);
  if (!pw) errors.password = "Fjalëkalimi është i detyrueshëm.";
  else if (/\s/.test(pw)) errors.password = "Fjalëkalimi nuk duhet të ketë hapësira.";
  else if (pw.length < 8) errors.password = "Fjalëkalimi duhet të ketë të paktën 8 karaktere.";
  else if (pw.length > 64) errors.password = "Fjalëkalimi nuk mund të kalojë 64 karaktere.";
  else if (!/\p{Lu}/u.test(pw)) errors.password = "Fjalëkalimi duhet të ketë të paktën një shkronjë të madhe.";
  else if (!/\p{Ll}/u.test(pw)) errors.password = "Fjalëkalimi duhet të ketë të paktën një shkronjë të vogël.";
  else if (!/\d/.test(pw)) errors.password = "Fjalëkalimi duhet të ketë të paktën një numër.";
  else if (!/[^\p{L}\d\s]/u.test(pw)) errors.password = "Fjalëkalimi duhet të ketë të paktën një simbol.";
  return errors;
}

/* ───────── Produktet ───────── */

export function validateCode(raw, category) {
  const code = normalizeCode(raw);
  if (category === "car") {
    if (!code) return "Numri i shasisë (VIN) është i detyrueshëm.";
    if (code.length !== 17) return `VIN duhet të ketë saktësisht 17 karaktere (keni ${code.length}).`;
    if (/[IOQ]/.test(code)) return "VIN nuk përmban kurrë shkronjat I, O dhe Q.";
    if (!VIN_RE.test(code)) return "VIN përmban vetëm shkronja dhe numra.";
    return "";
  }
  if (!code) return "Numri serik është i detyrueshëm.";
  if (code.length < 4 || code.length > 32) return "Numri serik duhet të ketë 4–32 karaktere.";
  if (!CODE_RE.test(code)) return "Lejohen vetëm shkronja (A–Z), numra dhe vizë (-), jo në fillim/fund.";
  return "";
}

function validateKm(raw, cat) {
  const km = toInt(raw);
  if (km === null) return { km, error: "" };
  if (Number.isNaN(km)) return { km, error: "Kilometrazhi duhet të jetë numër i plotë (p.sh. 125000)." };
  if (km > cat.maxKm) return { km, error: `Kilometrazhi duket i pasaktë (maksimumi ${formatKm(cat.maxKm)}).` };
  return { km, error: "" };
}

export function validateProduct(v) {
  const errors = {};
  const currentYear = new Date().getFullYear();
  const cat = CATEGORIES[v.category];
  if (!cat) errors.category = "Zgjidhni kategorinë e produktit.";

  const brand = str(v.brand).trim();
  if (!brand) errors.brand = "Marka është e detyrueshme.";
  else if (brand.length < 2 || brand.length > 30) errors.brand = "Marka duhet të ketë 2–30 karaktere.";

  const model = str(v.model).trim();
  if (!model) errors.model = "Modeli është i detyrueshëm.";
  else if (model.length > 40) errors.model = "Modeli nuk mund të kalojë 40 karaktere.";

  const y = str(v.year).trim();
  if (!/^\d{4}$/.test(y) || +y < 1950 || +y > currentYear) errors.year = `Viti duhet të jetë ndërmjet 1950 dhe ${currentYear}.`;

  if (cat) errors.code = validateCode(v.code, v.category);
  if (!str(v.origin).trim()) errors.origin = "Vendi i prodhimit është i detyrueshëm.";
  if (!CONDITIONS.includes(v.condition)) errors.condition = "Gjendja duhet të jetë e re ose e përdorur.";

  if (cat?.hasMileage) {
    const { km, error } = validateKm(v.mileage, cat);
    if (error) errors.mileage = error;
    else if (km === null && v.condition === "used" && v.category === "car")
      errors.mileage = "Për një veturë të përdorur kilometrazhi është i detyrueshëm.";
    else if (km !== null && v.condition === "new" && km > cat.newKmLimit)
      errors.mileage = `Një ${cat.label.toLowerCase()} e re nuk duhet të ketë më shumë se ${formatKm(cat.newKmLimit)}.`;
  }

  if (str(v.note).length > 200) errors.note = "Shënimi nuk mund të kalojë 200 karaktere.";
  return errors;
}

export function validateEvent(v, product) {
  const errors = {};
  const cat = CATEGORIES[product.category] ?? CATEGORIES.other;

  if (!eventTypesFor(product.category).includes(v.type)) errors.type = "Lloji i ngjarjes nuk është i vlefshëm.";
  else if (v.type === "verified" && findRollbacks(product.events).length)
    errors.type = "Ky produkt ka kilometrazh të manipuluar – nuk mund të verifikohet.";

  const date = str(v.date);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(new Date(date).getTime())) errors.date = "Data nuk është e vlefshme.";
  else if (date > todayStr()) errors.date = "Data nuk mund të jetë në të ardhmen.";
  else if (+date.slice(0, 4) < product.year) errors.date = `Data nuk mund të jetë para vitit të prodhimit (${product.year}).`;

  const loc = str(v.location).trim();
  if (loc.length < 2) errors.location = "Vendndodhja është e detyrueshme.";
  else if (loc.length > 100) errors.location = "Vendndodhja është shumë e gjatë.";

  if (cat.hasMileage && v.type !== "flagged") {
    const { km, error } = validateKm(v.mileage, cat);
    if (error) errors.mileage = error;
    else if (km === null && EVENT_TYPES[v.type]?.mileageRequired?.includes(product.category))
      errors.mileage = "Kilometrazhi është i detyrueshëm për këtë lloj ngjarjeje.";
    else if (km !== null && !errors.date) {
      const prev = maxKmUntil(product.events, `${date}T23:59:59Z`);
      if (prev && km < prev.mileage)
        errors.mileage = `Kilometrazhi nuk mund të jetë më i vogël se leximi i mëparshëm (${formatKm(prev.mileage)}).`;
    }
  }

  if (v.type === "accident") {
    if (!SEVERITIES.includes(v.severity)) errors.severity = "Zgjidhni sa i rëndë ishte aksidenti.";
    if (!str(v.note).trim()) errors.note = "Përshkruani shkurt dëmin.";
  }
  if (v.type === "flagged" && !str(v.note).trim()) errors.note = "Shpjegoni pse produkti është i dyshimtë.";
  if (str(v.note).length > 200) errors.note = "Shënimi nuk mund të kalojë 200 karaktere.";
  return errors;
}