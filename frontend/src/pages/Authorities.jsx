import { useCallback, useEffect, useState } from "react";
import { BadgeCheck, Building2, ExternalLink, Landmark, Plus, Power, RefreshCw, Wallet } from "lucide-react";
import { Alert, Button, Field, Input, Select, Spinner } from "../components/ui";
import { useToast } from "../context/ToastContext";
import { CHAIN_LABEL, IS_SIMULATED, connectWallet, explorerAddress, explorerTx, readIssuers, setIssuer } from "../lib/blockchain";
import { ROLES } from "../lib/truetagAbi";
import { shortAddress } from "../utils/format";

const ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
const EMPTY = { address: "", name: "", role: "2" };

function validate(v, issuers) {
  const e = {};
  const addr = v.address.trim();
  if (!addr) e.address = "Adresa e portofolit është e detyrueshme.";
  else if (!ADDR_RE.test(addr)) e.address = "Adresa duhet të fillojë me 0x dhe të ketë 40 shenja (0–9, a–f).";
  else if (issuers.some((i) => i.account.toLowerCase() === addr.toLowerCase() && i.active)) e.address = "Ky portofol është tashmë autoritet aktiv.";
  const name = v.name.trim();
  if (!name) e.name = "Emri është i detyrueshëm.";
  else if (name.length < 3) e.name = "Emri duhet të ketë të paktën 3 karaktere.";
  else if (name.length > 60) e.name = "Emri nuk mund të kalojë 60 karaktere.";
  if (!(Number(v.role) >= 1 && Number(v.role) < ROLES.length)) e.role = "Zgjidhni rolin.";
  return e;
}

/** Autoritetet e autorizuara në smart contract (vetëm ata mund të shkruajnë km dhe historik) */
export default function Authorities() {
  const toast = useToast();
  const [data, setData] = useState({ loading: true, owner: "", issuers: [], error: "" });
  const [account, setAccount] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState("");
  const [txError, setTxError] = useState("");
  const [txHash, setTxHash] = useState("");

  const load = useCallback(async () => {
    setData((d) => ({ ...d, loading: true, error: "" }));
    try {
      const { owner, issuers } = await readIssuers();
      setData({ loading: false, owner, issuers, error: "" });
    } catch (err) {
      setData((d) => ({ ...d, loading: false, error: err.message }));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const isOwner = account && data.owner && account.toLowerCase() === data.owner.toLowerCase();

  async function handleConnect() {
    setConnecting(true);
    try {
      setAccount(await connectWallet());
    } catch (err) {
      setTxError(err.message);
    } finally {
      setConnecting(false);
    }
  }

  async function save(issuer, key) {
    setBusy(key);
    setTxError("");
    try {
      const { hash } = await setIssuer(issuer, account);
      setTxHash(hash);
      toast.success(issuer.active ? "Autoriteti u ruajt" : "Autoriteti u çaktivizua", issuer.name);
      await load();
      return true;
    } catch (err) {
      setTxError(err.message);
      return false;
    } finally {
      setBusy("");
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const errs = validate(values, data.issuers);
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = await save({ address: values.address.trim(), name: values.name.trim(), role: Number(values.role), active: true }, "add");
    if (ok) setValues(EMPTY);
  }

  const update = (field) => (e) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    if (errors[field]) setErrors((er) => ({ ...er, [field]: "" }));
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{CHAIN_LABEL}</p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <Landmark className="size-7 text-brand-600" /> Autoritetet e autorizuara
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Vetëm këto portofole (sallone, servise, dogana, kontroll teknik) mund të shkruajnë kilometrazhin dhe historikun në smart
            contract. Kështu askush tjetër nuk mund të fusë të dhëna të rreme.
          </p>
        </div>
        <Button variant="secondary" icon={RefreshCw} onClick={load} disabled={data.loading}>
          Rifresko
        </Button>
      </div>

      {data.error && <Alert className="mt-6">{data.error}</Alert>}

      <section className="card mt-6 overflow-hidden">
        {data.loading && !data.issuers.length ? (
          <Spinner label="Po lexohen autoritetet nga blockchain-i…" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.issuers.map((i) => (
              <li key={i.account} className={`flex flex-wrap items-center gap-4 p-4 sm:p-5 ${i.active ? "" : "opacity-60"}`}>
                <span className={`flex size-11 items-center justify-center rounded-xl ${i.active ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-400"}`}>
                  {i.role === 0 ? <BadgeCheck className="size-5" /> : <Building2 className="size-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{i.name}</p>
                  <p className="text-sm text-slate-500">
                    {ROLES[i.role] ?? "Autoritet"} ·{" "}
                    <a href={explorerAddress(i.account)} target="_blank" rel="noreferrer" className="font-mono hover:text-brand-700">
                      {shortAddress(i.account)}
                    </a>
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${
                    i.active ? "bg-emerald-50 text-emerald-700 ring-emerald-600/20" : "bg-slate-100 text-slate-600 ring-slate-300"
                  }`}
                >
                  {i.active ? "Aktiv" : "Joaktiv"}
                </span>
                {isOwner && i.role !== 0 && (
                  <Button
                    variant={i.active ? "secondary" : "primary"}
                    size="sm"
                    icon={Power}
                    loading={busy === i.account}
                    disabled={!!busy}
                    onClick={() => save({ address: i.account, name: i.name, role: i.role, active: !i.active }, i.account)}
                  >
                    {i.active ? "Çaktivizo" : "Aktivizo"}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card mt-6 p-5 sm:p-7">
        <h2 className="text-lg font-bold">Shto autoritet të ri</h2>
        <p className="mt-1 text-sm text-slate-600">Vetëm administratori i kontratës (portofoli që e bëri deploy) mund të shtojë autoritete.</p>

        {txError && <Alert className="mt-4">{txError}</Alert>}
        {txHash && !IS_SIMULATED && (
          <a href={explorerTx(txHash)} target="_blank" rel="noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 hover:underline">
            Shiko transaksionin e fundit <ExternalLink className="size-3.5" />
          </a>
        )}

        {!account ? (
          <Button className="mt-5" variant="secondary" icon={Wallet} loading={connecting} onClick={handleConnect}>
            {IS_SIMULATED ? "Lidh portofolin (demo)" : "Lidh portofolin (MetaMask)"}
          </Button>
        ) : !isOwner ? (
          <Alert type="warning" className="mt-5" title="Nuk jeni administrator">
            Portofoli {shortAddress(account)} nuk është pronari i kontratës, prandaj nuk mund të shtojë autoritete.
          </Alert>
        ) : (
          <form noValidate onSubmit={handleSubmit} className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field id="iss-address" label="Adresa e portofolit" error={errors.address} required hint="P.sh. Account 2 në MetaMask → kopjo adresën.">
                <Input
                  id="iss-address"
                  value={values.address}
                  onChange={update("address")}
                  error={errors.address}
                  placeholder="0x…"
                  spellCheck={false}
                  className="font-mono"
                  disabled={busy === "add"}
                />
              </Field>
            </div>
            <Field id="iss-name" label="Emri" error={errors.name} required>
              <Input id="iss-name" value={values.name} onChange={update("name")} error={errors.name} placeholder="p.sh. AutoServis Prishtina" maxLength={60} disabled={busy === "add"} />
            </Field>
            <Field id="iss-role" label="Roli" error={errors.role} required>
              <Select id="iss-role" value={values.role} onChange={update("role")} error={errors.role} disabled={busy === "add"}>
                {ROLES.map((r, idx) =>
                  idx === 0 ? null : (
                    <option key={r} value={idx}>
                      {r}
                    </option>
                  )
                )}
              </Select>
            </Field>
            <div className="flex justify-end sm:col-span-2">
              <Button type="submit" icon={Plus} loading={busy === "add"}>
                {busy === "add" ? "Duke pritur konfirmimin…" : "Shto autoritetin"}
              </Button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}