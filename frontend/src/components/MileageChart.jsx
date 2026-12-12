import { analyzeHistory, formatKm } from "../utils/history";
import { formatDate } from "../utils/format";

const W = 640;
const H = 240;
const PAD = { l: 52, r: 28, t: 18, b: 30 };
const shortKm = (n) => (n >= 1000 ? `${Math.round(n / 1000)}k` : String(n));

/** Hap "i bukur" për boshtin e km (p.sh. 50.000) */
function niceStep(max) {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw || 1));
  return [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw) ?? raw;
}

/**
 * Grafiku i kilometrazhit me kalimin e kohës.
 * Vija e kuqe = kilometrazhi ra (manipulim); vija me ndërprerje = kilometrazhi i vërtetë i vlerësuar.
 */
export default function MileageChart({ product, compact = false }) {
  const a = analyzeHistory(product);
  const pts = a.readings;

  if (pts.length < 2) {
    return <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500 ring-1 ring-slate-200">Duhen të paktën dy lexime të kilometrazhit për grafikun.</p>;
  }

  const t0 = new Date(pts[0].at).getTime();
  const t1 = Math.max(new Date(pts.at(-1).at).getTime(), t0 + 365 * 864e5);
  const step = niceStep(Math.max(...pts.map((p) => p.adjusted)) * 1.05);
  const yMax = step * Math.ceil((Math.max(...pts.map((p) => p.adjusted)) * 1.05) / step);

  const x = (iso) => PAD.l + ((new Date(iso).getTime() - t0) / (t1 - t0)) * (W - PAD.l - PAD.r);
  const y = (km) => H - PAD.b - (km / yMax) * (H - PAD.t - PAD.b);

  const y0 = new Date(t0).getFullYear();
  const y1 = new Date(t1).getFullYear();
  const yearStep = Math.max(1, Math.ceil((y1 - y0 + 1) / 8));
  const years = [];
  for (let yr = y0 + 1; yr <= y1; yr += yearStep) years.push(yr);

  const hasRollback = a.rollbacks.length > 0;
  const firstRb = pts.findIndex((p) => p.rolledBack);
  const estimated = hasRollback ? pts.slice(firstRb - 1) : [];

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Grafiku i kilometrazhit">
        {/* Rrjeta dhe boshti i km */}
        {Array.from({ length: Math.round(yMax / step) + 1 }, (_, i) => i * step).map((km) => (
          <g key={km}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(km)} y2={y(km)} stroke="#e2e8f0" strokeDasharray={km ? "3 4" : undefined} />
            <text x={PAD.l - 8} y={y(km) + 4} textAnchor="end" fontSize="11" fill="#64748b">
              {shortKm(km)}
            </text>
          </g>
        ))}
        {/* Vitet */}
        {years.map((yr) => {
          const xx = x(`${yr}-01-01T00:00:00Z`);
          return (
            <text key={yr} x={xx} y={H - 10} textAnchor="middle" fontSize="11" fill="#64748b">
              {yr}
            </text>
          );
        })}

        {/* Kilometrazhi i vërtetë i vlerësuar */}
        {hasRollback && (
          <polyline
            points={estimated.map((p) => `${x(p.at)},${y(p.adjusted)}`).join(" ")}
            fill="none"
            stroke="#e11d48"
            strokeWidth="2"
            strokeDasharray="6 5"
            opacity="0.7"
          />
        )}

        {/* Kilometrazhi i deklaruar */}
        {pts.slice(1).map((p, i) => {
          const prev = pts[i];
          return (
            <line
              key={`${p.at}-${i}`}
              x1={x(prev.at)}
              y1={y(prev.km)}
              x2={x(p.at)}
              y2={y(p.km)}
              stroke={p.rolledBack ? "#e11d48" : "#0d1628"}
              strokeWidth={p.rolledBack ? 3.5 : 2.5}
              strokeLinecap="round"
            />
          );
        })}

        {/* pikat e kuqe vizatohen të fundit që të duken mbi të tjerat */}
        {[...pts].sort((p, q) => p.rolledBack - q.rolledBack).map((p, i) => (
          <circle
            key={`${p.at}-c-${i}`}
            cx={x(p.at)}
            cy={y(p.km)}
            r={p.rolledBack ? 6 : 4}
            fill={p.rolledBack ? "#e11d48" : "#fff"}
            stroke={p.rolledBack ? "#fff" : "#009e86"}
            strokeWidth="2.5"
          >
            <title>{`${formatDate(p.at, { dateStyle: "medium" })}: ${formatKm(p.km)}${p.rolledBack ? " – KM I KTHYER!" : ""}`}</title>
          </circle>
        ))}

        {/* Sa km u "fshinë" */}
        {a.rollbacks.map((r) => {
          const xx = x(r.to.at);
          const nearEnd = xx > W - PAD.r - 70; // afër skajit të djathtë → shkruaje majtas
          return (
            <text
              key={r.to.at}
              x={nearEnd ? xx - 10 : xx + 10}
              y={y(r.to.mileage) - 10}
              textAnchor={nearEnd ? "end" : "start"}
              fontSize="12"
              fontWeight="700"
              fill="#e11d48"
            >
              −{formatKm(r.drop)}
            </text>
          );
        })}
      </svg>

      <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-0.5 w-5 rounded bg-ink-900" /> Kilometrazhi i deklaruar
        </span>
        {hasRollback && (
          <>
            <span className="flex items-center gap-1.5">
              <span className="h-1 w-5 rounded bg-rose-600" /> Kilometrazhi ra (manipulim)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-5 border-t-2 border-dashed border-rose-500" /> Kilometrazhi i vërtetë (vlerësim)
            </span>
          </>
        )}
      </div>

      {!compact && (
        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <dt className="text-xs text-slate-500">Leximi i fundit</dt>
            <dd className={`text-lg font-bold ${hasRollback ? "text-rose-700 line-through decoration-2" : ""}`}>{formatKm(a.lastKm)}</dd>
          </div>
          {hasRollback ? (
            <div className="rounded-xl bg-rose-50 p-3 ring-1 ring-rose-200">
              <dt className="text-xs text-rose-700">Kilometrazhi i vërtetë (vlerësim)</dt>
              <dd className="text-lg font-bold text-rose-800">~{formatKm(a.estimatedKm)}</dd>
            </div>
          ) : (
            <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
              <dt className="text-xs text-emerald-700">Rritja e km</dt>
              <dd className="text-lg font-bold text-emerald-800">E rregullt ✓</dd>
            </div>
          )}
          <div className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
            <dt className="text-xs text-slate-500">Mesatarisht në vit</dt>
            <dd className="text-lg font-bold">{a.kmPerYear !== null ? `~${formatKm(a.kmPerYear)}` : "—"}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}