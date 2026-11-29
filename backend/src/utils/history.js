/** Analiza e historikut – njëjtë si në frontend */

export const formatKm = (n) => `${new Intl.NumberFormat("de-DE").format(n)} km`;

const byDate = (a, b) => new Date(a.at) - new Date(b.at);
const hasKm = (e) => Number.isFinite(e.mileage);

/** A ka rënë kilometrazhi diku në historik? */
export function findRollbacks(events = []) {
  const rollbacks = [];
  let prev = null;
  for (const e of [...events].sort(byDate)) {
    if (!hasKm(e)) continue;
    if (prev && e.mileage < prev.mileage) rollbacks.push({ from: prev, to: e });
    prev = e;
  }
  return rollbacks;
}

/** Statusi llogaritet nga historiku: i dyshimtë > verifikuar > i regjistruar */
export function computeStatus(events = []) {
  if (findRollbacks(events).length || events.some((e) => e.type === "flagged")) return "flagged";
  if (events.some((e) => e.type === "verified")) return "verified";
  return "registered";
}

/** Leximi më i lartë i kilometrazhit deri në një datë */
export function maxKmUntil(events = [], date) {
  const limit = new Date(date).getTime();
  let max = null;
  for (const e of events) {
    if (!hasKm(e) || new Date(e.at).getTime() > limit) continue;
    if (!max || e.mileage > max.mileage) max = e;
  }
  return max;
}