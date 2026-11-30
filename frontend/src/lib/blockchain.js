/**
 * Komunikimi me blockchain (Polygon) përmes viem.
 * Rrjeti zgjidhet te .env: VITE_CHAIN=polygon (Mainnet) ose VITE_CHAIN=amoy (testnet).
 * - Leximi (getProduct) bëhet pa portofol, me publicClient.
 * - Shkrimi (registerProduct, updateStatus) kërkon MetaMask dhe paguan gas në POL.
 * Nëse VITE_CONTRACT_ADDRESS është bosh, gjithçka simulohet që demo të punojë.
 */
import { createPublicClient, createWalletClient, custom, http, parseGwei } from "viem";
import { polygon, polygonAmoy } from "viem/chains";
import { TRUETAG_ABI, CHAIN_STATUSES } from "./truetagAbi";
import { CONTRACT_ADDRESS, NETWORK, POLYGON_RPC } from "../config";
import { CHAIN_KEY } from "../api/mock";

export const IS_SIMULATED = !CONTRACT_ADDRESS;
export const CHAIN = NETWORK === "amoy" ? polygonAmoy : polygon;
export const CHAIN_LABEL = `${CHAIN.id === polygon.id ? "Polygon Mainnet" : "Polygon Amoy (testnet)"}${IS_SIMULATED ? " · simulim" : ""}`;
const EXPLORER = CHAIN.blockExplorers?.default?.url ?? "https://polygonscan.com";
export const explorerTx = (hash) => `${EXPLORER}/tx/${hash}`;
export const explorerAddress = (a) => `${EXPLORER}/address/${a}`;
const statusIndex = (status) => Math.max(0, CHAIN_STATUSES.indexOf(status));

let publicClient;
function getPublicClient() {
  if (!publicClient) {
    publicClient = createPublicClient({ chain: CHAIN, transport: http(POLYGON_RPC || undefined) });
  }
  return publicClient;
}

/** Polygon kërkon "priority fee" minimale (~25 gwei); MetaMask shpesh jep më pak, prandaj e vendosim vetë */
async function feeOverrides() {
  const fees = await getPublicClient().estimateFeesPerGas();
  const minTip = parseGwei("30");
  const tip = fees.maxPriorityFeePerGas > minTip ? fees.maxPriorityFeePerGas : minTip;
  return { maxPriorityFeePerGas: tip, maxFeePerGas: fees.maxFeePerGas + tip };
}

/** Kthen gabimet teknike të viem/MetaMask në mesazhe shqip */
export function friendlyChainError(err) {
  console.error("Gabim blockchain:", err); // detajet e plota shihen në Console (F12)
  const msg = String(err?.shortMessage || err?.message || "");
  if (err?.code === 4001 || /user rejected|user denied|rejected the request/i.test(msg))
    return "Veprimi u anulua në portofol.";
  if (err?.code === -32002 || /already pending/i.test(msg))
    return "Ka një kërkesë në pritje – hapni MetaMask-un dhe pranojeni ose refuzojeni.";
  if (/unlock|locked/i.test(msg)) return "MetaMask është i kyçur – hapeni dhe shkruani fjalëkalimin e tij.";
  if (/insufficient funds/i.test(msg)) return "Nuk keni mjaftueshëm POL për tarifën e transaksionit (gas).";
  if (/gas price below minimum|gas tip cap/i.test(msg)) return "Tarifa e gas-it ishte shumë e ulët për Polygon – provoni përsëri.";
  if (/already registered|already exists/i.test(msg)) return "Ky produkt është i regjistruar tashmë në blockchain.";
  if (/not allowed/i.test(msg)) return "Vetëm ai që e regjistroi produktin mund ta ndryshojë statusin.";
  if (/product not found/i.test(msg)) return "Ky produkt nuk është regjistruar ende në blockchain.";
  if (/revert/i.test(msg)) return "Kontrata e refuzoi transaksionin.";
  if (/fetch|network|timeout|http request failed/i.test(msg)) return "Nuk u arrit lidhja me rrjetin Polygon.";
  if (/chain|switch/i.test(msg)) return `Kaloni në rrjetin ${CHAIN.name} në MetaMask dhe provoni përsëri.`;
  return "Ndodhi një gabim gjatë komunikimit me blockchain.";
}

/* ───────── Simulimi (pa kontratë) ───────── */
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function simRegistry() {
  try {
    const raw = localStorage.getItem(CHAIN_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* injoro */
  }
  // Disa produkte demo janë "të regjistruara" që në fillim
  const reg = {
    WVWZZZAUZHW123456: { name: "Volkswagen Golf 7", origin: "Wolfsburg, Gjermani", status: "verified" },
    TMBJJ7NE5R0123456: { name: "Škoda Octavia", origin: "Mladá Boleslav, Çeki", status: "verified" },
    "SN-RB34-2023-0071": { name: "Samsung Frigorifer RB34", origin: "Suwon, Koreja e Jugut", status: "verified" },
  };
  for (const v of Object.values(reg)) {
    v.registeredBy = "0x7a3B9c2E4f1D8a6B5c0E9d3F2a1B4c7D8e9F0a12";
    v.timestamp = Date.now() - 10 * 864e5;
  }
  localStorage.setItem(CHAIN_KEY, JSON.stringify(reg));
  return reg;
}
const randomHash = () =>
  "0x" + Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, "0")).join("");

/* ───────── API publike ───────── */

export async function connectWallet() {
  // Në simulim nuk e prekim MetaMask-un fare – përdorim një adresë demo
  if (IS_SIMULATED) {
    await wait(500);
    return "0xA11cE0000000000000000000000000000000De30";
  }
  if (!window.ethereum) throw new Error("Nuk u gjet MetaMask. Instaloni një portofol Web3 për të vazhduar.");

  const wallet = createWalletClient({ chain: CHAIN, transport: custom(window.ethereum) });
  let address;
  try {
    [address] = await wallet.requestAddresses();
  } catch (err) {
    throw new Error(friendlyChainError(err));
  }
  try {
    await wallet.switchChain({ id: CHAIN.id });
  } catch (err) {
    if (err?.code === 4001) throw new Error(friendlyChainError(err));
    try {
      await wallet.addChain({ chain: CHAIN }); // rrjeti s'ekziston në MetaMask → shtoje
    } catch (err2) {
      throw new Error(friendlyChainError(err2));
    }
  }
  return address;
}

/** Lexon produktin nga kontrata. Kthen { exists, name, origin, status, registeredBy, timestamp } */
export async function verifyOnChain(code) {
  if (IS_SIMULATED) {
    await wait(900);
    const entry = simRegistry()[code];
    return entry ? { exists: true, ...entry, simulated: true } : { exists: false, simulated: true };
  }
  try {
    const [name, origin, status, registeredBy, timestamp, exists] = await getPublicClient().readContract({
      address: CONTRACT_ADDRESS,
      abi: TRUETAG_ABI,
      functionName: "getProduct",
      args: [code],
    });
    return {
      exists,
      name,
      origin,
      status: CHAIN_STATUSES[Number(status)] ?? "registered",
      registeredBy,
      timestamp: Number(timestamp) * 1000,
    };
  } catch (err) {
    throw new Error(friendlyChainError(err));
  }
}

/** Regjistron produktin në kontratë dhe pret konfirmimin e transaksionit */
export async function registerOnChain(product, account) {
  if (IS_SIMULATED) {
    await wait(1800);
    const reg = simRegistry();
    if (reg[product.code]) throw new Error("Ky produkt është i regjistruar tashmë në blockchain.");
    reg[product.code] = {
      name: product.name,
      origin: product.origin,
      status: product.status,
      registeredBy: account,
      timestamp: Date.now(),
    };
    localStorage.setItem(CHAIN_KEY, JSON.stringify(reg));
    return { hash: randomHash(), simulated: true };
  }
  if (!window.ethereum) throw new Error("Nuk u gjet MetaMask.");
  try {
    const wallet = createWalletClient({ chain: CHAIN, transport: custom(window.ethereum) });
    const hash = await wallet.writeContract({
      address: CONTRACT_ADDRESS,
      abi: TRUETAG_ABI,
      functionName: "registerProduct",
      args: [product.code, product.name, product.origin, statusIndex(product.status)],
      account,
      ...(await feeOverrides()),
    });
    const receipt = await getPublicClient().waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("reverted");
    return { hash };
  } catch (err) {
    throw new Error(friendlyChainError(err));
  }
}

/** Përditëson statusin në kontratë (vetëm ai që e regjistroi ose pronari i kontratës) */
export async function updateStatusOnChain(product, account) {
  if (IS_SIMULATED) {
    await wait(1500);
    const reg = simRegistry();
    if (!reg[product.code]) throw new Error("Ky produkt nuk është regjistruar ende në blockchain.");
    reg[product.code].status = product.status;
    localStorage.setItem(CHAIN_KEY, JSON.stringify(reg));
    return { hash: randomHash(), simulated: true };
  }
  if (!window.ethereum) throw new Error("Nuk u gjet MetaMask.");
  try {
    const wallet = createWalletClient({ chain: CHAIN, transport: custom(window.ethereum) });
    const hash = await wallet.writeContract({
      address: CONTRACT_ADDRESS,
      abi: TRUETAG_ABI,
      functionName: "updateStatus",
      args: [product.code, statusIndex(product.status)],
      account,
      ...(await feeOverrides()),
    });
    const receipt = await getPublicClient().waitForTransactionReceipt({ hash });
    if (receipt.status !== "success") throw new Error("reverted");
    return { hash };
  } catch (err) {
    throw new Error(friendlyChainError(err));
  }
}