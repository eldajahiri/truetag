/**
 * Komunikimi me smart contract-in TrueTagV2 në Polygon përmes viem.
 *
 *  - Leximi (getVehicle, getReadings, getIssuers) bëhet pa portofol.
 *  - Shkrimi (registerVehicle, syncVehicle, setIssuer) kërkon MetaMask dhe paguan gas në POL.
 *  - Para çdo transaksioni e "simulojmë" thirrjen: nëse kontrata do ta refuzonte
 *    (p.sh. kilometrazhi zbret), e tregojmë gabimin pa e hapur fare MetaMask-un.
 *  - Nëse VITE_CONTRACT_ADDRESS është bosh, gjithçka simulohet në shfletues (mënyra demo).
 */
import {
  BaseError,
  ContractFunctionRevertedError,
  createPublicClient,
  createWalletClient,
  custom,
  getAddress,
  http,
  isAddress,
  keccak256,
  parseGwei,
  stringToBytes,
} from "viem";
import { polygon, polygonAmoy } from "viem/chains";
import { CHAIN_KINDS, CHAIN_STATUSES, TRUETAG_ABI } from "./truetagAbi";
import { CONTRACT_ADDRESS, NETWORK, POLYGON_RPC } from "../config";
import { analyzeHistory, formatKm } from "../utils/history";

export { CONTRACT_ADDRESS };
export const IS_SIMULATED = !CONTRACT_ADDRESS;
export const CHAIN = NETWORK === "amoy" ? polygonAmoy : polygon;
export const CHAIN_LABEL = `${CHAIN.id === polygon.id ? "Polygon Mainnet" : "Polygon Amoy (testnet)"}${IS_SIMULATED ? " · simulim" : ""}`;
const EXPLORER = CHAIN.blockExplorers?.default?.url ?? "https://polygonscan.com";
export const explorerTx = (hash) => `${EXPLORER}/tx/${hash}`;
export const explorerAddress = (a) => `${EXPLORER}/address/${a}`;

const ZERO_HASH = `0x${"0".repeat(64)}`;
const statusIndex = (status) => Math.max(0, CHAIN_STATUSES.indexOf(status));
const kindIndex = (type) => Math.max(0, CHAIN_KINDS.indexOf(type));
const toSec = (iso) => Math.floor(new Date(iso).getTime() / 1000);
const sameAddr = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

/* ───────── Gjurma (hash) e historikut ───────── */

/**
 * Gjurma keccak256 e historikut të plotë. E njëjta e dhënë → e njëjta gjurmë.
 * Nëse ndryshon qoftë edhe 1 km në databazë, gjurma del krejt ndryshe.
 */
export function historyHash(product) {
  const events = [...(product?.events ?? [])]
    .map((e) => [e.type, new Date(e.at).toISOString(), e.location ?? "", e.note ?? "", e.mileage ?? null, e.severity ?? null])
    .sort((a, b) => a[1].localeCompare(b[1]) || a[0].localeCompare(b[0]) || (a[4] ?? -1) - (b[4] ?? -1));
  const canonical = JSON.stringify({ vin: product.code, make: product.brand, model: product.model, year: product.year, events });
  return keccak256(stringToBytes(canonical));
}

/** Leximet e km nga databaza në formatin e kontratës */
function readingsFromProduct(product) {
  return analyzeHistory(product).readings.map((r) => ({ km: r.km, at: toSec(r.at), kind: kindIndex(r.type) }));
}

/** Mban vetëm leximet që nuk zbresin (për regjistrimin si "I dyshimtë") */
function monotonic(readings, startKm = 0) {
  let max = startKm;
  return readings.filter((r) => {
    if (r.km < max) return false;
    max = r.km;
    return true;
  });
}

/** Krahason databazën me blockchain-in */
export function compareWithChain(product, chain) {
  if (!chain?.exists) return null;
  const lastChainAt = chain.readings.length ? Math.max(...chain.readings.map((r) => r.at / 1000)) : 0;
  const after = readingsFromProduct(product).filter((r) => r.at > lastChainAt);
  const valid = monotonic(after, chain.lastKm);
  // Nëse vetura është tashmë "I dyshimtë" në blockchain, leximet që zbresin nuk dërgohen më (blockchain-i i refuzon)
  const newReadings = chain.status === 2 ? valid : after;
  const rejected = after.length - valid.length;
  const hashMatches = historyHash(product).toLowerCase() === chain.historyHash.toLowerCase();
  const statusMatches = CHAIN_STATUSES[chain.status] === product.status;
  const dbNewer = new Date(product.updatedAt ?? 0).getTime() > chain.updatedAt;
  return {
    newReadings,
    rejected,
    hashMatches,
    statusMatches,
    // gjurma ndryshon PA ndonjë përditësim të ri në databazë → dikush e ka ndryshuar fshehurazi
    tampered: !hashMatches && !dbNewer && newReadings.length === 0,
    needsSync: !hashMatches || !statusMatches || newReadings.length > 0,
  };
}

/* ───────── Gabimet → mesazhe shqip ───────── */

export class ChainError extends Error {
  constructor(message, kind = "other") {
    super(message);
    this.kind = kind; // "rollback" | "unauthorized" | "rejected" | "other"
  }
}

export function toChainError(err) {
  if (err instanceof ChainError) return err;
  console.error("Gabim blockchain:", err); // detajet e plota në Console (F12)

  const reverted = err instanceof BaseError ? err.walk((e) => e instanceof ContractFunctionRevertedError) : null;
  const name = reverted?.data?.errorName;
  const args = reverted?.data?.args ?? [];
  if (name === "MileageRollback")
    return new ChainError(
      `Blockchain-i e refuzoi: kilometrazhi ${formatKm(Number(args[1]))} është më i ulët se ${formatKm(
        Number(args[0])
      )} që është ruajtur tashmë. Kilometrazhi nuk mund të kthehet mbrapsht.`,
      "rollback"
    );
  if (name === "NotAuthorized")
    return new ChainError("Ky portofol nuk është autoritet i autorizuar. Kërkojini administratorit ta shtojë te faqja “Autoritetet”.", "unauthorized");
  if (name === "OnlyOwner") return new ChainError("Vetëm administratori i kontratës mund ta bëjë këtë veprim.", "unauthorized");
  if (name === "CannotClearFlag")
    return new ChainError("Statusin “I dyshimtë” në blockchain mund ta heqë vetëm administratori.", "unauthorized");
  if (name === "VehicleExists") return new ChainError("Kjo veturë është regjistruar tashmë në blockchain.");
  if (name === "VehicleNotFound") return new ChainError("Kjo veturë nuk është regjistruar ende në blockchain.");
  if (name === "InvalidVin") return new ChainError("VIN-i duhet të ketë saktësisht 17 karaktere.");
  if (name === "InvalidStatus") return new ChainError("Statusi nuk është i vlefshëm.");

  const msg = String(err?.shortMessage || err?.message || "");
  if (err?.code === 4001 || /user rejected|user denied|rejected the request/i.test(msg))
    return new ChainError("Veprimi u anulua në portofol.", "rejected");
  if (err?.code === -32002 || /already pending/i.test(msg))
    return new ChainError("Ka një kërkesë në pritje – hapni MetaMask-un dhe pranojeni ose refuzojeni.");
  if (/unlock|locked/i.test(msg)) return new ChainError("MetaMask është i kyçur – hapeni dhe shkruani fjalëkalimin e tij.");
  if (/insufficient funds/i.test(msg)) return new ChainError("Nuk keni mjaftueshëm POL për tarifën e transaksionit (gas).");
  if (/gas price below minimum|gas tip cap/i.test(msg)) return new ChainError("Tarifa e gas-it ishte shumë e ulët – provoni përsëri.");
  if (/internal json-rpc|internal error/i.test(msg))
    return new ChainError("Rrjeti RPC e refuzoi transaksionin. Prisni pak dhe provoni përsëri (ose ndërroni RPC-në në MetaMask).");
  if (/returned no data|"0x"/i.test(msg))
    return new ChainError("Kontrata nuk u gjet në këtë adresë/rrjet. Kontrolloni VITE_CONTRACT_ADDRESS dhe VITE_CHAIN te .env.");
  if (/fetch|network|timeout|http request failed/i.test(msg)) return new ChainError("Nuk u arrit lidhja me rrjetin Polygon.");
  if (/chain|switch/i.test(msg)) return new ChainError(`Kaloni në rrjetin ${CHAIN.name} në MetaMask dhe provoni përsëri.`);
  if (/revert/i.test(msg)) return new ChainError("Kontrata e refuzoi transaksionin.");
  return new ChainError("Ndodhi një gabim gjatë komunikimit me blockchain.");
}

/* ───────── Klientët e viem ───────── */

let publicClient;
function getPublicClient() {
  if (!publicClient) publicClient = createPublicClient({ chain: CHAIN, transport: http(POLYGON_RPC || undefined) });
  return publicClient;
}

/** Polygon kërkon "priority fee" minimale (~25 gwei); MetaMask shpesh jep më pak, prandaj e vendosim vetë */
async function feeOverrides() {
  const fees = await getPublicClient().estimateFeesPerGas();
  const minTip = parseGwei("30");
  const tip = fees.maxPriorityFeePerGas > minTip ? fees.maxPriorityFeePerGas : minTip;
  return { maxPriorityFeePerGas: tip, maxFeePerGas: fees.maxFeePerGas + tip };
}

/** Simulon thirrjen (zbulon gabimet e kontratës pa paguar), pastaj e dërgon te MetaMask dhe pret konfirmimin */
async function sendTx(functionName, args, account) {
  if (!window.ethereum) throw new ChainError("Nuk u gjet MetaMask.");
  try {
    const { request } = await getPublicClient().simulateContract({
      address: CONTRACT_ADDRESS,
      abi: TRUETAG_ABI,
      functionName,
      args,
      account,
    });
    const wallet = createWalletClient({ chain: CHAIN, transport: custom(window.ethereum) });
    const hash = await wallet.writeContract({ ...request, ...(await feeOverrides()) });
    const receipt = await getPublicClient().waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new ChainError("Transaksioni dështoi në blockchain.");
    return { hash };
  } catch (err) {
    throw toChainError(err);
  }
}

/* ───────── Simulimi (pa kontratë) ───────── */
const SIM_KEY = "truetag_sim_chain_v3";
export const SIM_OWNER = "0xA11cE0000000000000000000000000000000De30";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const randomHash = () =>
  "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");

function simLoad() {
  try {
    const raw = localStorage.getItem(SIM_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* injoro */
  }
  return { issuers: { [SIM_OWNER.toLowerCase()]: { account: SIM_OWNER, name: "TrueTag (administrator)", role: 0, active: true } }, vehicles: {} };
}
const simSave = (s) => localStorage.setItem(SIM_KEY, JSON.stringify(s));
export const resetSimChain = () => localStorage.removeItem(SIM_KEY);

function simSync(state, vin, input, hash, status, account) {
  const v = state.vehicles[vin];
  if (v.status === 2 && status !== 2 && !sameAddr(account, SIM_OWNER))
    throw new ChainError("Statusin “I dyshimtë” në blockchain mund ta heqë vetëm administratori.", "unauthorized");
  for (const r of input) {
    if (r.km < v.lastKm)
      throw new ChainError(
        `Blockchain-i e refuzoi: kilometrazhi ${formatKm(r.km)} është më i ulët se ${formatKm(v.lastKm)} që është ruajtur tashmë. Kilometrazhi nuk mund të kthehet mbrapsht.`,
        "rollback"
      );
    v.lastKm = r.km;
    v.readings.push({ ...r, by: account });
  }
  v.status = status;
  v.historyHash = hash;
  v.updatedAt = Math.floor(Date.now() / 1000);
}

function simRequireIssuer(state, account) {
  if (!state.issuers[account.toLowerCase()]?.active)
    throw new ChainError("Ky portofol nuk është autoritet i autorizuar.", "unauthorized");
}

/* ───────── API publike ───────── */

export async function connectWallet() {
  if (IS_SIMULATED) {
    await wait(400);
    return SIM_OWNER;
  }
  if (!window.ethereum) throw new ChainError("Nuk u gjet MetaMask. Instaloni një portofol Web3 për të vazhduar.");
  const wallet = createWalletClient({ chain: CHAIN, transport: custom(window.ethereum) });
  let address;
  try {
    [address] = await wallet.requestAddresses();
  } catch (err) {
    throw toChainError(err);
  }
  try {
    await wallet.switchChain({ id: CHAIN.id });
  } catch (err) {
    if (err?.code === 4001) throw toChainError(err);
    try {
      await wallet.addChain({ chain: CHAIN });
    } catch (err2) {
      throw toChainError(err2);
    }
  }
  return address;
}

/** Lexon veturën dhe të gjitha leximet e km nga blockchain-i */
export async function readVehicle(vin) {
  if (IS_SIMULATED) {
    await wait(600);
    const v = simLoad().vehicles[vin];
    if (!v) return { exists: false, readings: [] };
    return {
      ...v,
      exists: true,
      registeredAt: v.registeredAt * 1000,
      updatedAt: v.updatedAt * 1000,
      readings: v.readings.map((r) => ({ ...r, at: r.at * 1000 })),
    };
  }
  try {
    const client = getPublicClient();
    const [v, readings] = await Promise.all([
      client.readContract({ address: CONTRACT_ADDRESS, abi: TRUETAG_ABI, functionName: "getVehicle", args: [vin] }),
      client.readContract({ address: CONTRACT_ADDRESS, abi: TRUETAG_ABI, functionName: "getReadings", args: [vin] }),
    ]);
    return {
      exists: v.exists,
      make: v.make,
      model: v.model,
      year: Number(v.year),
      lastKm: Number(v.lastKm),
      status: Number(v.status),
      registeredBy: v.registeredBy,
      registeredAt: Number(v.registeredAt) * 1000,
      updatedAt: Number(v.updatedAt) * 1000,
      historyHash: v.historyHash,
      readings: readings.map((r) => ({ km: Number(r.km), at: Number(r.at) * 1000, kind: Number(r.kind), by: r.by })),
    };
  } catch (err) {
    throw toChainError(err);
  }
}

/** Lista e autoriteteve + pronari i kontratës */
export async function readIssuers() {
  if (IS_SIMULATED) {
    await wait(400);
    return { owner: SIM_OWNER, issuers: Object.values(simLoad().issuers) };
  }
  try {
    const client = getPublicClient();
    const [owner, list] = await Promise.all([
      client.readContract({ address: CONTRACT_ADDRESS, abi: TRUETAG_ABI, functionName: "owner" }),
      client.readContract({ address: CONTRACT_ADDRESS, abi: TRUETAG_ABI, functionName: "getIssuers" }),
    ]);
    return { owner, issuers: list.map((i) => ({ account: i.account, name: i.name, role: Number(i.role), active: i.active })) };
  } catch (err) {
    throw toChainError(err);
  }
}

/** Gjen emrin e autoritetit për një adresë */
export const issuerName = (issuers, addr) => issuers?.find((i) => sameAddr(i.account, addr))?.name ?? null;

/**
 * Regjistron veturën në blockchain me të gjitha leximet e km.
 * flag = true → regjistrohet si "I dyshimtë" dhe dërgohen vetëm leximet që nuk zbresin.
 */
export async function registerVehicle(product, account, { flag = false } = {}) {
  const all = readingsFromProduct(product);
  const input = flag ? monotonic(all) : all;
  const status = flag ? 2 : statusIndex(product.status);
  const hash = historyHash(product);

  if (IS_SIMULATED) {
    await wait(1500);
    const state = simLoad();
    simRequireIssuer(state, account);
    if (state.vehicles[product.code]) throw new ChainError("Kjo veturë është regjistruar tashmë në blockchain.");
    state.vehicles[product.code] = {
      make: product.brand,
      model: product.model,
      year: product.year,
      lastKm: 0,
      status: 0,
      registeredBy: account,
      registeredAt: Math.floor(Date.now() / 1000),
      updatedAt: 0,
      historyHash: ZERO_HASH,
      readings: [],
    };
    simSync(state, product.code, input, hash, status, account); // nëse hedh gabim, asgjë nuk ruhet (si "revert")
    simSave(state);
    return { hash: randomHash(), simulated: true };
  }
  return sendTx("registerVehicle", [product.code, product.brand, product.model, product.year, input, hash, status], account);
}

/**
 * Dërgon në blockchain leximet e reja, gjurmën e re dhe statusin.
 * flag = true → leximet që zbresin hidhen dhe statusi bëhet "I dyshimtë".
 */
export async function syncVehicle(product, account, chain, { flag = false } = {}) {
  const cmp = compareWithChain(product, chain);
  const input = flag ? monotonic(cmp.newReadings, chain.lastKm) : cmp.newReadings;
  const status = flag ? 2 : statusIndex(product.status);
  const hash = historyHash(product);

  if (IS_SIMULATED) {
    await wait(1500);
    const state = simLoad();
    simRequireIssuer(state, account);
    if (!state.vehicles[product.code]) throw new ChainError("Kjo veturë nuk është regjistruar ende në blockchain.");
    simSync(state, product.code, input, hash, status, account);
    simSave(state);
    return { hash: randomHash(), simulated: true };
  }
  return sendTx("syncVehicle", [product.code, input, hash, status], account);
}

/** Shton / ndryshon një autoritet (vetëm administratori) */
export async function setIssuer({ address, name, role, active }, account) {
  if (!isAddress(address)) throw new ChainError("Adresa e portofolit nuk është e vlefshme (0x + 40 shenja).");
  const addr = getAddress(address);
  if (IS_SIMULATED) {
    await wait(1200);
    const state = simLoad();
    if (!sameAddr(account, SIM_OWNER)) throw new ChainError("Vetëm administratori i kontratës mund ta bëjë këtë veprim.", "unauthorized");
    state.issuers[addr.toLowerCase()] = { account: addr, name, role, active };
    simSave(state);
    return { hash: randomHash(), simulated: true };
  }
  return sendTx("setIssuer", [addr, name, role, active], account);
}