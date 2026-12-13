import { API_URL } from "../config";

/** Gabim i unifikuar që e kthen çdo thirrje API – gjithmonë me mesazh shqip. */
export class ApiError extends Error {
  constructor(message, status = 0, details = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

// Mesazhet shqip sipas status kodit HTTP
const STATUS_MESSAGES = {
  400: "Të dhënat e dërguara nuk janë të vlefshme.",
  401: "Email-i ose fjalëkalimi është i pasaktë.",
  403: "Nuk keni leje për këtë veprim.",
  404: "Burimi i kërkuar nuk u gjet.",
  408: "Kërkesa zgjati shumë. Provoni përsëri.",
  409: "Ky kod produkti ekziston tashmë.",
  413: "Të dhënat janë shumë të mëdha.",
  422: "Disa fusha nuk janë plotësuar saktë.",
  429: "Shumë kërkesa njëherësh. Prisni pak dhe provoni përsëri.",
  500: "Gabim në server. Provoni përsëri më vonë.",
  502: "Serveri nuk është i arritshëm për momentin.",
  503: "Shërbimi është përkohësisht jashtë funksionit.",
  504: "Serveri nuk u përgjigj në kohë.",
};

// Për këto statuse besojmë mesazhin që e dërgon backend-i (p.sh. "Kodi ekziston", gabimet e Compellio-s)
const TRUST_SERVER_MESSAGE = new Set([400, 404, 409, 422, 502, 503]);

/** Sinjal global kur token-i skadon → AuthContext e çkyç përdoruesin. */
export const UNAUTHORIZED_EVENT = "truetag:unauthorized";

/**
 * Mbështjellës i `fetch` që:
 *  - shton token-in dhe JSON header-at,
 *  - ka timeout (serveri që nuk përgjigjet),
 *  - kontrollon `res.ok` dhe e kthen gabimin në mesazh të lexueshëm shqip.
 */
export async function request(path, { method = "GET", body, token, signal, timeout = 12000 } = {}) {
  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeout);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener("abort", onExternalAbort);

  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiError("Serveri nuk u përgjigj në kohë. Kontrolloni lidhjen dhe provoni përsëri.", 0);
    }
    if (signal?.aborted) {
      throw new ApiError("Kërkesa u anulua.", -1);
    }
    throw new ApiError(
      "Nuk u arrit lidhja me serverin. Sigurohuni që backend-i është ndezur dhe keni internet.",
      0,
      err
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onExternalAbort);
  }

  // Lexo përgjigjen (mund të jetë bosh ose jo-JSON)
  let data = null;
  const text = await res.text().catch(() => "");
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!res.ok) {
    if (res.status === 401 && token) {
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
      throw new ApiError("Sesioni ka skaduar. Ju lutem kyçuni përsëri.", 401, data);
    }
    const serverMsg = typeof data?.message === "string" ? data.message : null;
    const message =
      (TRUST_SERVER_MESSAGE.has(res.status) && serverMsg) ||
      STATUS_MESSAGES[res.status] ||
      serverMsg ||
      `Ndodhi një gabim i papritur (kodi ${res.status}).`;
    throw new ApiError(message, res.status, data?.errors ?? data);
  }

  return data;
}