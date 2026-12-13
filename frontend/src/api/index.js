/**
 * Pika e vetme e hyrjes për të dhënat.
 * Komponentët thërrasin `api.*` dhe nuk e dinë nëse pas tyre është mock apo backend real.
 */
import { ApiError, request } from "./client";
import { mockApi } from "./mock";
import { USE_MOCK } from "../config";

const enc = encodeURIComponent;
const unwrap = (data, key) => (data && typeof data === "object" && key in data ? data[key] : data);

const realApi = {
  login: (email, password) => request("/auth/login", { method: "POST", body: { email, password } }),

  register: (data) => request("/auth/register", { method: "POST", body: data }),

  me: async (token) => unwrap(await request("/auth/me", { token }), "user"),

  listProducts: async (token, signal) => {
    const data = await request("/products", { token, signal });
    return Array.isArray(data) ? data : data?.products ?? [];
  },

  getProduct: async (code, token, signal) =>
    unwrap(await request(`/products/${enc(code)}`, { token, signal }), "product"),

  createProduct: async (payload, token) =>
    unwrap(await request("/products", { method: "POST", body: payload, token, timeout: 30000 }), "product"),

  addEvent: async (code, payload, token) =>
    unwrap(await request(`/products/${enc(code)}/events`, { method: "POST", body: payload, token, timeout: 30000 }), "product"),

  verify: async (code, signal) => unwrap(await request(`/verify/${enc(code)}`, { signal }), "product"),

  // Compellio Registry API (përmes backend-it)
  anchorCompellio: async (code, token) =>
    unwrap(await request(`/products/${enc(code)}/compellio`, { method: "POST", token, timeout: 30000 }), "product"),

  verifyCompellio: (code, signal) => request(`/verify/${enc(code)}/compellio`, { signal, timeout: 30000 }),

  compellioVersions: (code, signal) => request(`/verify/${enc(code)}/compellio/versions`, { signal, timeout: 30000 }),
};

// Në mënyrën demo (pa backend) Compellio nuk është i disponueshëm
const mockCompellio = {
  anchorCompellio: async () => {
    throw new ApiError("Compellio Registry punon vetëm me backend-in real (VITE_USE_MOCK=false).", 503);
  },
  verifyCompellio: async () => {
    throw new ApiError("Compellio Registry punon vetëm me backend-in real (VITE_USE_MOCK=false).", 503);
  },
  compellioVersions: async () => {
    throw new ApiError("Compellio Registry punon vetëm me backend-in real (VITE_USE_MOCK=false).", 503);
  },
};

export const api = USE_MOCK ? { ...mockApi, ...mockCompellio } : realApi;
export { ApiError } from "./client";