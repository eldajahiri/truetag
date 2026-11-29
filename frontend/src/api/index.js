/**
 * Endpoint-et që pret backend-i (Node.js + Express + MongoDB):
 *   POST /api/auth/login              { email, password }        → { token, user }
 *   GET  /api/auth/me                 (Bearer token)             → user
 *   GET  /api/products                (Bearer token)             → [product]
 *   GET  /api/products/:code          (Bearer token)             → product
 *   POST /api/products                { code, name, origin, status, note } → product (409 nëse kodi ekziston)
 *   POST /api/products/:code/events   { status, location, note } → product
 *   GET  /api/verify/:code            (publik)                   → product
 */
import { request } from "./client";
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
    unwrap(await request("/products", { method: "POST", body: payload, token }), "product"),

  addEvent: async (code, payload, token) =>
    unwrap(await request(`/products/${enc(code)}/events`, { method: "POST", body: payload, token }), "product"),

  verify: async (code, signal) => unwrap(await request(`/verify/${enc(code)}`, { signal }), "product"),
};

export const api = USE_MOCK ? mockApi : realApi;
export { ApiError } from "./client";