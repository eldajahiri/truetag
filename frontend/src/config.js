// Të gjitha konfigurimet lexohen nga skedari .env (shih .env.example)
export const API_URL = import.meta.env.VITE_API_URL || "/api";
export const USE_MOCK = (import.meta.env.VITE_USE_MOCK ?? "true") === "true";
export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";
export const POLYGON_RPC = import.meta.env.VITE_POLYGON_RPC || "";
export const NETWORK = import.meta.env.VITE_CHAIN || "polygon"; // "polygon" = Mainnet, "amoy" = testnet

export const DEMO_CREDENTIALS = {
  email: "admin@truetag.com",
  password: "Truetag123",
};