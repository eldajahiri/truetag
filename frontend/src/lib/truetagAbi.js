/**
 * ABI e smart contract-it TrueTagV2 (contracts/TrueTagV2.sol).
 * Është e njëjta që del te Remix → Solidity Compiler → "ABI".
 */
const READING = [
  { name: "km", type: "uint32" },
  { name: "at", type: "uint40" },
  { name: "kind", type: "uint8" },
  { name: "by", type: "address" },
];
const KM_INPUT = [
  { name: "km", type: "uint32" },
  { name: "at", type: "uint40" },
  { name: "kind", type: "uint8" },
];
const ISSUER = [
  { name: "account", type: "address" },
  { name: "name", type: "string" },
  { name: "role", type: "uint8" },
  { name: "active", type: "bool" },
];
const VEHICLE = [
  { name: "make", type: "string" },
  { name: "model", type: "string" },
  { name: "year", type: "uint16" },
  { name: "lastKm", type: "uint32" },
  { name: "status", type: "uint8" },
  { name: "exists", type: "bool" },
  { name: "registeredBy", type: "address" },
  { name: "registeredAt", type: "uint40" },
  { name: "updatedAt", type: "uint40" },
  { name: "historyHash", type: "bytes32" },
];

export const TRUETAG_ABI = [
  { type: "constructor", stateMutability: "nonpayable", inputs: [] },

  // ───── Gabimet (custom errors) ─────
  { type: "error", name: "OnlyOwner", inputs: [] },
  { type: "error", name: "NotAuthorized", inputs: [{ name: "account", type: "address" }] },
  { type: "error", name: "InvalidVin", inputs: [] },
  { type: "error", name: "InvalidStatus", inputs: [] },
  { type: "error", name: "VehicleExists", inputs: [] },
  { type: "error", name: "VehicleNotFound", inputs: [] },
  { type: "error", name: "CannotClearFlag", inputs: [] },
  {
    type: "error",
    name: "MileageRollback",
    inputs: [
      { name: "lastKm", type: "uint32" },
      { name: "newKm", type: "uint32" },
    ],
  },

  // ───── Shkrimi (kërkon portofol + gas) ─────
  {
    type: "function",
    name: "setIssuer",
    stateMutability: "nonpayable",
    inputs: [
      { name: "account", type: "address" },
      { name: "name", type: "string" },
      { name: "role", type: "uint8" },
      { name: "active", type: "bool" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "registerVehicle",
    stateMutability: "nonpayable",
    inputs: [
      { name: "vin", type: "string" },
      { name: "make", type: "string" },
      { name: "model", type: "string" },
      { name: "year", type: "uint16" },
      { name: "input", type: "tuple[]", components: KM_INPUT },
      { name: "historyHash", type: "bytes32" },
      { name: "status", type: "uint8" },
    ],
    outputs: [],
  },
  {
    type: "function",
    name: "syncVehicle",
    stateMutability: "nonpayable",
    inputs: [
      { name: "vin", type: "string" },
      { name: "input", type: "tuple[]", components: KM_INPUT },
      { name: "historyHash", type: "bytes32" },
      { name: "status", type: "uint8" },
    ],
    outputs: [],
  },

  // ───── Leximi (falas) ─────
  {
    type: "function",
    name: "getVehicle",
    stateMutability: "view",
    inputs: [{ name: "vin", type: "string" }],
    outputs: [{ name: "", type: "tuple", components: VEHICLE }],
  },
  {
    type: "function",
    name: "getReadings",
    stateMutability: "view",
    inputs: [{ name: "vin", type: "string" }],
    outputs: [{ name: "", type: "tuple[]", components: READING }],
  },
  {
    type: "function",
    name: "getIssuers",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "list", type: "tuple[]", components: ISSUER }],
  },
  {
    type: "function",
    name: "isIssuer",
    stateMutability: "view",
    inputs: [{ name: "account", type: "address" }],
    outputs: [{ name: "", type: "bool" }],
  },
  { type: "function", name: "owner", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "address" }] },
  { type: "function", name: "totalVehicles", stateMutability: "view", inputs: [], outputs: [{ name: "", type: "uint256" }] },

  // ───── Eventet ─────
  {
    type: "event",
    name: "IssuerUpdated",
    anonymous: false,
    inputs: [
      { name: "account", type: "address", indexed: true },
      { name: "name", type: "string", indexed: false },
      { name: "role", type: "uint8", indexed: false },
      { name: "active", type: "bool", indexed: false },
    ],
  },
  {
    type: "event",
    name: "VehicleRegistered",
    anonymous: false,
    inputs: [
      { name: "vin", type: "string", indexed: false },
      { name: "by", type: "address", indexed: true },
    ],
  },
  {
    type: "event",
    name: "MileageRecorded",
    anonymous: false,
    inputs: [
      { name: "vin", type: "string", indexed: false },
      { name: "km", type: "uint32", indexed: false },
      { name: "kind", type: "uint8", indexed: false },
      { name: "by", type: "address", indexed: true },
    ],
  },
  {
    type: "event",
    name: "StatusChanged",
    anonymous: false,
    inputs: [
      { name: "vin", type: "string", indexed: false },
      { name: "status", type: "uint8", indexed: false },
      { name: "by", type: "address", indexed: true },
    ],
  },
  {
    type: "event",
    name: "HistoryAnchored",
    anonymous: false,
    inputs: [
      { name: "vin", type: "string", indexed: false },
      { name: "historyHash", type: "bytes32", indexed: false },
      { name: "by", type: "address", indexed: true },
    ],
  },
];

/** Indeksi i statusit në kontratë ↔ çelësi në frontend */
export const CHAIN_STATUSES = ["registered", "verified", "flagged"];

/** Lloji i leximit të km (uint8 "kind") ↔ lloji i ngjarjes në historik */
export const CHAIN_KINDS = ["manufactured", "imported", "sold", "service", "inspection", "accident", "repair", "verified", "flagged"];

/** Rolet e autoriteteve (uint8 "role") */
export const ROLES = ["Administrator", "Prodhues / Sallon", "Servis i autorizuar", "Doganë", "Kontroll teknik", "Sigurime / Policia"];