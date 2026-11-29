import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AlertTriangle, ChevronRight, Gauge, LayoutGrid, PackagePlus, PackageSearch, RefreshCw, Search, Users, X } from "lucide-react";
import { api } from "../api";
import { Alert, Button, Skeleton } from "../components/ui";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthContext";
import { useDebounce } from "../hooks/useDebounce";
import { CATEGORIES, CATEGORY_LIST, STATUSES, STATUS_LIST, getCategory } from "../utils/status";
import { analyzeHistory, formatKm } from "../utils/history";
import { timeAgo } from "../utils/format";

const TAG_TONES = {
  neutral: "bg-slate-100 text-slate-700",
  good: "bg-emerald-50 text-emerald-700",
  warn: "bg-amber-50 text-amber-800",
  danger: "bg-rose-50 text-rose-700",
};

function Tag({ icon: Icon, tone = "neutral", children }) {
  return (
    <span className={`inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${TAG_TONES[tone]}`}>
      {Icon && <Icon className="size-3.5" />}
      {children}
    </span>
  );
}

function StatCard({ label, value, accent, loading }) {
  return (
    <div className="card relative overflow-hidden p-4 sm:p-5">
      <span className={`absolute inset-x-0 top-0 h-1 ${accent}`} />
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      {loading ? <Skeleton className="mt-2 h-8 w-12" /> : <p className="mt-1 text-3xl font-bold tabular-nums">{value}</p>}
    </div>
  );
}

function ProductCard({ product }) {
  const cat = getCategory(product.category);
  const Icon = cat.icon;
  const a = analyzeHistory(product);
  return (
    <Link
      to={`/products/${encodeURIComponent(product.code)}`}
      className="card group flex animate-fade-in flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-brand-300"
    >
      <div className="flex items-start gap-3">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-ink-700 transition group-hover:bg-brand-50 group-hover:text-brand-700">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-semibold text-ink-900 group-hover:text-brand-700">
            {product.brand} {product.model}
          </h3>
          <p className="text-xs text-slate-500">
            {cat.label} · {product.year}
          </p>
        </div>
        <StatusBadge status={product.status} />
      </div>

      <p className="mt-3 truncate font-mono text-xs text-slate-500" title={product.code}>
        {product.code}
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <Tag>{a.used ? "E përdorur" : "E re"}</Tag>
        {cat.hasMileage && a.lastKm !== null && (
          <Tag icon={Gauge} tone={a.rollbacks.length ? "danger" : "neutral"}>
            {formatKm(a.lastKm)}
          </Tag>
        )}
        <Tag icon={Users}>{a.owners === 0 ? "Pa pronar" : `${a.owners} ${a.owners === 1 ? "pronar" : "pronarë"}`}</Tag>
        {cat.tracksAccidents && (
          <Tag icon={AlertTriangle} tone={a.severeAccidents ? "danger" : a.accidents ? "warn" : "good"}>
            {a.accidents === 0 ? "Pa aksidente" : `${a.accidents} ${a.accidents === 1 ? "aksident" : "aksidente"}`}
          </Tag>
        )}
      </div>

      <div className="mt-auto flex items-center justify-between pt-4 text-xs text-slate-500">
        <span>Përditësuar {timeAgo(product.updatedAt)}</span>
        <span className="flex items-center gap-0.5 font-semibold text-brand-700 opacity-0 transition group-hover:opacity-100">
          Historiku <ChevronRight className="size-3.5" />
        </span>
      </div>
    </Link>
  );
}

function CardSkeleton() {
  return (
    <div className="card p-5">
      <div className="flex gap-3">
        <Skeleton className="size-11 rounded-xl" />
        <div className="flex-1">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="mt-2 h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="mt-4 h-3 w-1/2" />
      <div className="mt-4 flex gap-2">
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-24" />
      </div>
    </div>
  );
}

function Chip({ active, onClick, icon: Icon, dot, label, count }) {
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 ring-inset transition ${
        active ? "bg-ink-900 text-white ring-ink-900" : "bg-white text-slate-600 ring-slate-200 hover:ring-slate-300"
      }`}
    >
      {Icon && <Icon className="size-4" />}
      {dot && <span className={`size-2 rounded-full ${dot}`} />}
      {label}
      <span className={`tabular-nums ${active ? "text-slate-300" : "text-slate-400"}`}>{count}</span>
    </button>
  );
}

export default function Dashboard() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [status, setStatus] = useState("all");
  const debouncedQuery = useDebounce(query, 250);

  const load = useCallback(
    (signal) => {
      setLoading(true);
      setError("");
      api
        .listProducts(token, signal)
        .then((list) => {
          if (signal?.aborted) return;
          setItems(list);
          setLoading(false);
        })
        .catch((err) => {
          if (signal?.aborted) return;
          setError(err.message);
          setLoading(false);
        });
    },
    [token]
  );

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  const stats = useMemo(
    () => ({
      total: items.length,
      verified: items.filter((p) => p.status === "verified").length,
      withAccidents: items.filter((p) => analyzeHistory(p).accidents > 0).length,
      flagged: items.filter((p) => p.status === "flagged").length,
    }),
    [items]
  );

  const q = debouncedQuery.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      items.filter(
        (p) =>
          (category === "all" || p.category === category) &&
          (status === "all" || p.status === status) &&
          (!q || [p.code, p.brand, p.model, p.origin, String(p.year)].some((f) => f?.toLowerCase().includes(q)))
      ),
    [items, category, status, q]
  );

  const countBy = (key, value) => items.filter((p) => p[key] === value).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm text-slate-500">Mirë se erdhët, {user?.firstName || user?.name || user?.email}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Paneli i produkteve</h1>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" icon={RefreshCw} onClick={() => load()} disabled={loading} aria-label="Rifresko">
            <span className="hidden sm:inline">Rifresko</span>
          </Button>
          <Button icon={PackagePlus} onClick={() => navigate("/products/new")}>
            Regjistro produkt
          </Button>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Gjithsej" value={stats.total} accent="bg-ink-800" loading={loading} />
        <StatCard label="Verifikuar" value={stats.verified} accent="bg-emerald-500" loading={loading} />
        <StatCard label="Me aksidente" value={stats.withAccidents} accent="bg-orange-500" loading={loading} />
        <StatCard label="Të dyshimta" value={stats.flagged} accent="bg-rose-500" loading={loading} />
      </div>

      <div className="mt-8 space-y-3">
        <div className="relative">
          <label htmlFor="search" className="sr-only">
            Kërko produkt
          </label>
          <Search className="pointer-events-none absolute left-4 top-1/2 size-5 -translate-y-1/2 text-slate-400" />
          <input
            id="search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Kërko sipas VIN / numrit serik, markës, modelit ose vitit…"
            className="block w-full rounded-2xl border-0 bg-white py-3.5 pl-12 pr-11 text-sm shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              aria-label="Pastro kërkimin"
            >
              <X className="size-4" />
            </button>
          )}
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Kategoria">
          <Chip active={category === "all"} onClick={() => setCategory("all")} icon={LayoutGrid} label="Të gjitha" count={items.length} />
          {CATEGORY_LIST.map((k) => (
            <Chip
              key={k}
              active={category === k}
              onClick={() => setCategory(k)}
              icon={CATEGORIES[k].icon}
              label={CATEGORIES[k].plural}
              count={countBy("category", k)}
            />
          ))}
        </div>

        <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]" role="tablist" aria-label="Statusi">
          <Chip active={status === "all"} onClick={() => setStatus("all")} dot="bg-ink-800" label="Çdo status" count={items.length} />
          {STATUS_LIST.map((k) => (
            <Chip
              key={k}
              active={status === k}
              onClick={() => setStatus(k)}
              dot={STATUSES[k].dot}
              label={STATUSES[k].label}
              count={countBy("status", k)}
            />
          ))}
        </div>
      </div>

      <div className="mt-6">
        {error ? (
          <Alert title="Produktet nuk u ngarkuan" onRetry={() => load()}>
            {error}
          </Alert>
        ) : loading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }, (_, i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-14 text-center">
            <span className="flex size-14 items-center justify-center rounded-2xl bg-slate-100">
              <PackageSearch className="size-7 text-slate-500" />
            </span>
            {items.length === 0 ? (
              <>
                <h2 className="mt-4 font-semibold">Ende nuk keni produkte</h2>
                <p className="mt-1 text-sm text-slate-500">Regjistroni veturën, biçikletën ose pajisjen e parë.</p>
                <Button className="mt-5" icon={PackagePlus} onClick={() => navigate("/products/new")}>
                  Regjistro produktin e parë
                </Button>
              </>
            ) : (
              <>
                <h2 className="mt-4 font-semibold">Produkti nuk u gjet</h2>
                <p className="mt-1 max-w-sm text-sm text-slate-500">
                  Asnjë produkt nuk përputhet me {q ? <>“<b className="text-ink-900">{debouncedQuery.trim()}</b>”</> : "këta filtra"}.
                </p>
                <Button
                  variant="secondary"
                  className="mt-5"
                  onClick={() => {
                    setQuery("");
                    setCategory("all");
                    setStatus("all");
                  }}
                >
                  Pastro filtrat
                </Button>
              </>
            )}
          </div>
        ) : (
          <>
            <p className="mb-3 text-sm text-slate-500">
              {filtered.length} {filtered.length === 1 ? "produkt" : "produkte"}
            </p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => (
                <ProductCard key={p.id ?? p.code} product={p} />
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}