/**
 * Integrimi me Compellio Registry API (DCAP.Web).
 *
 *  - Çdo veturë = një TAR (Tokenized Asset Record). Registry-ja vendos një kontratë në blockchain për të.
 *  - POST /api/v1/TAR                 → krijon pasaportën (versioni 1)
 *  - PUT  /api/v1/TAR/{id}            → çdo ngjarje e re (servis, aksident...) = version i ri
 *  - GET  /api/v1/TAR/{id}            → versioni i fundit
 *  - GET  /api/v1/TAR/version/{id}:{n} → një version i caktuar (historia e pasaportës)
 *  - Registry-ja ruan në kontratë SHA-256 të JSON-it që i dërgojmë. Ne e dërgojmë si JSON kanonik (RFC 8785 / JCS),
 *    kështu që kushdo mund ta rillogarisë gjurmën dhe ta krahasojë me atë në blockchain (getChecksum).
 */
import crypto from "node:crypto";
import { HttpError } from "../utils/HttpError.js";
import { complianceOf } from "../utils/compliance.js";

const REGISTRY_URL = (process.env.COMPELLIO_REGISTRY_URL || "http://localhost:6060/api/v1/TAR").replace(/\/$/, "");
const RPC_URL = process.env.COMPELLIO_RPC_URL || "http://localhost:8545";
const EXPLORER_URL = (process.env.COMPELLIO_EXPLORER_URL || "http://localhost:5100").replace(/\/$/, "");
const TIMEOUT_MS = 20000;

// Selektorët e funksioneve të kontratës TAR (keccak256 e nënshkrimit, 4 bajtët e parë)
const SEL_TOTAL_VERSIONS = "0x0644f83a"; // totalVersions()
const SEL_GET_CHECKSUM = "0x4c9c2757"; // getChecksum(uint256)

/** Gabimet e Compellio-s kthehen te frontend-i si mesazhe shqip (përmes errorHandler) */
export class CompellioError extends HttpError {
  constructor(message, status = 502) {
    super(status, message);
  }
}

/* ───────── JSON kanonik (RFC 8785 / JCS) dhe SHA-256 ───────── */

/** Çelësat renditen, pa hapësira → i njëjti objekt jep gjithmonë të njëjtin tekst */
export function canonicalize(value) {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map((v) => canonicalize(v ?? null)).join(",")}]`;
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${canonicalize(value[k])}`).join(",")}}`;
}

/** "0x" + 64 shenja hex – i njëjti format si checksum-i i Registry-së */
export const sha256 = (text) => `0x${crypto.createHash("sha256").update(text, "utf8").digest("hex").toUpperCase()}`;

const sameHash = (a, b) => !!a && !!b && a.toLowerCase() === b.toLowerCase();

/* ───────── Pasaporta që ruhet në Registry ───────── */

/**
 * Të dhënat publike të pasaportës. Nuk përfshijmë email-e (privatësia) as kohë që ndryshojnë,
 * që gjurma të llogaritet njësoj edhe më vonë nga databaza.
 */
export function passportPayload(product) {
  const p = typeof product.toObject === "function" ? product.toObject() : product;
  const events = [...(p.events ?? [])]
    .sort((a, b) => new Date(a.at) - new Date(b.at))
    .map((e) => ({
      type: e.type,
      date: new Date(e.at).toISOString(),
      location: e.location ?? "",
      note: e.note ?? "",
      mileage: Number.isFinite(e.mileage) ? e.mileage : undefined,
      severity: e.severity || undefined,
    }));
  return {
    "@type": "VehicleDigitalPassport",
    schema: "truetag.vehicle-passport.v2",
    issuer: "TrueTag",
    vin: p.code,
    make: p.brand,
    model: p.model,
    year: p.year,
    origin: p.origin,
    condition: p.condition,
    fuel: p.fuel || undefined,
    engine: p.engine || undefined,
    color: p.color || undefined,
    status: p.status,
    compliance: complianceOf(p), // për rregullatorin: klasa Euro + kontrolli teknik
    events,
  };
}

/* ───────── Thirrjet HTTP ───────── */

async function http(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new CompellioError(
      "Compellio Registry nuk është i arritshëm. A është nisur Docker-i? (docker compose up -d)",
      503
    );
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new CompellioError(`Compellio Registry ktheu gabim ${res.status}${text ? `: ${text.slice(0, 200)}` : ""}`, 502);
  }
  return res.json();
}

const registry = {
  create: (body) => http(REGISTRY_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body }),
  update: (id, body) =>
    http(`${REGISTRY_URL}/${encodeURIComponent(id)}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body }),
  get: (id) => http(`${REGISTRY_URL}/${encodeURIComponent(id)}`),
  getVersion: (id, n) => http(`${REGISTRY_URL}/version/${encodeURIComponent(`${id}:${n}`)}`),
};

/** Thirrje "eth_call" direkt te blockchain-i (pa portofol) */
async function ethCall(to, data) {
  const json = await http(RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }),
  }).catch(() => {
    throw new CompellioError("Blockchain-i i Registry-së (Anvil) nuk është i arritshëm.", 503);
  });
  if (json.error) throw new CompellioError(`Leximi nga kontrata dështoi: ${json.error.message}`, 502);
  return json.result;
}

/** Adresa e kontratës nga TAR ID: urn:tar:eip155.31337:0xABC... */
export const contractAddress = (tarId = "") => {
  const last = tarId.split(":").at(-1) ?? "";
  return last.startsWith("0x") ? last : `0x${last}`;
};

/** Checksum-i i një versioni në kontratë (versionet në kontratë fillojnë nga 0) */
const chainChecksumAt = (to, index) => ethCall(to, `${SEL_GET_CHECKSUM}${index.toString(16).padStart(64, "0")}`);

/** Lexon nga blockchain-i: sa versione ka dhe checksum-in e versionit të fundit */
export async function readChain(tarId) {
  const to = contractAddress(tarId);
  const total = parseInt(await ethCall(to, SEL_TOTAL_VERSIONS), 16);
  if (!total) return { total: 0, checksum: null };
  const checksum = await chainChecksumAt(to, total - 1);
  return { total, checksum };
}

/* ───────── API e shërbimit ───────── */

/**
 * Ruan gjendjen aktuale të veturës në Compellio Registry.
 * Herën e parë krijon TAR-in, më pas shton version të ri.
 */
export async function anchorProduct(product) {
  const body = canonicalize(passportPayload(product));
  const tarId = product.compellio?.tarId;
  const tar = tarId ? await registry.update(tarId, body) : await registry.create(body);
  if (!tar?.id) throw new CompellioError("Compellio Registry nuk ktheu ID-në e TAR-it.", 502);
  if (!sameHash(tar.checksum, sha256(body)))
    throw new CompellioError("Checksum-i i Registry-së nuk përputhet me të dhënat e dërguara.", 502);
  return {
    tarId: tar.id,
    version: tar.version,
    checksum: tar.checksum,
    anchoredAt: new Date(),
    anchoredUpdatedAt: product.updatedAt ?? new Date(),
  };
}

/**
 * Verifikimi i plotë:
 *  1. Databaza   → llogarit gjurmën e të dhënave aktuale
 *  2. Registry   → merr versionin e fundit
 *  3. Blockchain → lexon checksum-in nga kontrata e TAR-it
 */
export async function verifyProduct(product) {
  const c = product.compellio;
  const computed = sha256(canonicalize(passportPayload(product)));
  if (!c?.tarId) return { anchored: false, computed };

  const [tar, chain] = await Promise.all([registry.get(c.tarId), readChain(c.tarId)]);
  const registryChecksum = sha256(canonicalize(tar.data));
  const registryMatchesChain = sameHash(registryChecksum, chain.checksum);
  const dbMatchesChain = sameHash(computed, chain.checksum);
  const dbNewer = new Date(product.updatedAt).getTime() > new Date(c.anchoredUpdatedAt ?? 0).getTime();
  const address = contractAddress(c.tarId);

  return {
    anchored: true,
    tarId: c.tarId,
    registryVersion: tar.version,
    chainVersions: chain.total,
    computed,
    registryChecksum,
    chainChecksum: chain.checksum,
    registryMatchesChain,
    dbMatchesChain,
    pending: !dbMatchesChain && dbNewer, // ka ngjarje të reja që s'janë ruajtur ende
    tampered: !registryMatchesChain || (!dbMatchesChain && !dbNewer), // dikush i ka ndryshuar të dhënat fshehurazi
    anchoredAt: c.anchoredAt,
    contractAddress: address,
    explorerUrl: `${EXPLORER_URL}/address/${address}`,
  };
}

/**
 * Historia e plotë e pasaportës: çdo version nga Registry (GET /TAR/version/{id}:{n})
 * krahasohet me checksum-in e të njëjtit version në blockchain.
 */
export async function listVersions(product) {
  const tarId = product.compellio?.tarId;
  if (!tarId) return { anchored: false, versions: [] };
  const to = contractAddress(tarId);
  const latest = await registry.get(tarId);
  const numbers = Array.from({ length: latest.version }, (_, i) => latest.version - i); // më i riu i pari

  const versions = await Promise.all(
    numbers.map(async (n) => {
      const [tar, chainChecksum] = await Promise.all([registry.getVersion(tarId, n), chainChecksumAt(to, n - 1)]);
      const data = tar.data ?? {};
      const events = Array.isArray(data.events) ? data.events : [];
      const lastEvent = events.at(-1);
      const checksum = sha256(canonicalize(data));
      return {
        version: n,
        checksum,
        chainChecksum,
        matchesChain: sameHash(checksum, chainChecksum),
        status: data.status ?? null,
        events: events.length,
        lastEvent: lastEvent ? { type: lastEvent.type, date: lastEvent.date, mileage: lastEvent.mileage ?? null } : null,
      };
    })
  );
  return { anchored: true, tarId, versions };
}