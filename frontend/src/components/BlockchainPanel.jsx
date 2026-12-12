import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BadgeCheck,
  Blocks,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Fingerprint,
  RefreshCw,
  ShieldAlert,
  UploadCloud,
  Wallet,
  XCircle,
} from "lucide-react";
import { Alert, Button } from "./ui";
import StatusBadge from "./StatusBadge";
import {
  CHAIN_LABEL,
  IS_SIMULATED,
  compareWithChain,
  connectWallet,
  explorerAddress,
  explorerTx,
  issuerName,
  readIssuers,
  readVehicle,
  registerVehicle,
  syncVehicle,
} from "../lib/blockchain";
import { CHAIN_KINDS, CHAIN_STATUSES, ROLES } from "../lib/truetagAbi";
import { useToast } from "../context/ToastContext";
import { getEventType } from "../utils/status";
import { formatKm } from "../utils/history";
import { formatDate, shortAddress } from "../utils/format";

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-3 py-1.5">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right font-medium text-ink-800">{children}</dd>
    </div>
  );
}

/** Kontrolli i integritetit: a përputhet databaza me gjurmën në blockchain? */
function Integrity({ cmp }) {
  if (cmp.hashMatches) {
    return (
      <div className="flex gap-3 rounded-xl bg-emerald-50 p-3.5 text-sm text-emerald-800 ring-1 ring-inset ring-emerald-200">
        <Fingerprint className="mt-0.5 size-5 shrink-0" />
        <p>
          <b>Historiku është i paprekur.</b> Gjurma e të dhënave përputhet 100% me atë që është ruajtur në blockchain.
        </p>
      </div>
    );
  }
  if (cmp.tampered) {
    return (
      <div className="flex gap-3 rounded-xl bg-rose-50 p-3.5 text-sm text-rose-800 ring-1 ring-inset ring-rose-200">
        <FileWarning className="mt-0.5 size-5 shrink-0" />
        <p>
          <b>Historiku është ndryshuar pas ruajtjes në blockchain!</b> Të dhënat në databazë nuk përputhen më me gjurmën origjinale –
          dikush mund t'i ketë ndryshuar fshehurazi.
        </p>
      </div>
    );
  }
  return (
    <div className="flex gap-3 rounded-xl bg-amber-50 p-3.5 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
      <AlertTriangle className="mt-0.5 size-5 shrink-0" />
      <p>
        <b>Ka të dhëna të reja</b> që ende nuk janë ruajtur në blockchain
        {cmp.newReadings.length > 0 && ` (${cmp.newReadings.length} lexime km)`}.
      </p>
    </div>
  );
}

/**
 * Paneli i blockchain-it (TrueTagV2):
 *  - lexon automatikisht veturën dhe leximet e km nga smart contract-i
 *  - kontrollon integritetin e historikut (gjurma keccak256)
 *  - autoritetet e autorizuara mund ta regjistrojnë / sinkronizojnë veturën
 */
export default function BlockchainPanel({ product, allowRegister = true }) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [chain, setChain] = useState(null);
  const [issuers, setIssuers] = useState([]);
  const [error, setError] = useState(null);
  const [account, setAccount] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [busy, setBusy] = useState(""); // "register" | "flag" | "sync" | "syncflag"
  const [rollbackError, setRollbackError] = useState("");
  const [txHash, setTxHash] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehicle, list] = await Promise.all([readVehicle(product.code), readIssuers()]);
      setChain(vehicle);
      setIssuers(list.issuers);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, [product.code]);

  useEffect(() => {
    load();
  }, [load, product.updatedAt]);

  async function handleConnect() {
    setConnecting(true);
    setError(null);
    try {
      const addr = await connectWallet();
      setAccount(addr);
      toast.success("Portofoli u lidh", shortAddress(addr));
    } catch (err) {
      setError(err);
    } finally {
      setConnecting(false);
    }
  }

  async function run(kind) {
    setBusy(kind);
    setError(null);
    if (kind === "register" || kind === "sync") setRollbackError("");
    try {
      const { hash } =
        kind === "register" || kind === "flag"
          ? await registerVehicle(product, account, { flag: kind === "flag" })
          : await syncVehicle(product, account, chain, { flag: kind === "syncflag" });
      setTxHash(hash);
      setRollbackError("");
      toast.success(
        kind === "flag" || kind === "syncflag" ? "U ruajt si “I dyshimtë” në blockchain" : "U ruajt në blockchain",
        "Transaksioni u konfirmua në Polygon."
      );
      await load();
    } catch (err) {
      if (err.kind === "rollback") setRollbackError(err.message);
      else setError(err);
      toast.error("Veprimi dështoi", err.message);
    } finally {
      setBusy("");
    }
  }

  const cmp = compareWithChain(product, chain);
  const me = issuers.find((i) => account && i.account.toLowerCase() === account.toLowerCase());
  const chainStatus = chain?.exists ? CHAIN_STATUSES[chain.status] : null;

  return (
    <section className="card overflow-hidden">
      <div className="relative bg-ink-950 p-5 text-white">
        <div aria-hidden className="absolute inset-0 bg-grid opacity-50" />
        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-violet-500/20 ring-1 ring-violet-400/30">
            <Blocks className="size-5 text-violet-300" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-bold">Blockchain</h2>
            <p className="text-xs text-slate-400">{CHAIN_LABEL}</p>
          </div>
          <button
            onClick={load}
            disabled={loading}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            aria-label="Rifresko nga blockchain-i"
            title="Rifresko"
          >
            <RefreshCw className={`size-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-5">
        {loading && !chain && <p className="animate-pulse text-sm text-slate-500">Po lexohet smart contract-i…</p>}
        {error && <Alert>{error.message}</Alert>}

        {chain && !chain.exists && (
          <Alert type="warning" title="Nuk është në blockchain">
            Kjo veturë ende nuk është regjistruar në smart contract – historiku i saj nuk është i mbrojtur nga ndryshimet.
          </Alert>
        )}

        {chain?.exists && cmp && (
          <div className="animate-fade-in space-y-3">
            <Integrity cmp={cmp} />

            <dl className="divide-y divide-slate-100 text-sm">
              <Row label="Statusi në blockchain">
                <StatusBadge status={chainStatus} withIcon={false} />
              </Row>
              <Row label="Km i fundit në blockchain">{formatKm(chain.lastKm)}</Row>
              <Row label="Lexime të ruajtura">{chain.readings.length}</Row>
              <Row label="Regjistruar nga">
                <a
                  href={explorerAddress(chain.registeredBy)}
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-dotted hover:text-brand-700"
                >
                  {issuerName(issuers, chain.registeredBy) ?? shortAddress(chain.registeredBy)}
                </a>
              </Row>
              <Row label="Përditësuar">{formatDate(chain.updatedAt, { dateStyle: "medium", timeStyle: "short" })}</Row>
            </dl>

            {cmp.rejected > 0 && chain.status === 2 && (
              <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800 ring-1 ring-inset ring-rose-200">
                <ShieldAlert className="mt-px size-3.5 shrink-0" />
                {cmp.rejected} {cmp.rejected === 1 ? "lexim u refuzua" : "lexime u refuzuan"} nga blockchain-i sepse kilometrazhi
                ishte më i ulët se {formatKm(chain.lastKm)}.
              </p>
            )}

            {!cmp.statusMatches && (
              <p className="flex items-start gap-1.5 text-xs text-amber-800">
                <AlertTriangle className="mt-px size-3.5 shrink-0" /> Statusi në blockchain ndryshon nga ai në databazë.
              </p>
            )}

            {chain.readings.length > 0 && (
              <details className="group rounded-xl bg-slate-50 ring-1 ring-slate-200">
                <summary className="cursor-pointer list-none px-3.5 py-2.5 text-sm font-semibold text-ink-800">
                  Leximet e km në blockchain ({chain.readings.length})
                </summary>
                <ol className="space-y-2 px-3.5 pb-3 text-xs">
                  {chain.readings.map((r, i) => (
                    <li key={i} className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
                      <span className="text-slate-500">
                        {formatDate(r.at, { dateStyle: "medium" })} · {getEventType(CHAIN_KINDS[r.kind]).label}
                        <br />
                        <span className="text-slate-400">{issuerName(issuers, r.by) ?? shortAddress(r.by)}</span>
                      </span>
                      <span className="font-mono font-semibold text-ink-900">{formatKm(r.km)}</span>
                    </li>
                  ))}
                </ol>
              </details>
            )}
          </div>
        )}

        {rollbackError && (
          <div className="animate-fade-in rounded-xl bg-rose-50 p-4 ring-1 ring-inset ring-rose-200">
            <p className="flex items-center gap-2 text-sm font-bold text-rose-800">
              <ShieldAlert className="size-5" /> Smart contract-i e bllokoi mashtrimin
            </p>
            <p className="mt-1.5 text-sm text-rose-800">{rollbackError}</p>
            <p className="mt-2 text-xs text-rose-700">
              Mund ta ruani veturën me statusin “I dyshimtë” – leximet e manipuluara nuk dërgohen.
            </p>
            <Button
              variant="danger"
              size="sm"
              icon={ShieldAlert}
              loading={busy === "flag" || busy === "syncflag"}
              disabled={!!busy}
              onClick={() => run(chain?.exists ? "syncflag" : "flag")}
              className="mt-3 w-full"
            >
              {chain?.exists ? "Shëno si të dyshimtë në blockchain" : "Regjistro si të dyshimtë"}
            </Button>
          </div>
        )}

        {allowRegister && (
          <div className="border-t border-slate-100 pt-4">
            {!account ? (
              <Button variant="secondary" icon={Wallet} loading={connecting} onClick={handleConnect} className="w-full">
                {IS_SIMULATED ? "Lidh portofolin (demo)" : "Lidh portofolin (MetaMask)"}
              </Button>
            ) : (
              <div className="space-y-3">
                <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <p className="flex items-center justify-between">
                    <span className="text-slate-500">Portofoli</span>
                    <span className="flex items-center gap-1.5 font-mono text-ink-800">
                      <span className="size-2 rounded-full bg-emerald-500" /> {shortAddress(account)}
                    </span>
                  </p>
                  <p className={`mt-1 flex items-center gap-1.5 font-medium ${me?.active ? "text-emerald-700" : "text-rose-700"}`}>
                    {me?.active ? <BadgeCheck className="size-3.5" /> : <XCircle className="size-3.5" />}
                    {me?.active ? `${me.name} · ${ROLES[me.role] ?? "Autoritet"}` : "Jo autoritet i autorizuar"}
                  </p>
                </div>

                {chain && !chain.exists && (
                  <Button icon={Blocks} loading={busy === "register"} disabled={!!busy} onClick={() => run("register")} className="w-full">
                    {busy === "register" ? "Duke pritur konfirmimin…" : "Regjistro në blockchain"}
                  </Button>
                )}

                {chain?.exists && cmp?.needsSync && (
                  <Button variant="dark" icon={UploadCloud} loading={busy === "sync"} disabled={!!busy} onClick={() => run("sync")} className="w-full">
                    {busy === "sync" ? "Duke pritur konfirmimin…" : "Sinkronizo me blockchain"}
                  </Button>
                )}

                {chain?.exists && cmp && !cmp.needsSync && (
                  <p className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 py-2.5 text-sm font-semibold text-emerald-700">
                    <CheckCircle2 className="size-4" /> E sinkronizuar me blockchain
                  </p>
                )}
              </div>
            )}

            {txHash && (
              <a
                href={explorerTx(txHash)}
                target="_blank"
                rel="noreferrer"
                className="mt-3 flex items-center justify-center gap-1.5 text-xs font-medium text-brand-700 hover:underline"
              >
                Shiko transaksionin {shortAddress(txHash)} <ExternalLink className="size-3" />
              </a>
            )}
          </div>
        )}
      </div>
    </section>
  );
}