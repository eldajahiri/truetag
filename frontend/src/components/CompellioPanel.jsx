import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, ChevronDown, Copy, Database, ExternalLink, FileWarning, Fingerprint, History, Link2, RefreshCw, UploadCloud } from "lucide-react";
import { api } from "../api";
import { Alert, Button } from "./ui";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate } from "../utils/format";
import { formatKm } from "../utils/history";
import { getEventType } from "../utils/status";

const short = (s = "", a = 10, b = 6) => (s.length > a + b + 1 ? `${s.slice(0, a)}…${s.slice(-b)}` : s);

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-ink-800">{children}</dd>
    </div>
  );
}

/** Rezultati i krahasimit: Databaza ↔ Compellio Registry ↔ Blockchain */
function Result({ r }) {
  if (r.tampered) {
    return (
      <div className="flex gap-3 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
        <FileWarning className="mt-0.5 size-5 shrink-0" />
        <p>
          <b>Të dhënat janë ndryshuar!</b>{" "}
          {!r.registryMatchesChain
            ? "Pasaporta në Registry nuk përputhet me gjurmën në blockchain."
            : "Historiku në databazë nuk përputhet më me versionin e fundit në Compellio – dikush e ka ndryshuar fshehurazi."}
        </p>
      </div>
    );
  }
  if (r.pending) {
    return (
      <div className="flex gap-3 rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
        <AlertTriangle className="mt-0.5 size-5 shrink-0" />
        <p>
          <b>Ka ndryshime të reja</b> që ende nuk janë ruajtur si version i ri në Compellio Registry.
        </p>
      </div>
    );
  }
  return (
    <div className="flex gap-3 rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
      <Fingerprint className="mt-0.5 size-5 shrink-0" />
      <p>
        <b>E verifikuar në Compellio.</b> Databaza, Registry dhe blockchain-i kanë të njëjtën gjurmë SHA-256.
      </p>
    </div>
  );
}

/**
 * Historia e versioneve të pasaportës në Compellio Registry.
 * Çdo version (GET /TAR/version/{id}:{n}) krahasohet me checksum-in e tij në blockchain.
 */
function VersionHistory({ code, total }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState({ loading: false, versions: [], error: "" });

  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    setState((s) => ({ ...s, loading: true, error: "" }));
    api
      .compellioVersions(code, ctrl.signal)
      .then((res) => setState({ loading: false, versions: res.versions ?? [], error: "" }))
      .catch((err) => {
        if (err.name !== "AbortError") setState({ loading: false, versions: [], error: err.message });
      });
    return () => ctrl.abort();
  }, [open, code, total]);

  return (
    <div className="rounded-xl ring-1 ring-inset ring-slate-200">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-2 px-3.5 py-2.5 text-sm font-semibold text-ink-800 hover:bg-slate-50"
        aria-expanded={open}
      >
        <History className="size-4 text-indigo-600" />
        Historia e versioneve ({total})
        <ChevronDown className={`ml-auto size-4 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="border-t border-slate-100 px-3.5 py-3">
          {state.loading && <p className="animate-pulse text-xs text-slate-500">Po lexohen versionet nga Registry dhe blockchain-i…</p>}
          {state.error && <Alert>{state.error}</Alert>}
          <ol className="space-y-2">
            {state.versions.map((v) => {
              const ev = v.lastEvent ? getEventType(v.lastEvent.type) : null;
              return (
                <li key={v.version} className="flex items-start gap-3 text-xs">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-bold text-indigo-700 ring-1 ring-indigo-200">
                    v{v.version}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-ink-800">
                      {ev ? ev.label : "Pasaporta"}
                      {v.lastEvent?.date && <span className="font-normal text-slate-500"> · {formatDate(v.lastEvent.date, { dateStyle: "medium" })}</span>}
                      {Number.isFinite(v.lastEvent?.mileage) && <span className="font-normal text-slate-500"> · {formatKm(v.lastEvent.mileage)}</span>}
                    </p>
                    <p className="truncate font-mono text-[11px] text-slate-500" title={v.checksum}>
                      {short(v.checksum, 14, 8)} · {v.events} ngjarje
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 font-semibold ${v.matchesChain ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}
                    title={v.matchesChain ? "Përputhet me checksum-in në blockchain" : "NUK përputhet me blockchain-in"}
                  >
                    {v.matchesChain ? "✓ on-chain" : "✗ ndryshuar"}
                  </span>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}

/**
 * Paneli i Compellio Registry API:
 *  - çdo veturë është një TAR (Tokenized Asset Record) me versione
 *  - verifikimi rillogarit SHA-256 dhe e krahason me checksum-in në kontratën e TAR-it
 */
export default function CompellioPanel({ product, onUpdated, allowAnchor = true }) {
  const { token, user } = useAuth();
  const toast = useToast();
  const [state, setState] = useState({ loading: true, result: null, error: "" });
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      setState({ loading: false, result: await api.verifyCompellio(product.code), error: "" });
    } catch (err) {
      setState({ loading: false, result: null, error: err.message });
    }
  }, [product.code]);

  useEffect(() => {
    load();
  }, [load, product.updatedAt, product.compellio?.version]);

  async function anchor() {
    setBusy(true);
    try {
      const updated = await api.anchorCompellio(product.code, token);
      toast.success("U ruajt në Compellio Registry", `Versioni ${updated.compellio?.version ?? ""}`);
      onUpdated?.(updated);
      await load();
    } catch (err) {
      toast.error("Compellio", err.message);
      setState((s) => ({ ...s, error: err.message }));
    } finally {
      setBusy(false);
    }
  }

  async function copy(text) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("U kopjua");
    } catch {
      toast.error("Kopjimi dështoi");
    }
  }

  const r = state.result;
  const canAnchor = allowAnchor && !!user && (!r?.anchored || r?.pending);

  return (
    <section className="card overflow-hidden">
      <div className="relative bg-gradient-to-br from-indigo-700 to-violet-700 p-5 text-white">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25">
            <Database className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">Compellio Registry</h2>
            <p className="text-xs text-indigo-100">Pasaporta si TAR (Tokenized Asset Record)</p>
          </div>
          <button
            onClick={load}
            disabled={state.loading}
            className="rounded-lg p-2 text-indigo-100 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            aria-label="Rifresko verifikimin"
            title="Rifresko"
          >
            <RefreshCw className={`size-4 ${state.loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {state.loading && !r && <p className="animate-pulse text-sm text-slate-500">Po verifikohet në Compellio Registry…</p>}
        {state.error && <Alert>{state.error}</Alert>}

        {r && !r.anchored && (
          <Alert type="warning" title="Nuk është në Compellio Registry">
            Kjo pasaportë ende nuk është regjistruar si TAR.
          </Alert>
        )}

        {r?.anchored && (
          <div className="animate-fade-in space-y-3">
            <Result r={r} />
            <dl className="divide-y divide-slate-100 text-sm">
              <Row label="TAR ID">
                <button onClick={() => copy(r.tarId)} className="inline-flex items-center gap-1 font-mono text-xs hover:text-brand-700" title={r.tarId}>
                  {short(r.tarId, 22, 6)} <Copy className="size-3 text-slate-400" />
                </button>
              </Row>
              <Row label="Versione (Registry / blockchain)">
                {r.registryVersion} / {r.chainVersions}
              </Row>
              <Row label="Checksum në blockchain">
                <span className="font-mono text-xs" title={r.chainChecksum}>
                  {short(r.chainChecksum)}
                </span>
              </Row>
              <Row label="Gjurma e databazës">
                <span className={`font-mono text-xs ${r.dbMatchesChain ? "text-emerald-700" : "text-rose-700"}`} title={r.computed}>
                  {short(r.computed)} {r.dbMatchesChain ? "✓" : "✗"}
                </span>
              </Row>
              {r.anchoredAt && <Row label="Ruajtur më">{formatDate(r.anchoredAt, { dateStyle: "medium", timeStyle: "short" })}</Row>}
            </dl>
            <a
              href={r.explorerUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-1.5 text-xs font-medium text-indigo-700 hover:underline"
            >
              <Link2 className="size-3.5" /> Kontrata e TAR-it në explorer <ExternalLink className="size-3" />
            </a>
            <VersionHistory code={product.code} total={r.registryVersion} />
          </div>
        )}

        {canAnchor && (
          <Button icon={UploadCloud} loading={busy} onClick={anchor} className="w-full">
            {busy ? "Po ruhet në Compellio…" : r?.anchored ? "Ruaj versionin e ri në Compellio" : "Regjistro në Compellio Registry"}
          </Button>
        )}
      </div>
    </section>
  );
}