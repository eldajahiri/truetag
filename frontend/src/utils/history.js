/**
 * Analiza e historikut: pronarë, aksidente, kilometrazh dhe
 * zbulimi automatik i kilometrazhit të kthyer mbrapsht.
 */
import { getCategory } from "./status";

export function formatKm(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${new Intl.NumberFormat("de-DE").format(n)} km`;
}

const byDate = (a, b) => new Date(a.at) - new Date(b.at);
const year = (iso) => new Date(iso).getFullYear();
const hasKm = (e) => Number.isFinite(e.mileage);

export function analyzeHistory(product) {
  const cat = getCategory(product?.category);
  const events = [...(product?.events ?? [])].sort(byDate);

  const owners = events.filter((e) => e.type === "sold").length;
  const accidentEvents = events.filter((e) => e.type === "accident");
  const services = events.filter((e) => e.type === "service" || e.type === "repair").length;

  // Kilometrazhi duhet vetëm të rritet – nëse bie, është manipuluar
  const rollbacks = [];
  let prev = null;
  for (const e of events) {
    if (!hasKm(e)) continue;
    if (prev && e.mileage < prev.mileage) rollbacks.push({ from: prev, to: e });
    prev = e;
  }
  const lastKm = [...events].reverse().find(hasKm)?.mileage ?? null;

  const used =
    product?.condition === "used" || owners > 1 || (lastKm !== null && cat.newKmLimit !== undefined && lastKm > cat.newKmLimit);

  const warnings = [];
  for (const r of rollbacks) {
    warnings.push(
      `Kilometrazhi ra nga ${formatKm(r.from.mileage)} (${year(r.from.at)}) në ${formatKm(r.to.mileage)} (${year(
        r.to.at
      )}) – mundësi manipulimi.`
    );
  }
  for (const a of accidentEvents.filter((a) => a.severity === "severe")) {
    warnings.push(`Aksident i rëndë në vitin ${year(a.at)}${a.note ? `: ${a.note}` : "."}`);
  }
  for (const f of events.filter((e) => e.type === "flagged")) {
    warnings.push(f.note || "Produkti është shënuar si i dyshimtë.");
  }

  return {
    events,
    owners,
    accidents: accidentEvents.length,
    severeAccidents: accidentEvents.filter((a) => a.severity === "severe").length,
    services,
    lastKm,
    rollbacks,
    rollbackIds: new Set(rollbacks.map((r) => r.to.id)),
    used,
    warnings,
  };
}

/** Statusi llogaritet nga historiku: i dyshimtë > verifikuar > i regjistruar */
export function computeStatus(product) {
  const a = analyzeHistory(product);
  if (a.rollbacks.length || a.events.some((e) => e.type === "flagged")) return "flagged";
  if (a.events.some((e) => e.type === "verified")) return "verified";
  return "registered";
}

/** Leximi më i lartë i kilometrazhit deri në një datë (për validimin e ngjarjes së re) */
export function maxKmUntil(product, isoDate) {
  const limit = new Date(isoDate).getTime();
  let max = null;
  for (const e of product?.events ?? []) {
    if (!hasKm(e) || new Date(e.at).getTime() > limit) continue;
    if (!max || e.mileage > max.mileage) max = e;
  }
  return max;
}