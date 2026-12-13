/**
 * Të dhënat e përputhshmërisë (compliance) për rregullatorin: policia, dogana, qendrat e kontrollit teknik.
 *  - Klasa e emisioneve (Euro) vlerësohet sipas vitit të prodhimit dhe datave kur BE-ja i bëri të detyrueshme.
 *  - Kontrolli teknik vlen 12 muaj nga kontrolli i fundit në historik.
 * I njëjti skedar përdoret te backend-i (pasaporta në Compellio) dhe te frontend-i.
 */

const REGISTRATION_LOCATION = "Regjistrimi në TrueTag"; // leximi i km gjatë regjistrimit s'është kontroll teknik

/** Klasa Euro sipas vitit (veturat e reja në BE: Euro 3 – 2001, Euro 4 – 2006, Euro 5 – 2011, Euro 6 – 2015/16) */
export function emissionClass(year, fuel) {
  if (fuel === "electric") return "Zero emisione";
  const y = Number(year);
  if (!y) return null;
  if (y >= 2016) return "Euro 6";
  if (y >= 2011) return "Euro 5";
  if (y >= 2006) return "Euro 4";
  if (y >= 2001) return "Euro 3";
  return "Para Euro 3";
}

/** Data deri kur vlen kontrolli teknik (YYYY-MM-DD) ose null nëse s'ka asnjë kontroll */
export function inspectionValidUntil(events = []) {
  const last = events
    .filter((e) => e.type === "inspection" && e.location !== REGISTRATION_LOCATION)
    .map((e) => new Date(e.at))
    .filter((d) => !Number.isNaN(d.getTime()))
    .sort((a, b) => b - a)[0];
  if (!last) return null;
  const until = new Date(last);
  until.setUTCFullYear(until.getUTCFullYear() + 1);
  return until.toISOString().slice(0, 10);
}

/** Blloku "compliance" i pasaportës */
export function complianceOf(product) {
  return {
    emissionClass: emissionClass(product.year, product.fuel),
    emissionClassBasis: "estimated-from-production-year",
    inspectionValidUntil: inspectionValidUntil(product.events),
  };
}

/** Statusi i kontrollit teknik në një datë: "valid" | "expiring" (≤ 30 ditë) | "expired" | "none" */
export function inspectionStatus(validUntil, now = new Date()) {
  if (!validUntil) return "none";
  const days = (new Date(`${validUntil}T23:59:59Z`) - now) / 86400000;
  if (days < 0) return "expired";
  if (days <= 30) return "expiring";
  return "valid";
}