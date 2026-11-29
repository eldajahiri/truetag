import { AlertTriangle, Gauge, MapPin, User } from "lucide-react";
import { getEventType, SEVERITIES } from "../utils/status";
import { analyzeHistory, formatKm } from "../utils/history";
import { formatDate } from "../utils/format";

/** Historiku i produktit – ngjarjet me radhë kronologjike */
export default function Timeline({ product, showAuthor = true }) {
  const { events, rollbackIds } = analyzeHistory(product);
  if (!events.length) {
    return <p className="py-6 text-center text-sm text-slate-500">Ende nuk ka ngjarje në historik.</p>;
  }

  return (
    <ol className="relative">
      {events.map((ev, i) => {
        const meta = getEventType(ev.type);
        const Icon = meta.icon;
        const isLast = i === events.length - 1;
        const rolledBack = rollbackIds.has(ev.id);
        const severity = ev.severity ? SEVERITIES[ev.severity] : null;
        return (
          <li
            key={ev.id ?? i}
            className="relative flex animate-fade-in gap-4 pb-6 last:pb-0"
            style={{ animationDelay: `${Math.min(i, 10) * 50}ms` }}
          >
            {!isLast && <span aria-hidden className="absolute top-11 bottom-0 left-5 w-px bg-slate-200" />}
            <div className={`relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${meta.wrap}`}>
              <Icon className="size-5" />
            </div>
            <div
              className={`-mt-1 min-w-0 flex-1 rounded-xl p-3 ${
                rolledBack ? "bg-rose-50 ring-1 ring-rose-200" : isLast ? "bg-slate-50 ring-1 ring-slate-200" : ""
              }`}
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <p className="font-semibold text-ink-900">{meta.label}</p>
                {severity && (
                  <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${severity.badge}`}>
                    {severity.label}
                  </span>
                )}
                {isLast && (
                  <span className="rounded-md bg-ink-900 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                    E fundit
                  </span>
                )}
                <time dateTime={ev.at} className="ml-auto text-xs text-slate-500">
                  {formatDate(ev.at, { dateStyle: "medium" })}
                </time>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                {ev.location && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 shrink-0 text-slate-400" /> {ev.location}
                  </span>
                )}
                {Number.isFinite(ev.mileage) && (
                  <span className={`flex items-center gap-1.5 font-medium ${rolledBack ? "text-rose-700" : "text-ink-800"}`}>
                    <Gauge className={`size-3.5 shrink-0 ${rolledBack ? "text-rose-500" : "text-slate-400"}`} />
                    {formatKm(ev.mileage)}
                  </span>
                )}
              </div>

              {ev.note && <p className="mt-1.5 text-sm text-slate-700">{ev.note}</p>}

              {rolledBack && (
                <p className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                  <AlertTriangle className="size-3.5" /> Kilometrazhi është më i ulët se në një lexim të mëparshëm!
                </p>
              )}

              {showAuthor && ev.by && (
                <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-400">
                  <User className="size-3" /> {ev.by}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}