/**
 * Analiza e historikut të automjetit:
 *  - pronarët, aksidentet, serviset
 *  - zbulimi i kilometrazhit të kthyer mbrapsht + kilometrazhi i vërtetë i vlerësuar
 *  - periudhat pa asnjë të dhënë
 *  - Indeksi i besueshmërisë (0–100, nota A–F)
 */

export function formatKm(n) {
  if (n === null || n === undefined || Number.isNaN(n)) return "—";
  return `${new Intl.NumberFormat("de-DE").format(Math.round(n))} km`;
}

const byDate = (a, b) => new Date(a.at) - new Date(b.at);
const year = (iso) => new Date(iso).getFullYear();
const hasKm = (e) => Number.isFinite(e.mileage);
const YEAR_MS = 365.25 * 24 * 3600 * 1000;
const GAP_MONTHS = 30; // më shumë se 2.5 vjet pa asnjë të dhënë = boshllëk

export function analyzeHistory(product) {
  const events = [...(product?.events ?? [])].sort(byDate);

  const owners = events.filter((e) => e.type === "sold").length;
  const accidentEvents = events.filter((e) => e.type === "accident");
  const services = events.filter((e) => e.type === "service" || e.type === "repair").length;
  const imports = events.filter((e) => e.type === "imported").length;
  const verified = events.some((e) => e.type === "verified");
  const flaggedEvents = events.filter((e) => e.type === "flagged");

  // Kilometrazhi duhet vetëm të rritet – nëse bie, është manipuluar.
  // "adjusted" = leximi + sa km janë "fshirë" deri atëherë → kilometrazhi i vërtetë i vlerësuar.
  const rollbacks = [];
  const readings = [];
  let prev = null;
  let offset = 0;
  for (const e of events) {
    if (!hasKm(e)) continue;
    const rolledBack = prev !== null && e.mileage < prev.mileage;
    if (rolledBack) {
      rollbacks.push({ from: prev, to: e, drop: prev.mileage - e.mileage });
      offset += prev.mileage - e.mileage;
    }
    readings.push({ id: e.id, at: e.at, km: e.mileage, adjusted: e.mileage + offset, type: e.type, rolledBack });
    prev = e;
  }
  const lastKm = readings.at(-1)?.km ?? null;
  const estimatedKm = readings.at(-1)?.adjusted ?? null;
  const hiddenKm = rollbacks.reduce((sum, r) => sum + r.drop, 0);

  // Mesatarja vjetore (nga kilometrazhi i vlerësuar)
  let kmPerYear = null;
  if (readings.length >= 2) {
    const years = (new Date(readings.at(-1).at) - new Date(readings[0].at)) / YEAR_MS;
    if (years >= 0.5) kmPerYear = (readings.at(-1).adjusted - readings[0].adjusted) / years;
  }

  // Boshllëqe: periudha të gjata pa asnjë ngjarje
  const gaps = [];
  for (let i = 1; i < events.length; i++) {
    const months = (new Date(events[i].at) - new Date(events[i - 1].at)) / (YEAR_MS / 12);
    if (months > GAP_MONTHS) gaps.push({ from: events[i - 1].at, to: events[i].at, years: months / 12 });
  }

  const used = product?.condition === "used" || owners > 1 || (lastKm !== null && lastKm > 1000);

  const warnings = [];
  for (const r of rollbacks) {
    warnings.push(
      `Kilometrazhi ra nga ${formatKm(r.from.mileage)} (${year(r.from.at)}) në ${formatKm(r.to.mileage)} (${year(
        r.to.at
      )}) – u "fshinë" ${formatKm(r.drop)}.`
    );
  }
  for (const a of accidentEvents.filter((a) => a.severity === "severe")) {
    warnings.push(`Aksident i rëndë në vitin ${year(a.at)}${a.note ? `: ${a.note}` : "."}`);
  }
  for (const f of flaggedEvents) warnings.push(f.note || "Automjeti është shënuar si i dyshimtë.");

  return {
    events,
    owners,
    accidents: accidentEvents.length,
    accidentEvents,
    severeAccidents: accidentEvents.filter((a) => a.severity === "severe").length,
    services,
    imports,
    verified,
    flagged: flaggedEvents.length > 0,
    readings,
    lastKm,
    estimatedKm,
    hiddenKm,
    kmPerYear,
    gaps,
    rollbacks,
    rollbackIds: new Set(rollbacks.map((r) => r.to.id)),
    used,
    warnings,
  };
}

/* ───────── Indeksi i besueshmërisë ───────── */

export const GRADES = {
  A: { label: "Shumë e besueshme", tone: "emerald", ring: "#10b981" },
  B: { label: "E besueshme", tone: "lime", ring: "#84cc16" },
  C: { label: "Me rezerva", tone: "amber", ring: "#f59e0b" },
  D: { label: "Rrezik i lartë", tone: "orange", ring: "#f97316" },
  F: { label: "Mos e blini pa ekspertizë", tone: "rose", ring: "#e11d48" },
};

/**
 * Llogarit pikët 0–100 dhe notën A–F.
 * factors = arsyet që e ulin ose e rrisin pikën (shfaqen te blerësi).
 */
export function trustScore(product) {
  const a = analyzeHistory(product);
  const factors = [];
  let score = 100;
  const add = (impact, label) => {
    score += impact;
    factors.push({ impact, label, positive: false });
  };
  const good = (label) => factors.push({ impact: 0, label, positive: true }); // pikë pozitive (pa ndikim në notë)

  for (const r of a.rollbacks) add(-45, `Kilometrazh i kthyer mbrapsht (−${formatKm(r.drop)})`);
  if (a.flagged) add(-30, "Shënuar si i dyshimtë nga një autoritet");
  for (const ac of a.accidentEvents) {
    if (ac.severity === "severe") add(-20, `Aksident i rëndë (${year(ac.at)})`);
    else if (ac.severity === "medium") add(-10, `Aksident mesatar (${year(ac.at)})`);
    else add(-4, `Aksident i lehtë (${year(ac.at)})`);
  }
  if (a.owners > 2) add(-4 * (a.owners - 2), `${a.owners} pronarë`);
  for (const g of a.gaps) add(-6, `${g.years.toFixed(1)} vjet pa asnjë të dhënë (${year(g.from)}–${year(g.to)})`);
  if (a.kmPerYear !== null && a.kmPerYear > 35000) add(-5, `Përdorim intensiv (~${formatKm(a.kmPerYear)}/vit)`);

  if (a.verified && !a.rollbacks.length) good("Verifikuar nga një autoritet");
  const ageYears = Math.max(1, new Date().getFullYear() - (product?.year ?? new Date().getFullYear()));
  if (a.services >= Math.min(4, Math.ceil(ageYears / 2))) good("Servise të rregullta");
  if (!a.accidents) good("Pa aksidente të regjistruara");
  if (!a.rollbacks.length && a.readings.length >= 2) good("Kilometrazhi rritet rregullisht");

  score = Math.round(Math.min(100, Math.max(0, score)));
  if (a.rollbacks.length) score = Math.min(score, 25); // km i manipuluar = gjithmonë F
  if (a.flagged) score = Math.min(score, 35);

  const grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  return { score, grade, ...GRADES[grade], factors, analysis: a };
}

/** Statusi llogaritet nga historiku: i dyshimtë > verifikuar > i regjistruar */
export function computeStatus(product) {
  const a = analyzeHistory(product);
  if (a.rollbacks.length || a.flagged) return "flagged";
  if (a.verified) return "verified";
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

/* ───────── Dekodimi i VIN-it ───────── */

const WMI_COUNTRIES = [
  [/^W/, "Gjermani"],
  [/^V[F-R]/, "Francë"],
  [/^V[S-W]/, "Spanjë"],
  [/^V/, "Evropë"],
  [/^TM/, "Çeki"],
  [/^T/, "Evropë Qendrore"],
  [/^Z/, "Itali"],
  [/^S/, "Mbretëri e Bashkuar"],
  [/^Y[S-W]/, "Suedi"],
  [/^J/, "Japoni"],
  [/^K/, "Kore e Jugut"],
  [/^L/, "Kinë"],
  [/^N[L-R]/, "Turqi"],
  [/^[1-5]/, "Amerikë e Veriut"],
];
const YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY"; // A = 2010 … Y = 2030

/** Nxjerr vendin e prodhuesit (WMI) dhe vitin e modelit (karakteri i 10-të) nga VIN-i */
export function decodeVin(vin = "") {
  const v = vin.toUpperCase();
  if (v.length !== 17) return null;
  const country = WMI_COUNTRIES.find(([re]) => re.test(v))?.[1] ?? null;
  const c = v[9];
  const i = YEAR_CODES.indexOf(c);
  const modelYear = i >= 0 ? 2010 + i : /[1-9]/.test(c) ? 2000 + Number(c) : null;
  return { wmi: v.slice(0, 3), country, modelYear };
}