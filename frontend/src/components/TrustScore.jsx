import { CheckCircle2, MinusCircle } from "lucide-react";
import { trustScore } from "../utils/history";

/* Klasat e plota (Tailwind duhet t'i shohë të shkruara) */
const TONES = {
  emerald: { box: "bg-emerald-50 ring-emerald-200", text: "text-emerald-700", badge: "bg-emerald-600 text-white" },
  lime: { box: "bg-lime-50 ring-lime-200", text: "text-lime-700", badge: "bg-lime-600 text-white" },
  amber: { box: "bg-amber-50 ring-amber-200", text: "text-amber-700", badge: "bg-amber-500 text-white" },
  orange: { box: "bg-orange-50 ring-orange-200", text: "text-orange-700", badge: "bg-orange-600 text-white" },
  rose: { box: "bg-rose-50 ring-rose-200", text: "text-rose-700", badge: "bg-rose-600 text-white" },
};

/** Distinktivi i vogël me notën (p.sh. te kartelat e panelit) */
export function GradeBadge({ product, className = "" }) {
  const t = trustScore(product);
  return (
    <span
      title={`Indeksi i besueshmërisë: ${t.score}/100 – ${t.label}`}
      className={`inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-sm font-extrabold ${TONES[t.tone].badge} ${className}`}
    >
      {t.grade}
    </span>
  );
}

/** Rrethi me notën A–F dhe pikët 0–100 */
export function ScoreRing({ score, grade, color, size = 112 }) {
  const r = 46;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 112 112" width={size} height={size} role="img" aria-label={`Nota ${grade}, ${score} nga 100`}>
      <circle cx="56" cy="56" r={r} fill="none" stroke="#e2e8f0" strokeWidth="10" />
      <circle
        cx="56"
        cy="56"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${(score / 100) * c} ${c}`}
        transform="rotate(-90 56 56)"
      />
      <text x="56" y="58" textAnchor="middle" fontSize="38" fontWeight="800" fill="#0d1628">
        {grade}
      </text>
      <text x="56" y="80" textAnchor="middle" fontSize="12" fill="#64748b">
        {score}/100
      </text>
    </svg>
  );
}

/** Indeksi i besueshmërisë me arsyet */
export default function TrustScore({ product }) {
  const t = trustScore(product);
  const tone = TONES[t.tone];
  const negatives = t.factors.filter((f) => !f.positive);
  const positives = t.factors.filter((f) => f.positive);

  return (
    <section className={`rounded-2xl p-5 ring-1 ring-inset ${tone.box}`}>
      <div className="flex items-center gap-5">
        <ScoreRing score={t.score} grade={t.grade} color={t.ring} />
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Indeksi i besueshmërisë</p>
          <p className={`mt-1 text-xl font-bold ${tone.text}`}>{t.label}</p>
          <p className="mt-1 text-sm text-slate-600">Llogaritet automatikisht nga historiku: km, aksidentet, pronarët dhe boshllëqet.</p>
        </div>
      </div>

      {(negatives.length > 0 || positives.length > 0) && (
        <ul className="mt-4 space-y-1.5 text-sm">
          {negatives.map((f) => (
            <li key={f.label} className="flex items-start gap-2 text-ink-800">
              <MinusCircle className="mt-0.5 size-4 shrink-0 text-rose-500" />
              <span className="flex-1">{f.label}</span>
              <span className="font-mono text-xs font-semibold text-rose-600">{f.impact}</span>
            </li>
          ))}
          {positives.map((f) => (
            <li key={f.label} className="flex items-start gap-2 text-ink-800">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
              <span className="flex-1">{f.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}