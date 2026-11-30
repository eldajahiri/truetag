import { useState } from "react";
import { Blocks, CheckCircle2, ExternalLink, Link2, Wallet, XCircle, AlertTriangle } from "lucide-react";
import { Alert, Button } from "./ui";
import StatusBadge from "./StatusBadge";
import {
  CHAIN_LABEL,
  connectWallet,
  explorerAddress,
  explorerTx,
  IS_SIMULATED,
  registerOnChain,
  updateStatusOnChain,
  verifyOnChain,
} from "../lib/blockchain";
import { useToast } from "../context/ToastContext";
import { formatDate, shortAddress } from "../utils/format";

/**
 * Paneli i blockchain-it:
 *  - "Verifiko në Polygon" lexon të dhënat nga smart contract-i dhe i krahason me databazën.
 *  - "Lidh portofolin" + "Regjistro në blockchain" + "Përditëso statusin".
 */
export default function BlockchainPanel({ product, allowRegister = true }) {
  const toast = useToast();
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [account, setAccount] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [updating, setUpdating] = useState(false);

  async function handleVerify() {
    setChecking(true);
    setError("");
    try {
      setResult(await verifyOnChain(product.code));
    } catch (err) {
      setError(err.message);
    } finally {
      setChecking(false);
    }
  }

  async function handleConnect() {
    setConnecting(true);
    setError("");
    try {
      const addr = await connectWallet();
      setAccount(addr);
      toast.success("Portofoli u lidh", shortAddress(addr));
    } catch (err) {
      setError(err.message);
    } finally {
      setConnecting(false);
    }
  }

  async function handleRegister() {
    setRegistering(true);
    setError("");
    try {
      const { hash } = await registerOnChain(product, account);
      setTxHash(hash);
      toast.success("U regjistrua në blockchain", "Transaksioni u konfirmua në Polygon.");
      setResult(await verifyOnChain(product.code));
    } catch (err) {
      setError(err.message);
      toast.error("Regjistrimi dështoi", err.message);
    } finally {
      setRegistering(false);
    }
  }

  async function handleUpdateStatus() {
    setUpdating(true);
    setError("");
    try {
      const { hash } = await updateStatusOnChain(product, account);
      setTxHash(hash);
      toast.success("Statusi u përditësua në blockchain");
      setResult(await verifyOnChain(product.code));
    } catch (err) {
      setError(err.message);
      toast.error("Përditësimi dështoi", err.message);
    } finally {
      setUpdating(false);
    }
  }

  const matches =
    result?.exists && result.name === product.name && result.origin === product.origin;

  return (
    <section className="card overflow-hidden">
      <div className="relative bg-ink-950 p-5 text-white">
        <div aria-hidden className="absolute inset-0 bg-grid opacity-50" />
        <div className="relative flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-violet-500/20 ring-1 ring-violet-400/30">
            <Blocks className="size-5 text-violet-300" />
          </span>
          <div>
            <h2 className="font-bold">Blockchain</h2>
            <p className="text-xs text-slate-400">{CHAIN_LABEL}</p>
          </div>
        </div>
      </div>

      <div className="space-y-4 p-5">
        <p className="text-sm text-slate-600">
          Krahaso të dhënat e këtij produkti me regjistrimin e pandryshueshëm në smart contract.
        </p>

        <Button variant="dark" icon={Link2} loading={checking} onClick={handleVerify} className="w-full">
          {checking ? "Po lexohet kontrata…" : "Verifiko në Polygon"}
        </Button>

        {error && <Alert>{error}</Alert>}

        {result && !result.exists && (
          <Alert type="warning" title="Nuk është në blockchain">
            Ky produkt nuk është regjistruar ende në smart contract.
          </Alert>
        )}

        {result?.exists && (
          <div
            className={`animate-fade-in rounded-xl p-4 ring-1 ring-inset ${
              matches ? "bg-emerald-50 ring-emerald-200" : "bg-rose-50 ring-rose-200"
            }`}
          >
            <p className={`flex items-center gap-2 text-sm font-semibold ${matches ? "text-emerald-800" : "text-rose-800"}`}>
              {matches ? <CheckCircle2 className="size-5" /> : <XCircle className="size-5" />}
              {matches ? "Të dhënat përputhen" : "Mospërputhje me blockchain!"}
            </p>
            <dl className="mt-3 space-y-1.5 text-xs text-slate-600">
              <div className="flex justify-between gap-2">
                <dt>Statusi në zinxhir</dt>
                <dd>
                  <StatusBadge status={result.status} withIcon={false} />
                </dd>
              </div>
              {result.registeredBy && (
                <div className="flex justify-between gap-2">
                  <dt>Regjistruar nga</dt>
                  <dd>
                    <a
                      href={explorerAddress(result.registeredBy)}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-ink-800 underline decoration-dotted hover:text-brand-700"
                    >
                      {shortAddress(result.registeredBy)}
                    </a>
                  </dd>
                </div>
              )}
              {result.timestamp > 0 && (
                <div className="flex justify-between gap-2">
                  <dt>Data</dt>
                  <dd className="text-ink-800">{formatDate(result.timestamp)}</dd>
                </div>
              )}
            </dl>
            {result.status !== product.status && (
              <p className="mt-3 flex items-start gap-1.5 text-xs text-amber-800">
                <AlertTriangle className="mt-px size-3.5 shrink-0" />
                Statusi në blockchain ndryshon nga ai në databazë.
              </p>
            )}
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
                <p className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                  <span className="text-slate-500">Portofoli</span>
                  <span className="flex items-center gap-1.5 font-mono text-ink-800">
                    <span className="size-2 rounded-full bg-emerald-500" /> {shortAddress(account)}
                  </span>
                </p>
                <Button
                  icon={Blocks}
                  loading={registering}
                  disabled={result?.exists}
                  onClick={handleRegister}
                  className="w-full"
                >
                  {registering ? "Duke pritur konfirmimin…" : result?.exists ? "Tashmë në blockchain" : "Regjistro në blockchain"}
                </Button>
                {result?.exists && result.status !== product.status && (
                  <Button variant="dark" icon={Link2} loading={updating} onClick={handleUpdateStatus} className="w-full">
                    {updating ? "Duke pritur konfirmimin…" : "Përditëso statusin në blockchain"}
                  </Button>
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