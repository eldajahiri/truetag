import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { QRCodeSVG } from "qrcode.react";
import { ArrowLeft, Printer } from "lucide-react";
import { api } from "../api";
import { Alert, Button, Spinner } from "../components/ui";
import Logo from "../components/Logo";
import StatusBadge from "../components/StatusBadge";
import MileageChart from "../components/MileageChart";
import { ScoreRing } from "../components/TrustScore";
import { CHAIN_LABEL, CONTRACT_ADDRESS, IS_SIMULATED, compareWithChain, historyHash, readVehicle } from "../lib/blockchain";
import { CHAIN_STATUSES } from "../lib/truetagAbi";
import { FUELS, SEVERITIES, getEventType, getStatus } from "../utils/status";
import { decodeVin, formatKm, trustScore } from "../utils/history";
import { formatDate } from "../utils/format";
import { normalizeCode } from "../utils/validation";

function Fact({ label, value, danger }) {
  return (
    <div className="flex justify-between gap-3 border-b border-slate-100 py-1.5 text-sm">
      <span className="text-slate-500">{label}</span>
      <span className={`font-semibold ${danger ? "text-rose-700" : "text-ink-900"}`}>{value}</span>
    </div>
  );
}

/** Seksioni i blockchain-it në raport (lexohet drejtpërdrejt nga smart contract-i) */
function ChainSection({ product }) {
  const [chain, setChain] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    readVehicle(product.code)
      .then(setChain)
      .catch((err) => setError(err.message));
  }, [product.code]);
  const cmp = compareWithChain(product, chain);

  return (
    <section className="break-inside-avoid rounded-xl p-4 ring-1 ring-slate-200">
      <h2 className="font-bold">Verifikimi në blockchain</h2>
      <div className="mt-2 grid gap-x-8 sm:grid-cols-2">
        <Fact label="Rrjeti" value={CHAIN_LABEL} />
        <Fact label="Kontrata" value={IS_SIMULATED ? "simulim" : `${CONTRACT_ADDRESS.slice(0, 10)}…${CONTRACT_ADDRESS.slice(-6)}`} />
        {error && <Fact label="Gabim" value={error} danger />}
        {!chain && !error && <Fact label="Statusi" value="Po lexohet…" />}
        {chain && !chain.exists && <Fact label="Statusi" value="Nuk është regjistruar në blockchain" danger />}
        {chain?.exists && (
          <>
            <Fact label="Statusi në blockchain" value={getStatus(CHAIN_STATUSES[chain.status]).label} danger={chain.status === 2} />
            <Fact label="Km i fundit në blockchain" value={formatKm(chain.lastKm)} />
            <Fact label="Lexime të ruajtura" value={chain.readings.length} />
            <Fact
              label="Integriteti i historikut"
              value={cmp.hashMatches ? "I paprekur ✓" : cmp.tampered ? "I NDRYSHUAR ✗" : "Ka të dhëna të reja"}
              danger={!cmp.hashMatches}
            />
          </>
        )}
      </div>
      <p className="mt-2 break-all font-mono text-[10px] text-slate-400">Gjurma e historikut: {historyHash(product)}</p>
    </section>
  );
}

/** Raporti i printueshëm (Ruaj si PDF) – si Carfax, por me provë në blockchain */
export default function Report() {
  const { code: rawCode } = useParams();
  const code = normalizeCode(rawCode || "");
  const [state, setState] = useState({ loading: true, product: null, error: "" });

  useEffect(() => {
    const ctrl = new AbortController();
    api
      .verify(code, ctrl.signal)
      .then((product) => !ctrl.signal.aborted && setState({ loading: false, product, error: "" }))
      .catch((err) => !ctrl.signal.aborted && setState({ loading: false, product: null, error: err.message }));
    return () => ctrl.abort();
  }, [code]);

  useEffect(() => {
    if (state.product) document.title = `TrueTag – Raporti ${state.product.brand} ${state.product.model} (${state.product.code})`;
  }, [state.product]);

  const { loading, product, error } = state;
  const t = product ? trustScore(product) : null;
  const a = t?.analysis;
  const vin = product ? decodeVin(product.code) : null;
  const passportUrl = `${window.location.origin}/verify/${encodeURIComponent(code)}`;

  return (
    <div className="min-h-dvh bg-slate-100 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] items-center justify-between px-4 print:hidden">
        <Link to={`/verify/${encodeURIComponent(code)}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-ink-900">
          <ArrowLeft className="size-4" /> Kthehu te pasaporta
        </Link>
        <Button icon={Printer} onClick={() => window.print()} disabled={!product}>
          Printo / Ruaj si PDF
        </Button>
      </div>

      <article className="mx-auto max-w-[210mm] space-y-5 bg-white p-8 shadow-xl print:max-w-none print:p-0 print:shadow-none">
        {loading && <Spinner label="Po përgatitet raporti…" />}
        {error && <Alert title="Raporti nuk u krijua">{error}</Alert>}

        {product && (
          <>
            <header className="flex items-start justify-between gap-4 border-b-2 border-ink-900 pb-4">
              <div>
                <Logo />
                <p className="mt-2 text-lg font-bold">Raport i historisë së automjetit</p>
                <p className="text-xs text-slate-500">
                  Krijuar më {formatDate(new Date().toISOString())} · Nr. {historyHash(product).slice(2, 12).toUpperCase()}
                </p>
              </div>
              <div className="text-center">
                <QRCodeSVG value={passportUrl} size={84} level="M" fgColor="#0d1628" />
                <p className="mt-1 text-[10px] text-slate-500">Skano për pasaportën</p>
              </div>
            </header>

            <section className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-extrabold">
                  {product.brand} {product.model} · {product.year}
                </h1>
                <p className="font-mono text-sm tracking-wide text-slate-600">VIN {product.code}</p>
                <p className="mt-1 text-sm text-slate-600">
                  {[FUELS[product.fuel], product.engine, product.color, product.origin].filter(Boolean).join(" · ")}
                  {vin?.country && ` · Prodhuesi sipas VIN: ${vin.country}`}
                </p>
              </div>
              <StatusBadge status={product.status} size="lg" />
            </section>

            <section className="grid gap-5 sm:grid-cols-[auto_1fr]">
              <div className="flex flex-col items-center rounded-xl p-3 ring-1 ring-slate-200">
                <ScoreRing score={t.score} grade={t.grade} color={t.ring} size={110} />
                <p className="mt-1 text-center text-sm font-bold">{t.label}</p>
              </div>
              <div className="grid gap-x-8 sm:grid-cols-2">
                <Fact label="Gjendja" value={a.used ? "E përdorur" : "E re"} />
                <Fact label="Pronarë" value={a.owners} />
                <Fact label="Kilometrazhi i deklaruar" value={formatKm(a.lastKm)} danger={a.rollbacks.length > 0} />
                <Fact label="Kilometrazhi i vërtetë (vlerësim)" value={`~${formatKm(a.estimatedKm)}`} danger={a.rollbacks.length > 0} />
                <Fact label="Kthime të km" value={a.rollbacks.length ? `${a.rollbacks.length} (−${formatKm(a.hiddenKm)})` : "Asnjë"} danger={a.rollbacks.length > 0} />
                <Fact label="Aksidente" value={a.accidents ? `${a.accidents} (${a.severeAccidents} të rënda)` : "Asnjë"} danger={a.severeAccidents > 0} />
                <Fact label="Servise / riparime" value={a.services} />
                <Fact label="Importe" value={a.imports} />
                <Fact label="Mesatarisht në vit" value={a.kmPerYear !== null ? `~${formatKm(a.kmPerYear)}` : "—"} />
                <Fact label="Boshllëqe në histori" value={a.gaps.length ? `${a.gaps.length}` : "Asnjë"} />
              </div>
            </section>

            {a.warnings.length > 0 && (
              <section className="break-inside-avoid rounded-xl bg-rose-50 p-4 ring-1 ring-rose-200">
                <h2 className="font-bold text-rose-800">Paralajmërime</h2>
                <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-rose-800">
                  {a.warnings.map((w) => (
                    <li key={w}>{w}</li>
                  ))}
                </ul>
              </section>
            )}

            <section className="break-inside-avoid">
              <h2 className="mb-2 font-bold">Kilometrazhi</h2>
              <MileageChart product={product} compact />
            </section>

            <section>
              <h2 className="mb-2 font-bold">Historiku i plotë</h2>
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b-2 border-slate-300 text-slate-500">
                    <th className="py-1.5 pr-2">Data</th>
                    <th className="py-1.5 pr-2">Ngjarja</th>
                    <th className="py-1.5 pr-2">Vendi</th>
                    <th className="py-1.5 pr-2 text-right">Km</th>
                    <th className="py-1.5">Shënim</th>
                  </tr>
                </thead>
                <tbody>
                  {a.events.map((e, i) => {
                    const rb = a.rollbackIds.has(e.id);
                    return (
                      <tr key={e.id ?? i} className={`break-inside-avoid border-b border-slate-100 align-top ${rb ? "bg-rose-50 text-rose-800" : ""}`}>
                        <td className="whitespace-nowrap py-1.5 pr-2">{formatDate(e.at, { dateStyle: "medium" })}</td>
                        <td className="py-1.5 pr-2 font-semibold">
                          {getEventType(e.type).label}
                          {e.severity && ` (${SEVERITIES[e.severity]?.label.toLowerCase()})`}
                        </td>
                        <td className="py-1.5 pr-2">{e.location}</td>
                        <td className="whitespace-nowrap py-1.5 pr-2 text-right font-mono">
                          {Number.isFinite(e.mileage) ? formatKm(e.mileage) : "—"}
                          {rb && " ⚠"}
                        </td>
                        <td className="py-1.5">{e.note}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>

            <ChainSection product={product} />

            <footer className="border-t border-slate-200 pt-3 text-[10px] leading-relaxed text-slate-500">
              Ky raport bazohet në të dhënat e regjistruara në TrueTag nga autoritetet e autorizuara (sallone, servise, dogana, kontroll
              teknik) dhe në gjurmën e pandryshueshme në blockchain. Kilometrazhi i vërtetë është vlerësim. Para blerjes rekomandohet
              edhe kontrolli fizik te një ekspert. Pasaporta online: {passportUrl}
            </footer>
          </>
        )}
      </article>
    </div>
  );
}