import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Car, Clock, FileDown, Link2, ShieldAlert, ShieldCheck, ShieldQuestion } from "lucide-react";
import { api } from "../api";
import { Alert, Button, Spinner } from "../components/ui";
import StatusBadge from "../components/StatusBadge";
import Timeline from "../components/Timeline";
import HistorySummary from "../components/HistorySummary";
import BlockchainPanel from "../components/BlockchainPanel";
import CompellioPanel from "../components/CompellioPanel";
import TrustScore from "../components/TrustScore";
import MileageChart from "../components/MileageChart";
import VehicleSpecs from "../components/VehicleSpecs";
import { useToast } from "../context/ToastContext";
import { analyzeHistory, formatKm } from "../utils/history";
import { normalizeCode } from "../utils/validation";

/** Banner i madh në krye sipas rezultatit */
function Verdict({ product }) {
  const a = analyzeHistory(product);
  const box = "flex items-center gap-4 rounded-2xl p-5 shadow-lg sm:p-6";
  if (product.status === "flagged") {
    return (
      <div className={`${box} bg-gradient-to-r from-rose-600 to-rose-500 text-white shadow-rose-600/20`}>
        <ShieldAlert className="size-12 shrink-0" />
        <div>
          <p className="text-xl font-bold sm:text-2xl">
            {a.rollbacks.length ? "Kujdes – kilometrazhi është manipuluar!" : "Kujdes – u gjetën probleme"}
          </p>
          <p className="text-sm text-rose-50">
            {a.rollbacks.length
              ? `Ora tregon ${formatKm(a.lastKm)}, por sipas historikut vetura ka bërë realisht ~${formatKm(a.estimatedKm)}.`
              : "Mos e blini pa e kontrolluar më parë te një ekspert ose te autoritetet."}
          </p>
        </div>
      </div>
    );
  }
  if (product.status === "verified") {
    return (
      <div className={`${box} bg-gradient-to-r from-emerald-500 to-brand-600 text-white shadow-emerald-600/20`}>
        <ShieldCheck className="size-12 shrink-0" />
        <div>
          <p className="text-xl font-bold sm:text-2xl">Historik i verifikuar</p>
          <p className="text-sm text-emerald-50">Të dhënat janë kontrolluar nga një autoritet dhe përputhen me dokumentet.</p>
        </div>
      </div>
    );
  }
  return (
    <div className={`${box} bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-sky-600/20`}>
      <Clock className="size-12 shrink-0" />
      <div>
        <p className="text-xl font-bold sm:text-2xl">I regjistruar – pa verifikim përfundimtar</p>
        <p className="text-sm text-sky-50">Historiku ekziston, por ende nuk është konfirmuar nga një autoritet.</p>
      </div>
    </div>
  );
}

/** Pasaporta digjitale publike – çka sheh blerësi kur skanon QR-në ose shkruan VIN-in */
export default function Verify() {
  const { code: rawCode } = useParams();
  const code = normalizeCode(rawCode || "");
  const toast = useToast();
  const [state, setState] = useState({ loading: true, product: null, error: "", notFound: false });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    setState({ loading: true, product: null, error: "", notFound: false });
    api
      .verify(code, ctrl.signal)
      .then((product) => !ctrl.signal.aborted && setState({ loading: false, product, error: "", notFound: false }))
      .catch((err) => {
        if (ctrl.signal.aborted) return;
        if (err.status === 404) setState({ loading: false, product: null, error: "", notFound: true });
        else setState({ loading: false, product: null, error: err.message, notFound: false });
      });
    return () => ctrl.abort();
  }, [code, attempt]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Linku u kopjua", "Dërgojani blerësit ose shitësit.");
    } catch {
      toast.error("Kopjimi dështoi");
    }
  }

  const { loading, product, error, notFound } = state;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-ink-900">
        <ArrowLeft className="size-4" /> Kërko tjetër
      </Link>

      {loading && <Spinner label={`Po kërkohet pasaporta për ${code}…`} />}

      {error && (
        <Alert className="mt-6" title="Kërkimi nuk u krye" onRetry={() => setAttempt((a) => a + 1)}>
          {error}
        </Alert>
      )}

      {notFound && (
        <div className="card mt-6 animate-fade-in p-8 text-center sm:p-12">
          <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-rose-100">
            <ShieldQuestion className="size-8 text-rose-600" />
          </div>
          <h1 className="mt-5 text-2xl font-bold">Nuk u gjet asnjë pasaportë</h1>
          <p className="mx-auto mt-2 max-w-md text-slate-600">
            Asnjë veturë nuk është regjistruar me VIN-in{" "}
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-sm text-ink-900">{code}</span>. Kontrolloni nëse e keni
            shkruar saktë. Nëse po, kini kujdes: historiku i kësaj vetture nuk mund të konfirmohet.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-ink-800"
          >
            Provo një VIN tjetër
          </Link>
        </div>
      )}

      {product && (
        <div className="mt-6 animate-fade-in space-y-6">
          <Verdict product={product} />

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <div className="card p-5 sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex min-w-0 items-start gap-4">
                  <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink-900 text-brand-300">
                    <Car className="size-7" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500">Pasaporta digjitale · {product.year}</p>
                    <h1 className="text-2xl font-bold tracking-tight">
                      {product.brand} {product.model}
                    </h1>
                    <p className="mt-1 truncate font-mono text-sm tracking-wide text-slate-500">VIN {product.code}</p>
                  </div>
                </div>
                <StatusBadge status={product.status} size="lg" />
              </div>

              <div className="mt-5">
                <VehicleSpecs product={product} />
              </div>
              <div className="mt-6">
                <HistorySummary product={product} />
              </div>

              <div className="mt-6 flex flex-wrap gap-2">
                <Link
                  to={`/report/${encodeURIComponent(product.code)}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-ink-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-ink-800"
                >
                  <FileDown className="size-4" /> Raporti PDF
                </Link>
                <Button variant="secondary" icon={Link2} onClick={copyLink}>
                  Kopjo linkun
                </Button>
              </div>
            </div>

            <TrustScore product={product} />
          </div>

          <section className="card p-5 sm:p-7">
            <h2 className="mb-4 text-lg font-bold">Kilometrazhi me kalimin e kohës</h2>
            <MileageChart product={product} />
          </section>

          <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
            <section className="card p-5 sm:p-7">
              <h2 className="mb-5 text-lg font-bold">Historiku i plotë</h2>
              <Timeline product={product} showAuthor={false} />
            </section>
            <div className="space-y-6">
              <CompellioPanel product={product} allowAnchor={false} />
              <BlockchainPanel product={product} allowRegister={false} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}