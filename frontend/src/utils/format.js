export function formatDate(iso, options = { dateStyle: "medium", timeStyle: "short" }) {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("sq-AL", options).format(new Date(iso));
  } catch {
    return new Date(iso).toLocaleString();
  }
}

export function timeAgo(iso) {
  if (!iso) return "";
  const sec = (Date.now() - new Date(iso).getTime()) / 1000;
  if (sec < 60) return "tani";
  const min = Math.floor(sec / 60);
  if (min < 60) return `para ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return h === 1 ? "para 1 ore" : `para ${h} orësh`;
  const d = Math.floor(h / 24);
  if (d === 1) return "dje";
  if (d < 30) return `para ${d} ditësh`;
  return formatDate(iso, { dateStyle: "medium" });
}

export const shortAddress = (addr = "") => (addr.length > 12 ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : addr);

export const initials = (nameOrEmail = "") =>
  nameOrEmail
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");